import { AlertTriangle } from "lucide-react";

import type { BudgetWithProgress } from "@/lib/data/budgets";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function BudgetAlertBanner({ budgets }: { budgets: BudgetWithProgress[] }) {
  const over = budgets.filter((b) => b.status === "over");
  const warning = budgets.filter((b) => b.status === "warning");

  if (over.length === 0 && warning.length === 0) {
    return null;
  }

  const label = (b: BudgetWithProgress) => (b.categoryId ? b.categoryName : "Overall");

  return (
    <Alert variant={over.length > 0 ? "destructive" : "default"}>
      <AlertTriangle />
      <AlertTitle>
        {over.length > 0
          ? `You're over budget in ${over.length} ${over.length === 1 ? "category" : "categories"}`
          : `${warning.length} ${warning.length === 1 ? "budget is" : "budgets are"} close to the limit`}
      </AlertTitle>
      <AlertDescription>
        {[...over, ...warning].map(label).join(", ")}
      </AlertDescription>
    </Alert>
  );
}
