import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const budgetSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Null means this is the "overall" (all-categories) budget.
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    // Monthly limit — re-evaluated against the current month's spend every
    // time it's viewed, rather than being tied to one specific month.
    amount: {
      type: Schema.Types.Decimal128,
      required: [true, "Budget amount is required"],
      validate: {
        validator: (v: import("mongoose").Types.Decimal128) => Number(v.toString()) > 0,
        message: "Budget amount must be greater than 0",
      },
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

// One budget per category per user (and, since `category` is null for the
// overall budget, at most one overall budget per user too).
budgetSchema.index({ user: 1, category: 1 }, { unique: true });

export type BudgetDoc = InferSchemaType<typeof budgetSchema>;

export const Budget: Model<BudgetDoc> = models.Budget ?? model<BudgetDoc>("Budget", budgetSchema);

export default Budget;
