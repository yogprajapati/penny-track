import { ArrowDown, ArrowUp } from "lucide-react";

import { cn } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";

export function ComparisonStatCard({
  label,
  value,
  changePct,
  direction,
  tone = "default",
}: {
  label: string;
  value: string;
  changePct: number | null;
  direction: "higher-is-better" | "lower-is-better";
  tone?: "default" | "positive" | "negative";
}) {
  const isGood =
    changePct === null
      ? null
      : direction === "higher-is-better"
        ? changePct >= 0
        : changePct <= 0;

  return (
    <Card className="min-w-0">
      <CardHeader className="pb-2">
        <CardDescription>{label}</CardDescription>
      </CardHeader>
      <CardContent className="flex items-start justify-between gap-2">
        <p
          className={cn(
            "min-w-0 flex-1 text-xl font-semibold wrap-break-word tabular-nums sm:text-2xl",
            tone === "positive" && "text-success",
            tone === "negative" && "text-destructive"
          )}
        >
          {value}
        </p>
        {changePct === null ? (
          <span className="text-muted-foreground shrink-0 text-xs">New</span>
        ) : (
          <span
            className={cn(
              "flex shrink-0 items-center gap-0.5 text-xs font-medium",
              isGood ? "text-success" : "text-destructive"
            )}
          >
            {changePct >= 0 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />}
            {Math.abs(changePct)}%
          </span>
        )}
      </CardContent>
    </Card>
  );
}
