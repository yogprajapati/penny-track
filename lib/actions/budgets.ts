"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";

import connectDB from "@/lib/db/connect";
import Budget from "@/lib/db/models/Budget";
import Category from "@/lib/db/models/Category";
import { requireUserId } from "@/lib/auth/current-user";
import { budgetSchema } from "@/lib/validations/budget";
import { objectIdSchema } from "@/lib/validations/transaction";
import { toActionError, type ActionResult } from "@/lib/actions/errors";
import { isDuplicateKeyError } from "@/lib/db/errors";

function revalidateBudgetPaths() {
  revalidatePath("/dashboard");
  revalidatePath("/budgets");
}

async function assertCategoryOwnership(categoryId: string, userId: string) {
  const category = await Category.findOne({ _id: categoryId, user: userId });
  if (!category) {
    throw new Error("Selected category was not found");
  }
  if (category.type !== "expense") {
    throw new Error("Budgets can only be set for expense categories");
  }
}

export async function createBudget(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const data = budgetSchema.parse(input);

    await connectDB();
    if (data.category) {
      await assertCategoryOwnership(data.category, userId);
    }

    try {
      await Budget.create({
        user: userId,
        category: data.category,
        amount: mongoose.Types.Decimal128.fromString(data.amount),
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        return {
          success: false,
          error: data.category
            ? "A budget already exists for this category"
            : "An overall budget already exists",
        };
      }
      throw error;
    }

    revalidateBudgetPaths();
    return { success: true };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}

export async function updateBudget(id: string, input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const budgetId = objectIdSchema.parse(id);
    const data = budgetSchema.parse(input);

    await connectDB();
    if (data.category) {
      await assertCategoryOwnership(data.category, userId);
    }

    const updated = await Budget.findOneAndUpdate(
      { _id: budgetId, user: userId },
      { amount: mongoose.Types.Decimal128.fromString(data.amount) },
      { new: true }
    );

    if (!updated) {
      return { success: false, error: "This budget no longer exists" };
    }

    revalidateBudgetPaths();
    return { success: true };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}

export async function deleteBudget(id: string): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const budgetId = objectIdSchema.parse(id);

    await connectDB();
    const deleted = await Budget.findOneAndDelete({ _id: budgetId, user: userId });

    if (!deleted) {
      return { success: false, error: "This budget no longer exists" };
    }

    revalidateBudgetPaths();
    return { success: true };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}
