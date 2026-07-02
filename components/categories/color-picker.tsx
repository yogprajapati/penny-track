"use client";

import { CheckIcon } from "lucide-react";

import { CATEGORY_COLORS } from "@/lib/category-colors";
import { cn } from "@/lib/utils";

export function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {CATEGORY_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          onClick={() => onChange(color)}
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-full transition-transform hover:scale-110",
            value === color && "ring-2 ring-offset-2 ring-offset-background"
          )}
          style={{ backgroundColor: color, ["--tw-ring-color" as string]: color }}
          aria-label={`Select color ${color}`}
        >
          {value === color && <CheckIcon className="size-4 text-white" />}
        </button>
      ))}
      <label className="border-input relative flex size-8 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
          aria-label="Custom color"
        />
        <span
          className="pointer-events-none size-full"
          style={{ backgroundColor: value }}
        />
      </label>
    </div>
  );
}
