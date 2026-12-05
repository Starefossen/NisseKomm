/**
 * Engagement events from the kids' screens (docs/prd-engasjement.md §3): kept
 * in memory and sent in batches to POST /api/hendelser. No localStorage queue:
 * a lost batch is acceptable, and the game never waits on one. The server
 * checks every field, sets day and time, and refuses codes.
 */
import { useEffect } from "react";
import { StorageManager } from "./storage";
import { fyll } from "./navn";
import { kapittel } from "@/components/windows/nissespill/kapitler";
import type { EventyrSave } from "./storage";

type Ut = { type: string; spiller?: string | null } & Record<string, unknown>;
type IKø = Ut & { _slutt?: number };

const MAKS = 50;
const MAKS_KØ = 200;
const VENT_MS = 10_000;
let kø: IKø[] = [];
let tidtaker: ReturnType<typeof setTimeout> | undefined;

const ren = ({ _slutt, ...h }: IKø) => (void _slutt, h);

function send(beacon = false) {
  clearTimeout(tidtaker);
  tidtaker = undefined;
  if (!kø.length) return;
  const bunt = kø.splice(0, MAKS);
  const body = JSON.stringify({ hendelser: bunt.map(ren) });
  if (
    beacon &&
    navigator.sendBeacon?.(
      "/api/hendelser",
      new Blob([body], { type: "application/json" }),
    )
  ) {
    if (kø.length) send(true);
    return;
  }
  fetch("/api/hendelser", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  })
    .then((r) => {
      // Server or limit trouble: keep them for the next call. 400/401/413: drop.
      if (r.status >= 500 || r.status === 429) tilbake(bunt);
    })
    .catch(() => tilbake(bunt));
  if (kø.length) planlegg();
}

function tilbake(bunt: IKø[]) {
  kø = [...bunt, ...kø].slice(-MAKS_KØ);
  planlegg();
}

function planlegg() {
  tidtaker ??= setTimeout(() => send(), VENT_MS);
}

/** Queues one event; the server refuses unknown types and ids. */
export function meldHendelse(h: Ut) {
  // Dev pages (/dev/sledeflukt and the like) play the games without being play.
  if (typeof window === "undefined" || location.pathname.startsWith("/dev"))
    return;
  const { spiller, ...rest } = h;
  kø.push({
    ...rest,
    skjerm: StorageManager.getSkjermId(),
    ...(spiller ? { spiller: fyll(spiller) } : {}),
  });
  if (kø.length > MAKS_KØ) kø = kø.slice(-MAKS_KØ);
  if (kø.length >= MAKS) send();
  else planlegg();
}

/** Time in one window; the same window again within 5 s adds to the last one. */
export function meldVindu(vindu: string, sek: number, spiller?: string | null) {
  const nå = Date.now();
  const s = Math.round(sek);
  const sist = kø.at(-1);
  if (
    sist?.type === "vindu" &&
    sist.vindu === vindu &&
    nå - (sist._slutt ?? 0) - sek * 1000 < 5000
  ) {
    sist.sek = Math.min(3600, Number(sist.sek) + s);
    sist._slutt = nå;
    return;
  }
  meldHendelse({ type: "vindu", vindu, sek: Math.min(3600, s), spiller });
  const ny = kø.at(-1);
  if (ny) ny._slutt = nå;
}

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
    let fra: number | null =
      document.visibilityState === "visible" ? Date.now() : null;
    const stopp = () => {
      if (fra === null) return;
      meldVindu(vindu, (Date.now() - fra) / 1000, spiller?.(vindu));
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

/** Ugleposten: scene changes, solved goals and wrong tries, from two saves. */
export function meldEventyr(før: EventyrSave | null, etter: EventyrSave) {
  const kap = kapittel(etter.kapittel);
  const spiller = etter.skjerm?.navn || null;
  const k = etter.kapittel;
  if (før?.kapittel !== k || før.sceneId !== etter.sceneId)
    meldHendelse({ type: "ugle_scene", kap: k, scene: etter.sceneId, spiller });
  // A resumed chapter brings its parked flags back; those are not news.
  const gamle = new Set(
    før?.kapittel === k ? før.flags : (før?.parkert?.[k]?.flags ?? []),
  );
  for (const g of kap?.gaater ?? [])
    if (etter.flags.includes(g.ferdig) && !gamle.has(g.ferdig))
      meldHendelse({
        type: "ugle_gaate",
        kap: k,
        gaate: g.id,
        utfall: "løst",
        spiller,
      });
  for (const [g, n] of Object.entries(etter.feil ?? {}))
    if (kap?.gaater.some((x) => x.id === g) && n > (før?.feil?.[g] ?? 0))
      meldHendelse({
        type: "ugle_gaate",
        kap: k,
        gaate: g,
        utfall: "feil",
        spiller,
      });
}
