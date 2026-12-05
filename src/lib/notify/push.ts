/**
 * Web push to the parents' installed guide (Nissemor-guiden PWA).
 * Subscriptions live in the server-only kv key PUSH_KEY, one per device
 * (endpoint), with the types that device wants. Off without VAPID keys.
 */
import type { Store } from "@/lib/db";
import { dagFor, faseFor } from "@/lib/date-utils";
import { FAMILIE } from "@/lib/familie";
import { alleKoder, getOppdrag } from "@/lib/oppdrag";
import { MILESTONES, solvedDays } from "./events";
import { loggServer } from "@/lib/hendelser";
import { hentDag, kveldLinje } from "@/lib/framdrift";

/** Not in STATE_KEYS/SERVER_KEYS: never synced, survives a season reset. */
export const PUSH_KEY = "nissekomm-push";
export const PUSH_SENT_KEY = "nissekomm-push-sendt";
/** The «Venter på deg» elements the parents were last told about. */
export const PUSH_KO_KEY = "nissekomm-push-ko";

export const PUSH_TYPER = ["kveld", "kode", "feil", "agent"] as const;
export type PushType = (typeof PUSH_TYPER)[number];

export interface PushSub {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  typer: PushType[];
  lagt: string;
}

const pushPå = () =>
  !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);

export async function lesSubs(store: Store): Promise<PushSub[]> {
  const v = (await store.getState())[PUSH_KEY];
  return Array.isArray(v) ? (v as PushSub[]) : [];
}

// SSRF guard: web-push POSTs to the endpoint, so only the browser push services.
// FCM is exactly fcm.googleapis.com and jmt17.google.com (newer Chrome); no
// other googleapis.com/google.com host is a push service.
const PUSH_VERTER =
  /^(?:[a-z0-9-]+\.)*(?:push\.apple\.com|notify\.windows\.com)$|^(?:fcm\.googleapis\.com|jmt17\.google\.com|updates\.push\.services\.mozilla\.com)$/;
export function pushVert(endpoint: string): boolean {
  try {
    const u = new URL(endpoint);
    return u.protocol === "https:" && !u.port && PUSH_VERTER.test(u.hostname);
  } catch {
    return false;
  }
}

/** True when a text names a kid, the home or a word code (agent push filter). */
export function lekkerTekst(
  tekst: string,
  navn: string[],
  koder: string[],
): boolean {
  const t = tekst.toUpperCase();
  return (
    navn.some((n) => t.includes(n.toUpperCase())) ||
    koder
      .filter((k) => !/^\d{1,2}$/.test(k))
      // \\b is ASCII-only: a code starting or ending in Æ/Ø/Å would slip through.
      .some((k) =>
        new RegExp(
          `(?<![\\p{L}\\p{N}])${k.toUpperCase()}(?![\\p{L}\\p{N}])`,
          "u",
        ).test(t),
      )
  );
}

/** Validates a browser PushSubscription JSON plus chosen types. */
export function renskSub(body: Record<string, unknown>): PushSub | null {
  const s = body.subscription as Record<string, unknown> | undefined;
  const keys = s?.keys as Record<string, unknown> | undefined;
  const endpoint = s?.endpoint;
  if (
    typeof endpoint !== "string" ||
    !pushVert(endpoint) ||
    endpoint.length > 1000 ||
    typeof keys?.p256dh !== "string" ||
    typeof keys?.auth !== "string"
  )
    return null;
  const typer = Array.isArray(body.typer)
    ? PUSH_TYPER.filter((t) => (body.typer as unknown[]).includes(t))
    : [...PUSH_TYPER];
  return {
    endpoint,
    keys: { p256dh: keys.p256dh, auth: keys.auth },
    typer,
    lagt: new Date().toISOString(),
  };
}

const subsIn = (state: Record<string, unknown>): PushSub[] =>
  Array.isArray(state[PUSH_KEY]) ? (state[PUSH_KEY] as PushSub[]) : [];

// Under store.låst: no lost subscription when devices race, no version bump.
export async function lagreSub(store: Store, sub: PushSub) {
  await store.låst(async (tx) => {
    const liste = subsIn(tx.state).filter((s) => s.endpoint !== sub.endpoint);
    await tx.skriv({ [PUSH_KEY]: [...liste, sub].slice(-20) });
  });
}

export async function fjernSub(store: Store, ...endpoints: string[]) {
  await store.låst(async (tx) => {
    const liste = subsIn(tx.state);
    const ny = liste.filter((s) => !endpoints.includes(s.endpoint));
    if (ny.length !== liste.length) await tx.skriv({ [PUSH_KEY]: ny });
  });
}

export interface PushMelding {
  type: PushType;
  title: string;
  body: string;
  /** Opened on tap; must stay inside /nissemor-guide. */
  url?: string;
}

/** Sends to every device that wants `m.type`; drops gone subscriptions. Never throws. */
export async function sendPush(
  store: Store,
  m: PushMelding,
  kunEndpoint?: string,
): Promise<number> {
  if (!pushPå()) return 0;
  const webpush = (await import("web-push")).default;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:nissemor@nissekomm.no",
    process.env.VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
  const subs = (await lesSubs(store)).filter((s) =>
    kunEndpoint ? s.endpoint === kunEndpoint : s.typer.includes(m.type),
  );
  const payload = JSON.stringify({
    title: m.title,
    body: m.body,
    url: m.url ?? "/nissemor-guide",
    tag: m.type,
  });
  let ok = 0;
  const borte: string[] = [];
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(s, payload, { TTL: 3600 });
        ok++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) borte.push(s.endpoint);
        else console.error("[push] feilet", code ?? e);
      }
    }),
  );
  if (borte.length) await fjernSub(store, ...borte);
  return ok;
}

/** Oslo date (YYYY-MM-DD) and hour for a moment. */
export function osloNå(nå = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Oslo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(nå)
      .map((x) => [x.type, x.value]),
  );
  return {
    dato: `${p.year}-${p.month}-${p.day}`,
    måned: Number(p.month),
    dag: Number(p.day),
    time: Number(p.hour),
  };
}

/**
 * A checklist line that may show on a lock screen: no name, no code, and
 * nothing that can hold a piece of the puzzle (quoted text, frost and blank
 * marks, a capital letter standing alone, any number: number days hide their
 * figures in the house). Print file names carry digits and go the same way.
 */
const trygg = (t: string) =>
  !/[«»`"\u2744_\d]|(?<!\p{L})\p{Lu}(?!\p{L})/u.test(t) &&
  !lekkerTekst(t, [...FAMILIE.barn, FAMILIE.hjem], alleKoder());

const kort = (t: string, n = 44) =>
  t.length <= n ? t : `${t.slice(0, n).replace(/\s+\S*$/, "")}…`;

/**
 * Tonight's message: the evening before an advent day sets up that day. The
 * first two checklist lines that are safe to show, then «+N» for the rest.
 * Null outside that window, before 20:00, or when there is nothing to set up.
 * `idag` (how today went, framdrift.kveldLinje) is added only when it passes
 * `trygg`; otherwise it is left out.
 */
export function kveldMelding(
  nå: Date,
  ting: (dag: number) => string[],
  idag = "",
): PushMelding | null {
  const o = osloNå(nå);
  if (o.time < 20) return null;
  // Tomorrow's advent day (date-utils mapping): none when tomorrow has no day
  const m = osloNå(new Date(nå.getTime() + 24 * 3600_000));
  if (faseFor(m.måned, m.dag) !== "advent") return null;
  const dag = dagFor(m.måned, m.dag);
  const alle = ting(dag);
  if (!alle.length) return null;
  const vis = alle
    .filter(trygg)
    .slice(0, 2)
    .map((t) => kort(t));
  const rest = alle.length - vis.length;
  return {
    type: "kveld",
    title: `I kveld: dag ${dag}`,
    body:
      (vis.length
        ? vis.join(" · ") + (rest ? ` · +${rest}` : "")
        : `${alle.length} ting å sette opp til dag ${dag}.`) +
      (idag && trygg(idag) ? ` · I dag: ${idag}` : ""),
    url: `/nissemor-guide/dag/${dag}#kveld`,
  };
}

/**
 * A solved day on the lock screen: never the code, a milestone by number only,
 * and on bonus days that the bonus now waits for a parent's approval.
 */
export function kodeMelding(dag: number): PushMelding {
  const m = MILESTONES.findIndex((x) => x.dag === dag);
  const bonus = !!getOppdrag(dag)?.bonusoppdrag;
  return {
    type: "kode",
    title: `Dag ${dag} er løst`,
    body: [
      "Dagens kode er løst.",
      m >= 0 && `Milepæl ${m + 1} av ${MILESTONES.length} er nådd.`,
      bonus && "Bonusoppdraget venter på godkjenning.",
    ]
      .filter(Boolean)
      .join(" "),
    url: `/nissemor-guide/dag/${dag}${bonus ? "#bonus" : ""}`,
  };
}

/** From 19:00 Oslo on an advent day whose code is not solved: point to the hints. */
export function hintMelding(
  nå: Date,
  state: Record<string, unknown>,
): PushMelding | null {
  const o = osloNå(nå);
  if (o.time < 19 || faseFor(o.måned, o.dag) !== "advent") return null;
  const dag = dagFor(o.måned, o.dag);
  if (solvedDays(state["nissekomm-codes"]).has(dag)) return null;
  return {
    type: "kode",
    title: `Dag ${dag} er ikke løst`,
    body: "Dagens kode er ikke løst ennå. Hintene ligger i guiden.",
    url: `/nissemor-guide/dag/${dag}#hint`,
  };
}

/** The hint nudge, once per Oslo date. Returns whether it claimed today. */
export async function sendHint(store: Store, nå = new Date()) {
  const m = hintMelding(nå, await store.getState());
  if (!m) return false;
  const nøkkel = `${PUSH_SENT_KEY}:hint:${osloNå(nå).dato}`;
  if ((await store.hit(nøkkel, 36 * 3600_000)) > 1) return false;
  await sendPush(store, m);
  const o = osloNå(nå);
  await loggServer(store, "hint", { kilde: "push" }, dagFor(o.måned, o.dag));
  return true;
}

const KVELD_FORSØK = 3;

/** Today's engagement line; "" outside advent or when the log fails. */
async function idagLinje(store: Store, nå: Date) {
  const o = osloNå(nå);
  if (faseFor(o.måned, o.dag) !== "advent") return "";
  try {
    const dag = dagFor(o.måned, o.dag);
    const { state, hendelser, ramme } = await hentDag(store, dag);
    return kveldLinje(state, hendelser, dag, { ...ramme, idag: dag });
  } catch (e) {
    console.warn("[push] kveldlinje feilet", e);
    return "";
  }
}

/** Sends tonight's message once per Oslo date. Returns whether it sent now. */
export async function sendKveld(
  store: Store,
  ting: (dag: number) => string[],
  nå = new Date(),
): Promise<boolean> {
  if (!kveldMelding(nå, ting)) return false;
  const m = kveldMelding(nå, ting, await idagLinje(store, nå))!;
  const dato = osloNå(nå).dato;
  // The hit counter is atomic in Postgres: the first caller of the day wins.
  const nøkkel = `${PUSH_SENT_KEY}:${dato}`;
  // The hit claims the evening atomically; released when nothing was delivered.
  if ((await store.hit(nøkkel, 36 * 3600_000)) > 1) return false;
  if (await sendPush(store, m)) return true;
  // The minute timer calls again: three tries a day, then the claim stays.
  if ((await store.hit(`${nøkkel}:forsøk`, 36 * 3600_000)) < KVELD_FORSØK)
    await store.clearHits(nøkkel);
  else console.warn(`[push] kveld ${dato}: ingen levert, gir opp for i dag`);
  return false;
}

/** Lock-screen text for new elements in «Venter på deg»: a count, never a title. */
export const koMelding = (n: number): PushMelding => ({
  type: "agent",
  title: "Gjennomgang",
  body: n === 1 ? "1 ny i Gjennomgang" : `${n} nye i Gjennomgang`,
  url: "/nissemor-guide/gjennomgang",
});

/**
 * One «agent» push when «Venter på deg» in Gjennomgang has elements the parents
 * have not been told about, at most one an hour: later ones wait and are counted
 * in the next. `ids` is the queue now (venterIds). Returns how many it announced.
 */
export async function sendKo(store: Store, ids: string[]): Promise<number> {
  const lagre = (v: string[]) =>
    store.låst((tx) => tx.skriv({ [PUSH_KO_KEY]: v }));
  const kjent = (await store.getState())[PUSH_KO_KEY];
  // First run: what already waits is not news.
  if (!Array.isArray(kjent)) return (await lagre(ids), 0);
  const n = ids.filter((id) => !kjent.includes(id)).length;
  if (!n) {
    // Forget what left the queue, so a new version of it counts as new.
    if (kjent.length !== ids.length) await lagre(ids);
    return 0;
  }
  if ((await store.hit(`${PUSH_SENT_KEY}:ko`, 3600_000)) > 1) return 0;
  await lagre(ids);
  await sendPush(store, koMelding(n));
  return n;
}
