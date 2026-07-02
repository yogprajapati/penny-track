import Category from "@/lib/db/models/Category";
import type { Types } from "mongoose";

export const DEFAULT_CATEGORIES = [
  { name: "Food & Dining", type: "expense", color: "#f97316", icon: "utensils" },
  { name: "Transportation", type: "expense", color: "#3b82f6", icon: "car" },
  { name: "Shopping", type: "expense", color: "#ec4899", icon: "shopping-bag" },
  { name: "Entertainment", type: "expense", color: "#a855f7", icon: "clapperboard" },
  { name: "Bills & Utilities", type: "expense", color: "#ef4444", icon: "receipt" },
  { name: "Health", type: "expense", color: "#14b8a6", icon: "heart-pulse" },
  { name: "Housing", type: "expense", color: "#6366f1", icon: "home" },
  { name: "Other", type: "expense", color: "#71717a", icon: "circle-dashed" },
  { name: "Salary", type: "income", color: "#22c55e", icon: "wallet" },
  { name: "Freelance", type: "income", color: "#0ea5e9", icon: "briefcase" },
  { name: "Investments", type: "income", color: "#eab308", icon: "trending-up" },
  { name: "Other Income", type: "income", color: "#10b981", icon: "circle-dashed" },
] as const;

/**
 * Gives every new user a starter set of categories so the transaction form
 * and dashboard aren't empty on first login. Users can rename, recolor, or
 * delete these freely — they're plain Category documents, not special-cased.
 */
export async function seedDefaultCategories(userId: Types.ObjectId | string) {
  await Category.insertMany(
    DEFAULT_CATEGORIES.map((category) => ({ ...category, user: userId, isDefault: true }))
  );
}
