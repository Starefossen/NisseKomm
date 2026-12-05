/** @jest-environment node */
import { describe, expect, it } from "@jest/globals";
import type { Hendelse } from "@/lib/db";
import {
  dagBilde,
  kveldLinje,
  sammendrag,
  sesongBilde,
  sesongFramdrift,
} from "@/lib/framdrift";
import { kveldMelding } from "@/lib/notify/push";
import { alleKoder, getAllOppdrag } from "@/lib/oppdrag";
import { opplasingerPaaDag } from "@/lib/opplasinger";
import { KAPITLER } from "@/components/windows/nissespill/kapitler";

let id = 0;
const h = (
  dag: number,
  type: string,
  data: Record<string, unknown>,
  spiller = "",
): Hendelse => ({
  id: ++id,
  t: "2026-12-08T10:00:00.000Z",
  sesong: 2026,
  dag,
  type,
  skjerm: "abc",
  spiller,
  data,
});

// Day 8: SLEDEFLUKT opens (opplasinger), the kids open NisseMail and Ugleposten.
const DAG = 8;
const gaate = KAPITLER[0].gaater[0].id;
const state = {
  "nissekomm-failed-attempts": { [DAG]: 3 },
};
const hendelser = [
  h(DAG, "vindu", { vindu: "nissemail", sek: 125 }),
  h(DAG, "vindu", { vindu: "nissespill", sek: 600 }, "Håkon"),
  h(DAG, "vindu", { vindu: "kalender", sek: 4 }), // under ten seconds: not opened
  h(DAG, "hint", { kilde: "forelder" }),
  h(DAG, "ugle_gaate", { kap: 1, gaate, utfall: "feil" }, "Håkon"),
  h(DAG, "ugle_gaate", { kap: 1, gaate, utfall: "feil" }, "Håkon"),
  h(
    DAG,
    "slede_tur",
    { etappe: "tundra", poeng: 10, fullført: true },
    "Kristian",
  ),
  h(DAG, "nissenet_fil", { fil: "x.txt" }),
];

describe("dagBilde: the four evening questions", () => {
  const b = dagBilde(state, hendelser, DAG);

  it("what they opened, with minutes", () => {
    expect(b.aapnet.map((a) => [a.navn, a.min])).toEqual([
      ["Ugleposten", 10],
      ["NisseMail", 2],
    ]);
  });

  it("what they skipped: unlocked today, no window event", () => {
    const idag = opplasingerPaaDag(DAG).filter((o) => !o.etterKode);
    expect(idag.some((o) => o.vindu === "sledeflukt")).toBe(true);
    expect(b.hoppetOver.length).toBeGreaterThan(0);
    // Opening it removes it.
    const etter = dagBilde(
      state,
      [...hendelser, h(DAG, "vindu", { vindu: "sledeflukt", sek: 60 })],
      DAG,
    );
    expect(etter.hoppetOver.length).toBeLessThan(b.hoppetOver.length);
  });

  it("where they are stuck, without code text", () => {
    expect(b.fast).toEqual({
      feilKoder: 3,
      hint: 1,
      ugle: [{ kap: 1, gaate, feil: 2 }],
    });
  });

  it("who played: a chosen pilot by name, a NisseNet file as «familien»", () => {
    expect(b.spilte).toEqual(
      expect.arrayContaining(["Kristian", "Håkon", "familien"]),
    );
  });
});

describe("unknown is not 0", () => {
  it("a day before the log began is unknown («–»)", () => {
    const s = sesongBilde(state, hendelser);
    expect(s.engasjement[3]).toBeNull();
    expect(s.engasjement[DAG]).toEqual({
      vinduer: 2,
      min: 12,
      feil: 3,
      hint: 1,
    });
    expect(s.loggetFra).toBe(DAG);
    expect(dagBilde(state, hendelser, 3).kjent).toBe(false);
    expect(kveldLinje(state, hendelser, 3)).toBe("");
    expect(sammendrag(state, [], DAG)).toBe("");
  });
});

it("sesongBilde without events is today's sesongFramdrift", () => {
  const st = {
    "nissekomm-codes": getAllOppdrag()
      .filter((q) => q.dag <= 5)
      .map((q) => ({ day: q.dag, kode: q.kode })),
  };
  const { engasjement, loggetFra, ...rest } = sesongBilde(st, []);
  expect(rest).toEqual(sesongFramdrift(st));
  expect(Object.values(engasjement).every((e) => e === null)).toBe(true);
  expect(loggetFra).toBeNull();
});

describe("push and Varden lines", () => {
  it("kveldLinje uses words, not digits, and passes trygg", () => {
    const l = kveldLinje(state, hendelser, DAG);
    expect(l).toBe("Åpnet to vinduer, tre feil, ett hint");
    const m = kveldMelding(
      new Date("2026-12-08T19:30:00Z"),
      () => ["Sett frem lampen"],
      l,
    );
    expect(m?.body).toContain(l);
  });

  it("a line with a name is left out of the push", () => {
    const m = kveldMelding(
      new Date("2026-12-08T19:30:00Z"),
      () => ["Sett frem lampen"],
      "Kristian åpnet to vinduer",
    );
    expect(m?.body).toBe("Sett frem lampen");
  });

  it("no code in any line", () => {
    const tekst = [
      JSON.stringify(dagBilde(state, hendelser, DAG)),
      kveldLinje(state, hendelser, DAG),
      sammendrag(state, hendelser, DAG),
    ]
      .join(" ")
      .toUpperCase();
    for (const k of alleKoder())
      expect(tekst.includes(String(k).toUpperCase())).toBe(false);
    expect(sammendrag(state, hendelser, DAG).length).toBeLessThanOrEqual(300);
    expect(sammendrag(state, hendelser, DAG)).not.toMatch(/Kristian|Håkon/);
  });
});
