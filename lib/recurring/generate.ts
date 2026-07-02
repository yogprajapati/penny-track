import { addDays, addMonths, addWeeks, addYears, startOfDay } from "date-fns";

import connectDB from "@/lib/db/connect";
import RecurringTransaction from "@/lib/db/models/RecurringTransaction";
import Transaction from "@/lib/db/models/Transaction";

// Bounds how many missed occurrences a single rule backfills in one pass,
// so a new rule with an old startDate, a long-paused rule being
// reactivated, or an extended cron outage can't generate thousands of
// transactions in a single run. Remaining occurrences catch up on the
// next run.
const MAX_CATCH_UP_OCCURRENCES = 60;

function nextOccurrence(date: Date, frequency: "daily" | "weekly" | "monthly" | "yearly"): Date {
  switch (frequency) {
    case "daily":
      return addDays(date, 1);
    case "weekly":
      return addWeeks(date, 1);
    case "monthly":
      return addMonths(date, 1);
    case "yearly":
      return addYears(date, 1);
  }
}

/**
 * Generates any Transaction documents that are due across *all* users'
 * active recurring rules, up through today. Invoked once daily by the
 * `/api/cron/generate-recurring` route. Vercel Cron doesn't guarantee
 * exactly-once delivery, so overlapping/retried runs are still possible —
 * each rule's `lastGeneratedDate` is advanced via an atomic
 * compare-and-swap *before* inserting its transactions, so only the run
 * that wins the swap proceeds to insert, and a concurrent/retried run
 * can't double-generate the same occurrences.
 */
export async function generateDueTransactions(): Promise<void> {
  await connectDB();

  const today = startOfDay(new Date());

  const rules = await RecurringTransaction.find({
    isActive: true,
    startDate: { $lte: today },
  });

  for (const rule of rules) {
    let cursor = rule.lastGeneratedDate
      ? nextOccurrence(rule.lastGeneratedDate, rule.frequency)
      : rule.startDate;

    const occurrences: Date[] = [];
    let guard = 0;

    while (
      cursor <= today &&
      (!rule.endDate || cursor <= rule.endDate) &&
      guard < MAX_CATCH_UP_OCCURRENCES
    ) {
      occurrences.push(new Date(cursor));
      cursor = nextOccurrence(cursor, rule.frequency);
      guard++;
    }

    if (occurrences.length === 0) {
      continue;
    }

    const claimed = await RecurringTransaction.findOneAndUpdate(
      { _id: rule._id, lastGeneratedDate: rule.lastGeneratedDate ?? null },
      { lastGeneratedDate: occurrences[occurrences.length - 1] }
    );

    // Another concurrent call already claimed (and is generating/generated)
    // this batch of occurrences — skip to avoid duplicating them.
    if (!claimed) {
      continue;
    }

    await Transaction.insertMany(
      occurrences.map((date) => ({
        user: rule.user,
        category: rule.category,
        type: rule.type,
        amount: rule.amount,
        currency: rule.currency,
        description: rule.description,
        paymentMethod: rule.paymentMethod,
        date,
      }))
    );
  }
}
