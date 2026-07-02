import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { userExists } from "@/lib/auth/current-user";
import { getCategories } from "@/lib/data/categories";
import { Navbar } from "@/components/layout/navbar";
import { Sidebar } from "@/components/layout/sidebar";
import { QuickAddFab } from "@/components/quick-add/quick-add-fab";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  // Defense in depth: middleware already gates this route group, but a
  // route-level check keeps this layout safe even if middleware config
  // ever drifts (e.g. matcher changes).
  if (!session?.user) {
    redirect("/login");
  }

  // Catches a deleted account on a fresh load of this layout (new tab,
  // bookmark, hard refresh) and forces a real sign-out so the stale
  // session cookie actually gets cleared, not just this render. Note:
  // due to Partial Rendering, this layout isn't guaranteed to re-run on
  // every client-side navigation between sibling pages under it — the
  // actual security boundary is requireUserId() in every page's own data
  // fetch (lib/data/*), which always re-runs and always re-checks. This
  // is a fast-path UX improvement on top of that, not the sole guard.
  if (!(await userExists(session.user.id))) {
    redirect("/api/auth/session-invalid");
  }

  const categories = await getCategories();

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <Navbar user={session.user} />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6">{children}</main>
      </div>
      <QuickAddFab categories={categories} />
    </div>
  );
}
