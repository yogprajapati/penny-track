"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { formatCurrency } from "@/lib/money";
import type { TrendPoint } from "@/lib/data/reports";

export function SpendingTrendChart({ data }: { data: TrendPoint[] }) {
  const hasActivity = data.some((d) => Number(d.income) !== 0 || Number(d.expense) !== 0);
  const chartData = data.map((d) => ({
    label: d.label,
    income: Number(d.income),
    expense: Number(d.expense),
  }));

  return (
    <div className="relative h-72 w-full">
      {!hasActivity && (
        <div className="text-muted-foreground pointer-events-none absolute inset-0 flex items-center justify-center text-sm">
          No transactions in this period yet.
        </div>
      )}
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ left: 8, right: 8, top: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(value) => formatCurrency(value)}
          />
          <Tooltip
            formatter={(value) => (typeof value === "number" ? formatCurrency(value) : value)}
            contentStyle={{ borderRadius: 8, fontSize: 12 }}
          />
          <Line
            type="monotone"
            dataKey="income"
            name="Income"
            stroke="var(--success)"
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="expense"
            name="Expense"
            stroke="var(--destructive)"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
