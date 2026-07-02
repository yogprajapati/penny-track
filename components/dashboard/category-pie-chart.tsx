"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { formatCurrency, percentageOf } from "@/lib/money";
import type { CategoryBreakdownSlice } from "@/lib/data/dashboard";

export function CategoryPieChart({ data }: { data: CategoryBreakdownSlice[] }) {
  if (data.length === 0) {
    return (
      <div className="text-muted-foreground flex h-56 items-center justify-center text-center text-sm">
        No expenses recorded this month yet.
      </div>
    );
  }

  const chartData = data.map((slice) => ({ ...slice, value: Number(slice.total) }));
  const total = data.reduce((sum, slice) => sum + Number(slice.total), 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              innerRadius={55}
              outerRadius={80}
              paddingAngle={2}
              strokeWidth={0}
            >
              {chartData.map((slice) => (
                <Cell key={slice.categoryId} fill={slice.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value) => formatCurrency(typeof value === "number" ? value : 0)}
              contentStyle={{ borderRadius: 8, fontSize: 12 }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="flex flex-col gap-2">
        {data.map((slice) => (
          <li key={slice.categoryId} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 truncate">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: slice.color }}
              />
              <span className="truncate">{slice.name}</span>
            </span>
            <span className="text-muted-foreground shrink-0 tabular-nums">
              {formatCurrency(slice.total)} · {percentageOf(slice.total, total)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
