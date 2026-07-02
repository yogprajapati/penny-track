"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import type { SerializedCategory, TransactionType } from "@/lib/types";
import { deleteCategory } from "@/lib/actions/categories";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { CategoryCard } from "@/components/categories/category-card";
import { CategoryFormDialog } from "@/components/categories/category-form-dialog";

function CategorySection({
  title,
  type,
  categories,
  onAdd,
  onEdit,
  onDelete,
}: {
  title: string;
  type: TransactionType;
  categories: SerializedCategory[];
  onAdd: (type: TransactionType) => void;
  onEdit: (category: SerializedCategory) => void;
  onDelete: (category: SerializedCategory) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">{title}</h2>
        <Button variant="outline" size="sm" onClick={() => onAdd(type)}>
          <Plus />
          Add
        </Button>
      </div>

      {categories.length === 0 ? (
        <p className="text-muted-foreground border-border rounded-lg border border-dashed p-6 text-center text-sm">
          No {title.toLowerCase()} yet. Add one to start categorizing transactions.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {categories.map((category) => (
            <CategoryCard
              key={category.id}
              category={category}
              onEdit={() => onEdit(category)}
              onDelete={() => onDelete(category)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function CategoryManager({ categories }: { categories: SerializedCategory[] }) {
  const [formState, setFormState] = React.useState<{
    open: boolean;
    category?: SerializedCategory;
    defaultType?: TransactionType;
  }>({ open: false });
  const [pendingDelete, setPendingDelete] = React.useState<SerializedCategory | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const expenseCategories = categories.filter((c) => c.type === "expense");
  const incomeCategories = categories.filter((c) => c.type === "income");

  async function handleDelete() {
    if (!pendingDelete) return;
    setIsDeleting(true);

    const result = await deleteCategory(pendingDelete.id);

    setIsDeleting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success("Category deleted");
    setPendingDelete(null);
  }

  return (
    <div className="flex flex-col gap-8">
      <CategorySection
        title="Expense categories"
        type="expense"
        categories={expenseCategories}
        onAdd={(type) => setFormState({ open: true, defaultType: type })}
        onEdit={(category) => setFormState({ open: true, category })}
        onDelete={setPendingDelete}
      />

      <CategorySection
        title="Income categories"
        type="income"
        categories={incomeCategories}
        onAdd={(type) => setFormState({ open: true, defaultType: type })}
        onEdit={(category) => setFormState({ open: true, category })}
        onDelete={setPendingDelete}
      />

      <CategoryFormDialog
        open={formState.open}
        onOpenChange={(open) => setFormState((s) => ({ ...s, open }))}
        category={formState.category}
        defaultType={formState.defaultType}
      />

      <ConfirmDialog
        open={!!pendingDelete}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title="Delete category?"
        description={`This will permanently delete "${pendingDelete?.name}". This can't be undone.`}
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
