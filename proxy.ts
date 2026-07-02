import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import NextAuth from "next-auth";

import { authConfig } from "@/auth.config";
import { isBlockedBot } from "@/lib/bot-block";

// Uses the edge-safe config only — no Mongoose/bcrypt imports here, since
// the proxy runs on the Edge runtime.
const { auth } = NextAuth(authConfig);

// IMPORTANT: call `auth(request, event)` directly — do NOT switch this to
// the `auth((req) => {...})` wrapper pattern. Auth.js's runtime only
// honors `authConfig.callbacks.authorized`'s boolean redirect-to-signin
// fallback when there is no wrapped middleware function; once a wrapper is
// present, its return value becomes the sole source of the response and
// the boolean gating that protects routes like /dashboard is silently
// skipped. Calling `auth` directly here hits the code path that reproduces
// exactly what `export { auth as default }` would do, while still letting
// us block bots first. The cast below only works around an incomplete
// TypeScript overload for this call shape — the runtime dispatch (`args[0]
// instanceof Request`) is unambiguous.
const authMiddleware = auth as unknown as (
  request: NextRequest,
  event: NextFetchEvent
) => ReturnType<typeof auth>;

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  if (process.env.NODE_ENV === "production" && isBlockedBot(request.headers.get("user-agent"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return authMiddleware(request, event);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
