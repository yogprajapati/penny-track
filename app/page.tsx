import Link from "next/link";
import { ArrowRight, ShieldCheck, Wallet } from "lucide-react";

import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

export default async function Home() {
  const session = await auth();
  const ctaHref = session?.user ? "/dashboard" : "/register";
  const ctaLabel = session?.user ? "Go to dashboard" : "Get started free";

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-2 font-semibold">
          <Wallet className="size-5" />
          PennyTrack
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {session?.user ? (
            <Button asChild size="sm">
              <Link href="/dashboard">Dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/register">Sign up</Link>
              </Button>
            </>
          )}
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-24 text-center">
        <div className="bg-muted text-muted-foreground flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium">
          <ShieldCheck className="size-3.5" />
          Secure by default
        </div>

        <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-balance sm:text-5xl">
          Track every expense with clarity and confidence
        </h1>

        <p className="text-muted-foreground max-w-xl text-lg text-balance">
          PennyTrack helps you understand where your money goes, so you can
          budget smarter and reach your goals faster.
        </p>

        <Button asChild size="lg">
          <Link href={ctaHref}>
            {ctaLabel}
            <ArrowRight />
          </Link>
        </Button>
      </main>
    </div>
  );
}
