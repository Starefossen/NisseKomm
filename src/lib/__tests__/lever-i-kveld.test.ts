/** @jest-environment node */
import { describe, it, expect } from "@jest/globals";
import eventyr from "@/data/eventyr.json";
import { getAllOppdrag } from "@/lib/oppdrag";
import { SPILLDAGER } from "@/lib/date-utils";
import { leverIKveld, DOK, seksjon } from "@/lib/guide-sesong";
import bakt from "@/data/guide-innhold.json";

const filer: Record<string, string> = bakt;
const strekRad = (n: number) =>
  filer[DOK.historie]
    .split("\n")
    .filter((l) => new RegExp(`^\\| ${n} +\\|`).test(l))
    .join(" ");

const milepaeler = eventyr.eventyr[0].milepaeler.map((m) => m.dag);

describe("leverIKveld", () => {
  it.each(SPILLDAGER)(
    "dag %i: milepæl og symbolkort når dagen har dem",
    (n) => {
      const l = leverIKveld(n);
      const q = getAllOppdrag().find((o) => o.dag === n)!;
      const m = l.find((x) => x.ting.startsWith("Milepæl"));
      if (milepaeler.includes(n)) {
        expect(m?.ting).toContain(`M${milepaeler.indexOf(n) + 1}`);
        expect(m?.når).toBe("løst");
      } else expect(m).toBeUndefined();
      const s = l.find((x) => x.ting.startsWith("Symbolkort"));
      if (q.symbol_clue) {
        expect(s?.ting).toContain(q.symbol_clue.description);
        expect(s?.når).toBe("kveld");
      } else expect(s).toBeUndefined();
      // Never a code (number codes are too short to scan for: print titles carry no digits).
      const tekst = l
        .map((x) => x.ting)
        .join(" ")
        .toUpperCase();
      expect(tekst).not.toMatch(/DAG \d/);
      for (const o of getAllOppdrag().filter((o) => /^\D+$/.test(o.kode)))
        expect(tekst).not.toContain(o.kode.toUpperCase());
    },
  );

  // Every print a day's rampestrek names (§8/§8.1, gaater «Rampestrek:»/«Rekvisitt:») shows in «Lever til dag N».
  it.each(SPILLDAGER.filter((n) => n >= 9))(
    "dag %i: rampestrekens utskrifter står i lista",
    (n) => {
      const gaate = seksjon(filer[DOK.gaater], `Dag ${n} (`)
        .split("\n")
        .filter((l) => /^\s*- (Rampestrek|Rekvisitt):/.test(l))
        .join(" ");
      const navn = [
        ...`${strekRad(n)} ${gaate}`.matchAll(/([\w-]+)\.pdf/g),
      ].map((m) => m[1]);
      const lever = leverIKveld(n).map((x) => x.utskrift);
      for (const u of navn) expect(lever).toContain(u);
    },
  );
});
