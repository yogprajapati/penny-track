import { NextResponse, type NextRequest } from "next/server";

import { generateDueTransactions } from "@/lib/recurring/generate";
import { errorResponse } from "@/lib/api/response";

export const maxDuration = 60;

// Vercel injects `Authorization: Bearer $CRON_SECRET` on its own
// cron-triggered requests once a project env var literally named
// CRON_SECRET is configured. Fail closed if it isn't set.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return errorResponse("Unauthorized", 401);
  }

  try {
    await generateDueTransactions();
  } catch (error) {
    console.error("Recurring transaction generation failed:", error);
    return errorResponse("Recurring transaction generation failed", 500);
  }

  return NextResponse.json({ success: true });
}
