"use client";

import type { SerializedCategory, SerializedTransaction } from "@/lib/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TransactionForm } from "@/components/transactions/transaction-form";

type TransactionFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: SerializedCategory[];
  transaction?: SerializedTransaction;
  defaultType?: "income" | "expense";
};

export function TransactionFormDialog({
  open,
  onOpenChange,
  categories,
  transaction,
  defaultType,
}: TransactionFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{transaction ? "Edit transaction" : "Add transaction"}</DialogTitle>
        </DialogHeader>
        <TransactionForm
          transaction={transaction}
          categories={categories}
          defaultType={defaultType}
          onSuccess={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
