import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

import { CURRENCIES } from "@/lib/currencies";
import { paymentMethods } from "@/lib/validations/transaction";

const transactionSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    type: {
      type: String,
      enum: ["income", "expense"],
      required: [true, "Transaction type is required"],
    },
    // Decimal128 avoids IEEE-754 float rounding errors on monetary values.
    amount: {
      type: Schema.Types.Decimal128,
      required: [true, "Amount is required"],
      validate: {
        validator: (v: import("mongoose").Types.Decimal128) => Number(v.toString()) > 0,
        message: "Amount must be greater than 0",
      },
    },
    currency: {
      type: String,
      enum: CURRENCIES,
      default: "INR",
      uppercase: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [200, "Description must be at most 200 characters"],
      default: "",
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [1000, "Notes must be at most 1000 characters"],
      default: "",
    },
    paymentMethod: {
      type: String,
      enum: paymentMethods,
      default: "upi",
    },
    receiptUrl: {
      type: String,
      default: null,
    },
    // Set when this transaction is a savings-goal contribution (type:
    // "expense") or withdrawal (type: "income") — see
    // lib/actions/savings-goals.ts. Null for every ordinary transaction.
    goal: {
      type: Schema.Types.ObjectId,
      ref: "SavingsGoal",
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      // `amount` is Decimal128 at the schema level for exact monetary math;
      // serialize it to a plain string so API responses stay JSON-safe.
      transform: (_doc, ret: Record<string, unknown>) => {
        if (ret.amount !== undefined) {
          ret.amount = String(ret.amount);
        }
        return ret;
      },
    },
  }
);

transactionSchema.index({ user: 1, date: -1 });
transactionSchema.index({ user: 1, category: 1 });
transactionSchema.index({ user: 1, goal: 1 });

export type TransactionDoc = InferSchemaType<typeof transactionSchema>;

export const Transaction: Model<TransactionDoc> =
  models.Transaction ?? model<TransactionDoc>("Transaction", transactionSchema);

export default Transaction;
