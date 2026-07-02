"use server";

import { revalidatePath } from "next/cache";

import connectDB from "@/lib/db/connect";
import Category from "@/lib/db/models/Category";
import Transaction from "@/lib/db/models/Transaction";
import { requireUserId } from "@/lib/auth/current-user";
import { categorySchema } from "@/lib/validations/category";
import { objectIdSchema } from "@/lib/validations/transaction";
import { toActionError, type ActionResult } from "@/lib/actions/errors";
import { isDuplicateKeyError } from "@/lib/db/errors";

function revalidateCategoryPaths() {
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/categories");
}

export async function createCategory(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const data = categorySchema.parse(input);

    await connectDB();

    try {
      await Category.create({ ...data, user: userId });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        return { success: false, error: "You already have a category with this name" };
      }
      throw error;
    }

    revalidateCategoryPaths();
    return { success: true };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}

export async function updateCategory(id: string, input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const categoryId = objectIdSchema.parse(id);
    const data = categorySchema.parse(input);

    await connectDB();

    try {
      const updated = await Category.findOneAndUpdate(
        { _id: categoryId, user: userId },
        data,
        { new: true }
      );

      if (!updated) {
        return { success: false, error: "This category no longer exists" };
      }
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        return { success: false, error: "You already have a category with this name" };
      }
      throw error;
    }

    revalidateCategoryPaths();
    return { success: true };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const categoryId = objectIdSchema.parse(id);

    await connectDB();

    const transactionCount = await Transaction.countDocuments({
      category: categoryId,
      user: userId,
    });

    if (transactionCount > 0) {
      return {
        success: false,
        error: `This category is used by ${transactionCount} transaction${transactionCount === 1 ? "" : "s"}. Reassign or delete them first.`,
      };
    }

    const deleted = await Category.findOneAndDelete({ _id: categoryId, user: userId });
    if (!deleted) {
      return { success: false, error: "This category no longer exists" };
    }

    revalidateCategoryPaths();
    return { success: true };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}

