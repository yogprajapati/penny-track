import { z } from "zod";

import { CURRENCIES } from "@/lib/currencies";
import {
  amountSchema,
  objectIdSchema,
  paymentMethods,
  transactionTypes,
} from "@/lib/validations/transaction";

export const recurringFrequencies = ["daily", "weekly", "monthly", "yearly"] as const;

export const recurringSchema = z
  .object({
    type: z.enum(transactionTypes),
    amount: amountSchema,
    currency: z.enum(CURRENCIES).default("INR"),
    category: objectIdSchema,
    description: z.string().trim().max(200, "Description is too long").optional().default(""),
    paymentMethod: z.enum(paymentMethods).default("upi"),
    frequency: z.enum(recurringFrequencies),
    startDate: z.date({ error: "Enter a valid start date" }),
    endDate: z.date().nullable().optional(),
    isActive: z.boolean().default(true),
  })
  .refine((data) => !data.endDate || data.endDate >= data.startDate, {
    message: "End date must be on or after the start date",
    path: ["endDate"],
  });

export type RecurringFormValues = z.input<typeof recurringSchema>;
export type RecurringOutput = z.output<typeof recurringSchema>;
