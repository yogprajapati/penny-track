import type { paymentMethods, transactionTypes } from "@/lib/validations/transaction";
import type { Currency } from "@/lib/currencies";

export type TransactionType = (typeof transactionTypes)[number];
export type PaymentMethod = (typeof paymentMethods)[number];

export type SerializedCategory = {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
  icon: string | null;
  isDefault: boolean;
};

export type SerializedTransaction = {
  id: string;
  type: TransactionType;
  amount: string;
  currency: Currency;
  description: string;
  date: string;
  notes: string;
  paymentMethod: PaymentMethod;
  receiptUrl: string | null;
  category: {
    id: string;
    name: string;
    color: string;
    icon: string | null;
  } | null;
};
