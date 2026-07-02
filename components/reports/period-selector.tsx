"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { addMonths, addYears, subMonths, subYears } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";

import type { ReportPeriod } from "@/lib/report-period";
import { Button } from "@/components/ui/button";

export function PeriodSelector({
  period,
  referenceDate,
  periodLabel,
}: {
  period: ReportPeriod;
  referenceDate: Date;
  periodLabel: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function updateParams(next: { period?: string; date?: string }) {
    const params = new URLSearchParams(searchParams);
    if (next.period) params.set("period", next.period);
    if (next.date) params.set("date", next.date);
    router.push(`${pathname}?${params.toString()}`);
  }

  function shift(direction: 1 | -1) {
    const nextDate =
      period === "month"
        ? direction === 1
          ? addMonths(referenceDate, 1)
          : subMonths(referenceDate, 1)
        : direction === 1
          ? addYears(referenceDate, 1)
          : subYears(referenceDate, 1);
    updateParams({ date: nextDate.toISOString() });
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-1 rounded-md border p-1">
        <Button
          size="sm"
          variant={period === "month" ? "default" : "ghost"}
          onClick={() => updateParams({ period: "month" })}
        >
          Month
        </Button>
        <Button
          size="sm"
          variant={period === "year" ? "default" : "ghost"}
          onClick={() => updateParams({ period: "year" })}
        >
          Year
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" onClick={() => shift(-1)} aria-label="Previous period">
          <ChevronLeft />
        </Button>
        <span className="min-w-32 text-center text-sm font-medium">{periodLabel}</span>
        <Button variant="outline" size="icon" onClick={() => shift(1)} aria-label="Next period">
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
