"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";

import connectDB from "@/lib/db/connect";
import Category from "@/lib/db/models/Category";
import RecurringTransaction from "@/lib/db/models/RecurringTransaction";
import { requireUserId } from "@/lib/auth/current-user";
import { recurringSchema } from "@/lib/validations/recurring";
import { objectIdSchema } from "@/lib/validations/transaction";
import { toActionError, type ActionResult } from "@/lib/actions/errors";

function revalidateRecurringPaths() {
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/recurring");
}

async function assertCategoryOwnership(categoryId: string, userId: string, type: string) {
  const category = await Category.findOne({ _id: categoryId, user: userId });
  if (!category) {
    throw new Error("Selected category was not found");
  }
  if (category.type !== type) {
    throw new Error("Category type doesn't match the transaction type");
  }
}

export async function createRecurring(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const data = recurringSchema.parse(input);

    await connectDB();
    await assertCategoryOwnership(data.category, userId, data.type);

    await RecurringTransaction.create({
      ...data,
      amount: mongoose.Types.Decimal128.fromString(data.amount),
      user: userId,
    });

    revalidateRecurringPaths();
    return { success: true };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}

export async function updateRecurring(id: string, input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const recurringId = objectIdSchema.parse(id);
    const data = recurringSchema.parse(input);

    await connectDB();
    await assertCategoryOwnership(data.category, userId, data.type);

    const updated = await RecurringTransaction.findOneAndUpdate(
      { _id: recurringId, user: userId },
      { ...data, amount: mongoose.Types.Decimal128.fromString(data.amount) },
      { new: true }
    );

    if (!updated) {
      return { success: false, error: "This recurring rule no longer exists" };
    }

    revalidateRecurringPaths();
    return { success: true };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}

export async function deleteRecurring(id: string): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const recurringId = objectIdSchema.parse(id);

    await connectDB();
    const deleted = await RecurringTransaction.findOneAndDelete({
      _id: recurringId,
      user: userId,
    });

    if (!deleted) {
      return { success: false, error: "This recurring rule no longer exists" };
    }

    revalidateRecurringPaths();
    return { success: true };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}

export async function toggleRecurringActive(id: string, isActive: boolean): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const recurringId = objectIdSchema.parse(id);

    await connectDB();
    const updated = await RecurringTransaction.findOneAndUpdate(
      { _id: recurringId, user: userId },
      { isActive },
      { new: true }
    );

    if (!updated) {
      return { success: false, error: "This recurring rule no longer exists" };
    }

    revalidateRecurringPaths();
    return { success: true };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}
