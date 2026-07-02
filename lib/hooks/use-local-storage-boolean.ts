"use client";

import * as React from "react";

// A minimal external store per localStorage key, so multiple components
// reading the same key stay in sync and re-render on change — without
// resorting to a "read in useEffect" pattern (which causes an extra
// render pass and a lint violation for setState-in-effect).
const listeners = new Map<string, Set<() => void>>();

function getListeners(key: string): Set<() => void> {
  let set = listeners.get(key);
  if (!set) {
    set = new Set();
    listeners.set(key, set);
  }
  return set;
}

function subscribe(key: string, callback: () => void): () => void {
  const set = getListeners(key);
  set.add(callback);
  return () => set.delete(callback);
}

function emit(key: string) {
  getListeners(key).forEach((callback) => callback());
}

export function useLocalStorageBoolean(
  key: string,
  defaultValue = false
): [boolean, (next: boolean) => void] {
  const value = React.useSyncExternalStore(
    (callback) => subscribe(key, callback),
    () => localStorage.getItem(key) === "1",
    () => defaultValue
  );

  const setValue = React.useCallback(
    (next: boolean) => {
      localStorage.setItem(key, next ? "1" : "0");
      emit(key);
    },
    [key]
  );

  return [value, setValue];
}
