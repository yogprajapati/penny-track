import type { Metadata } from "next";

import { getSavingsGoalsWithProgress } from "@/lib/data/savings-goals";
import { getCategories } from "@/lib/data/categories";
import { SavingsGoalManager } from "@/components/savings-goals/savings-goal-manager";

export const metadata: Metadata = {
  title: "Savings Goals — PennyTrack",
};

export default async function SavingsGoalsPage() {
  const [goals, categories] = await Promise.all([
    getSavingsGoalsWithProgress(),
    getCategories(),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Savings Goals</h1>
        <p className="text-muted-foreground">
          Set targets, track progress, and see what to save each month to get there.
        </p>
      </div>

      <SavingsGoalManager goals={goals} categories={categories} />
    </div>
  );
}
