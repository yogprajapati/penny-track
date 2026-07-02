import type { Metadata } from "next";

import { getCategories } from "@/lib/data/categories";
import { getTransactions } from "@/lib/data/transactions";
import { TransactionsView } from "@/components/transactions/transactions-view";

export const metadata: Metadata = {
  title: "Transactions — PennyTrack",
};

type SearchParams = Record<string, string | string[] | undefined>;

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const rawFilters = Object.fromEntries(
    Object.entries(params).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : value,
    ])
  );

  const [result, categories] = await Promise.all([
    getTransactions(rawFilters),
    getCategories(),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Transactions</h1>
        <p className="text-muted-foreground">
          View, filter, and manage all your transactions.
        </p>
      </div>

      <TransactionsView result={result} categories={categories} />
    </div>
  );
}
