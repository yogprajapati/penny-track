"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";

import connectDB from "@/lib/db/connect";
import Category from "@/lib/db/models/Category";
import SavingsGoal from "@/lib/db/models/SavingsGoal";
import Transaction from "@/lib/db/models/Transaction";
import { requireUserId } from "@/lib/auth/current-user";
import { formatCurrency, subtractMoney } from "@/lib/money";
import { goalContributionSchema, savingsGoalSchema } from "@/lib/validations/savings-goal";
import { objectIdSchema } from "@/lib/validations/transaction";
import { toActionError, type ActionResult } from "@/lib/actions/errors";

function revalidateGoalPaths() {
  revalidatePath("/dashboard");
  revalidatePath("/savings-goals");
}

// Contribute/withdraw also mint real Transactions, so the Transactions
// page needs revalidating too — mirrors lib/actions/recurring.ts, the
// closest existing analog for an action that creates Transactions from
// outside the transactions page.
function revalidateGoalTransactionPaths() {
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/savings-goals");
}

async function assertCategoryOwnership(
  categoryId: string,
  userId: string,
  type: "income" | "expense"
) {
  const category = await Category.findOne({ _id: categoryId, user: userId });
  if (!category) {
    throw new Error("Selected category was not found");
  }
  if (category.type !== type) {
    throw new Error(
      type === "expense"
        ? "Pick an expense category to add funds"
        : "Pick an income category to withdraw funds"
    );
  }
}

export async function createSavingsGoal(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const data = savingsGoalSchema.parse(input);

    await connectDB();
    await SavingsGoal.create({
      user: userId,
      name: data.name,
      targetAmount: mongoose.Types.Decimal128.fromString(data.targetAmount),
      targetDate: data.targetDate,
      currency: data.currency,
    });

    revalidateGoalPaths();
    return { success: true };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}

export async function updateSavingsGoal(id: string, input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const goalId = objectIdSchema.parse(id);
    const data = savingsGoalSchema.parse(input);

    await connectDB();
    // currency is intentionally excluded from the update — immutable
    // after creation, see lib/db/models/SavingsGoal.ts.
    const updated = await SavingsGoal.findOneAndUpdate(
      { _id: goalId, user: userId },
      {
        name: data.name,
        targetAmount: mongoose.Types.Decimal128.fromString(data.targetAmount),
        targetDate: data.targetDate,
      },
      { new: true }
    );

    if (!updated) {
      return { success: false, error: "This goal no longer exists" };
    }

    revalidateGoalPaths();
    return { success: true };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}

export async function deleteSavingsGoal(id: string): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const goalId = objectIdSchema.parse(id);

    await connectDB();
    // Soft-orphan: linked transactions are real financial history, kept
    // but unlinked — deleting the goal shouldn't erase them from Reports
    // or CSV exports. Deliberately diverges from deleteCategory's
    // block-on-reference behavior, which exists only because
    // Transaction.category is schema-required and can't be nulled.
    await Transaction.updateMany({ goal: goalId, user: userId }, { $set: { goal: null } });

    const deleted = await SavingsGoal.findOneAndDelete({ _id: goalId, user: userId });
    if (!deleted) {
      return { success: false, error: "This goal no longer exists" };
    }

    revalidateGoalPaths();
    return { success: true };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}

export async function contributeToGoal(goalId: string, input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const id = objectIdSchema.parse(goalId);
    const data = goalContributionSchema.parse(input);

    await connectDB();

    const goal = await SavingsGoal.findOne({ _id: id, user: userId });
    if (!goal) {
      return { success: false, error: "This goal no longer exists" };
    }

    await assertCategoryOwnership(data.category, userId, "expense");

    await Transaction.create({
      user: userId,
      category: data.category,
      goal: goal._id,
      type: "expense",
      amount: mongoose.Types.Decimal128.fromString(data.amount),
      // Explicit — Transaction.currency defaults to "INR", which would
      // silently mistag contributions to a non-INR goal if omitted.
      currency: goal.currency,
      description: `Savings goal: ${goal.name}`,
    });

    revalidateGoalTransactionPaths();
    return { success: true };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}

export async function withdrawFromGoal(goalId: string, input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const id = objectIdSchema.parse(goalId);
    const data = goalContributionSchema.parse(input);

    await connectDB();

    const goal = await SavingsGoal.findOne({ _id: id, user: userId });
    if (!goal) {
      return { success: false, error: "This goal no longer exists" };
    }

    await assertCategoryOwnership(data.category, userId, "income");

    // Re-derive the current balance at action time (not client-trusted) —
    // check-then-act, not atomic; see plan §6 for why that's acceptable
    // for a single-user withdrawal against a derived (not stored) balance.
    const totals = await Transaction.aggregate<{
      _id: "income" | "expense";
      total: mongoose.Types.Decimal128;
    }>([
      { $match: { user: new mongoose.Types.ObjectId(userId), goal: goal._id } },
      { $group: { _id: "$type", total: { $sum: "$amount" } } },
    ]);
    const expense = totals.find((t) => t._id === "expense")?.total?.toString() ?? "0";
    const income = totals.find((t) => t._id === "income")?.total?.toString() ?? "0";
    const currentBalance = subtractMoney(expense, income);

    if (Number(data.amount) > Number(currentBalance)) {
      return {
        success: false,
        error: `You can only withdraw up to ${formatCurrency(currentBalance, goal.currency)}`,
      };
    }

    await Transaction.create({
      user: userId,
      category: data.category,
      goal: goal._id,
      type: "income",
      amount: mongoose.Types.Decimal128.fromString(data.amount),
      currency: goal.currency,
      description: `Withdrawn from savings goal: ${goal.name}`,
    });

    revalidateGoalTransactionPaths();
    return { success: true };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}
