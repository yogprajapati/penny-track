import { cache } from "react";

import { auth } from "@/auth";
import connectDB from "@/lib/db/connect";
import User from "@/lib/db/models/User";

export class AccountNotFoundError extends Error {
  constructor() {
    // Real message, not a bare `class X extends Error {}` — this flows
    // straight into existing Server Action `catch` blocks that already do
    // `toast.error(result.error)` via toActionError()'s `error.message`
    // fallback. A message-less Error would render as a blank toast.
    super("Your account is no longer available. Please sign in again.");
    this.name = "AccountNotFoundError";
  }
}

// Wrapped in React's cache() so multiple requireUserId() calls within the
// same request (a single dashboard page load already calls it several
// times, once per parallel data-fetch) dedupe to one query instead of N
// identical `User.exists({_id})` round-trips.
export const userExists = cache(async (userId: string): Promise<boolean> => {
  await connectDB();
  return (await User.exists({ _id: userId })) !== null;
});

/**
 * Every data query and Server Action must call this before touching the
 * database. Route-level protection (proxy.ts / layout redirects) covers
 * page navigation, but Server Actions are directly callable endpoints and
 * need their own auth check regardless of how the page that invoked them
 * is protected.
 *
 * Also verifies the session's user still exists in the database — a
 * signed JWT session cookie stays valid (and `auth()` keeps resolving it)
 * even after the underlying User document is deleted, since Auth.js only
 * touches the DB at sign-in time, never on session refresh. Without this
 * check, a deleted account's stale-but-validly-signed cookie could keep
 * reading and writing data indefinitely.
 */
export async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }
  // Check session presence first (free) before paying for a DB round
  // trip — a fully logged-out request shouldn't incur one.
  if (!(await userExists(session.user.id))) {
    throw new AccountNotFoundError();
  }
  return session.user.id;
}
