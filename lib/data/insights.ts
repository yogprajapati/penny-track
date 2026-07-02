import mongoose from "mongoose";

import connectDB from "@/lib/db/connect";
import Transaction from "@/lib/db/models/Transaction";
import { requireUserId } from "@/lib/auth/current-user";
import { percentChange } from "@/lib/money";

export type Insight = {
  direction: "up" | "down";
  text: string;
};

type CategorySpend = { name: string; total: string };

type CategoryAggRow = {
  _id: mongoose.Types.ObjectId;
  total: mongoose.Types.Decimal128;
  category: { name: string } | null;
};

async function categorySpendByMonth(
  userId: mongoose.Types.ObjectId,
  start: Date,
  end: Date
): Promise<Map<string, CategorySpend>> {
  const rows = await Transaction.aggregate<CategoryAggRow>([
    { $match: { user: userId, type: "expense", date: { $gte: start, $lt: end } } },
    { $group: { _id: "$category", total: { $sum: "$amount" } } },
    {
      $lookup: { from: "categories", localField: "_id", foreignField: "_id", as: "category" },
    },
    { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
  ]);

  const map = new Map<string, CategorySpend>();
  for (const row of rows) {
    if (!row.category) continue;
    map.set(row._id.toString(), { name: row.category.name, total: row.total.toString() });
  }
  return map;
}

// Below this threshold, month-to-month noise isn't worth surfacing as an insight.
const NOTABLE_CHANGE_THRESHOLD_PCT = 20;
const MAX_INSIGHTS = 4;

/**
 * Rule-based (not AI) observations comparing this month's spending to last
 * month's, per category and overall. Only surfaces changes large enough to
 * be meaningful, largest first.
 */
export async function getSpendingInsights(): Promise<Insight[]> {
  const userId = await requireUserId();
  await connectDB();

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const now = new Date();
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const thisMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const [thisMonth, lastMonth] = await Promise.all([
    categorySpendByMonth(userObjectId, thisMonthStart, thisMonthEnd),
    categorySpendByMonth(userObjectId, lastMonthStart, thisMonthStart),
  ]);

  const candidates: { insight: Insight; magnitude: number }[] = [];

  for (const [categoryId, current] of thisMonth) {
    const prior = lastMonth.get(categoryId);
    if (!prior || Number(prior.total) <= 0) continue;

    const change = percentChange(current.total, prior.total);
    if (change === null || Math.abs(change) < NOTABLE_CHANGE_THRESHOLD_PCT) continue;

    candidates.push({
      magnitude: Math.abs(change),
      insight: {
        direction: change > 0 ? "up" : "down",
        text: `You spent ${Math.abs(change)}% ${change > 0 ? "more" : "less"} on ${current.name} this month than last month.`,
      },
    });
  }

  // Categories that existed last month but not at all this month.
  for (const [categoryId, prior] of lastMonth) {
    if (thisMonth.has(categoryId) || Number(prior.total) <= 0) continue;
    candidates.push({
      magnitude: Number(prior.total),
      insight: {
        direction: "down",
        text: `You haven't spent anything on ${prior.name} this month.`,
      },
    });
  }

  return candidates
    .sort((a, b) => b.magnitude - a.magnitude)
    .slice(0, MAX_INSIGHTS)
    .map((c) => c.insight);
}
