import { z } from "zod";

import { transactionTypes } from "@/lib/validations/transaction";

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(50, "Name is too long"),
  type: z.enum(transactionTypes),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Pick a valid color"),
  icon: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, "Invalid icon")
    .optional(),
});

export type CategoryInput = z.infer<typeof categorySchema>;
