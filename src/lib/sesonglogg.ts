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
/** Day-page sections a note can be about; none = the whole day. */
export const LOGG_SEKSJONER = [
  "kveld",
  "gaatekart",
  "rampestrek",
  "hint",
] as const;
export type Loggseksjon = (typeof LOGG_SEKSJONER)[number];

/** Hans' notes on how a day went with the kids. Not a media verdict. */
export interface Loggpost {
  id: string;
  dag: number;
  tekst: string;
  tags?: string[];
  seksjon?: Loggseksjon;
  av: "Hans" | "guide";
  tid: string;
  endret?: string;
  slettet?: true;
}

/** Advent days FØRSTE_DAG–24 only (the days the guide has a day view for). */
export const gyldigDag = (d: unknown): d is number =>
  typeof d === "number" && Number.isInteger(d) && d >= FØRSTE_DAG && d <= 24;

/** Text, tags and section from a body; null when the text or section is invalid. */
function felt(body: Record<string, unknown>) {
  const tekst = typeof body.tekst === "string" ? body.tekst.trim() : "";
  const s = body.seksjon ?? null;
  if (!tekst || tekst.length > MAKS_TEGN) return null;
  if (s !== null && !LOGG_SEKSJONER.includes(s as Loggseksjon)) return null;
  const tags = Array.isArray(body.tags)
    ? LOGG_TAGGER.filter((t) => (body.tags as unknown[]).includes(t))
    : [];
  return { tekst, tags, seksjon: s as Loggseksjon | null };
}

const medFelt = (p: Loggpost, f: NonNullable<ReturnType<typeof felt>>) => {
  const ny: Loggpost = { ...p, tekst: f.tekst };
  delete ny.tags;
  delete ny.seksjon;
  if (f.tags.length) ny.tags = f.tags;
  if (f.seksjon) ny.seksjon = f.seksjon;
  return ny;
};

export function renskPost(
  body: Record<string, unknown>,
  nå = new Date(),
): Loggpost | null {
  const f = felt(body);
  if (!gyldigDag(body.dag) || !f) return null;
  return medFelt(
    {
      id: crypto.randomUUID(),
      dag: body.dag,
      tekst: "",
      av: "guide",
      tid: nå.toISOString(),
    },
    f,
  );
}

const iState = (s: Record<string, unknown>) =>
  Array.isArray(s[SESONGLOGG_KEY]) ? (s[SESONGLOGG_KEY] as Loggpost[]) : [];

/** Newest first; deleted entries only with alle. */
export async function lesLogg(
  store: Store,
  dag?: number,
  alle = false,
): Promise<Loggpost[]> {
  return iState(await store.getState()).filter(
    (p) => (alle || !p.slettet) && (dag === undefined || p.dag === dag),
  );
}

// Under store.låst: two saves at the same instant both land (as push subscriptions do).
export async function lagrePost(store: Store, p: Loggpost) {
  await store.låst((tx) =>
    tx.skriv({ [SESONGLOGG_KEY]: [p, ...iState(tx.state)].slice(0, MAKS) }),
  );
}

/** Edit (body with tekst/tags/seksjon) or soft-delete (body null); null when the id is unknown or invalid. */
export function endrePost(
  store: Store,
  id: unknown,
  body: Record<string, unknown> | null,
  nå = new Date(),
): Promise<Loggpost | null> {
  return store.låst(async (tx) => {
    const l = iState(tx.state);
    const i = l.findIndex((p) => p.id === id && !p.slettet);
    const f = body && felt(body);
    if (i < 0 || (body && !f)) return null;
    const ny: Loggpost = {
      ...(f ? medFelt(l[i], f) : { ...l[i], slettet: true as const }),
      endret: nå.toISOString(),
    };
    await tx.skriv({ [SESONGLOGG_KEY]: l.map((p, j) => (j === i ? ny : p)) });
    return ny;
  });
}

export const loggLinje = (p: Loggpost) =>
  `LOGG dag ${p.dag}${p.seksjon ? ` [${p.seksjon}]` : ""} | ${p.tid.slice(0, 16)} ${p.av}${p.tags?.length ? ` [${p.tags.join(", ")}]` : ""}${p.endret ? " (endret)" : ""}${p.slettet ? " (slettet)" : ""} | ${p.tekst.replace(/\s+/g, " ")}`;
