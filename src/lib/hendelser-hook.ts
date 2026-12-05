"use client";

import { useEffect } from "react";
import { meldVindu, send } from "./hendelser-klient";

/**
 * Measures how long `vindu` is open while the page is visible, and sends it
 * when the window closes or the page hides (visibilitychange, pagehide and
 * sendBeacon, so iPad Safari sends it too).
 */
export function useVinduTid(
  vindu: string | null,
  spiller?: (vindu: string) => string | null | undefined,
) {
  useEffect(() => {
    if (!vindu) return;
    // One id per open window: the server grows one row instead of one a minute.
    const okt = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    let fra: number | null =
      document.visibilityState === "visible" ? Date.now() : null;
    const stopp = () => {
      if (fra === null) return;
      meldVindu(vindu, (Date.now() - fra) / 1000, spiller?.(vindu), okt);
      fra = null;
    };
    const synlig = () => {
      if (document.visibilityState === "hidden") {
        stopp();
        send(true);
      } else fra ??= Date.now();
    };
    // A window left open still counts: book the time so far every minute.
    const minutt = setInterval(() => {
      if (fra === null) return;
      stopp();
      fra = Date.now();
    }, 60_000);
    const skjul = () => {
      stopp();
      send(true);
    };
    document.addEventListener("visibilitychange", synlig);
    window.addEventListener("pagehide", skjul);
    return () => {
      document.removeEventListener("visibilitychange", synlig);
      window.removeEventListener("pagehide", skjul);
      clearInterval(minutt);
      stopp();
    };
    // spiller is read at close time; a new function each render must not restart the clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vindu]);
}
