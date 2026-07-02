import mongoose from "mongoose";
import { eachDayOfInterval, eachMonthOfInterval, format, subDays } from "date-fns";

import connectDB from "@/lib/db/connect";
import Transaction from "@/lib/db/models/Transaction";
import { requireUserId } from "@/lib/auth/current-user";
import { subtractMoney, percentChange } from "@/lib/money";
import { getPeriodRange, type ReportPeriod } from "@/lib/report-period";
import { serializeTransaction, type LeanTransaction } from "@/lib/data/serializers";
import type { CategoryBreakdownSlice } from "@/lib/data/dashboard";
import type { SerializedTransaction } from "@/lib/types";

export type TrendPoint = { label: string; income: string; expense: string };

export type ReportData = {
  periodLabel: string;
  income: string;
  expense: string;
  net: string;
  previousIncome: string;
  previousExpense: string;
  incomeChangePct: number | null;
  expenseChangePct: number | null;
  trend: TrendPoint[];
  categoryBreakdown: CategoryBreakdownSlice[];
};

type TotalsRow = { _id: "income" | "expense"; total: mongoose.Types.Decimal128 };

async function aggregateTotals(userId: mongoose.Types.ObjectId, start: Date, end: Date) {
  const rows = await Transaction.aggregate<TotalsRow>([
    { $match: { user: userId, date: { $gte: start, $lt: end } } },
    { $group: { _id: "$type", total: { $sum: "$amount" } } },
  ]);
  return {
    income: rows.find((r) => r._id === "income")?.total?.toString() ?? "0",
    expense: rows.find((r) => r._id === "expense")?.total?.toString() ?? "0",
  };
}

type TrendRow = { _id: string; income: mongoose.Types.Decimal128; expense: mongoose.Types.Decimal128 };

async function aggregateTrend(
  userId: mongoose.Types.ObjectId,
  start: Date,
  end: Date,
  period: ReportPeriod
): Promise<TrendPoint[]> {
  const dateFormat = period === "month" ? "%Y-%m-%d" : "%Y-%m";

  const rows = await Transaction.aggregate<TrendRow>([
    { $match: { user: userId, date: { $gte: start, $lt: end } } },
    {
      $group: {
        _id: { $dateToString: { format: dateFormat, date: "$date" } },
        income: { $sum: { $cond: [{ $eq: ["$type", "income"] }, "$amount", 0] } },
        expense: { $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0] } },
      },
    },
  ]);

  const byKey = new Map(rows.map((r) => [r._id, r]));

  // Fill every day/month in the range with 0s so the line chart has no gaps,
  // even for periods with no activity yet.
  const buckets =
    period === "month"
      ? eachDayOfInterval({ start, end: subDays(end, 1) })
      : eachMonthOfInterval({ start, end: subDays(end, 1) });

  return buckets.map((date) => {
    const key = format(date, period === "month" ? "yyyy-MM-dd" : "yyyy-MM");
    const row = byKey.get(key);
    return {
      label: format(date, period === "month" ? "MMM d" : "MMM"),
      income: row?.income?.toString() ?? "0",
      expense: row?.expense?.toString() ?? "0",
    };
  });
}

type CategoryRow = {
  _id: mongoose.Types.ObjectId;
  total: mongoose.Types.Decimal128;
  category: { name: string; color: string } | null;
};

async function aggregateCategoryBreakdown(
  userId: mongoose.Types.ObjectId,
  start: Date,
  end: Date
): Promise<CategoryBreakdownSlice[]> {
  const rows = await Transaction.aggregate<CategoryRow>([
    { $match: { user: userId, type: "expense", date: { $gte: start, $lt: end } } },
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
  ]);

  return rows
    .filter((row) => row.category)
    .map((row) => ({
      categoryId: row._id.toString(),
      name: row.category!.name,
      color: row.category!.color,
      total: row.total.toString(),
    }));
}

export async function getReportData(period: ReportPeriod, referenceDate: Date): Promise<ReportData> {
  const userId = await requireUserId();
  await connectDB();

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const range = getPeriodRange(period, referenceDate);

  const [current, previous, trend, categoryBreakdown] = await Promise.all([
    aggregateTotals(userObjectId, range.start, range.end),
    aggregateTotals(userObjectId, range.previousStart, range.previousEnd),
    aggregateTrend(userObjectId, range.start, range.end, period),
    aggregateCategoryBreakdown(userObjectId, range.start, range.end),
  ]);

  return {
    periodLabel: range.label,
    income: current.income,
    expense: current.expense,
    net: subtractMoney(current.income, current.expense),
    previousIncome: previous.income,
    previousExpense: previous.expense,
    incomeChangePct: percentChange(current.income, previous.income),
    expenseChangePct: percentChange(current.expense, previous.expense),
    trend,
    categoryBreakdown,
  };
}

/** All of a user's transactions within a report period, for CSV export (no pagination). */
export async function getTransactionsForExport(
  period: ReportPeriod,
  referenceDate: Date
): Promise<SerializedTransaction[]> {
  const userId = await requireUserId();
  await connectDB();

  const range = getPeriodRange(period, referenceDate);

  const transactions = await Transaction.find({
    user: userId,
    date: { $gte: range.start, $lt: range.end },
  })
    .populate("category", "name color icon")
    .sort({ date: -1 })
    .lean();

  return (transactions as LeanTransaction[]).map(serializeTransaction);
}

export type MonthlyComparisonPoint = { label: string; income: string; expense: string };

/** Rolling window of the last `months` calendar months, ending with `referenceDate`'s month. */
export async function getMonthlyComparison(
  referenceDate: Date,
  months = 6
): Promise<MonthlyComparisonPoint[]> {
  const userId = await requireUserId();
  await connectDB();

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const start = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - (months - 1), 1);
  const end = new Date(referenceDate.getFullYear(), referenceDate.getMonth() + 1, 1);

  const rows = await Transaction.aggregate<TrendRow>([
    { $match: { user: userObjectId, date: { $gte: start, $lt: end } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m", date: "$date" } },
        income: { $sum: { $cond: [{ $eq: ["$type", "income"] }, "$amount", 0] } },
        expense: { $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0] } },
      },
    },
  ]);

  const byKey = new Map(rows.map((r) => [r._id, r]));

  return eachMonthOfInterval({ start, end: subDays(end, 1) }).map((date) => {
    const key = format(date, "yyyy-MM");
    const row = byKey.get(key);
    return {
      label: format(date, "MMM"),
      income: row?.income?.toString() ?? "0",
      expense: row?.expense?.toString() ?? "0",
    };
  });
}
