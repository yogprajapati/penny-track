import mongoose from "mongoose";

import connectDB from "@/lib/db/connect";
import Transaction from "@/lib/db/models/Transaction";
import { requireUserId } from "@/lib/auth/current-user";
import { serializeTransaction, type LeanTransaction } from "@/lib/data/serializers";
import { subtractMoney } from "@/lib/money";
import type { SerializedTransaction } from "@/lib/types";

type TypeTotal = { _id: "income" | "expense"; total: mongoose.Types.Decimal128 };

type CategoryBreakdownRow = {
  _id: mongoose.Types.ObjectId;
  total: mongoose.Types.Decimal128;
  category: { name: string; color: string } | null;
};

export type CategoryBreakdownSlice = {
  categoryId: string;
  name: string;
  color: string;
  total: string;
};

export type DashboardSummary = {
  totalBalance: string;
  totalIncome: string;
  totalExpense: string;
  monthIncome: string;
  monthExpense: string;
  monthBalance: string;
  categoryBreakdown: CategoryBreakdownSlice[];
  recentTransactions: SerializedTransaction[];
};

function totalFor(totals: TypeTotal[], type: "income" | "expense"): string {
  return totals.find((t) => t._id === type)?.total?.toString() ?? "0";
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const userId = await requireUserId();
  await connectDB();

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const [allTimeTotals, monthTotals, categoryBreakdown, recentTransactions] =
    await Promise.all([
      Transaction.aggregate<TypeTotal>([
        { $match: { user: userObjectId } },
        { $group: { _id: "$type", total: { $sum: "$amount" } } },
      ]),
      Transaction.aggregate<TypeTotal>([
        {
          $match: {
            user: userObjectId,
            date: { $gte: startOfMonth, $lt: startOfNextMonth },
          },
        },
        { $group: { _id: "$type", total: { $sum: "$amount" } } },
      ]),
      Transaction.aggregate<CategoryBreakdownRow>([
        {
          $match: {
            user: userObjectId,
            type: "expense",
            date: { $gte: startOfMonth, $lt: startOfNextMonth },
          },
        },
        { $group: { _id: "$category", total: { $sum: "$amount" } } },
        { $sort: { total: -1 } },
        {
          $lookup: {
            from: "categories",
            localField: "_id",
            foreignField: "_id",
            as: "category",
          },
        },
        { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
        { $project: { total: 1, "category.name": 1, "category.color": 1 } },
      ]),
      Transaction.find({ user: userObjectId })
        .sort({ date: -1 })
        .limit(6)
        .populate("category", "name color icon")
        .lean(),
    ]);

  const totalIncome = totalFor(allTimeTotals, "income");
  const totalExpense = totalFor(allTimeTotals, "expense");
  const monthIncome = totalFor(monthTotals, "income");
  const monthExpense = totalFor(monthTotals, "expense");

  return {
    totalBalance: subtractMoney(totalIncome, totalExpense),
    totalIncome,
    totalExpense,
    monthIncome,
    monthExpense,
    monthBalance: subtractMoney(monthIncome, monthExpense),
    categoryBreakdown: categoryBreakdown
      .filter((row) => row.category)
      .map((row) => ({
        categoryId: row._id.toString(),
        name: row.category!.name,
        color: row.category!.color,
        total: row.total.toString(),
      })),
    recentTransactions: (recentTransactions as LeanTransaction[]).map(serializeTransaction),
  };
}
