import connectDB from "@/lib/db/connect";
import RecurringTransaction from "@/lib/db/models/RecurringTransaction";
import { requireUserId } from "@/lib/auth/current-user";
import type { LeanCategory } from "@/lib/data/serializers";
import type { PaymentMethod, TransactionType } from "@/lib/types";
import type { Currency } from "@/lib/currencies";

export type RecurringFrequency = "daily" | "weekly" | "monthly" | "yearly";

export type SerializedRecurring = {
  id: string;
  type: TransactionType;
  amount: string;
  currency: Currency;
  description: string;
  paymentMethod: PaymentMethod;
  frequency: RecurringFrequency;
  startDate: string;
  endDate: string | null;
  isActive: boolean;
  isEnded: boolean;
  category: { id: string; name: string; color: string; icon: string | null } | null;
};

export async function getRecurringTransactions(): Promise<SerializedRecurring[]> {
  const userId = await requireUserId();
  await connectDB();

  const rules = await RecurringTransaction.find({ user: userId })
    .populate<{ category: LeanCategory | null }>("category", "name color icon")
    .sort({ createdAt: -1 })
    .lean();

  const today = new Date();

  return rules.map((rule) => ({
    id: rule._id.toString(),
    type: rule.type,
    amount: rule.amount.toString(),
    currency: rule.currency,
    description: rule.description ?? "",
    paymentMethod: rule.paymentMethod,
    frequency: rule.frequency,
    startDate: rule.startDate.toISOString(),
    endDate: rule.endDate ? rule.endDate.toISOString() : null,
    isActive: rule.isActive,
    isEnded: Boolean(rule.endDate && rule.endDate < today),
    category: rule.category
      ? {
          id: rule.category._id.toString(),
          name: rule.category.name,
          color: rule.category.color,
          icon: rule.category.icon ?? null,
        }
      : null,
  }));
}
