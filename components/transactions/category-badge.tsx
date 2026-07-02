import { getCategoryIcon } from "@/lib/category-icons";
import type { SerializedTransaction } from "@/lib/types";

export function CategoryBadge({ category }: { category: SerializedTransaction["category"] }) {
  if (!category) {
    return <span className="text-muted-foreground text-sm">Uncategorized</span>;
  }

  // `Icon` is looked up by name from a static, frozen registry (see
  // lib/category-icons.ts) — its identity is stable across renders, so this
  // is safe despite looking like the "dynamic component" anti-pattern.
  const Icon = getCategoryIcon(category.icon);

  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <span
        className="flex size-5 shrink-0 items-center justify-center rounded-full text-white"
        style={{ backgroundColor: category.color }}
      >
        {/* eslint-disable-next-line react-hooks/static-components -- see note above */}
        <Icon className="size-3" />
      </span>
      {category.name}
    </span>
  );
}
