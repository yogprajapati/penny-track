import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

import { CURRENCIES } from "@/lib/currencies";

const savingsGoalSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: [100, "Name must be at most 100 characters"],
    },
    targetAmount: {
      type: Schema.Types.Decimal128,
      required: [true, "Target amount is required"],
      validate: {
        validator: (v: import("mongoose").Types.Decimal128) => Number(v.toString()) > 0,
        message: "Target amount must be greater than 0",
      },
    },
    targetDate: {
      type: Date,
      required: true,
    },
    // Fixed at creation — see lib/actions/savings-goals.ts. Contributions
    // and withdrawals (real Transactions) always inherit this value, so
    // changing it after the fact would make prior transactions' currency
    // silently mismatch what the goal displays.
    currency: {
      type: String,
      enum: CURRENCIES,
      default: "INR",
      uppercase: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        if (ret.targetAmount !== undefined) {
          ret.targetAmount = String(ret.targetAmount);
        }
        return ret;
      },
    },
  }
);

// currentAmount is intentionally not stored — it's derived live from
// Transactions linked via Transaction.goal (see lib/data/savings-goals.ts),
// mirroring how Budget derives "spent" rather than duplicating money state.
savingsGoalSchema.index({ user: 1, createdAt: 1 });

export type SavingsGoalDoc = InferSchemaType<typeof savingsGoalSchema>;

export const SavingsGoal: Model<SavingsGoalDoc> =
  models.SavingsGoal ?? model<SavingsGoalDoc>("SavingsGoal", savingsGoalSchema);

export default SavingsGoal;
