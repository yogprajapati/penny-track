import connectDB from "@/lib/db/connect";
import User from "@/lib/db/models/User";
import { requireUserId } from "@/lib/auth/current-user";

export type AccountSecurityInfo = {
  provider: "credentials" | "google";
  hasPassword: boolean;
  twoFactorEnabled: boolean;
};

export async function getAccountSecurityInfo(): Promise<AccountSecurityInfo> {
  const userId = await requireUserId();
  await connectDB();

  const user = await User.findById(userId).select("+password");
  if (!user) {
    throw new Error("Account not found");
  }

  return {
    provider: user.provider,
    hasPassword: Boolean(user.password),
    twoFactorEnabled: user.twoFactorEnabled,
  };
}
