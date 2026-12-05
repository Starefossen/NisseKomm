/**
 * Engagement events (docs/prd-engasjement.md): where the kids went and how it
 * went, never a code. The kid session writes most of them, so everything it
 * sends is untrusted: types, ids and numbers are checked against the game's
 * own data, the server sets day and time, and no field takes free text.
 */
import "server-only";
import statisk from "@/data/statisk_innhold.json";
import tidbits from "@/data/tidbits.json";
import { KAPITLER } from "@/components/windows/nissespill/kapitler";
import { ETAPPER } from "@/components/windows/snofall-tv/slede";
import { STEDER } from "@/components/windows/snofall-tv/vidda";
import { effektivDag, FØRSTE_DAG, getServerDate } from "./date-utils";
import { FAMILIE } from "./familie";
import { SEASON } from "./storage-adapter";
import type { NyHendelse, Store } from "./db";

/** Desktop window ids (page.tsx `openWindow`); hendelser.test.ts checks the list against page.tsx. */
export const VINDUER = [
  "nissemail",
  "kodeterminal",
  "nissenet",
  "kalender",
  "nissemusikk",
  "nissekrypto",
  "symbolskanner",
  "nordpol_tv",
  "brevfugler",
  "nissestats",
  "eventyr-oversikt",
  "runetavle",
  "nissespill",
  "sledeflukt",
  "dagbok",
] as const;

/** Batch limits (PRD §4.2). The body itself is capped at 16 KB by readJsonBody. */
export const MAKS_PER_BUNT = 50;
export const MAKS_KALL_PER_MIN = 30;
/** Seconds one `vindu` update with a session id may add. */
export const MAKS_ØKT_SEK = 300;

type FilNode = { navn: string; type: string; barn?: FilNode[] };
const FILER = new Set<string>([
  ...(function alle(n: FilNode[]): string[] {
    return n.flatMap((f) => (f.type === "fil" ? [f.navn] : alle(f.barn ?? [])));
  })(statisk.filer as FilNode[]),
  ...tidbits.nissenet.filer.map((f) => f.navn),
]);

const heltall = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
const en = <T>(liste: readonly T[], v: unknown): v is T =>
  liste.includes(v as T);
const kap = (n: unknown) => KAPITLER.find((k) => k.n === n);

/** Per kid-writable type: the cleaned extra fields, or null to refuse the batch. */
const FELT: Record<
  string,
  (b: Record<string, unknown>) => Record<string, unknown> | null
> = {
  // With a session id (one open window) one update is at most 5 min; the
  // store adds it to that session's row. Without one: an older client.
  vindu: (b) =>
    !en(VINDUER, b.vindu)
      ? null
      : b.okt === undefined
        ? heltall(b.sek, 0, 3600)
          ? { vindu: b.vindu, sek: b.sek }
          : null
        : typeof b.okt === "string" &&
            /^[a-z0-9]{16}$/.test(b.okt) &&
            heltall(b.sek, 0, MAKS_ØKT_SEK)
          ? { vindu: b.vindu, sek: b.sek, okt: b.okt }
          : null,
  video_ferdig: (b) =>
    typeof b.video === "string" &&
    /^dag-\d\d$/.test(b.video) &&
    heltall(Number(b.video.slice(4)), FØRSTE_DAG, 24)
      ? { video: b.video }
      : null,
  epost_lest: (b) =>
    heltall(b.epost, FØRSTE_DAG, 24) ? { epost: b.epost } : null,
  nissenet_fil: (b) =>
    typeof b.fil === "string" && FILER.has(b.fil) ? { fil: b.fil } : null,
  ugle_scene: (b) =>
    kap(b.kap)?.scener.some((s) => s.id === b.scene)
      ? { kap: b.kap, scene: b.scene }
      : null,
  ugle_gaate: (b) =>
    kap(b.kap)?.gaater.some((g) => g.id === b.gaate) &&
    en(["løst", "feil"], b.utfall)
      ? { kap: b.kap, gaate: b.gaate, utfall: b.utfall }
      : null,
  slede_tur: (b) =>
    ETAPPER.some((e) => e.id === b.etappe) &&
    heltall(b.poeng, 0, 1_000_000) &&
    typeof b.fullført === "boolean"
      ? { etappe: b.etappe, poeng: b.poeng, fullført: b.fullført }
      : null,
  fri_sted: (b) =>
    STEDER.some((s) => s.id === b.sted) ? { sted: b.sted } : null,
  tv_kanal: (b) => (heltall(b.kanal, 1, 4) ? { kanal: b.kanal } : null),
};

/** Today's game day on the server (MCP skip_day offset included). */
export const serverDag = (state: Record<string, unknown>) =>
  effektivDag(getServerDate(state["day-offset"]));

/**
 * A batch from a screen, cleaned, or a status for the whole batch. The kid
 * session may send only FELT's types; `kode`, `innlogging` and `hint` from a
 * kid are refused. Only a parent session may send `hint` (the guide's
 * one-tap), for a day of its choosing, and a parent session alone may send
 * nothing else. Client `dag` and `t` are ignored.
 */
export function renskBunt(
  body: Record<string, unknown>,
  rolle: { kid: boolean; parent: boolean },
  dag: number,
): NyHendelse[] | 400 | 413 {
  const liste = body.hendelser;
  if (!Array.isArray(liste) || !liste.length) return 400;
  if (liste.length > MAKS_PER_BUNT) return 413;
  const ut: NyHendelse[] = [];
  for (const h of liste as Record<string, unknown>[]) {
    if (!h || typeof h !== "object") return 400;
    const felles = {
      sesong: SEASON,
      dag,
      type: String(h.type),
      skjerm:
        typeof h.skjerm === "string" && /^[a-z0-9]{1,16}$/.test(h.skjerm)
          ? h.skjerm
          : "",
      spiller: en(FAMILIE.barn, h.spiller) ? (h.spiller as string) : "",
    };
    if (h.type === "hint" && rolle.parent) {
      ut.push({
        ...felles,
        dag: heltall(h.dag, FØRSTE_DAG, 24) ? h.dag : dag,
        spiller: "",
        data: { kilde: "forelder" },
      });
      continue;
    }
    const data =
      rolle.kid && Object.hasOwn(FELT, String(h.type))
        ? FELT[String(h.type)](h)
        : null;
    if (!data) return 400;
    ut.push({ ...felles, data });
  }
  return ut;
}

/** Writes and never throws: the game must not stop for an event (PRD §4.4). */
export async function skrivHendelser(store: Store, liste: NyHendelse[]) {
  try {
    await store.leggTilHendelser(liste);
    return true;
  } catch (e) {
    console.warn("[hendelser] kunne ikke lagre", e);
    return false;
  }
}

/** A server-side event (`kode`, `innlogging`, `hint` from push). */
export async function loggServer(
  store: Store,
  type: "kode" | "innlogging" | "hint",
  data: Record<string, unknown> = {},
  dag?: number,
) {
  try {
    const d = dag ?? serverDag(await store.getState());
    await skrivHendelser(store, [
      { sesong: SEASON, dag: d, type, skjerm: "", spiller: "", data },
    ]);
  } catch (e) {
    console.warn("[hendelser] serverhendelse feilet", e);
  }
}
