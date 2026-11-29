import { describe, it, expect, afterEach, jest } from "@jest/globals";
import {
  dagFor,
  effektivDag,
  faseFor,
  getCurrentMonth,
  SPILLDAGER,
  getAdventDay,
  getCurrentDay,
  isCalendarActive,
  sesongFase,
} from "../date-utils";
import { dagÅpen, åpenTilDag } from "../kode";
import { getAllQuests } from "../data-loader";

const på = (iso: string) => {
  jest.useFakeTimers().setSystemTime(new Date(iso));
};

describe("romjul", () => {
  afterEach(() => {
    jest.useRealTimers();
  });
  it.each([
    ["2026-12-25T12:00:00", true],
    ["2026-12-31T12:00:00", true],
    ["2026-12-26T12:00:00", true],
    ["2027-01-15T12:00:00", true],
    ["2027-01-31T23:00:00", true],
    ["2027-02-01T00:30:00", false],
    ["2026-11-30T12:00:00", false],
  ])("%s åpen=%s", (iso, åpen) => {
    på(iso);
    expect(isCalendarActive(false)).toBe(åpen);
    if (åpen) {
      expect(getCurrentDay()).toBe(24);
      expect(getAdventDay()).toBe(24);
    }
    expect(åpenTilDag(0)).toBe(åpen ? 24 : 0);
  });
  it("november beholder ekte dato", () => {
    på("2026-11-28T12:00:00");
    expect(getCurrentDay()).toBe(28);
    expect(åpenTilDag(0)).toBe(0);
  });
});

describe("sesongFase", () => {
  afterEach(() => {
    jest.useRealTimers();
    delete process.env.NEXT_PUBLIC_MOCK_DAY;
    delete process.env.NEXT_PUBLIC_MOCK_MONTH;
  });
  it.each([
    ["2026-11-30T12:00:00", "før", 0],
    // 2026: 1 Dec is still pre-season, the season starts 2 Dec with day 2
    ["2026-12-01T12:00:00", "før", 0],
    ["2026-12-02T00:30:00", "advent", 2],
    ["2026-12-02T23:30:00", "advent", 2],
    ["2026-12-03T00:30:00", "advent", 3],
    ["2026-12-24T23:00:00", "advent", 24],
    ["2026-12-25T00:30:00", "romjul", 24],
    ["2027-01-06T12:00:00", "romjul", 24],
    ["2027-01-31T23:00:00", "romjul", 24],
    ["2027-02-01T00:30:00", "stengt", 0],
  ] as const)("%s → %s dag %i", (iso, fase, dag) => {
    jest.useFakeTimers().setSystemTime(new Date(iso));
    expect(sesongFase()).toBe(fase);
    expect(effektivDag()).toBe(dag);
    expect(dagFor(new Date(iso).getMonth() + 1, new Date(iso).getDate())).toBe(
      dag,
    );
  });
  it("mock-dag", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-06-10T12:00:00"));
    process.env.NEXT_PUBLIC_MOCK_DAY = "7";
    expect(sesongFase()).toBe("advent");
    expect(effektivDag()).toBe(7);
  });
});

describe("sesongen starter 2. desember: dag 1 finnes ikke", () => {
  afterEach(() => {
    jest.useRealTimers();
  });
  it("dato → dag", () => {
    expect(faseFor(12, 1)).toBe("før");
    expect(dagFor(12, 1)).toBe(0);
    for (let d = 2; d <= 24; d++) expect(dagFor(12, d)).toBe(d);
    expect(dagFor(12, 25)).toBe(24);
    expect(dagFor(1, 31)).toBe(24);
    expect(SPILLDAGER).toEqual(Array.from({ length: 23 }, (_, i) => i + 2));
  });
  it("1. desember er førsesong i appen, 2. desember er dag 2", () => {
    på("2026-12-01T12:00:00");
    expect(isCalendarActive(false)).toBe(false);
    expect(getCurrentMonth()).toBe(11);
    expect(getCurrentDay()).toBe(0);
    expect(åpenTilDag(0)).toBe(0);
    på("2026-12-02T08:00:00");
    expect(isCalendarActive(false)).toBe(true);
    expect(getCurrentMonth()).toBe(12);
    expect(getCurrentDay()).toBe(2);
    expect(dagÅpen(2, 0)).toBe(true);
    // Day 1 never opens: no code, no media
    expect(dagÅpen(1, 0)).toBe(false);
    på("2026-12-24T08:00:00");
    expect(getCurrentDay()).toBe(24);
    expect(dagÅpen(1, 0)).toBe(false);
  });
  it("oppdragene er dag 2–24", () => {
    expect(getAllQuests().map((q) => q.dag)).toEqual([...SPILLDAGER]);
  });
});
