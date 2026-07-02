"use client";

import { PiggyBank, Pencil, Trash2 } from "lucide-react";

import { getCategoryIcon } from "@/lib/category-icons";
import type { BudgetWithProgress } from "@/lib/data/budgets";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BudgetProgressBar } from "@/components/budgets/budget-progress-bar";

export function BudgetCard({
  budget,
  onEdit,
  onDelete,
}: {
  budget: BudgetWithProgress;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const isOverall = !budget.categoryId;
  // `Icon` is looked up from a static registry (or a fixed fallback for the
  // overall budget) — stable identity, safe despite the "dynamic component" shape.
  const Icon = isOverall ? PiggyBank : getCategoryIcon(budget.categoryIcon);

  return (
    <Card className="min-w-0">
      <CardContent className="flex min-w-0 flex-col gap-4">
        <div className="flex min-w-0 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-full text-white"
              style={{ backgroundColor: isOverall ? "#171717" : (budget.categoryColor ?? "#71717a") }}
            >
              {/* eslint-disable-next-line react-hooks/static-components -- see note above */}
              <Icon className="size-4" />
            </span>
            <span className="truncate font-medium">{isOverall ? "Overall" : budget.categoryName}</span>
          </div>

          <div className="flex shrink-0 gap-1">
            <Button variant="ghost" size="icon" className="size-8" onClick={onEdit} aria-label="Edit budget">
              <Pencil className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="text-destructive hover:text-destructive size-8"
              onClick={onDelete}
              aria-label="Delete budget"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>

        <BudgetProgressBar
          spent={budget.spent}
          amount={budget.amount}
          percentage={budget.percentage}
          status={budget.status}
        />
      </CardContent>
    </Card>
  );
}
