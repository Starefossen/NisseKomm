/**
 * Engagement events from the kids' screens (docs/prd-engasjement.md §3): kept
 * in memory and sent in batches to POST /api/hendelser. No localStorage queue:
 * a lost batch is acceptable, and the game never waits on one. The server
 * checks every field, sets day and time, and refuses codes.
 */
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

export function send(beacon = false) {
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

/**
 * Time in one window. With `okt` (one id per open window) updates to the same
 * session merge here and on the server into one row; each update stays under
 * the server's 300 s cap. Without it, the same window within 5 s adds on.
 */
export function meldVindu(
  vindu: string,
  sek: number,
  spiller?: string | null,
  okt?: string,
) {
  const nå = Date.now();
  const s = Math.round(sek);
  const sist = okt
    ? kø.findLast((h) => h.type === "vindu" && h.okt === okt)
    : kø.at(-1);
  const maks = okt ? 300 : 3600;
  if (
    sist?.type === "vindu" &&
    sist.vindu === vindu &&
    Number(sist.sek) + s <= maks &&
    (okt || nå - (sist._slutt ?? 0) - sek * 1000 < 5000)
  ) {
    sist.sek = Number(sist.sek) + s;
    sist._slutt = nå;
    return;
  }
  meldHendelse({
    type: "vindu",
    vindu,
    sek: Math.min(maks, s),
    spiller,
    ...(okt ? { okt } : {}),
  });
  const ny = kø.at(-1);
  if (ny) ny._slutt = nå;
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
