import { formatCurrency } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { BudgetStatus } from "@/lib/data/budgets";
import { Progress } from "@/components/ui/progress";

const STATUS_STYLES: Record<BudgetStatus, { bar: string; text: string }> = {
  safe: { bar: "bg-success", text: "text-success" },
  warning: { bar: "bg-amber-500", text: "text-amber-600 dark:text-amber-400" },
  over: { bar: "bg-destructive", text: "text-destructive" },
};

export function BudgetProgressBar({
  spent,
  amount,
  percentage,
  status,
}: {
  spent: string;
  amount: string;
  percentage: number;
  status: BudgetStatus;
}) {
  const styles = STATUS_STYLES[status];

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="min-w-0 wrap-break-word font-medium">
          {formatCurrency(spent)} <span className="text-muted-foreground">of {formatCurrency(amount)}</span>
        </span>
        <span className={cn("shrink-0 font-medium tabular-nums", styles.text)}>{percentage}%</span>
      </div>
      <Progress value={percentage} indicatorClassName={styles.bar} />
    </div>
  );
}
