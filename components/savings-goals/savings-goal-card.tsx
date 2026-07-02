"use client";

import { ArrowDownToLine, ArrowUpFromLine, PartyPopper, Pencil, Target, Trash2 } from "lucide-react";

import { formatCurrency } from "@/lib/money";
import { formatDate } from "@/lib/format-date";
import type { SavingsGoalWithProgress } from "@/lib/data/savings-goals";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SavingsGoalProgressBar } from "@/components/savings-goals/savings-goal-progress-bar";

const STATUS_BADGE: Record<
  SavingsGoalWithProgress["status"],
  { label: string; variant: "outline" | "success" | "destructive" }
> = {
  "on-track": { label: "On track", variant: "outline" },
  completed: { label: "Completed", variant: "success" },
  overdue: { label: "Overdue", variant: "destructive" },
};

function suggestionText(goal: SavingsGoalWithProgress): string {
  if (goal.status === "completed") {
    return "Goal reached!";
  }
  const amount = formatCurrency(goal.suggestedMonthly, goal.currency);
  return goal.status === "overdue"
    ? `You're behind — add ${amount} to catch up`
    : `Save ${amount}/month to stay on track`;
}

export function SavingsGoalCard({
  goal,
  onEdit,
  onDelete,
  onContribute,
  onWithdraw,
}: {
  goal: SavingsGoalWithProgress;
  onEdit: () => void;
  onDelete: () => void;
  onContribute: () => void;
  onWithdraw: () => void;
}) {
  const badge = STATUS_BADGE[goal.status];

  return (
    <Card className="min-w-0">
      <CardContent className="flex min-w-0 flex-col gap-4">
        <div className="flex min-w-0 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="bg-primary text-primary-foreground flex size-9 shrink-0 items-center justify-center rounded-full">
              {goal.status === "completed" ? (
                <PartyPopper className="size-4" />
              ) : (
                <Target className="size-4" />
              )}
            </span>
            <div className="min-w-0">
              <span className="block truncate font-medium">{goal.name}</span>
              <span className="text-muted-foreground text-xs">Target: {formatDate(goal.targetDate)}</span>
            </div>
          </div>

          <div className="flex shrink-0 gap-1">
            <Button variant="ghost" size="icon" className="size-8" onClick={onEdit} aria-label="Edit goal">
              <Pencil className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="text-destructive hover:text-destructive size-8"
              onClick={onDelete}
              aria-label="Delete goal"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>

        <SavingsGoalProgressBar
          currentAmount={goal.currentAmount}
          targetAmount={goal.targetAmount}
          currency={goal.currency}
          percentage={goal.percentage}
          status={goal.status}
        />

        <div className="flex items-center justify-between gap-2">
          <Badge variant={badge.variant}>{badge.label}</Badge>
          <span className="text-muted-foreground text-xs">{suggestionText(goal)}</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" size="sm" onClick={onContribute}>
            <ArrowUpFromLine className="size-3.5" />
            Add funds
          </Button>
          <Button variant="outline" size="sm" onClick={onWithdraw}>
            <ArrowDownToLine className="size-3.5" />
            Withdraw
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
