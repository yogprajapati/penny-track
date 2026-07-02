"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { deleteSavingsGoal } from "@/lib/actions/savings-goals";
import type { SavingsGoalWithProgress } from "@/lib/data/savings-goals";
import type { SerializedCategory } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { SavingsGoalCard } from "@/components/savings-goals/savings-goal-card";
import { SavingsGoalFormDialog } from "@/components/savings-goals/savings-goal-form-dialog";
import { ContributionDialog, type ContributionMode } from "@/components/savings-goals/contribution-dialog";

export function SavingsGoalManager({
  goals,
  categories,
}: {
  goals: SavingsGoalWithProgress[];
  categories: SerializedCategory[];
}) {
  const [formState, setFormState] = React.useState<{ open: boolean; goal?: SavingsGoalWithProgress }>({
    open: false,
  });
  const [contributionState, setContributionState] = React.useState<{
    open: boolean;
    mode: ContributionMode;
    goal?: SavingsGoalWithProgress;
  }>({ open: false, mode: "contribute" });
  const [pendingDelete, setPendingDelete] = React.useState<SavingsGoalWithProgress | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);

  async function handleDelete() {
    if (!pendingDelete) return;
    setIsDeleting(true);

    const result = await deleteSavingsGoal(pendingDelete.id);

    setIsDeleting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success("Goal deleted");
    setPendingDelete(null);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <Button onClick={() => setFormState({ open: true })}>
          <Plus />
          New goal
        </Button>
      </div>

      {goals.length === 0 ? (
        <p className="text-muted-foreground rounded-lg border border-dashed p-12 text-center text-sm">
          No savings goals yet. Create one to start tracking progress toward what you&apos;re saving for.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {goals.map((goal) => (
            <SavingsGoalCard
              key={goal.id}
              goal={goal}
              onEdit={() => setFormState({ open: true, goal })}
              onDelete={() => setPendingDelete(goal)}
              onContribute={() => setContributionState({ open: true, mode: "contribute", goal })}
              onWithdraw={() => setContributionState({ open: true, mode: "withdraw", goal })}
            />
          ))}
        </div>
      )}

      <SavingsGoalFormDialog
        open={formState.open}
        onOpenChange={(open) => setFormState((s) => ({ ...s, open }))}
        goal={formState.goal}
      />

      <ContributionDialog
        open={contributionState.open}
        onOpenChange={(open) => setContributionState((s) => ({ ...s, open }))}
        mode={contributionState.mode}
        goal={contributionState.goal}
        categories={categories}
      />

      <ConfirmDialog
        open={!!pendingDelete}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title="Delete goal?"
        description="This goal will be deleted. Any transactions you've already added or withdrawn will be kept in your history, just unlinked from this goal."
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
