import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { getTransactionsForExport } from "@/lib/data/reports";
import { AccountNotFoundError } from "@/lib/auth/current-user";
import { toCsv } from "@/lib/csv";
import { formatDate } from "@/lib/format-date";
import { PAYMENT_METHOD_LABELS } from "@/lib/labels";
import { errorResponse } from "@/lib/api/response";

const querySchema = z.object({
  period: z.enum(["month", "year"]).default("month"),
  date: z.coerce.date().default(() => new Date()),
});

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    period: searchParams.get("period") ?? undefined,
    date: searchParams.get("date") ?? undefined,
  });

  if (!parsed.success) {
    return errorResponse("Invalid query parameters", 400);
  }

  let transactions;
  try {
    transactions = await getTransactionsForExport(parsed.data.period, parsed.data.date);
  } catch (error) {
    if (
      error instanceof AccountNotFoundError ||
      (error instanceof Error && error.message === "Unauthorized")
    ) {
      return errorResponse("Unauthorized", 401);
    }
    throw error;
  }

  const csv = toCsv(
    transactions.map((t) => ({
      Date: formatDate(t.date),
      Type: t.type,
      Category: t.category?.name ?? "Uncategorized",
      Description: t.description,
      Amount: t.amount,
      Currency: t.currency,
      "Payment Method": PAYMENT_METHOD_LABELS[t.paymentMethod],
      Notes: t.notes,
    }))
  );

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pennytrack-${parsed.data.period}-export.csv"`,
    },
  });
}
