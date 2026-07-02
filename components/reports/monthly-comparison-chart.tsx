"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { formatCurrency } from "@/lib/money";
import type { MonthlyComparisonPoint } from "@/lib/data/reports";

export function MonthlyComparisonChart({ data }: { data: MonthlyComparisonPoint[] }) {
  const chartData = data.map((d) => ({
    label: d.label,
    Income: Number(d.income),
    Expense: Number(d.expense),
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ left: 8, right: 8, top: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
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
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="Income" fill="var(--success)" radius={[4, 4, 0, 0]} />
          <Bar dataKey="Expense" fill="var(--destructive)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
