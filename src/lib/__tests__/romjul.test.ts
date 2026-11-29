import { describe, it, expect, afterEach, jest } from "@jest/globals";
import {
  dagFor,
  datoFor,
  effektivDag,
  erHoppet,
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
    // Forsinket start 2026: 1 Dec is still pre-season, day 1 plays on 2 Dec
    ["2026-12-01T12:00:00", "før", 0],
    ["2026-12-02T00:30:00", "advent", 1],
    ["2026-12-02T23:30:00", "advent", 1],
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

describe("forsinket start 2026: dag 1 går 2. desember, dag 2 utgår", () => {
  afterEach(() => {
    jest.useRealTimers();
  });
  it("dato → dag", () => {
    expect(faseFor(12, 1)).toBe("før");
    expect(dagFor(12, 1)).toBe(0);
    expect(dagFor(12, 2)).toBe(1);
    for (let d = 3; d <= 24; d++) expect(dagFor(12, d)).toBe(d);
    expect(dagFor(12, 25)).toBe(24);
    expect(dagFor(1, 31)).toBe(24);
    // No date gives the dropped day
    for (let d = 1; d <= 31; d++) expect(erHoppet(dagFor(12, d))).toBe(false);
  });
  it("dag → dato er den omvendte", () => {
    expect(SPILLDAGER).toHaveLength(23);
    for (const dag of SPILLDAGER) expect(dagFor(12, datoFor(dag))).toBe(dag);
  });
  it("1. desember er førsesong i appen, 2. desember er dag 1", () => {
    på("2026-12-01T12:00:00");
    expect(isCalendarActive(false)).toBe(false);
    expect(getCurrentMonth()).toBe(11);
    expect(getCurrentDay()).toBe(0);
    expect(åpenTilDag(0)).toBe(0);
    på("2026-12-02T08:00:00");
    expect(isCalendarActive(false)).toBe(true);
    expect(getCurrentMonth()).toBe(12);
    expect(getCurrentDay()).toBe(1);
    expect(dagÅpen(1, 0)).toBe(true);
    på("2026-12-03T08:00:00");
    expect(getCurrentDay()).toBe(3);
    expect(dagÅpen(3, 0)).toBe(true);
    // The dropped day never opens: no code, no media
    expect(dagÅpen(2, 0)).toBe(false);
    på("2026-12-24T08:00:00");
    expect(getCurrentDay()).toBe(24);
  });
  it("dagen som utgår er ikke et oppdrag", () => {
    expect(getAllQuests().map((q) => q.dag)).toEqual([...SPILLDAGER]);
  });
});
