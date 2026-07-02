import { auth } from "@/auth";

/**
 * Every data query and Server Action must call this before touching the
 * database. Route-level protection (proxy.ts / layout redirects) covers
 * page navigation, but Server Actions are directly callable endpoints and
 * need their own auth check regardless of how the page that invoked them
 * is protected.
 */
export async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }
  return session.user.id;
}
