import { describe, it, expect } from "@jest/globals";
import {
  FOLK_KLIPP,
  LANDSBY_EVENT_SECONDS,
  folkKlipp,
  landsbyEvents,
} from "./channels";

describe("folkKlipp", () => {
  it("is seeded per day, 9–12 min apart, on 10 s marks, clear of overlays", () => {
    expect(folkKlipp(5, false)).toEqual(folkKlipp(5, false));
    expect(folkKlipp(5, false)).not.toEqual(folkKlipp(6, false));
    for (let day = 2; day <= 24; day++) {
      const k = folkKlipp(day, true);
      expect(k.length).toBeGreaterThan(100);
      const ev = landsbyEvents(day);
      k.forEach((c, i) => {
        expect(c.start % 10).toBe(0);
        if (i) expect(c.start - k[i - 1].start).toBeGreaterThanOrEqual(540);
        for (const e of ev) {
          const a = e.minute * 60;
          const b = a + LANDSBY_EVENT_SECONDS[e.kind];
          expect(c.start + c.sek + 60 <= a || c.start >= b + 60).toBe(true);
        }
      });
      const gaps = k.slice(1).map((c, i) => c.start - k[i].start);
      expect(gaps.filter((g) => g <= 900).length / gaps.length).toBeGreaterThan(
        0.9,
      );
    }
  });

  it("keeps 5 minutes clear of story events", () => {
    for (const c of folkKlipp(9, true, [19 * 60])) {
      expect(
        c.start + c.sek <= 19 * 3600 - 300 || c.start >= 19 * 3600 + 300,
      ).toBe(true);
    }
  });

  it("stays away on frozen days before the code", () => {
    expect(folkKlipp(10, false)).toEqual([]);
    expect(folkKlipp(21, false)).toEqual([]);
    expect(folkKlipp(21, true).length).toBeGreaterThan(0);
  });

  it("uses every clip, landsby most", () => {
    const n = new Map<string, number>();
    for (let d = 2; d <= 24; d++)
      for (const c of folkKlipp(d, true)) n.set(c.fil, (n.get(c.fil) ?? 0) + 1);
    for (const k of FOLK_KLIPP) expect(n.get(k.fil)).toBeGreaterThan(0);
    expect(n.get("landsby-folk-landsby.mp4")!).toBeGreaterThan(
      n.get("landsby-folk-pil.mp4")!,
    );
  });
});
