import mongoose from "mongoose";

import connectDB from "@/lib/db/connect";
import Budget from "@/lib/db/models/Budget";
import Transaction from "@/lib/db/models/Transaction";
import { requireUserId } from "@/lib/auth/current-user";
import { percentageOf } from "@/lib/money";

export type BudgetStatus = "safe" | "warning" | "over";

export type BudgetWithProgress = {
  id: string;
  categoryId: string | null;
  categoryName: string | null;
  categoryColor: string | null;
  categoryIcon: string | null;
  amount: string;
  spent: string;
  percentage: number;
  status: BudgetStatus;
};

function statusFor(percentage: number): BudgetStatus {
  if (percentage > 100) return "over";
  if (percentage >= 80) return "warning";
  return "safe";
}

type PopulatedCategory = { _id: mongoose.Types.ObjectId; name: string; color: string; icon?: string | null };

type LeanBudget = {
  _id: mongoose.Types.ObjectId;
  category: PopulatedCategory | null;
  amount: { toString(): string };
};

export async function getBudgetsWithProgress(): Promise<BudgetWithProgress[]> {
  const userId = await requireUserId();
  await connectDB();

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const [budgets, categorySpend, overallSpend] = await Promise.all([
    Budget.find({ user: userObjectId })
      .populate<{ category: PopulatedCategory | null }>("category", "name color icon")
      .sort({ createdAt: 1 })
      .lean<LeanBudget[]>(),
    Transaction.aggregate<{ _id: mongoose.Types.ObjectId; total: mongoose.Types.Decimal128 }>([
      {
        $match: {
          user: userObjectId,
          type: "expense",
          date: { $gte: startOfMonth, $lt: startOfNextMonth },
        },
      },
      { $group: { _id: "$category", total: { $sum: "$amount" } } },
    ]),
    Transaction.aggregate<{ _id: null; total: mongoose.Types.Decimal128 }>([
      {
        $match: {
          user: userObjectId,
          type: "expense",
          date: { $gte: startOfMonth, $lt: startOfNextMonth },
        },
      },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
  ]);

  const spendByCategory = new Map(
    categorySpend.map((row) => [row._id.toString(), row.total.toString()])
  );
  const overallSpent = overallSpend[0]?.total?.toString() ?? "0";

  return budgets.map((budget) => {
    const spent = budget.category
      ? (spendByCategory.get(budget.category._id.toString()) ?? "0")
      : overallSpent;
    const amount = budget.amount.toString();
    const percentage = percentageOf(spent, amount);

    return {
      id: budget._id.toString(),
      categoryId: budget.category?._id.toString() ?? null,
      categoryName: budget.category?.name ?? null,
      categoryColor: budget.category?.color ?? null,
      categoryIcon: budget.category?.icon ?? null,
      amount,
      spent,
      percentage,
      status: statusFor(percentage),
    };
  });
}
