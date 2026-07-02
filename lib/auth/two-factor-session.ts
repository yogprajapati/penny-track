"use client";

import * as React from "react";

// Client-side persistence for a pending 2FA login, so a page reload while
// on the OTP-entry step resumes it instead of bouncing back to the
// password form. Only the challenge token and email are stored — never
// the password. sessionStorage (not localStorage) so this doesn't survive
// past the current browser tab session.
//
// The expiry stored here is a client-side display optimization only — the
// server independently enforces the real expiry on the challenge token
// (see lib/auth/challenge.ts) and will reject a stale token regardless of
// what the client believes.

const STORAGE_KEY = "pennytrack:2fa-pending";
const CLIENT_SIDE_TTL_MS = 10 * 60 * 1000;

export type PendingTwoFactor = { email: string; challengeToken: string };

const listeners = new Set<() => void>();

// `useSyncExternalStore` requires `getSnapshot` to return a referentially
// stable value when nothing has changed — returning a freshly-built object
// on every call (even with identical contents) makes React think the
// store changed on every render, which is an infinite render loop. This
// cache is invalidated only when `save`/`clear` actually write, so reads
// in between return the exact same reference.
let cached: PendingTwoFactor | null | undefined;

function computeFromStorage(): PendingTwoFactor | null {
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed.expiresAt !== "number" || parsed.expiresAt < Date.now()) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    if (typeof parsed.email !== "string" || typeof parsed.challengeToken !== "string") {
      return null;
    }
    return { email: parsed.email, challengeToken: parsed.challengeToken };
  } catch {
    return null;
  }
}

function readFromStorage(): PendingTwoFactor | null {
  if (cached === undefined) {
    cached = computeFromStorage();
  }
  return cached;
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function emit() {
  listeners.forEach((callback) => callback());
}

/**
 * Reactive read of the pending 2FA session, via `useSyncExternalStore` —
 * this avoids both a hydration mismatch (the server can't know what's in
 * sessionStorage, so it always renders the "no pending session" state,
 * exactly like the built-in `getServerSnapshot` fallback here) and the
 * extra render pass a "read in useEffect" pattern would cause.
 */
export function usePendingTwoFactor() {
  const value = React.useSyncExternalStore(subscribe, readFromStorage, () => null);

  const save = React.useCallback((data: PendingTwoFactor) => {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...data, expiresAt: Date.now() + CLIENT_SIDE_TTL_MS })
    );
    cached = undefined;
    emit();
  }, []);

  const clear = React.useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    cached = undefined;
    emit();
  }, []);

  return [value, save, clear] as const;
}
