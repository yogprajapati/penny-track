"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { deleteBudget } from "@/lib/actions/budgets";
import type { BudgetWithProgress } from "@/lib/data/budgets";
import type { SerializedCategory } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { BudgetAlertBanner } from "@/components/budgets/budget-alert-banner";
import { BudgetCard } from "@/components/budgets/budget-card";
import { BudgetFormDialog } from "@/components/budgets/budget-form-dialog";

export function BudgetManager({
  budgets,
  expenseCategories,
}: {
  budgets: BudgetWithProgress[];
  expenseCategories: SerializedCategory[];
}) {
  const [formState, setFormState] = React.useState<{ open: boolean; budget?: BudgetWithProgress }>({
    open: false,
  });
  const [pendingDelete, setPendingDelete] = React.useState<BudgetWithProgress | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const usedCategoryIds = budgets.map((b) => b.categoryId);

  async function handleDelete() {
    if (!pendingDelete) return;
    setIsDeleting(true);

    const result = await deleteBudget(pendingDelete.id);

    setIsDeleting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success("Budget deleted");
    setPendingDelete(null);
  }

  return (
    <div className="flex flex-col gap-6">
      <BudgetAlertBanner budgets={budgets} />

      <div className="flex justify-end">
        <Button onClick={() => setFormState({ open: true })}>
          <Plus />
          Add budget
        </Button>
      </div>

      {budgets.length === 0 ? (
        <p className="text-muted-foreground rounded-lg border border-dashed p-12 text-center text-sm">
          No budgets yet. Create one to start tracking your spending limits.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {budgets.map((budget) => (
            <BudgetCard
              key={budget.id}
              budget={budget}
              onEdit={() => setFormState({ open: true, budget })}
              onDelete={() => setPendingDelete(budget)}
            />
          ))}
        </div>
      )}

      <BudgetFormDialog
        open={formState.open}
        onOpenChange={(open) => setFormState((s) => ({ ...s, open }))}
        budget={formState.budget}
        expenseCategories={expenseCategories}
        usedCategoryIds={usedCategoryIds}
      />

      <ConfirmDialog
        open={!!pendingDelete}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title="Delete budget?"
        description="This will permanently delete this budget. This can't be undone."
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
