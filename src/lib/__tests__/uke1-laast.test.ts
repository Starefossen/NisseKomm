/** @jest-environment node */
// Uke 1 (dag 2–7) er låst av Hans 30.11.2026: innholdet er vurdert, skrevet ut
// og spilt inn. Testen hasher hver kilde per dag, så en endring på dag 8 i en
// delt fil ikke slår ut. Etter et eksplisitt ja fra Hans:
//   UKE1_LAAS=oppdater pnpm jest uke1-laast
// og skriv grunnen i docs/beslutninger.md.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { describe, it, expect } from "@jest/globals";
import { utskriftDag, UTSKRIFTER } from "@/app/nissemor-guide/printout/filer";

const FASIT = "src/lib/__tests__/fixtures/uke1-laas.json";
const DAGER = [2, 3, 4, 5, 6, 7];
const les = (f: string) => readFileSync(f, "utf8");
const json = (f: string) => JSON.parse(les(f));
const sha = (v: unknown) =>
  createHash("sha256")
    .update(typeof v === "string" ? v : JSON.stringify(v))
    .digest("hex")
    .slice(0, 12);

/** The «Dag N» section of a markdown file, heading included, up to the next heading of the same or a higher level. */
function seksjon(md: string, nivå: string, n: number, etter = " ") {
  const linjer = md.split("\n");
  const start = linjer.findIndex((l) =>
    l.startsWith(`${nivå} Dag ${n}${etter}`),
  );
  if (start < 0) throw new Error(`Fant ikke «${nivå} Dag ${n}»`);
  const slutt = linjer.findIndex(
    (l, i) =>
      i > start && /^#{1,6} /.test(l) && l.split(" ")[0].length <= nivå.length,
  );
  return linjer.slice(start, slutt < 0 ? undefined : slutt).join("\n");
}

type Node = Record<string, unknown>;
/** Every object in a data file that opens on day n; files with no condition are there from the first day. */
function fraDag(rot: unknown, n: number): Node[] {
  const ut: Node[] = [];
  const gå = (v: unknown) => {
    if (Array.isArray(v)) return v.forEach(gå);
    if (!v || typeof v !== "object") return;
    const o = v as Node;
    const betingelse = o.unlockConditions as Node | undefined;
    const dag =
      o.day ??
      o.fra_dag ??
      o.fraDag ??
      betingelse?.afterDay ??
      (o.type === "fil" && !betingelse ? 2 : undefined);
    if (dag === n) ut.push(o);
    else Object.values(o).forEach(gå);
  };
  gå(rot);
  return ut;
}

const oppdrag = [
  ...json("src/data/uke1_oppdrag.json"),
  ...json("src/data/uke2_oppdrag.json"),
] as { dag: number }[];
const statisk = json("src/data/statisk_innhold.json");
const tidbits = json("src/data/tidbits.json");
const juliusManus = json("src/data/julius-manus.json");
const juliusTekst = json("src/data/julius_videoer.json") as { dag: number }[];
const radioManus = json("src/data/radio-manus.json");
const appTekster = les("docs/manus/app-tekster-2026.md");
const gaater = les("docs/gaater-2026.md");
const radio = les("docs/manus/rampenissen-radio-2026.md");
const julius = les("docs/manus/julius-2026.md");
const UT = "src/app/nissemor-guide/printout/_print/dager01-12";

function dagens(n: number): Record<string, string> {
  const h: Record<string, string> = {
    oppdrag: sha(oppdrag.find((q) => q.dag === n)),
    "statisk_innhold (varsler, NisseNet, feed)": sha(fraDag(statisk, n)),
    tidbits: sha(fraDag(tidbits, n)),
    "app-tekster-2026.md": sha(seksjon(appTekster, "###", n)),
    "gaater-2026.md": sha(seksjon(gaater, "###", n)),
    "rampenissen-radio-2026.md": sha(seksjon(radio, "##", n)),
    "radio-manus.json": sha(radioManus[n]),
    "julius-2026.md": sha(seksjon(julius, "##", n)),
    "julius-manus.json": sha(juliusManus[n]),
    "julius_videoer.json": sha(juliusTekst.find((v) => v.dag === n)),
  };
  if (n === 2)
    h["gaater-2026.md byggeplan"] = sha(seksjon(gaater, "##", 2, ":"));
  for (const u of UTSKRIFTER)
    if (utskriftDag(u) === n) h[`utskrift ${u}`] = sha(les(`${UT}/${u}.tsx`));
  return h;
}

const nå = Object.fromEntries(DAGER.map((n) => [n, dagens(n)]));
if (process.env.UKE1_LAAS === "oppdater")
  writeFileSync(FASIT, JSON.stringify(nå, null, 2) + "\n");
const fasit = json(FASIT) as Record<string, Record<string, string>>;

describe("uke 1 er låst", () => {
  it.each(DAGER)("dag %i er uendret", (n) => {
    const kilder = new Set([...Object.keys(nå[n]), ...Object.keys(fasit[n])]);
    const endret = [...kilder].filter((k) => nå[n][k] !== fasit[n][k]);
    if (endret.length)
      throw new Error(
        `Uke 1 er låst (Hans, 30.11). Endret på dag ${n}: ${endret.join(", ")}.\n` +
          "Endring krever eksplisitt ja fra Hans; oppdater hashen med\n" +
          "  UKE1_LAAS=oppdater pnpm jest uke1-laast\n" +
          "og skriv grunnen i docs/beslutninger.md.",
      );
    expect(endret).toEqual([]);
  });
});
