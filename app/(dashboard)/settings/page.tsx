import type { Metadata } from "next";

import { getAccountSecurityInfo } from "@/lib/data/account";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TwoFactorSettings } from "@/components/settings/two-factor-settings";

export const metadata: Metadata = {
  title: "Settings — PennyTrack",
};

export default async function SettingsPage() {
  const security = await getAccountSecurityInfo();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your account security.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Two-factor authentication</CardTitle>
          <CardDescription>Add an extra layer of security to your account.</CardDescription>
        </CardHeader>
        <CardContent>
          {security.hasPassword ? (
            <TwoFactorSettings initialEnabled={security.twoFactorEnabled} />
          ) : (
            <p className="text-muted-foreground text-sm">
              Two-factor authentication is available for accounts with a password. You
              signed up with Google, which doesn&apos;t use a password.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
