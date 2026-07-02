import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const categorySchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
      minlength: [1, "Category name is required"],
      maxlength: [50, "Category name must be at most 50 characters"],
    },
    type: {
      type: String,
      enum: ["income", "expense"],
      required: [true, "Category type is required"],
    },
    color: {
      type: String,
      default: "#6366f1",
      match: [/^#[0-9a-fA-F]{6}$/, "Color must be a valid hex code"],
    },
    icon: {
      type: String,
      default: null,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Prevent a user from creating duplicate category names within the same type.
categorySchema.index({ user: 1, name: 1, type: 1 }, { unique: true });

export type CategoryDoc = InferSchemaType<typeof categorySchema>;

export const Category: Model<CategoryDoc> =
  models.Category ?? model<CategoryDoc>("Category", categorySchema);

export default Category;
