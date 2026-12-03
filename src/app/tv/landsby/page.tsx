import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import type { NextRequest } from "next/server";
import { clientIp } from "@/lib/auth";
import type { Metadata } from "next";
import { getStore } from "@/lib/db";
import { effektivDag, getCurrentDate } from "@/lib/date-utils";
import { frostLevelFor, frostModeFor } from "@/lib/frost";
import { KIOSK_COOKIE, erKiosk, kioskPå, prøvToken, signer } from "@/lib/kiosk";
import {
  FREQ_HOME,
  channelFallback,
  channelSource,
  folkKlipp,
} from "@/components/windows/snofall-tv/channels";
import { variantNavn } from "@/components/windows/snofall-tv/vaer";
import { solvedDays } from "@/lib/mcp/tools";
import { hentVær } from "@/lib/vaer";
import { KioskLandsby } from "./KioskLandsby";

export const metadata: Metadata = { title: "Snøfall", referrer: "no-referrer" };

/** The living-room screen: Snøfall's village, nothing else (kiosk cookie only). */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ k?: string; fit?: string }>;
}) {
  if (!kioskPå()) notFound();
  const { k, fit } = await searchParams;
  const c = await cookies();
  const cookie = erKiosk([
    c.get(`__Host-${KIOSK_COOKIE}`)?.value,
    c.get(KIOSK_COOKIE)?.value,
  ]);
  // ?k= renders directly: the skjerm iframe gets no third-party cookie (Safari ITP).
  if (k) {
    const h = await headers();
    if ((await prøvToken(k, clientIp({ headers: h } as NextRequest))) !== "ok")
      notFound();
  } else if (!cookie) notFound();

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
      signaturer={signaturer(day, solved)}
      cover={fit === "cover"}
    />
  );
}

/** Signed URLs for every file the page can ask for today, nothing more (no later loop names). */
function signaturer(day: number, solved: boolean): Record<string, string> {
  const stier = new Set<string>();
  const rå = (u: string | null) =>
    u && stier.add(decodeURIComponent(u.replace(/^\/media\//, "")));
  for (let h = 0; h < 24; h++) rå(channelSource(1, day, h, FREQ_HOME, solved));
  rå(channelFallback(1, FREQ_HOME, day));
  // Every weather variant's clips: the HEAD check, not this list, decides what exists.
  for (const vær of [null, "lett", "tung", "storm", "overskyet"])
    for (const k of folkKlipp(day, solved, [], { vær, finnes: () => true }))
      stier.add(`video/tv/${k.fil}`);
  for (const nedbør of ["ingen", "lett", "tung", "storm"] as const)
    for (const skydekke of [0, 1])
      stier.add(`video/tv/${variantNavn({ nedbør, skydekke, vind: 0 })}`);
  return Object.fromEntries([...stier].map((s) => [s, signer(s)!] as const));
}
