import { signOut } from "@/auth";

// Reached via redirect() from a Server Component (app/(dashboard)/layout.tsx)
// when a session's user no longer exists in the database. A Server
// Component can only redirect to a URL — it can't clear cookies itself
// (Next.js restricts that to Server Actions and Route Handlers) — so
// detection and cookie-clearing happen in two steps: the layout detects
// and redirects here, this route handler actually signs out (clearing the
// stale session cookie) before sending the user on to /login.
export async function GET() {
  await signOut({ redirectTo: "/login?error=AccountDeleted" });
}
