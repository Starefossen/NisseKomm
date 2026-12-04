"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { getCurrentDate, getCurrentDay } from "@/lib/date-utils";
import type { FrostModeLevel } from "@/lib/frost";
import { LandsbySpiller } from "@/components/windows/snofall-tv/LandsbySpiller";
import {
  CHANNELS,
  FREQ_HOME,
  channelEffects,
} from "@/components/windows/snofall-tv/channels";
import type { Vær } from "@/components/windows/snofall-tv/vaer";
import { settMediaSignaturer } from "@/lib/media";
import { gammelWebKit } from "@/lib/gammel-webkit";

interface Props {
  day: number;
  solved: boolean;
  frost: number;
  mode: FrostModeLevel;
  vær: Vær | null;
  signaturer: Record<string, string>;
  cover: boolean;
}

const ingen = () => () => {};

// A picture that has not moved for this long while it should play is remounted.
const STOPP_MS = 60_000;

export function KioskLandsby({
  day,
  solved,
  frost,
  mode,
  vær,
  signaturer,
  cover,
}: Props) {
  // Before any mediaUrl() below; kept across refreshes so URLs stay stable.
  settMediaSignaturer(signaturer);
  // Signed URLs exist only in the browser: render the player there, never on the server.
  const klient = useSyncExternalStore(
    ingen,
    () => true,
    () => false,
  );

  const [nøkkel, setNøkkel] = useState(0);
  const [, setTikk] = useState(0);
  const sist = useRef({ t: -1, ved: 0 });
  const vakt = useRef(true);
  const router = useRouter();

  useEffect(() => {
    const start = getCurrentDay();
    let lastes = false;
    let igjen: ReturnType<typeof setTimeout> | undefined;
    // Reload only once the server answers, never onto the browser's error page.
    const lastPåNytt = (vent: number) =>
      // Own URL: in the iframe ?k= is the only key (no cookie).
      fetch(location.pathname + location.search, {
        method: "HEAD",
        cache: "no-store",
      })
        .then((r) => {
          if (!r.ok) throw new Error(String(r.status));
          location.reload();
        })
        .catch(() => {
          igjen = setTimeout(
            () => lastPåNytt(Math.min(vent * 2, 300_000)),
            vent,
          );
        });
    fetch("/api/kiosk", { method: "POST" }).catch(() => {});
    sist.current.ved = performance.now();
    const id = setInterval(() => {
      // A new day reloads everything, so the day's clips and loop come fresh.
      // Also before the signed media URLs (24 h) run out.
      const gammel = performance.now() > 23 * 3600_000;
      if ((getCurrentDay() !== start || gammel) && !lastes) {
        lastes = true;
        lastPåNytt(30_000);
      }
      setTikk((n) => n + 1);
      const stopp = performance.now() - sist.current.ved > STOPP_MS;
      if (!document.hidden && vakt.current && stopp) {
        sist.current.ved = performance.now();
        setNøkkel((n) => n + 1);
      }
    }, 10_000);
    // Solve, frost mode and weather come from the server: re-render, no remount.
    const frisk = setInterval(() => router.refresh(), 5 * 60_000);
    const online = () => setNøkkel((n) => n + 1);
    window.addEventListener("online", online);
    return () => {
      clearInterval(id);
      clearInterval(frisk);
      clearTimeout(igjen);
      window.removeEventListener("online", online);
    };
  }, [router]);

  const hour = getCurrentDate().getHours();
  const fx = channelEffects(1, FREQ_HOME, {
    day,
    solved,
    frost,
    mode,
    thawed: 4,
    hour,
  });
  // Frozen (day 21) and reduced motion stop the video on purpose: no watchdog then.
  useEffect(() => {
    vakt.current =
      !fx.frozen && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  return (
    // Inline layout: iOS 15.0–15.3 drops Tailwind v4's @layer rules (cascade layers need Safari 15.4).
    <div
      className="cursor-none"
      style={{
        position: "fixed",
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        zIndex: 100,
        background: "#000",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={cover ? { width: "100%", height: "100%" } : undefined}
        className={
          // cover: fill the panel; LiveCam cover-fits the video and its overlays alike.
          cover
            ? "w-full h-full"
            : "aspect-video w-full max-h-full max-w-[calc(100dvh*16/9)]"
        }
      >
        {klient && (
          <LandsbySpiller
            key={nøkkel}
            day={day}
            solved={solved}
            hour={hour}
            label={`K1 ${CHANNELS[0].name}`}
            fx={{ ...fx, utenOsd: true }}
            vær={vær}
            enkel={gammelWebKit(navigator.userAgent)}
            onTid={(t) => {
              if (t !== sist.current.t) sist.current.ved = performance.now();
              sist.current.t = t;
            }}
          />
        )}
      </div>
    </div>
  );
}
