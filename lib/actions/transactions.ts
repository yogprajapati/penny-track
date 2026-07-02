"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";

import connectDB from "@/lib/db/connect";
import Category from "@/lib/db/models/Category";
import Transaction from "@/lib/db/models/Transaction";
import { requireUserId } from "@/lib/auth/current-user";
import { objectIdSchema, transactionSchema } from "@/lib/validations/transaction";
import { toActionError, type ActionResult } from "@/lib/actions/errors";

async function assertCategoryOwnership(categoryId: string, userId: string, type: string) {
  const category = await Category.findOne({ _id: categoryId, user: userId });
  if (!category) {
    throw new Error("Selected category was not found");
  }
  if (category.type !== type) {
    throw new Error("Category type doesn't match the transaction type");
  }
}

function revalidateTransactionPaths() {
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
}

export async function createTransaction(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const data = transactionSchema.parse(input);

    await connectDB();
    await assertCategoryOwnership(data.category, userId, data.type);

    await Transaction.create({
      ...data,
      amount: mongoose.Types.Decimal128.fromString(data.amount),
      user: userId,
    });

    revalidateTransactionPaths();
    return { success: true };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}

export async function updateTransaction(id: string, input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const transactionId = objectIdSchema.parse(id);
    const data = transactionSchema.parse(input);

    await connectDB();
    await assertCategoryOwnership(data.category, userId, data.type);

    const updated = await Transaction.findOneAndUpdate(
      { _id: transactionId, user: userId },
      { ...data, amount: mongoose.Types.Decimal128.fromString(data.amount) },
      { new: true }
    );

    if (!updated) {
      return {
        success: false,
        error: "This transaction no longer exists — it may have already been deleted",
      };
    }

    revalidateTransactionPaths();
    return { success: true };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}

export async function deleteTransaction(id: string): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const transactionId = objectIdSchema.parse(id);

    await connectDB();
    const deleted = await Transaction.findOneAndDelete({ _id: transactionId, user: userId });

    if (!deleted) {
      return {
        success: false,
        error: "This transaction no longer exists — it may have already been deleted",
      };
    }

    revalidateTransactionPaths();
    return { success: true };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}
