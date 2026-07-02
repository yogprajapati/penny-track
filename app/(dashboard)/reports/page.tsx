import type { Metadata } from "next";

import { getMonthlyComparison, getReportData } from "@/lib/data/reports";
import { formatCurrency } from "@/lib/money";
import type { ReportPeriod } from "@/lib/report-period";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StatCard } from "@/components/dashboard/stat-card";
import { CategoryPieChart } from "@/components/dashboard/category-pie-chart";
import { PeriodSelector } from "@/components/reports/period-selector";
import { ComparisonStatCard } from "@/components/reports/comparison-stat-card";
import { SpendingTrendChart } from "@/components/reports/spending-trend-chart";
import { MonthlyComparisonChart } from "@/components/reports/monthly-comparison-chart";
import { ExportCsvButton } from "@/components/reports/export-csv-button";

export const metadata: Metadata = {
  title: "Reports — PennyTrack",
};

type SearchParams = { period?: string; date?: string };

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const period: ReportPeriod = params.period === "year" ? "year" : "month";
  const referenceDate = params.date && !Number.isNaN(Date.parse(params.date)) ? new Date(params.date) : new Date();

  const [report, monthlyComparison] = await Promise.all([
    getReportData(period, referenceDate),
    getMonthlyComparison(referenceDate),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
          <p className="text-muted-foreground">Analyze your spending trends over time.</p>
        </div>
        <ExportCsvButton period={period} date={referenceDate.toISOString()} />
      </div>

      <PeriodSelector period={period} referenceDate={referenceDate} periodLabel={report.periodLabel} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <ComparisonStatCard
          label="Income"
          value={formatCurrency(report.income)}
          changePct={report.incomeChangePct}
          direction="higher-is-better"
          tone="positive"
        />
        <ComparisonStatCard
          label="Expenses"
          value={formatCurrency(report.expense)}
          changePct={report.expenseChangePct}
          direction="lower-is-better"
          tone="negative"
        />
        <StatCard
          label="Net"
          value={formatCurrency(report.net)}
          tone={Number(report.net) >= 0 ? "positive" : "negative"}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Spending trend</CardTitle>
          <CardDescription>Income vs. expenses over {report.periodLabel}</CardDescription>
        </CardHeader>
        <CardContent>
          <SpendingTrendChart data={report.trend} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Spending by category</CardTitle>
          <CardDescription>Expense breakdown for {report.periodLabel}</CardDescription>
        </CardHeader>
        <CardContent>
          <CategoryPieChart data={report.categoryBreakdown} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Monthly comparison</CardTitle>
          <CardDescription>Income vs. expenses over the last 6 months</CardDescription>
        </CardHeader>
        <CardContent>
          <MonthlyComparisonChart data={monthlyComparison} />
        </CardContent>
      </Card>
    </div>
  );
}
