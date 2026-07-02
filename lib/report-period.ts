import { format } from "date-fns";

export type ReportPeriod = "month" | "year";

export type PeriodRange = {
  start: Date;
  end: Date; // exclusive
  previousStart: Date;
  previousEnd: Date; // exclusive
  label: string;
};

/** Computes the current + prior period's date bounds for month/year reports. */
export function getPeriodRange(period: ReportPeriod, referenceDate: Date): PeriodRange {
  if (period === "month") {
    const start = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1);
    const end = new Date(referenceDate.getFullYear(), referenceDate.getMonth() + 1, 1);
    const previousStart = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - 1, 1);
    return { start, end, previousStart, previousEnd: start, label: format(start, "MMMM yyyy") };
  }

  const start = new Date(referenceDate.getFullYear(), 0, 1);
  const end = new Date(referenceDate.getFullYear() + 1, 0, 1);
  const previousStart = new Date(referenceDate.getFullYear() - 1, 0, 1);
  return { start, end, previousStart, previousEnd: start, label: String(referenceDate.getFullYear()) };
}
