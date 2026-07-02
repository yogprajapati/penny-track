"use client";

import type { SavingsGoalWithProgress } from "@/lib/data/savings-goals";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SavingsGoalForm } from "@/components/savings-goals/savings-goal-form";

type SavingsGoalFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goal?: SavingsGoalWithProgress;
};

export function SavingsGoalFormDialog({ open, onOpenChange, goal }: SavingsGoalFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{goal ? "Edit goal" : "New savings goal"}</DialogTitle>
        </DialogHeader>
        <SavingsGoalForm goal={goal} onSuccess={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
