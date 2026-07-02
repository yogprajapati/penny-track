import type { NextAuthConfig } from "next-auth";

import { isProtectedRoute } from "@/lib/protected-routes";

/**
 * Edge-safe subset of the Auth.js config. This is consumed by middleware.ts,
 * which runs on the Edge runtime and therefore cannot import Mongoose or
 * bcrypt. Providers that need those (Credentials, and the Google account
 * linking logic) are only registered in `auth.ts`, which runs on Node.
 */
export const authConfig = {
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  providers: [],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isOnAuthPage =
        nextUrl.pathname.startsWith("/login") ||
        nextUrl.pathname.startsWith("/register") ||
        nextUrl.pathname.startsWith("/forgot-password") ||
        nextUrl.pathname.startsWith("/reset-password");
      if (isProtectedRoute(nextUrl.pathname)) {
        return isLoggedIn;
      }

      if (isOnAuthPage && isLoggedIn) {
        return Response.redirect(new URL("/dashboard", nextUrl));
      }

      return true;
    },
  },
} satisfies NextAuthConfig;
