"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { deleteRecurring } from "@/lib/actions/recurring";
import type { SerializedRecurring } from "@/lib/data/recurring";
import type { SerializedCategory } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { RecurringItem } from "@/components/recurring/recurring-item";
import { RecurringFormDialog } from "@/components/recurring/recurring-form-dialog";

export function RecurringManager({
  recurring,
  categories,
}: {
  recurring: SerializedRecurring[];
  categories: SerializedCategory[];
}) {
  const [formState, setFormState] = React.useState<{
    open: boolean;
    recurring?: SerializedRecurring;
  }>({ open: false });
  const [pendingDelete, setPendingDelete] = React.useState<SerializedRecurring | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);

  async function handleDelete() {
    if (!pendingDelete) return;
    setIsDeleting(true);

    const result = await deleteRecurring(pendingDelete.id);

    setIsDeleting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success("Recurring transaction deleted");
    setPendingDelete(null);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button onClick={() => setFormState({ open: true })}>
          <Plus />
          Add recurring transaction
        </Button>
      </div>

      {recurring.length === 0 ? (
        <p className="text-muted-foreground rounded-lg border border-dashed p-12 text-center text-sm">
          No recurring transactions yet. Set one up for bills, subscriptions, or your salary.
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {recurring.map((rule) => (
            <RecurringItem
              key={rule.id}
              recurring={rule}
              onEdit={() => setFormState({ open: true, recurring: rule })}
              onDelete={() => setPendingDelete(rule)}
            />
          ))}
        </div>
      )}

      <RecurringFormDialog
        open={formState.open}
        onOpenChange={(open) => setFormState((s) => ({ ...s, open }))}
        categories={categories}
        recurring={formState.recurring}
      />

      <ConfirmDialog
        open={!!pendingDelete}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title="Delete recurring transaction?"
        description="This stops future transactions from being generated. Past ones stay in your history."
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
