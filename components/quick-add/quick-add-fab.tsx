"use client";

import * as React from "react";
import { Plus } from "lucide-react";

import type { SerializedCategory } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { TransactionFormDialog } from "@/components/transactions/transaction-form-dialog";

export function QuickAddFab({ categories }: { categories: SerializedCategory[] }) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <Button
        size="icon"
        onClick={() => setOpen(true)}
        className="fixed right-4 bottom-4 z-40 size-14 rounded-full shadow-lg sm:right-6 sm:bottom-6"
        aria-label="Quick add transaction"
      >
        <Plus className="size-6" />
      </Button>

      <TransactionFormDialog
        open={open}
        onOpenChange={setOpen}
        categories={categories}
        defaultType="expense"
      />
    </>
  );
}
