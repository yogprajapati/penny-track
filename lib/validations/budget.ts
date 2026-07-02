import { z } from "zod";

import { amountSchema, objectIdSchema } from "@/lib/validations/transaction";

export const budgetSchema = z.object({
  // Empty string / null means the "overall" budget (all categories).
  category: objectIdSchema.nullable(),
  amount: amountSchema,
});

export type BudgetInput = z.infer<typeof budgetSchema>;
