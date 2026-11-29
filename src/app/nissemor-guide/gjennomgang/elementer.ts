import type { MediaVurderinger } from "@/app/api/media/vurdering/route";
import {
  MERKE,
  brukbar,
  variantOf,
  versionRank,
  versionKey,
  celleAv,
  celleFor,
  forrigeTekst,
  type Celle,
  type StatusKilde,
} from "@/lib/media-status";
import type { Sesong } from "../_kveld/felles";
import { slug } from "../vurdering";
import { KAPITLER } from "@/components/windows/nissespill/kapitler";
import { ETAPPER } from "@/components/windows/snofall-tv/slede";

/**
 * Everything Hans reviews in Gjennomgang, with the same ids the rest of the
 * guide and `mise run vurderinger` use. A media path is its own id.
 */
export const KOLONNER = [
  ["rampestrek", "Rampestrek"],
  ["gaate", "Gåte"],
  ["julius", "Julius"],
  ["radio", "Radio"],
  ["tekster", "Tekster"],
  ["utskrifter", "Utskrifter"],
  ["oppsett", "Oppsett"],
] as const;
export type Kolonne = (typeof KOLONNER)[number][0];

export interface Element {
  id: string;
  /** Column for day cells, section name for the rows outside the days. */
  gruppe: string;
  tittel: string;
  dag?: number;
  /** Files that must exist; one missing marks the cell «mangler». */
  media: string[];
  /** Older versions of the same file, newest first. */
  eldre?: string[];
}

type Fil = { path: string; size?: number | null; fraVersjon?: number };

/**
 * A family's versions with the one Hans judges first: the newest -vN above the version in
 * use (media-status `familie().kandidat`, what the queue line waits on), else the plain
 * name. A -vN at or below `fraVersjon` is history: judging it would never clear the line.
 */
export function versjonsliste(key: string, filer: Fil[] | null): string[] {
  const iBruk = filer?.find((f) => f.path === key);
  const fra = iBruk?.fraVersjon ?? 0;
  const andre = (filer ?? [])
    .filter(
      (f) => f.path !== key && versionKey(f.path) === key && f.size !== null,
    )
    .map((f) => f.path)
    .sort((a, b) => versionRank(b) - versionRank(a));
  const kand = andre.find((p) => variantOf(p) > fra);
  return kand
    ? [
        kand,
        ...(iBruk && iBruk.size !== null ? [key] : []),
        ...andre.filter((p) => p !== kand),
      ]
    : [key, ...andre];
}

const pad = (n: number) => String(n).padStart(2, "0");

/** One cell, or null when the day has nothing in that column (no prints). */
export function dagElement(
  kol: Kolonne,
  n: number,
  sesong: Sesong,
  filer: Fil[] | null,
): Element | null {
  const dd = pad(n);
  const e = (id: string, media: string[] = []): Element => ({
    id,
    gruppe: kol,
    tittel: `Dag ${n}: ${KOLONNER.find(([k]) => k === kol)![1]}`,
    dag: n,
    media,
  });
  switch (kol) {
    case "rampestrek":
      return {
        ...e(`dag/${dd}/rampestrek`, [`strek/dag${dd}.png`]),
        eldre: (filer ?? [])
          .map((f) => f.path)
          .filter(
            (p) =>
              p !== `strek/dag${dd}.png` &&
              versionKey(p) === `strek/dag${dd}.png`,
          )
          .sort((a, b) => versionRank(b) - versionRank(a)),
      };
    case "gaate":
      return e(`dag/${dd}/gaatekart`);
    case "julius": {
      const [fil, ...eldre] = versjonsliste(
        `video/julius/dag-${dd}.mp4`,
        filer,
      );
      return { ...e(fil, [fil]), eldre };
    }
    case "radio": {
      const [fil, ...eldre] = versjonsliste(
        `audio/rampenissen/dag-${dd}.mp3`,
        filer,
      );
      return { ...e(fil, [fil]), eldre };
    }
    case "tekster":
      return e(`dag/${dd}/tekster`);
    case "utskrifter":
      return sesong.dager[n - 1]?.utskrifter.length
        ? e(`dag/${dd}/utskrifter`)
        : null;
    case "oppsett":
      return e(`dag/${dd}/kveld`);
  }
}

/** A Julius script day is judged per segment (#sK, the gate julius-dag.py reads), never as a whole. */
export const egenVurdering = (id: string) =>
  !/^manus\/julius\/dag-\d+$/.test(id);

/** Sections below the matrix, in display order. */
export function ekstraRader(
  sesong: Sesong,
  filer: Fil[] | null,
  krypto: number,
): Element[] {
  const r = (
    gruppe: string,
    id: string,
    tittel: string,
    media: string[] = [],
  ) => ({ id, gruppe, tittel, media }) as Element;
  return [
    ...Array.from({ length: 24 }, (_, i) =>
      r("Julius-manus", `manus/julius/dag-${pad(i + 1)}`, `Manus dag ${i + 1}`),
    ),
    ...Array.from({ length: 24 }, (_, i) =>
      r(
        "Radio-manus",
        `manus/radio/dag-${pad(i + 1)}`,
        `Radiomanus dag ${i + 1}`,
      ),
    ),
    ...KAPITLER.map((k) =>
      r("Ugleposten", `ugleposten/k${k.n}`, `Kapittel ${k.n}: ${k.tittel}`),
    ),
    ...ETAPPER.map((e, i) =>
      r("Sledeflukt", `sledeflukt/${e.id}`, `Etappe ${i + 1}: ${e.navn}`),
    ),
    r("Sledeflukt", "sledeflukt/fri", "Fri flyging"),
    // One item per loop: -vN and .old-N fold into the plain name's family.
    ...[
      ...new Set(
        (filer ?? [])
          .map((f) => f.path)
          .filter((p) => /^video\/tv\/.*\.mp4$/.test(p))
          .map(versionKey),
      ),
    ]
      .sort()
      .map((key) => {
        const [id, ...eldre] = versjonsliste(key, filer);
        return { ...r("Snøfall TV", id, key.slice(9), [id]), eldre };
      }),
    r("Finale", "finale", "Dag 24: snill liste og diplom"),
    r("Symboler og krypto", "symboler", "Symbolkortene"),
    ...Array.from({ length: krypto }, (_, i) =>
      r("Symboler og krypto", `krypto/${i + 1}`, `NisseKrypto ${i + 1}`),
    ),
    ...sesong.for.radio.map((x) =>
      r(
        "Før sesongen",
        `forsesong/${x.dato}`,
        `Morgenrådet ${Number(x.dato.slice(8))}. november`,
      ),
    ),
    r("Før sesongen", "forsesong/byggeplan", "Byggeplan dag 1"),
    r("Før sesongen", "forsesong/handleliste", "Handleliste"),
    ...sesong.historien.map((h) =>
      r("Historien", `historien/${slug(h.tittel)}`, h.tittel),
    ),
    ...(["A", "B"] as const).map((x) => {
      const [fil] = versjonsliste(`promo/julius-promo-${x}.mp4`, filer);
      return r(
        "Promo",
        fil,
        `Promo ${x}: ${x === "A" ? "til de voksne" : "teaser"}`,
        [fil],
      );
    }),
    ...filRader(filer),
  ];
}

/** A file's own section in Gjennomgang, by path; the grid groups come first. */
export const FILGRUPPER: [RegExp, string][] = [
  [/^spill\/piksel\/ikon\//, "Ikoner"],
  [/^spill\/piksel\/figur\//, "Figurer"],
  [/^spill\/piksel\//, "Pikselscener"],
  [/^spill\/portrett-/, "Portretter"],
  [/^spill\//, "Spillbilder"],
  [/^feed\//, "Stillbilder"],
  [/^music\//, "Musikk"],
  [/^retro\//, "Retro"],
];
/** Groups shown as a thumbnail grid with batch verdicts. */
export const RUTENETT = new Set([
  "Ikoner",
  "Figurer",
  "Pikselscener",
  "Portretter",
]);

/** Families the day columns, TV and promo already hold. */
const dekket = (key: string) =>
  /^(video\/julius\/dag-\d+\.mp4|audio\/rampenissen\/dag-\d+\.mp3|strek\/dag\d+\.png|video\/tv\/.*\.mp4|promo\/julius-promo-[AB]\.mp4)$/.test(
    key,
  );

/**
 * Every other media file, one element per version family: the id is the
 * newest version (the candidate to judge), the rest are `eldre`.
 */
export function filRader(filer: Fil[] | null): Element[] {
  const fam = new Map<string, string[]>();
  for (const { path: p } of filer ?? []) {
    const key = versionKey(p);
    if (p.startsWith("_arkiv/") || dekket(key)) continue;
    fam.set(key, [...(fam.get(key) ?? []), p]);
  }
  return [...fam]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key]) => {
      const [id, ...eldre] = versjonsliste(key, filer);
      const gruppe =
        FILGRUPPER.find(([r]) => r.test(key))?.[1] ??
        `Andre: ${key.split("/")[0]}`;
      return {
        id,
        gruppe,
        tittel: key.split("/").pop()!,
        media: [id],
        eldre,
      };
    });
}

/** Every element: by day (day 1 all columns, day 2 …) or by column; extras last. */
export function alleElementer(
  rekkefolge: "dag" | "kolonne",
  sesong: Sesong,
  filer: Fil[] | null,
  krypto: number,
): Element[] {
  const dager = Array.from({ length: 24 }, (_, i) => i + 1);
  const celler =
    rekkefolge === "dag"
      ? dager.flatMap((n) =>
          KOLONNER.map(([k]) => dagElement(k, n, sesong, filer)),
        )
      : KOLONNER.flatMap(([k]) =>
          dager.map((n) => dagElement(k, n, sesong, filer)),
        );
  return [
    ...celler.filter((e): e is Element => e !== null),
    ...ekstraRader(sesong, filer, krypto),
  ];
}

export type Tilstand = Celle;

/** The cell for an element: media through media-status (the file in use, «→ vN»), the rest by verdict. */
export function tilstand(
  e: Element,
  k: StatusKilde,
): { celle: Celle; tekst: string; notat?: string } {
  const egen = e.media.includes(e.id) ? undefined : k.vurderinger[e.id];
  // A section with its own verdict (rampestrek next to its sketch) shows that verdict,
  // as the buttons below do; the sketch's status is the fallback.
  if (e.media.length && !egen?.vurdering && !egen?.forrige) {
    const { celle, familie } = celleFor(e.media, k);
    const arvet = e.id.startsWith("dag/") && brukbar(celle);
    return {
      celle,
      tekst: arvet ? `${MERKE[celle][2]} (fra skissen)` : familie!.tekst,
      notat: familie!.iBruk.notat,
    };
  }
  const v = k.vurderinger[e.id];
  // Old entries hold «Lag på nytt» as display text.
  const celle = celleAv(v);
  return { celle, tekst: MERKE[celle][0], notat: v?.notat ?? forrigeTekst(v) };
}

/** Next element after `id` without a verdict, wrapping around. */
export function nesteUvurdert(
  liste: Element[],
  id: string,
  vurd: MediaVurderinger,
): Element | undefined {
  const i = liste.findIndex((e) => e.id === id);
  const rundt = [...liste.slice(i + 1), ...liste.slice(0, i + 1)];
  return rundt.find((e) => e.id !== id && !vurd[e.id]?.vurdering);
}

/** The item `steg` places from `id` in `liste` (+1 next, -1 previous), wrapping at the ends. */
export function naboI(
  liste: Element[],
  id: string,
  steg: 1 | -1,
): { e?: Element; rundt: boolean } {
  const i = liste.findIndex((e) => e.id === id);
  if (i < 0 || liste.length < 2) return { rundt: false };
  const j = (i + steg + liste.length) % liste.length;
  return { e: liste[j], rundt: steg === 1 ? j < i : j > i };
}

/**
 * N/] and P/[ from one order, so they are always inverses: the queue's ids
 * (`ko`: «Venter på deg» in the order the Kø tab lists it, so N after «Start»
 * is the list's second line) when given, else the filtered list. Under «Alt»
 * the caller passes no queue. `husk` is the queue as it was while `id` was
 * still in it.
 */
export function naboer(
  filtrert: Element[],
  alle: Element[],
  id: string,
  ko: string[] | null,
  husk: string[] = [],
) {
  const finn = (x?: string) => (x ? alle.find((e) => e.id === x) : undefined);
  const sett = new Set(ko);
  const i = ko ? ko.indexOf(id) : -1;
  const h = husk.indexOf(id);
  // Not in the queue (G just took it out): its old neighbours that still wait, so N goes
  // where it would have gone before G. Never seen in the queue: the first queue item after
  // it in `alle`, so N moves on instead of jumping back to the items skipped before it.
  const etter = () => {
    if (h >= 0) return husk.slice(h + 1).find((x) => sett.has(x));
    const j = alle.findIndex((e) => e.id === id);
    return [...alle.slice(j + 1), ...alle.slice(0, j + 1)].find(
      (e) => e.id !== id && sett.has(e.id),
    )?.id;
  };
  const før = () =>
    i > 0
      ? ko![i - 1]
      : i < 0 && h > 0
        ? husk.slice(0, h).findLast((x) => sett.has(x))
        : undefined;
  const nesteKo = finn(ko ? (i >= 0 ? ko[i + 1] : etter()) : undefined);
  const nabo = naboI(filtrert, id, 1);
  return {
    neste: nesteKo ?? nabo.e,
    forrige: (ko ? finn(før()) : undefined) ?? naboI(filtrert, id, -1).e,
    iKo: !!nesteKo,
    rundt: !nesteKo && nabo.rundt,
  };
}

export type NesteEtterDom =
  { type: "segment"; s: number } | { type: "element"; id: string } | null;

/**
 * Where Gjennomgang moves after Hans saves a verdict: G/O on a selected segment of a
 * Julius video selects the next segment without a verdict on its take; otherwise G/O
 * navigates to the next item (`nesteId`, same target as ›/N). L, ✂ and clearing stay.
 */
export function nesteEtterDom(
  verdikt: string | null | undefined,
  nesteId: string | undefined,
  segment?: {
    segs: { s: number; raw?: string | null }[];
    valgt: number | null;
    dom: (s: number) => { vurdering?: string; versjon?: string } | undefined;
  },
): NesteEtterDom {
  if (verdikt !== "godkjent" && verdikt !== "ok") return null;
  if (segment && segment.valgt !== null && segment.segs.length) {
    const i = segment.segs.findIndex((x) => x.s === segment.valgt);
    const rundt =
      i >= 0
        ? [...segment.segs.slice(i + 1), ...segment.segs.slice(0, i)]
        : segment.segs;
    const nesteSeg = rundt.find((x) => {
      const d = segment.dom(x.s);
      return !d?.vurdering || (!!x.raw && !!d.versjon && d.versjon !== x.raw);
    });
    if (nesteSeg) return { type: "segment", s: nesteSeg.s };
  }
  return nesteId ? { type: "element", id: nesteId } : null;
}
