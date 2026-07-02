"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import type { TransactionListResult } from "@/lib/data/transactions";
import type { SerializedCategory, SerializedTransaction } from "@/lib/types";
import { deleteTransaction } from "@/lib/actions/transactions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { TransactionFilters } from "@/components/transactions/transaction-filters";
import { TransactionsTable } from "@/components/transactions/transactions-table";
import { PaginationControls } from "@/components/transactions/pagination-controls";
import { TransactionFormDialog } from "@/components/transactions/transaction-form-dialog";

export function TransactionsView({
  result,
  categories,
}: {
  result: TransactionListResult;
  categories: SerializedCategory[];
}) {
  const [formState, setFormState] = React.useState<{
    open: boolean;
    transaction?: SerializedTransaction;
  }>({ open: false });
  const [pendingDelete, setPendingDelete] = React.useState<SerializedTransaction | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);

  async function handleDelete() {
    if (!pendingDelete) return;
    setIsDeleting(true);

    const result = await deleteTransaction(pendingDelete.id);

    setIsDeleting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success("Transaction deleted");
    setPendingDelete(null);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <TransactionFilters categories={categories} />
        <Button onClick={() => setFormState({ open: true })} className="shrink-0">
          <Plus />
          Add transaction
        </Button>
      </div>

      <TransactionsTable
        data={result.items}
        onEdit={(transaction) => setFormState({ open: true, transaction })}
        onDelete={setPendingDelete}
      />

      {result.total > 0 && (
        <PaginationControls
          page={result.page}
          totalPages={result.totalPages}
          total={result.total}
        />
      )}

      <TransactionFormDialog
        open={formState.open}
        onOpenChange={(open) => setFormState((s) => ({ ...s, open }))}
        categories={categories}
        transaction={formState.transaction}
      />

      <ConfirmDialog
        open={!!pendingDelete}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title="Delete transaction?"
        description="This will permanently delete this transaction. This can't be undone."
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
