"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";

import { paymentMethods } from "@/lib/validations/transaction";
import { PAYMENT_METHOD_LABELS } from "@/lib/labels";
import type { SerializedCategory } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DebouncedInput } from "@/components/debounced-input";

const NON_FILTER_KEYS = new Set(["page", "pageSize", "sortBy", "sortOrder"]);

export function TransactionFilters({ categories }: { categories: SerializedCategory[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function updateParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  }

  const hasActiveFilters = [...searchParams.keys()].some((k) => !NON_FILTER_KEYS.has(k));

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="relative sm:w-56">
        <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
        <DebouncedInput
          placeholder="Search description…"
          className="pl-8"
          value={searchParams.get("search") ?? ""}
          onDebouncedChange={(v) => updateParam("search", v || null)}
        />
      </div>

      <Select
        value={searchParams.get("type") ?? "all"}
        onValueChange={(v) => updateParam("type", v === "all" ? null : v)}
      >
        <SelectTrigger className="w-full sm:w-32">
          <SelectValue placeholder="Type" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All types</SelectItem>
          <SelectItem value="income">Income</SelectItem>
          <SelectItem value="expense">Expense</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={searchParams.get("category") ?? "all"}
        onValueChange={(v) => updateParam("category", v === "all" ? null : v)}
      >
        <SelectTrigger className="w-full sm:w-40">
          <SelectValue placeholder="Category" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All categories</SelectItem>
          {categories.map((category) => (
            <SelectItem key={category.id} value={category.id}>
              {category.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={searchParams.get("paymentMethod") ?? "all"}
        onValueChange={(v) => updateParam("paymentMethod", v === "all" ? null : v)}
      >
        <SelectTrigger className="w-full sm:w-40">
          <SelectValue placeholder="Payment method" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All methods</SelectItem>
          {paymentMethods.map((method) => (
            <SelectItem key={method} value={method}>
              {PAYMENT_METHOD_LABELS[method]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="flex items-center gap-2">
        <Input
          type="date"
          aria-label="From date"
          className="w-full sm:w-36"
          value={searchParams.get("from") ?? ""}
          onChange={(e) => updateParam("from", e.target.value || null)}
        />
        <span className="text-muted-foreground text-xs">to</span>
        <Input
          type="date"
          aria-label="To date"
          className="w-full sm:w-36"
          value={searchParams.get("to") ?? ""}
          onChange={(e) => updateParam("to", e.target.value || null)}
        />
      </div>

      <div className="flex items-center gap-2">
        <DebouncedInput
          type="number"
          inputMode="decimal"
          placeholder="Min $"
          className="w-full sm:w-24"
          value={searchParams.get("minAmount") ?? ""}
          onDebouncedChange={(v) => updateParam("minAmount", v || null)}
        />
        <span className="text-muted-foreground text-xs">–</span>
        <DebouncedInput
          type="number"
          inputMode="decimal"
          placeholder="Max $"
          className="w-full sm:w-24"
          value={searchParams.get("maxAmount") ?? ""}
          onDebouncedChange={(v) => updateParam("maxAmount", v || null)}
        />
      </div>

      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={() => router.push(pathname)}>
          <X />
          Clear
        </Button>
      )}
    </div>
  );
}
