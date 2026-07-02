import { differenceInMonths, startOfDay } from "date-fns";
import mongoose from "mongoose";

import connectDB from "@/lib/db/connect";
import SavingsGoal from "@/lib/db/models/SavingsGoal";
import Transaction from "@/lib/db/models/Transaction";
import { requireUserId } from "@/lib/auth/current-user";
import { divideMoney, percentageOf, subtractMoney } from "@/lib/money";
import type { Currency } from "@/lib/currencies";

export type SavingsGoalStatus = "on-track" | "completed" | "overdue";

export type SavingsGoalWithProgress = {
  id: string;
  name: string;
  targetAmount: string;
  targetDate: string;
  currency: Currency;
  currentAmount: string;
  remaining: string;
  percentage: number;
  status: SavingsGoalStatus;
  suggestedMonthly: string;
};

type LeanSavingsGoal = {
  _id: mongoose.Types.ObjectId;
  name: string;
  targetAmount: { toString(): string };
  targetDate: Date;
  currency: Currency;
};

type GoalTypeTotal = {
  _id: { goal: mongoose.Types.ObjectId; type: "income" | "expense" };
  total: mongoose.Types.Decimal128;
};

export async function getSavingsGoalsWithProgress(): Promise<SavingsGoalWithProgress[]> {
  const userId = await requireUserId();
  await connectDB();

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const today = startOfDay(new Date());

  const [goals, totals] = await Promise.all([
    SavingsGoal.find({ user: userObjectId }).sort({ createdAt: 1 }).lean<LeanSavingsGoal[]>(),
    Transaction.aggregate<GoalTypeTotal>([
      { $match: { user: userObjectId, goal: { $ne: null } } },
      { $group: { _id: { goal: "$goal", type: "$type" }, total: { $sum: "$amount" } } },
    ]),
  ]);

  const totalsByGoal = new Map<string, { expense: string; income: string }>();
  for (const row of totals) {
    const key = row._id.goal.toString();
    const entry = totalsByGoal.get(key) ?? { expense: "0", income: "0" };
    entry[row._id.type] = row.total.toString();
    totalsByGoal.set(key, entry);
  }

  return goals.map((goal) => {
    const { expense = "0", income = "0" } = totalsByGoal.get(goal._id.toString()) ?? {};
    // Contributions (expense-type) put money into the goal; withdrawals
    // (income-type) take it back out.
    const currentAmount = subtractMoney(expense, income);
    const targetAmount = goal.targetAmount.toString();
    const remaining = subtractMoney(targetAmount, currentAmount);
    const isCompleted = Number(remaining) <= 0;

    const status: SavingsGoalStatus = isCompleted
      ? "completed"
      : goal.targetDate < today
        ? "overdue"
        : "on-track";

    // A withdrawal race (see lib/actions/savings-goals.ts) could
    // momentarily derive a negative balance — clamp only the *displayed*
    // figures, not the underlying derivation.
    const displayCurrentAmount = Number(currentAmount) < 0 ? "0.00" : currentAmount;
    const percentage = Math.max(0, percentageOf(currentAmount, targetAmount));

    const suggestedMonthly = isCompleted
      ? "0.00"
      : divideMoney(remaining, Math.max(1, differenceInMonths(goal.targetDate, today)));

    return {
      id: goal._id.toString(),
      name: goal.name,
      targetAmount,
      targetDate: goal.targetDate.toISOString(),
      currency: goal.currency,
      currentAmount: displayCurrentAmount,
      remaining: isCompleted ? "0.00" : remaining,
      percentage,
      status,
      suggestedMonthly,
    };
  });
}
