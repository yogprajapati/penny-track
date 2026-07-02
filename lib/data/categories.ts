import connectDB from "@/lib/db/connect";
import Category from "@/lib/db/models/Category";
import { requireUserId } from "@/lib/auth/current-user";
import { serializeCategory } from "@/lib/data/serializers";
import type { SerializedCategory, TransactionType } from "@/lib/types";

export async function getCategories(type?: TransactionType): Promise<SerializedCategory[]> {
  const userId = await requireUserId();
  await connectDB();

  const query: Record<string, unknown> = { user: userId };
  if (type) {
    query.type = type;
  }

  const categories = await Category.find(query).sort({ name: 1 }).lean();
  return categories.map(serializeCategory);
}
