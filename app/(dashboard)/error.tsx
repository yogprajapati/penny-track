"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { signOut } from "next-auth/react";

import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-24 text-center">
      <AlertTriangle className="text-muted-foreground size-10" />
      <h2 className="text-lg font-semibold">Couldn&apos;t load this page</h2>
      <p className="text-muted-foreground text-sm">
        Something went wrong while fetching your data. This can happen if
        your session is no longer valid — try signing out and back in, or
        try again if this looks like a one-off issue.
      </p>
      <div className="flex gap-2">
        <Button onClick={() => signOut({ callbackUrl: "/login" })}>Sign out</Button>
        <Button variant="outline" onClick={() => reset()}>
          Try again
        </Button>
      </div>
    </div>
  );
}
