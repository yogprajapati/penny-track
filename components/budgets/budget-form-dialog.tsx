"use client";

import type { BudgetWithProgress } from "@/lib/data/budgets";
import type { SerializedCategory } from "@/lib/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { BudgetForm } from "@/components/budgets/budget-form";

type BudgetFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  budget?: BudgetWithProgress;
  expenseCategories: SerializedCategory[];
  usedCategoryIds: (string | null)[];
};

export function BudgetFormDialog({
  open,
  onOpenChange,
  budget,
  expenseCategories,
  usedCategoryIds,
}: BudgetFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{budget ? "Edit budget" : "New budget"}</DialogTitle>
        </DialogHeader>
        <BudgetForm
          budget={budget}
          expenseCategories={expenseCategories}
          usedCategoryIds={usedCategoryIds}
          onSuccess={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
