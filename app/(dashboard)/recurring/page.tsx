import type { Metadata } from "next";

import { getRecurringTransactions } from "@/lib/data/recurring";
import { getCategories } from "@/lib/data/categories";
import { RecurringManager } from "@/components/recurring/recurring-manager";

export const metadata: Metadata = {
  title: "Recurring — PennyTrack",
};

export default async function RecurringPage() {
  const [recurring, categories] = await Promise.all([
    getRecurringTransactions(),
    getCategories(),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Recurring transactions</h1>
        <p className="text-muted-foreground">
          Automate bills, subscriptions, and income that repeat on a schedule.
        </p>
      </div>

      <RecurringManager recurring={recurring} categories={categories} />
    </div>
  );
}
