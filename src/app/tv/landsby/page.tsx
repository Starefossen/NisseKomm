import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getStore } from "@/lib/db";
import { effektivDag, getCurrentDate } from "@/lib/date-utils";
import { frostLevelFor, frostModeFor } from "@/lib/frost";
import { KIOSK_COOKIE, erKiosk, kioskPå } from "@/lib/kiosk";
import { solvedDays } from "@/lib/mcp/tools";
import { hentVær } from "@/lib/vaer";
import { KioskLandsby } from "./KioskLandsby";

export const metadata: Metadata = { title: "Snøfall", referrer: "no-referrer" };

/** The living-room screen: Snøfall's village, nothing else (kiosk cookie only). */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ k?: string }>;
}) {
  if (!kioskPå()) notFound();
  const { k } = await searchParams;
  if (k) redirect(`/api/kiosk?k=${encodeURIComponent(k)}`);
  const c = await cookies();
  if (
    !erKiosk([
      c.get(`__Host-${KIOSK_COOKIE}`)?.value,
      c.get(KIOSK_COOKIE)?.value,
    ])
  )
    notFound();

  const state = await getStore().getState();
  const nå = getCurrentDate();
  const day = Math.max(1, Math.min(24, effektivDag(nå)));
  const solved = solvedDays(state).has(day);
  const mode = frostModeFor({
    day,
    month: nå.getMonth() + 1,
    hour: nå.getHours(),
    solved,
    disabled: state["nissekomm-frost-off-day"] === day,
  }).level;
  return (
    <KioskLandsby
      day={day}
      solved={solved}
      frost={frostLevelFor(day, solved) ?? 0}
      mode={mode}
      vær={await hentVær()}
    />
  );
}
