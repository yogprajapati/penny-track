import type { Metadata } from "next";

import { getBudgetsWithProgress } from "@/lib/data/budgets";
import { getCategories } from "@/lib/data/categories";
import { BudgetManager } from "@/components/budgets/budget-manager";

export const metadata: Metadata = {
  title: "Budgets — PennyTrack",
};

export default async function BudgetsPage() {
  const [budgets, expenseCategories] = await Promise.all([
    getBudgetsWithProgress(),
    getCategories("expense"),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Budgets</h1>
        <p className="text-muted-foreground">
          Set monthly spending limits and track your progress.
        </p>
      </div>

      <BudgetManager budgets={budgets} expenseCategories={expenseCategories} />
    </div>
  );
}
