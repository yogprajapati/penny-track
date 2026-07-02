import type { Metadata } from "next";

import { getCategories } from "@/lib/data/categories";
import { CategoryManager } from "@/components/categories/category-manager";

export const metadata: Metadata = {
  title: "Categories — PennyTrack",
};

export default async function CategoriesPage() {
  const categories = await getCategories();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
        <p className="text-muted-foreground">
          Organize your transactions with custom categories.
        </p>
      </div>

      <CategoryManager categories={categories} />
    </div>
  );
}
