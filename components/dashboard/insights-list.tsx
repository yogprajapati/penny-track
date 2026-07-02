import { TrendingDown, TrendingUp } from "lucide-react";

import { cn } from "@/lib/utils";
import type { Insight } from "@/lib/data/insights";

export function InsightsList({ insights }: { insights: Insight[] }) {
  if (insights.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        Not enough data yet for insights — check back after a few more transactions.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {insights.map((insight) => {
        const Icon = insight.direction === "up" ? TrendingUp : TrendingDown;
        return (
          <li key={insight.text} className="flex items-start gap-2 text-sm">
            <Icon
              className={cn(
                "mt-0.5 size-4 shrink-0",
                insight.direction === "up" ? "text-destructive" : "text-success"
              )}
            />
            <span>{insight.text}</span>
          </li>
        );
      })}
    </ul>
  );
}
