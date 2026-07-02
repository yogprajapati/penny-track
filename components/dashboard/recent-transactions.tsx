import Link from "next/link";

import { formatCurrency } from "@/lib/money";
import { formatDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";
import type { SerializedTransaction } from "@/lib/types";
import { CategoryBadge } from "@/components/transactions/category-badge";

export function RecentTransactions({
  transactions,
}: {
  transactions: SerializedTransaction[];
}) {
  if (transactions.length === 0) {
    return (
      <div className="text-muted-foreground flex h-56 flex-col items-center justify-center gap-2 text-center text-sm">
        <p>No transactions yet.</p>
        <p>Add your first one to see it here.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col divide-y">
      {transactions.map((t) => (
        <div key={t.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-sm font-medium">
              {t.description || <CategoryBadge category={t.category} />}
            </span>
            <span className="text-muted-foreground text-xs">{formatDate(t.date)}</span>
          </div>
          <span
            className={cn(
              "shrink-0 text-sm font-medium tabular-nums",
              t.type === "income" ? "text-success" : "text-destructive"
            )}
          >
            {t.type === "income" ? "+" : "-"}
            {formatCurrency(t.amount, t.currency)}
          </span>
        </div>
      ))}

      <div className="pt-3 text-center">
        <Link href="/transactions" className="text-primary text-sm font-medium hover:underline">
          View all transactions
        </Link>
      </div>
    </div>
  );
}
