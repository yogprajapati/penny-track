/**
 * Path prefixes that require authentication. Shared between auth.config.ts
 * (proxy-level gate) and anywhere else that needs to know what's protected.
 * Kept dependency-free so it stays safe to import on the Edge runtime.
 */
export const PROTECTED_ROUTE_PREFIXES = [
  "/dashboard",
  "/transactions",
  "/categories",
  "/budgets",
  "/recurring",
  "/reports",
  "/settings",
] as const;

export function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}
