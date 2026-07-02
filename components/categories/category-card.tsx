"use client";

import { Pencil, Trash2 } from "lucide-react";

import { getCategoryIcon } from "@/lib/category-icons";
import type { SerializedCategory } from "@/lib/types";
import { Button } from "@/components/ui/button";

export function CategoryCard({
  category,
  onEdit,
  onDelete,
}: {
  category: SerializedCategory;
  onEdit: () => void;
  onDelete: () => void;
}) {
  // `Icon` is looked up by name from a static, frozen registry (see
  // lib/category-icons.ts) — its identity is stable across renders, so this
  // is safe despite looking like the "dynamic component" anti-pattern.
  const Icon = getCategoryIcon(category.icon);

  return (
    <div className="group border-border flex items-center gap-3 rounded-lg border p-3">
      <span
        className="flex size-9 shrink-0 items-center justify-center rounded-full text-white"
        style={{ backgroundColor: category.color }}
      >
        {/* eslint-disable-next-line react-hooks/static-components -- see note above */}
        <Icon className="size-4" />
      </span>

      <span className="min-w-0 flex-1 truncate text-sm font-medium">{category.name}</span>

      <div className="flex shrink-0 gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
        <Button variant="ghost" size="icon" className="size-8" onClick={onEdit} aria-label={`Edit ${category.name}`}>
          <Pencil className="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="text-destructive hover:text-destructive size-8"
          onClick={onDelete}
          aria-label={`Delete ${category.name}`}
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}
