import { describe, it, expect } from "@jest/globals";
import {
  FOLK_FRA,
  FOLK_KLIPP,
  FOLK_TIL,
  LANDSBY_EVENT_SECONDS,
  aktivtFolkKlipp,
  folkFil,
  folkKlipp,
  landsbyEvents,
  loopVær,
} from "./channels";

const alle = () => true;
const gaps = (k: { start: number }[]) =>
  k.slice(1).map((c, i) => c.start - k[i].start);

describe("folkKlipp", () => {
  it("is seeded per day, at least 5 min apart, on 10 s marks, clear of overlays", () => {
    expect(folkKlipp(5, false)).toEqual(folkKlipp(5, false));
    expect(folkKlipp(5, false)).not.toEqual(folkKlipp(6, false));
    for (let day = 2; day <= 24; day++) {
      const k = folkKlipp(day, true);
      expect(k.length).toBeGreaterThan(day === 13 ? 55 : 70);
      const ev = landsbyEvents(day);
      k.forEach((c, i) => {
        expect(c.start % 10).toBe(0);
        if (i) expect(c.start - k[i - 1].start).toBeGreaterThanOrEqual(300);
        for (const e of ev) {
          const a = e.minute * 60;
          const b = a + LANDSBY_EVENT_SECONDS[e.kind];
          expect(c.start + c.sek + 60 <= a || c.start >= b + 60).toBe(true);
        }
      });
    }
  });

  it("gets busier through the season", () => {
    const span = (d: number) => {
      const g = gaps(folkKlipp(d, true)).filter((g) => g <= 900);
      return [Math.min(...g), g.reduce((a, b) => a + b) / g.length];
    };
    for (const d of [2, 5, 7]) expect(span(d)[0]).toBeGreaterThanOrEqual(540);
    for (const d of [8, 12, 16]) {
      expect(span(d)[0]).toBeGreaterThanOrEqual(420);
      expect(span(d)[1]).toBeLessThan(600);
    }
    for (const d of [17, 20, 24]) {
      expect(span(d)[0]).toBeGreaterThanOrEqual(300);
      expect(span(d)[1]).toBeLessThan(480);
    }
  });

  it("sleeps 23:00–06:00 Oslo time", () => {
    for (let d = 2; d <= 24; d++)
      for (const c of folkKlipp(d, true, [], { finnes: alle })) {
        expect(c.start).toBeGreaterThanOrEqual(FOLK_FRA);
        expect(c.start + c.sek).toBeLessThanOrEqual(FOLK_TIL);
      }
    // CI runs UTC: 23:30 Oslo on 5 Dec is 22:30Z; 07:00 Oslo is 06:00Z.
    const k = folkKlipp(5, true);
    const om = (h: number) => new Date(Date.UTC(2026, 11, 5, h - 1, 0, 0));
    expect(aktivtFolkKlipp(om(23.5), 5, true)).toBeNull();
    const første = k[0].start;
    const at = new Date(
      Date.UTC(2026, 11, 5, 0, 0, 0) - 3600_000 + første * 1000,
    );
    expect(aktivtFolkKlipp(at, 5, true)?.fil).toBe(k[0].fil);
  });

  it("brings Winter and Pil from day 8 and Rampenissen on day 24 only", () => {
    const filer = (d: number) =>
      new Set(folkKlipp(d, true, [], { finnes: alle }).map((c) => c.fil));
    for (let d = 2; d <= 7; d++)
      for (const f of filer(d))
        expect(f).toMatch(/^landsby-folk-(landsby|landsby-bod|par)\.mp4$/);
    expect(filer(8).has("landsby-folk-winter.mp4")).toBe(true);
    expect(filer(8).has("landsby-folk-pil.mp4")).toBe(true);
    for (let d = 2; d <= 23; d++)
      expect(filer(d).has("landsby-folk-rampenissen.mp4")).toBe(false);
    expect(filer(24).has("landsby-folk-rampenissen.mp4")).toBe(true);
    // Without the file Rampenissen is skipped quietly.
    expect(folkKlipp(24, true).some((c) => c.fil.includes("rampenissen"))).toBe(
      false,
    );
  });

  it("leaves day 13's Lucia procession (06:00–09:00) alone", () => {
    const k = folkKlipp(13, true);
    expect(k.length).toBeGreaterThan(0);
    for (const c of k) expect(c.start >= 9 * 3600).toBe(true);
  });

  it("weather loops take only their own clips, storm and tung half as often", () => {
    expect(loopVær("landsby-rolig-storm.mp4")).toBe("storm");
    expect(loopVær("landsby-rolig.mp4")).toBeNull();
    const finnes = (f: string) =>
      f === "landsby-folk-landsby-storm.mp4" ||
      f === "landsby-folk-par-tung.mp4" ||
      f === "landsby-folk-landsby-lett.mp4";
    const storm = folkKlipp(12, true, [], { vær: "storm", finnes });
    expect(new Set(storm.map((c) => c.fil))).toEqual(
      new Set(["landsby-folk-landsby-storm.mp4"]),
    );
    const plain = folkKlipp(12, true).length;
    expect(storm.length).toBeLessThan(plain * 0.6);
    expect(storm.length).toBeGreaterThan(plain * 0.3);
    const tung = folkKlipp(12, true, [], { vær: "tung", finnes });
    expect(tung.every((c) => c.fil === "landsby-folk-par-tung.mp4")).toBe(true);
    expect(tung.length).toBeLessThan(plain * 0.6);
    // Light snow keeps the full rate.
    expect(
      folkKlipp(12, true, [], { vær: "lett", finnes }).length,
    ).toBeGreaterThan(plain * 0.8);
    // No clips made for this weather: an empty village, never a plain clip.
    expect(folkKlipp(12, true, [], { vær: "overskyet", finnes })).toEqual([]);
    expect(folkFil("pil", "storm")).toBe("landsby-folk-pil-storm.mp4");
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
      for (const c of folkKlipp(d, true, [], { finnes: alle }))
        n.set(c.fil, (n.get(c.fil) ?? 0) + 1);
    for (const k of FOLK_KLIPP) expect(n.get(folkFil(k.id))).toBeGreaterThan(0);
    expect(n.get("landsby-folk-landsby.mp4")!).toBeGreaterThan(
      n.get("landsby-folk-pil.mp4")!,
    );
  });
});
