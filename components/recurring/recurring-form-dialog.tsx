"use client";

import type { SerializedCategory } from "@/lib/types";
import type { SerializedRecurring } from "@/lib/data/recurring";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RecurringForm } from "@/components/recurring/recurring-form";

type RecurringFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: SerializedCategory[];
  recurring?: SerializedRecurring;
};

export function RecurringFormDialog({
  open,
  onOpenChange,
  categories,
  recurring,
}: RecurringFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {recurring ? "Edit recurring transaction" : "New recurring transaction"}
          </DialogTitle>
        </DialogHeader>
        <RecurringForm
          recurring={recurring}
          categories={categories}
          onSuccess={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
