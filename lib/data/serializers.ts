import type { Types } from "mongoose";

import type { PaymentMethod, SerializedCategory, SerializedTransaction, TransactionType } from "@/lib/types";
import type { Currency } from "@/lib/currencies";

export type LeanCategory = {
  _id: Types.ObjectId;
  name: string;
  type: TransactionType;
  color: string;
  icon?: string | null;
  isDefault?: boolean;
};

export function serializeCategory(doc: LeanCategory): SerializedCategory {
  return {
    id: doc._id.toString(),
    name: doc.name,
    type: doc.type,
    color: doc.color,
    icon: doc.icon ?? null,
    isDefault: doc.isDefault ?? false,
  };
}

export type LeanTransaction = {
  _id: Types.ObjectId;
  type: TransactionType;
  amount: { toString(): string };
  currency: Currency;
  description?: string | null;
  date: Date;
  notes?: string | null;
  paymentMethod: PaymentMethod;
  receiptUrl?: string | null;
  category: LeanCategory | Types.ObjectId | null;
};

export function serializeTransaction(doc: LeanTransaction): SerializedTransaction {
  const category =
    doc.category && "name" in doc.category
      ? {
          id: doc.category._id.toString(),
          name: doc.category.name,
          color: doc.category.color,
          icon: doc.category.icon ?? null,
        }
      : null;

  return {
    id: doc._id.toString(),
    type: doc.type,
    amount: doc.amount.toString(),
    currency: doc.currency,
    description: doc.description ?? "",
    date: doc.date.toISOString(),
    notes: doc.notes ?? "",
    paymentMethod: doc.paymentMethod,
    receiptUrl: doc.receiptUrl ?? null,
    category,
  };
}
