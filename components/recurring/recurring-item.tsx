"use client";

import * as React from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { formatCurrency } from "@/lib/money";
import { formatDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";
import { toggleRecurringActive } from "@/lib/actions/recurring";
import type { SerializedRecurring } from "@/lib/data/recurring";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { CategoryBadge } from "@/components/transactions/category-badge";

const FREQUENCY_LABELS: Record<SerializedRecurring["frequency"], string> = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  yearly: "Yearly",
};

export function RecurringItem({
  recurring,
  onEdit,
  onDelete,
}: {
  recurring: SerializedRecurring;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [isToggling, setIsToggling] = React.useState(false);

  async function handleToggle(checked: boolean) {
    setIsToggling(true);
    const result = await toggleRecurringActive(recurring.id, checked);
    setIsToggling(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success(checked ? "Resumed" : "Paused");
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className="font-medium">{recurring.description || recurring.category?.name}</span>
          <Badge variant="secondary">{FREQUENCY_LABELS[recurring.frequency]}</Badge>
          {recurring.isEnded && <Badge variant="outline">Ended</Badge>}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <CategoryBadge category={recurring.category} />
          <span
            className={cn(
              "font-medium tabular-nums",
              recurring.type === "income" ? "text-success" : "text-destructive"
            )}
          >
            {recurring.type === "income" ? "+" : "-"}
            {formatCurrency(recurring.amount, recurring.currency)}
          </span>
        </div>
        <p className="text-muted-foreground text-xs">
          Starts {formatDate(recurring.startDate)}
          {recurring.endDate ? ` · Ends ${formatDate(recurring.endDate)}` : " · No end date"}
        </p>
      </div>

      <div className="flex items-center gap-2 self-end sm:self-auto">
        <Switch
          checked={recurring.isActive}
          onCheckedChange={handleToggle}
          disabled={isToggling}
          aria-label={recurring.isActive ? "Pause" : "Resume"}
        />
        <Button variant="ghost" size="icon" className="size-8" onClick={onEdit} aria-label="Edit recurring transaction">
          <Pencil className="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="text-destructive hover:text-destructive size-8"
          onClick={onDelete}
          aria-label="Delete recurring transaction"
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}
