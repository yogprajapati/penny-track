import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { getCategories } from "@/lib/data/categories";
import { seedDummyDataIfEmpty } from "@/lib/db/seed-dummy-data";
import { DEMO_ACCOUNT_EMAIL } from "@/lib/demo-account";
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

  if (session.user.email === DEMO_ACCOUNT_EMAIL) {
    await seedDummyDataIfEmpty(session.user.id);
  }

  const categories = await getCategories();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={session.user} />
      <div className="flex flex-1">
        <Sidebar />
        <main className="min-w-0 flex-1 p-4 sm:p-6">{children}</main>
      </div>
      <QuickAddFab categories={categories} />
    </div>
  );
}
