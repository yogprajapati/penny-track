import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

import { CURRENCIES } from "@/lib/currencies";
import { paymentMethods } from "@/lib/validations/transaction";

const recurringTransactionSchema = new Schema(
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
      required: [true, "Type is required"],
    },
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
    paymentMethod: {
      type: String,
      enum: paymentMethods,
      default: "upi",
    },
    frequency: {
      type: String,
      enum: ["daily", "weekly", "monthly", "yearly"],
      required: [true, "Frequency is required"],
    },
    startDate: {
      type: Date,
      required: true,
    },
    // Null means the rule recurs indefinitely.
    endDate: {
      type: Date,
      default: null,
    },
    // The last calendar date a Transaction was generated for. Drives
    // catch-up generation — see lib/recurring/generate.ts.
    lastGeneratedDate: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        if (ret.amount !== undefined) {
          ret.amount = String(ret.amount);
        }
        return ret;
      },
    },
  }
);

recurringTransactionSchema.index({ user: 1, isActive: 1 });
// Matches the cron route's global due-rules query in lib/recurring/generate.ts.
recurringTransactionSchema.index({ isActive: 1, startDate: 1 });

export type RecurringTransactionDoc = InferSchemaType<typeof recurringTransactionSchema>;

export const RecurringTransaction: Model<RecurringTransactionDoc> =
  models.RecurringTransaction ??
  model<RecurringTransactionDoc>("RecurringTransaction", recurringTransactionSchema);

export default RecurringTransaction;
