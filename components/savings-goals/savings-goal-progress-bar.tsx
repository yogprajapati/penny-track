import { formatCurrency } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { SavingsGoalStatus } from "@/lib/data/savings-goals";
import { Progress } from "@/components/ui/progress";

const STATUS_STYLES: Record<SavingsGoalStatus, { bar: string; text: string }> = {
  "on-track": { bar: "bg-primary", text: "text-foreground" },
  completed: { bar: "bg-success", text: "text-success" },
  overdue: { bar: "bg-destructive", text: "text-destructive" },
};

export function SavingsGoalProgressBar({
  currentAmount,
  targetAmount,
  currency,
  percentage,
  status,
}: {
  currentAmount: string;
  targetAmount: string;
  currency: string;
  percentage: number;
  status: SavingsGoalStatus;
}) {
  const styles = STATUS_STYLES[status];

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="min-w-0 wrap-break-word font-medium">
          {formatCurrency(currentAmount, currency)}{" "}
          <span className="text-muted-foreground">of {formatCurrency(targetAmount, currency)}</span>
        </span>
        <span className={cn("shrink-0 font-medium tabular-nums", styles.text)}>{percentage}%</span>
      </div>
      <Progress value={percentage} indicatorClassName={styles.bar} />
    </div>
  );
}
