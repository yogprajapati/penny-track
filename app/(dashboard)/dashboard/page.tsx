import type { Metadata } from "next";

import { auth } from "@/auth";
import { getDashboardSummary } from "@/lib/data/dashboard";
import { getBudgetsWithProgress } from "@/lib/data/budgets";
import { getSpendingInsights } from "@/lib/data/insights";
import { formatCurrency } from "@/lib/money";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StatCard } from "@/components/dashboard/stat-card";
import { CategoryPieChart } from "@/components/dashboard/category-pie-chart";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { InsightsList } from "@/components/dashboard/insights-list";
import { BudgetAlertBanner } from "@/components/budgets/budget-alert-banner";

export const metadata: Metadata = {
  title: "Dashboard — PennyTrack",
};

export default async function DashboardPage() {
  const [session, summary, budgets, insights] = await Promise.all([
    auth(),
    getDashboardSummary(),
    getBudgetsWithProgress(),
    getSpendingInsights(),
  ]);
  const firstName = session?.user?.name?.split(" ")[0] ?? "there";

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome back, {firstName}
        </h1>
        <p className="text-muted-foreground">Here&apos;s your financial overview.</p>
      </div>

      <BudgetAlertBanner budgets={budgets} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Total Balance"
          value={formatCurrency(summary.totalBalance)}
          tone={Number(summary.totalBalance) >= 0 ? "positive" : "negative"}
        />
        <StatCard
          label="This Month's Income"
          value={formatCurrency(summary.monthIncome)}
          tone="positive"
        />
        <StatCard
          label="This Month's Expenses"
          value={formatCurrency(summary.monthExpense)}
          tone="negative"
        />
        <StatCard
          label="This Month's Net"
          value={formatCurrency(summary.monthBalance)}
          tone={Number(summary.monthBalance) >= 0 ? "positive" : "negative"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Spending by category</CardTitle>
            <CardDescription>This month&apos;s expense breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryPieChart data={summary.categoryBreakdown} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Recent transactions</CardTitle>
            <CardDescription>Your latest activity</CardDescription>
          </CardHeader>
          <CardContent>
            <RecentTransactions transactions={summary.recentTransactions} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Insights</CardTitle>
          <CardDescription>Notable changes in your spending</CardDescription>
        </CardHeader>
        <CardContent>
          <InsightsList insights={insights} />
        </CardContent>
      </Card>
    </div>
  );
}
