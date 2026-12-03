import { NextRequest, NextResponse } from "next/server";
import { clientIp, isHttps } from "@/lib/auth";
import { getStore } from "@/lib/db";
import {
  KIOSK_COOKIE,
  KIOSK_MAX_AGE,
  kioskFraRequest,
  kioskPå,
  kioskVerdi,
  riktigToken,
} from "@/lib/kiosk";

const WINDOW_MS = 10 * 60 * 1000;
const IP_LIMIT = 10;

/** /tv/landsby?k=<token> lands here: set the kiosk cookie, redirect without the token. */
export async function GET(req: NextRequest) {
  if (!kioskPå()) return new NextResponse("Not Found", { status: 404 });
  const ip = clientIp(req);
  const store = getStore();
  // Counted before the comparison, like login; the right token always gets in.
  const { n, until } = await store.hits(`kiosk:${ip}`, WINDOW_MS);
  const k = req.nextUrl.searchParams.get("k") ?? "";
  if (!riktigToken(k)) {
    console.warn(`[kiosk] feil token ip=${ip}`);
    if (ip !== "delt" && n > IP_LIMIT) {
      const s = Math.max(1, Math.ceil((until - Date.now()) / 1000));
      return new NextResponse("For mange forsøk", {
        status: 429,
        headers: { "Retry-After": String(s) },
      });
    }
    return new NextResponse("Ikke tilgang", { status: 401 });
  }
  await store.clearHits(`kiosk:${ip}`);
  // Relative Location: the request's own host may be the proxy's internal one.
  const res = new NextResponse(null, {
    status: 303,
    headers: { Location: "/tv/landsby" },
  });
  settCookie(req, res);
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}

function settCookie(req: NextRequest, res: NextResponse) {
  const https = isHttps(req);
  res.cookies.set((https ? "__Host-" : "") + KIOSK_COOKIE, kioskVerdi()!, {
    maxAge: KIOSK_MAX_AGE,
    path: "/",
    sameSite: "lax",
    secure: https,
    httpOnly: true,
  });
}

/** The screen renews its cookie on every page load: 365 days sliding, never logged out. */
export async function POST(req: NextRequest) {
  if (!kioskPå()) return new NextResponse("Not Found", { status: 404 });
  if (!kioskFraRequest(req))
    return new NextResponse("Ikke tilgang", { status: 401 });
  const res = new NextResponse(null, { status: 204 });
  settCookie(req, res);
  return res;
}
