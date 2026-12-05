/**
 * The one read model for the kids' progress and engagement
 * (docs/prd-engasjement.md §4.3): the guide's day view and Sesongkart, the
 * evening push, MCP and Varden all read it. It reads the synced state and
 * the event store; events only add to what the state already says. A day
 * before the first event is unknown («–»), never 0.
 */
import "server-only";
import eventyr from "@/data/eventyr.json";
import { getAllOppdrag } from "./oppdrag";
import { solvedDays } from "./mcp/tools";
import { lagMinner } from "./minner";
import { erFullfort, erPaabegynt } from "@/components/windows/nissespill/motor";
import type { EventyrSave } from "./storage";
import { ETAPPER } from "@/components/windows/snofall-tv/slede";
import { KAPITLER } from "@/components/windows/nissespill/kapitler";
import { FJAER_MAAL, opplasingerPaaDag } from "./opplasinger";
import { FØRSTE_DAG } from "./date-utils";
import { FAMILIE } from "./familie";
import { SEASON } from "./storage-adapter";
import {
  HENDELSE_TAK,
  type Hendelse,
  type HendelseSøk,
  type Store,
} from "./db";
import { serverDag } from "./hendelser";

export type Framdrift = "ferdig" | "paagaar" | "ikke";
type BaneStatus = Record<string, { status: Framdrift; detalj: string }>;

/**
 * The kids' real progress for the Sesongkart, from the synced state. Lanes are
 * keyed by the same `tittel` as `sesongLinje().baner`. Never a code: only days,
 * counts and names leave here, whatever `fasit` says.
 */
export function sesongFramdrift(state: Record<string, unknown>) {
  const liste = (k: string): unknown[] =>
    Array.isArray(state[k]) ? (state[k] as unknown[]) : [];
  const lost = [...solvedDays(state)]
    .filter((d) => d >= 1 && d <= 24)
    .sort((a, b) => a - b);
  const feil = Object.fromEntries(
    Object.entries((state["nissekomm-failed-attempts"] ?? {}) as object)
      .map(([d, n]) => [Number(d), Number(n)] as const)
      .filter(([d, n]) => d >= 1 && d <= 24 && n > 0),
  );
  const st = (ferdig: boolean, detalj: string, paagaar = false) => ({
    status: (ferdig ? "ferdig" : paagaar ? "paagaar" : "ikke") as Framdrift,
    detalj,
  });

  const save = (state["nissekomm-eventyr"] ?? null) as EventyrSave | null;
  const fjaer = save?.fjaer ?? [];
  const ugleposten: BaneStatus = {};
  for (const k of KAPITLER) {
    const f = fjaer.filter((x) => x.startsWith(`${k.n}:`)).length;
    const ferdig = erFullfort(save, k);
    const paa = erPaabegynt(save, k);
    ugleposten[`K${k.n} ${k.tittel}`] = st(
      ferdig,
      `${ferdig ? "Fullført" : paa ? "Påbegynt" : "Ikke startet"} · ${f} fjær funnet her`,
      paa,
    );
  }

  const { familie, spillere } = lagMinner({
    sesong: 0,
    arkivert: "",
    data: state,
  }).rekorder;
  const sledeflukt: BaneStatus = {};
  for (const e of ETAPPER) {
    const per = Object.entries(spillere)
      .filter(([, r]) => r[e.id])
      .map(
        ([navn, r]) =>
          `${navn} ${r[e.id].poeng} p (${r[e.id].bjeller} bjeller)`,
      );
    const fam = familie[e.id];
    sledeflukt[e.navn] = st(
      !!fam || per.length > 0,
      fam
        ? [
            `Familiens beste ${fam.poeng} p (${fam.bjeller} bjeller)`,
            ...per,
          ].join(" · ")
        : per.join(" · ") || "Ikke fløyet",
    );
  }

  const funnet = new Set(
    liste("nissekomm-collected-symbols").map((x) =>
      String((x as { symbolId?: unknown })?.symbolId ?? ""),
    ),
  );
  const dekryptert = new Set(liste("nissekomm-solved-decryptions").map(String));
  const symboler: BaneStatus = {};
  const krypto: BaneStatus = {};
  let kn = 0;
  for (const q of getAllOppdrag()) {
    const c = q.symbol_clue;
    if (c)
      symboler[c.description.split(" funnet")[0]] = st(
        funnet.has(c.symbolId),
        funnet.has(c.symbolId) ? "Kortet er funnet" : "Kortet mangler",
      );
    const k = q.decryption_challenge;
    if (k)
      krypto[`NisseKrypto ${++kn}`] = st(
        dekryptert.has(k.challengeId),
        dekryptert.has(k.challengeId) ? "Løst" : "Ikke løst",
      );
  }

  return {
    lost,
    sisteLost: lost.at(-1) ?? 0,
    feil,
    bonus: liste("nissekomm-bonusoppdrag-completed").map(Number),
    milepaeler: eventyr.eventyr[0].milepaeler
      .map((m, i) => (lost.includes(m.dag) ? `M${i + 1}` : ""))
      .filter(Boolean),
    fjaer: { funnet: fjaer.length, maal: FJAER_MAAL },
    symboler: {
      funnet: Object.values(symboler).filter((x) => x.status === "ferdig")
        .length,
      av: Object.keys(symboler).length,
    },
    baner: { ugleposten, sledeflukt, symboler, krypto },
  };
}

/** A window counts as opened after this many seconds in a day (Hans 5.12, PRD §13). */
export const ÅPNET_SEK = 10;
export const FAMILIEN = "familien";

const VINDU_NAVN: Record<string, string> = {
  nissemail: "NisseMail",
  kodeterminal: "Kodeterminalen",
  nissenet: "NisseNet",
  kalender: "Kalenderen",
  nissemusikk: "NisseMusikk",
  nissekrypto: "NisseKrypto",
  symbolskanner: "Symbolskanneren",
  nordpol_tv: "Snøfall TV",
  brevfugler: "Brevfugler",
  nissestats: "NisseStats",
  "eventyr-oversikt": "Eventyret",
  runetavle: "Runetavla",
  nissespill: "Ugleposten",
  sledeflukt: "Sledeflukt",
  dagbok: "Dagbok",
};

/** First day with any event; null before the log has anything. */
const loggStart = (h: Hendelse[]) =>
  h.reduce<number | null>(
    (m, x) => (x.dag >= FØRSTE_DAG && (m === null || x.dag < m) ? x.dag : m),
    null,
  );

// Letters store `from` as a name, or a browser token from an older build.
const brevNavn = (s: string) => {
  const m = /^\{\{[Bb]([123])\^?\}\}$/.exec(s);
  return m ? FAMILIE.barn[Number(m[1]) - 1] : s;
};

const feilKoder = (state: Record<string, unknown>, dag: number) =>
  Number(
    ((state["nissekomm-failed-attempts"] ?? {}) as Record<string, unknown>)[
      dag
    ] ?? 0,
  ) || 0;

/** Known for a day: the log had begun, and the day is not ahead of today. */
type Ramme = { start?: number | null; idag?: number };

/** The four evening questions for one day (PRD §1). */
export function dagBilde(
  state: Record<string, unknown>,
  hendelser: Hendelse[],
  dag: number,
  r: Ramme = {},
) {
  const start = r.start === undefined ? loggStart(hendelser) : r.start;
  const kjent =
    start !== null && dag >= start && dag <= (r.idag ?? serverDag(state));
  const idag = hendelser.filter((h) => h.dag === dag);

  const tid = new Map<string, { sek: number; spillere: Set<string> }>();
  for (const h of idag.filter((x) => x.type === "vindu")) {
    const v = String(h.data.vindu);
    const t = tid.get(v) ?? { sek: 0, spillere: new Set<string>() };
    t.sek += Number(h.data.sek) || 0;
    t.spillere.add(h.spiller || FAMILIEN);
    tid.set(v, t);
  }
  const aapnet = [...tid]
    .filter(([, t]) => t.sek >= ÅPNET_SEK)
    .sort(([, a], [, b]) => b.sek - a.sek)
    .map(([vindu, t]) => ({
      vindu,
      navn: VINDU_NAVN[vindu] ?? vindu,
      min: Math.round(t.sek / 60),
      spillere: [...t.spillere],
    }));
  const åpne = new Set(aapnet.map((a) => a.vindu));
  const lost = solvedDays(state).has(dag);
  const hoppetOver = kjent
    ? [
        ...new Map(
          opplasingerPaaDag(dag)
            .filter((o) => (!o.etterKode || lost) && !åpne.has(o.vindu))
            .map((o) => [o.vindu, o.navn]),
        ).values(),
      ]
    : [];

  const løsteGåter = new Set(
    hendelser
      .filter((h) => h.type === "ugle_gaate" && h.data.utfall === "løst")
      .map((h) => `${h.data.kap}:${h.data.gaate}`),
  );
  const ugleFeil = new Map<string, number>();
  for (const h of idag)
    if (h.type === "ugle_gaate" && h.data.utfall === "feil") {
      const k = `${h.data.kap}:${h.data.gaate}`;
      if (!løsteGåter.has(k)) ugleFeil.set(k, (ugleFeil.get(k) ?? 0) + 1);
    }

  const spilte = new Set<string>();
  for (const h of idag) if (h.spiller) spilte.add(h.spiller);
  for (const l of Array.isArray(state["nissekomm-santa-letters"])
    ? (state["nissekomm-santa-letters"] as { day?: unknown; from?: unknown }[])
    : [])
    if (l?.day === dag && typeof l.from === "string" && l.from) {
      const n = brevNavn(l.from);
      if (FAMILIE.barn.includes(n)) spilte.add(n);
    }
  if (idag.some((h) => !h.spiller && h.type !== "kode" && h.type !== "hint"))
    spilte.add(FAMILIEN);

  return {
    dag,
    /** False: no event yet this far into the season; show «–», never 0. */
    kjent,
    loggetFra: start,
    aapnet,
    hoppetOver,
    fast: {
      feilKoder: feilKoder(state, dag),
      // Only hints a parent gave; the 19:00 push is a reminder, not a hint.
      hint: idag.filter((h) => h.type === "hint" && h.data.kilde === "forelder")
        .length,
      ugle: [...ugleFeil].map(([k, feil]) => {
        const [kap, gaate] = k.split(":");
        return { kap: Number(kap), gaate, feil };
      }),
    },
    spilte: kjent ? [...spilte] : [],
  };
}
export type DagBilde = ReturnType<typeof dagBilde>;

/** Sesongkart: the progress lanes plus one Engasjement cell per day (null = «–»). */
export function sesongBilde(
  state: Record<string, unknown>,
  hendelser: Hendelse[],
  idag = serverDag(state),
) {
  const start = loggStart(hendelser);
  const engasjement: Record<
    number,
    { vinduer: number; min: number; feil: number; hint: number } | null
  > = {};
  for (let d = FØRSTE_DAG; d <= 24; d++) {
    const b = dagBilde(state, hendelser, d, { start, idag });
    engasjement[d] = b.kjent
      ? {
          vinduer: b.aapnet.length,
          min: b.aapnet.reduce((s, a) => s + a.min, 0),
          feil: b.fast.feilKoder,
          hint: b.fast.hint,
        }
      : null;
  }
  return {
    ...sesongFramdrift(state),
    engasjement,
    loggetFra: start,
  };
}
export type SesongBilde = ReturnType<typeof sesongBilde>;

const ORD = [
  "null",
  "en",
  "to",
  "tre",
  "fire",
  "fem",
  "seks",
  "sju",
  "åtte",
  "ni",
  "ti",
  "elleve",
  "tolv",
];
// Words, not digits: the push filter (trygg) drops any line with a digit.
const tall = (n: number, intetkjønn = false) =>
  n === 1 && intetkjønn ? "ett" : (ORD[n] ?? "mange");

/** One line for the evening push, numbers as words; "" when the day is unknown. */
export function kveldLinje(
  state: Record<string, unknown>,
  hendelser: Hendelse[],
  dag: number,
  r: Ramme = {},
) {
  const b = dagBilde(state, hendelser, dag, r);
  if (!b.kjent) return "";
  const n = b.aapnet.length;
  const deler = [
    n
      ? `Åpnet ${tall(n, true)} ${n === 1 ? "vindu" : "vinduer"}`
      : "Ingen vinduer åpnet",
    b.fast.feilKoder && `${tall(b.fast.feilKoder)} feil`,
    b.fast.hint && `${tall(b.fast.hint, true)} hint`,
  ];
  return deler.filter(Boolean).join(", ");
}

/**
 * Varden's short summary (at most 300 characters): window names, minutes and
 * counts only, no names, no puzzle ids, so an unsolved day gives nothing away.
 */
export function sammendrag(
  state: Record<string, unknown>,
  hendelser: Hendelse[],
  dag: number,
  r: Ramme = {},
) {
  const b = dagBilde(state, hendelser, dag, r);
  if (!b.kjent) return "";
  const t = [
    b.aapnet.length
      ? `Åpnet ${b.aapnet.map((a) => `${a.navn} (${a.min} min)`).join(", ")}.`
      : "Ingen vinduer åpnet ennå.",
    b.hoppetOver.length && `Ikke rørt ennå: ${b.hoppetOver.join(", ")}.`,
    b.fast.feilKoder && `${b.fast.feilKoder} feil koder.`,
    b.fast.hint && `${b.fast.hint} hint gitt.`,
    b.fast.ugle.length && `Står fast i Ugleposten.`,
  ]
    .filter(Boolean)
    .join(" ");
  return t.length <= 300 ? t : `${t.slice(0, 299)}…`;
}

// A failing event store reads as «unknown», never as an empty day.
const ellerTom = <T>(p: Promise<T[]>) =>
  p.catch(
    (e) => (console.warn("[framdrift] hendelser utilgjengelig", e), [] as T[]),
  );

/** State and this season's events (Sesongkart reads the whole season). */
export async function hentGrunnlag(store: Store) {
  const [state, hendelser] = await Promise.all([
    store.getState(),
    ellerTom(store.lesHendelser({ sesong: SEASON, grense: HENDELSE_TAK })),
  ]);
  return { state, hendelser };
}

/**
 * One day's events only, plus solved Ugleposten goals (any day) and where the
 * log began (lowest day, as loggStart): what dagBilde, kveldLinje and
 * sammendrag need, without the season. Any failed read makes the day unknown.
 */
export async function hentDag(store: Store, dag: number) {
  const les = (q: Omit<HendelseSøk, "sesong">) =>
    store.lesHendelser({ sesong: SEASON, ...q }).catch((e) => {
      console.warn("[framdrift] hendelser utilgjengelig", e);
      return null;
    });
  const [state, idag, ugle, først] = await Promise.all([
    store.getState(),
    les({ fraDag: dag, tilDag: dag, grense: HENDELSE_TAK }),
    les({ type: "ugle_gaate", grense: HENDELSE_TAK }),
    les({ fraDag: FØRSTE_DAG, grense: 1, eldste: true }),
  ]);
  if (!idag || !ugle || !først)
    return { state, hendelser: [], ramme: { start: null } as Ramme };
  const sett = new Set(idag.map((h) => h.id));
  return {
    state,
    hendelser: [...idag, ...ugle.filter((h) => !sett.has(h.id))],
    ramme: { start: først[0]?.dag ?? null } as Ramme,
  };
}
