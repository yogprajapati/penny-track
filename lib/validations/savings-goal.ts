import { startOfDay } from "date-fns";
import { z } from "zod";

import { CURRENCIES } from "@/lib/currencies";
import { amountSchema, objectIdSchema } from "@/lib/validations/transaction";

export const savingsGoalSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(100, "Name is too long"),
    targetAmount: amountSchema,
    targetDate: z.date({ error: "Enter a valid target date" }),
    // Only used at creation — updateSavingsGoal ignores this field, since
    // currency is immutable after creation (see SavingsGoal.ts).
    currency: z.enum(CURRENCIES).default("INR"),
  })
  .refine((data) => data.targetDate >= startOfDay(new Date()), {
    message: "Target date must be today or in the future",
    path: ["targetDate"],
  });

export type SavingsGoalFormValues = z.input<typeof savingsGoalSchema>;
export type SavingsGoalOutput = z.output<typeof savingsGoalSchema>;

// Shared by both "add funds" and "withdraw funds" — same shape either way.
export const goalContributionSchema = z.object({
  amount: amountSchema,
  category: objectIdSchema,
});

export type GoalContributionInput = z.infer<typeof goalContributionSchema>;
