import mongoose from "mongoose";

import connectDB from "@/lib/db/connect";
import Transaction from "@/lib/db/models/Transaction";
import { requireUserId } from "@/lib/auth/current-user";
import { serializeTransaction, type LeanTransaction } from "@/lib/data/serializers";
import { transactionFilterSchema } from "@/lib/validations/transaction";
import { escapeRegex } from "@/lib/utils";
import type { SerializedTransaction } from "@/lib/types";

export type TransactionListResult = {
  items: SerializedTransaction[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export async function getTransactions(
  rawFilters: Record<string, unknown>
): Promise<TransactionListResult> {
  const userId = await requireUserId();
  // Filters come from user-editable URL query params — fall back to
  // defaults instead of throwing on a malformed/crafted URL.
  const parsedFilters = transactionFilterSchema.safeParse(rawFilters);
  const filters = parsedFilters.success
    ? parsedFilters.data
    : transactionFilterSchema.parse({});
  await connectDB();

  const query: Record<string, unknown> = { user: userId };

  if (filters.type) {
    query.type = filters.type;
  }
  if (filters.category) {
    query.category = filters.category;
  }
  if (filters.paymentMethod) {
    query.paymentMethod = filters.paymentMethod;
  }
  if (filters.from || filters.to) {
    const dateFilter: Record<string, Date> = {};
    if (filters.from) dateFilter.$gte = filters.from;
    if (filters.to) dateFilter.$lte = filters.to;
    query.date = dateFilter;
  }
  if (filters.search) {
    query.description = { $regex: escapeRegex(filters.search), $options: "i" };
  }
  if (filters.minAmount !== undefined || filters.maxAmount !== undefined) {
    const amountFilter: Record<string, mongoose.Types.Decimal128> = {};
    if (filters.minAmount !== undefined) {
      amountFilter.$gte = mongoose.Types.Decimal128.fromString(String(filters.minAmount));
    }
    if (filters.maxAmount !== undefined) {
      amountFilter.$lte = mongoose.Types.Decimal128.fromString(String(filters.maxAmount));
    }
    query.amount = amountFilter;
  }

  const sort: Record<string, 1 | -1> = {
    [filters.sortBy]: filters.sortOrder === "asc" ? 1 : -1,
  };

  const [items, total] = await Promise.all([
    Transaction.find(query)
      .populate("category", "name color icon")
      .sort(sort)
      .skip((filters.page - 1) * filters.pageSize)
      .limit(filters.pageSize)
      .lean(),
    Transaction.countDocuments(query),
  ]);

  return {
    items: (items as LeanTransaction[]).map(serializeTransaction),
    total,
    page: filters.page,
    pageSize: filters.pageSize,
    totalPages: Math.max(1, Math.ceil(total / filters.pageSize)),
  };
}
