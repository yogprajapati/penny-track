import { z } from "zod";

import { CURRENCIES } from "@/lib/currencies";

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid id");

// Accepts plain decimal strings only (e.g. "12.50") — keeps amounts exact
// end-to-end since we never round-trip through a float.
export const amountSchema = z
  .string()
  .trim()
  .regex(/^\d{1,10}(\.\d{1,2})?$/, "Enter a valid amount (up to 2 decimal places)")
  .refine((v) => Number(v) > 0, "Amount must be greater than 0")
  .refine((v) => Number(v) <= 999_999_999.99, "Amount is too large");

export const paymentMethods = [
  "upi",
  "cash",
  "credit_card",
  "debit_card",
  "bank_transfer",
  "other",
] as const;

export const transactionTypes = ["income", "expense"] as const;

export const transactionSchema = z.object({
  type: z.enum(transactionTypes),
  amount: amountSchema,
  currency: z.enum(CURRENCIES).default("INR"),
  category: objectIdSchema,
  description: z.string().trim().max(200, "Description is too long").optional().default(""),
  date: z.date({ error: "Enter a valid date" }),
  notes: z.string().trim().max(1000, "Notes are too long").optional().default(""),
  paymentMethod: z.enum(paymentMethods).default("upi"),
  receiptUrl: z.url("Invalid receipt URL").nullable().optional(),
});

// `.default()` fields make the schema's input (pre-parse, used for form
// state) narrower than its output (post-parse, used after submit).
export type TransactionFormValues = z.input<typeof transactionSchema>;
export type TransactionOutput = z.output<typeof transactionSchema>;

export const transactionFilterSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  type: z.enum(transactionTypes).optional(),
  category: objectIdSchema.optional(),
  paymentMethod: z.enum(paymentMethods).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  minAmount: z.coerce.number().min(0).optional(),
  maxAmount: z.coerce.number().min(0).optional(),
  search: z.string().trim().max(200).optional(),
  sortBy: z.enum(["date", "amount"]).default("date"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type TransactionFilterInput = z.infer<typeof transactionFilterSchema>;
