"use client";

import { useEffect } from "react";

/** Registers the guide's service worker (scope /nissemor-guide/ only; the kids' app gets none). */
export function PwaRegistrering() {
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !window.isSecureContext) return;
    // Dev serves /_next/static without content hashes: a cache-first worker
    // would keep stale CSS on the phone, so dev drops any worker instead.
    if (process.env.NODE_ENV !== "production") {
      void navigator.serviceWorker
        .getRegistrations()
        .then((r) => r.forEach((x) => void x.unregister()))
        .catch(() => {});
      return;
    }
    navigator.serviceWorker
      .register("/nissemor-guide/sw.js", { scope: "/nissemor-guide/" })
      .catch(() => {});
  }, []);
  return null;
}
