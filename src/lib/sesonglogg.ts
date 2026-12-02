import type { Store } from "@/lib/db";
import { FØRSTE_DAG } from "@/lib/date-utils";

/** Server-only kv key (not in STATE_KEYS, so /api/state never serves it). */
export const SESONGLOGG_KEY = "nissekomm-sesonglogg";
const MAKS = 500;
export const MAKS_TEGN = 2000;
export const LOGG_TAGGER = [
  "for lett",
  "for vanskelig",
  "fant ikke",
  "elsket",
  "neste år",
] as const;

/** Hans' notes on how a day went with the kids. Not a media verdict. */
export interface Loggpost {
  id: string;
  dag: number;
  tekst: string;
  tags?: string[];
  av: "Hans" | "guide";
  tid: string;
}

/** Advent days FØRSTE_DAG–24 only (the days the guide has a day view for). */
export const gyldigDag = (d: unknown): d is number =>
  typeof d === "number" && Number.isInteger(d) && d >= FØRSTE_DAG && d <= 24;

export function renskPost(
  body: Record<string, unknown>,
  nå = new Date(),
): Loggpost | null {
  const tekst = typeof body.tekst === "string" ? body.tekst.trim() : "";
  if (!gyldigDag(body.dag) || !tekst || tekst.length > MAKS_TEGN) return null;
  const tags = Array.isArray(body.tags)
    ? LOGG_TAGGER.filter((t) => (body.tags as unknown[]).includes(t))
    : [];
  return {
    id: crypto.randomUUID(),
    dag: body.dag,
    tekst,
    ...(tags.length ? { tags } : {}),
    av: "guide",
    tid: nå.toISOString(),
  };
}

/** Newest first. */
export async function lesLogg(store: Store, dag?: number): Promise<Loggpost[]> {
  const v = (await store.getState())[SESONGLOGG_KEY];
  const l = Array.isArray(v) ? (v as Loggpost[]) : [];
  return dag === undefined ? l : l.filter((p) => p.dag === dag);
}

// shortcut: read-modify-write, two saves in the same instant can lose one; one family, fine.
export async function lagrePost(store: Store, p: Loggpost) {
  await store.putState(
    SESONGLOGG_KEY,
    [p, ...(await lesLogg(store))].slice(0, MAKS),
  );
}

export const loggLinje = (p: Loggpost) =>
  `LOGG dag ${p.dag} | ${p.tid.slice(0, 16)} ${p.av}${p.tags?.length ? ` [${p.tags.join(", ")}]` : ""} | ${p.tekst.replace(/\s+/g, " ")}`;
