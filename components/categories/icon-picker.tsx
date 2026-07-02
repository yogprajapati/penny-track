"use client";

import { CATEGORY_ICONS, type CategoryIconName } from "@/lib/category-icons";
import { cn } from "@/lib/utils";

export function IconPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (icon: CategoryIconName) => void;
}) {
  return (
    <div className="grid grid-cols-7 gap-2 sm:grid-cols-9">
      {Object.entries(CATEGORY_ICONS).map(([name, Icon]) => (
        <button
          key={name}
          type="button"
          onClick={() => onChange(name as CategoryIconName)}
          className={cn(
            "border-input text-muted-foreground flex size-9 items-center justify-center rounded-md border transition-colors hover:bg-accent hover:text-accent-foreground",
            value === name && "border-primary bg-primary/10 text-primary"
          )}
          aria-label={name}
          aria-pressed={value === name}
        >
          <Icon className="size-4" />
        </button>
      ))}
    </div>
  );
}
