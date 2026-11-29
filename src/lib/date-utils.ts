/**
 * Date Utilities - Centralized date/time management
 *
 * Single source of truth for all date-related operations in NisseKomm.
 * Supports mocking via NEXT_PUBLIC_MOCK_DAY for testing and development.
 *
 * IMPORTANT: Always use these utilities instead of `new Date()` directly
 * to ensure consistent behavior across the application.
 *
 * Environment Variables:
 * - NEXT_PUBLIC_TEST_MODE: Enable test mode (bypasses date restrictions)
 * - NEXT_PUBLIC_MOCK_DAY: Override current day (1-24 for testing)
 * - NEXT_PUBLIC_MOCK_MONTH: Override current month (1-12, defaults to 12)
 */

import { isLanMode } from "./mode";

export interface TimeOverride {
  day: number;
  month: number; // 1-12
  hour: number;
  minute: number;
}

const TIME_OVERRIDE_KEY = "nissekomm-tidsmaskin";

/**
 * Tidsmaskin is a dev/test tool. In a production build without test mode
 * NODE_ENV is inlined as "production", so this is false and the override
 * code is dead.
 */
/**
 * NEXT_PUBLIC_TEST_MODE/MOCK_* as runtime env on the public production pod
 * would open every day on the server; there they are ignored (the build
 * guard keeps them out of the client). Pass the literal process.env.X so
 * the client bundle still inlines it.
 */
export function testEnv(value: string | undefined): string | undefined {
  if (
    typeof window === "undefined" &&
    process.env.NODE_ENV === "production" &&
    !isLanMode()
  )
    return undefined;
  return value;
}

export function isTimeMachineEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" ||
    testEnv(process.env.NEXT_PUBLIC_TEST_MODE) === "true"
  );
}

export function getTimeOverride(): TimeOverride | null {
  if (!isTimeMachineEnabled() || typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(TIME_OVERRIDE_KEY);
    return raw ? (JSON.parse(raw) as TimeOverride) : null;
  } catch {
    return null;
  }
}

export function setTimeOverride(override: TimeOverride | null): void {
  if (typeof window === "undefined") return;
  if (override) {
    window.localStorage.setItem(TIME_OVERRIDE_KEY, JSON.stringify(override));
  } else {
    window.localStorage.removeItem(TIME_OVERRIDE_KEY);
  }
}

/**
 * Get the current date/time, respecting the Tidsmaskin override first and
 * NEXT_PUBLIC_MOCK_* second. Use this instead of `new Date()` everywhere.
 */
export function getCurrentDate(): Date {
  const d = clockDate();
  const offset = getDayOffset();
  if (offset) d.setDate(d.getDate() + offset);
  return d;
}

/** Server-side «now»: the clock plus skip_day's stored `day-offset`. */
export function getServerDate(dayOffset: unknown): Date {
  const d = getCurrentDate();
  if (typeof dayOffset === "number") d.setDate(d.getDate() + dayOffset);
  return d;
}

/** MCP skip_day's `day-offset`, cached from the server by ServerSyncAdapter. */
function getDayOffset(): number {
  if (typeof window === "undefined") return 0;
  try {
    const n = JSON.parse(window.localStorage.getItem("day-offset") ?? "0");
    return typeof n === "number" ? n : 0;
  } catch {
    return 0;
  }
}

function clockDate(): Date {
  const now = new Date();

  const override = getTimeOverride();
  if (override) {
    // Keep seconds ticking so clocks still move
    const d = new Date(now);
    d.setMonth(override.month - 1, override.day);
    d.setHours(override.hour, override.minute);
    return d;
  }

  const mockDay = testEnv(process.env.NEXT_PUBLIC_MOCK_DAY);
  const mockMonth = testEnv(process.env.NEXT_PUBLIC_MOCK_MONTH);

  if (mockDay) {
    const day = parseInt(mockDay, 10);
    const month = mockMonth ? parseInt(mockMonth, 10) - 1 : 11; // Default to December (11)

    if (!isNaN(day) && day >= 1 && day <= 31) {
      const mockedDate = new Date(now);
      mockedDate.setMonth(month, day);
      return mockedDate;
    }
  }

  return now;
}

export type SesongFase = "før" | "advent" | "romjul" | "stengt";

/**
 * 2026 (Hans, 29.11): the start slipped a day. 1 Dec is still pre-season,
 * day 1 plays on 2 Dec and day 2 is dropped; from 3 Dec date = day.
 * 0 = no day dropped (date = day from 1 Dec).
 */
export const HOPPET_DAG: number = 2;
export const erHoppet = (dag: number) => dag > 0 && dag === HOPPET_DAG;
/** The advent days that are played, in order. */
export const SPILLDAGER: readonly number[] = Array.from(
  { length: 24 },
  (_, i) => i + 1,
).filter((d) => !erHoppet(d));
/** December date an advent day plays on. */
export const datoFor = (dag: number) => (dag < HOPPET_DAG ? dag + 1 : dag);
const desemberDag = (date: number) => (date <= HOPPET_DAG ? date - 1 : date);

/**
 * The one definition of the season (Hans: open as day 24 through January,
 * closed from 1 Feb). før = Nov and the December dates before day 1,
 * advent = day 1–24, romjul = 25 Dec–31 Jan (rewatch as day 24, no new
 * riddles), stengt = Feb–Oct.
 */
export function faseFor(month: number, day: number): SesongFase {
  if (month === 12)
    return day > 24 ? "romjul" : desemberDag(day) ? "advent" : "før";
  if (month === 1) return "romjul";
  return month === 11 ? "før" : "stengt";
}

/** Advent day whose content is out: 0 before/closed, 1–24 in advent, 24 in romjul. */
export function dagFor(month: number, day: number): number {
  const f = faseFor(month, day);
  return f === "advent" ? desemberDag(day) : f === "romjul" ? 24 : 0;
}

export const sesongFase = (d: Date = getCurrentDate()) =>
  faseFor(d.getMonth() + 1, d.getDate());
export const effektivDag = (d: Date = getCurrentDate()) =>
  dagFor(d.getMonth() + 1, d.getDate());

export function isRomjul(d: Date): boolean {
  return sesongFase(d) === "romjul";
}

/**
 * Today's advent day in December (0 before day 1, 24 in romjul), else the
 * calendar date
 * Respects NEXT_PUBLIC_MOCK_DAY for testing
 */
export function getCurrentDay(): number {
  const d = getCurrentDate();
  // December follows the season's mapping (0 on a December date before day 1)
  return d.getMonth() === 11 || isRomjul(d) ? effektivDag(d) : d.getDate();
}

/**
 * Get current month (1-12; 12 in romjul, 11 on a December date before day 1)
 * Respects NEXT_PUBLIC_MOCK_MONTH for testing
 */
export function getCurrentMonth(): number {
  const d = getCurrentDate();
  const fase = sesongFase(d);
  // A December date before day 1 is still pre-season: the app sees November
  return fase === "romjul" ? 12 : fase === "før" ? 11 : d.getMonth() + 1;
}

/**
 * Last advent day whose content is out (see `effektivDag`).
 */
export function getAdventDay(): number {
  return effektivDag();
}

/**
 * Check if current date is within the calendar period (December 1-24)
 * @param testMode - If true, bypass date restrictions for development
 */
export function isCalendarActive(testMode: boolean = false): boolean {
  if (testMode || testEnv(process.env.NEXT_PUBLIC_TEST_MODE) === "true") {
    return true;
  }

  const month = getCurrentMonth();
  const day = getCurrentDay();

  return month === 12 && day >= 1 && day <= 24;
}

/**
 * Create an ISO string for the current date/time
 */
export function getISOString(): string {
  return getCurrentDate().toISOString();
}

/**
 * Get real-time countdown to Christmas Eve (December 24)
 *
 * URGENCY LEVELS:
 * - calm: >14 days remaining (green, steady pulse)
 * - approaching: 8-14 days (blue, moderate pulse)
 * - urgent: 4-7 days (gold, fast pulse)
 * - critical: 1-3 days (red shake, larger text)
 * - today: 0 days (gold flash, "GOD JUL!")
 *
 * @returns Countdown from `now` with time components and urgency level
 */
export function christmasCountdown(now: Date): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isChristmas: boolean;
  urgencyLevel: "calm" | "approaching" | "urgent" | "critical" | "today";
} {
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1; // 1-12

  // Calculate target Christmas Eve (year comes from mocked getCurrentDate())
  let christmasYear = currentYear;
  if (currentMonth === 12 && now.getDate() > 24) {
    christmasYear = currentYear + 1;
  }
  const christmasEve = new Date(christmasYear, 11, 24, 23, 59, 59); // Dec 24, 23:59:59

  // Calculate time difference
  const diff = christmasEve.getTime() - now.getTime();
  const isChristmas = currentMonth === 12 && now.getDate() === 24;

  if (diff <= 0 || isChristmas) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isChristmas: true,
      urgencyLevel: "today",
    };
  }

  // Calculate components
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);

  // Determine urgency level
  let urgencyLevel: "calm" | "approaching" | "urgent" | "critical" | "today";
  if (days > 14) {
    urgencyLevel = "calm";
  } else if (days >= 8) {
    urgencyLevel = "approaching";
  } else if (days >= 4) {
    urgencyLevel = "urgent";
  } else {
    urgencyLevel = "critical";
  }

  return {
    days,
    hours,
    minutes,
    seconds,
    isChristmas: false,
    urgencyLevel,
  };
}
