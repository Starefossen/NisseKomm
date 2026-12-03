/**
 * Kiosk: the living-room screen shows /tv/landsby and nothing else. One long
 * token in env (KIOSK_TOKEN, at least 32 characters; absent or short = off).
 * The cookie holds an HMAC of the token, never the token, so changing the
 * env value logs every screen out. Kiosk is not a Role: hasRole() never sees
 * it, so /api/state, /api/kode, the guide and day media stay closed.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

export const KIOSK_COOKIE = "nissekomm-kiosk";
export const KIOSK_MAX_AGE = 365 * 24 * 60 * 60;

const token = () => {
  const t = process.env.KIOSK_TOKEN ?? "";
  return t.length >= 32 ? t : null;
};

export const kioskPå = () => token() !== null;

const like = (a: string, b: string) =>
  timingSafeEqual(
    createHash("sha256").update(a).digest(),
    createHash("sha256").update(b).digest(),
  );

/** The cookie value for the current token, or null when kiosk is off. */
export function kioskVerdi(): string | null {
  const t = token();
  return t && createHmac("sha256", t).update("kiosk-v1").digest("base64url");
}

export function riktigToken(k: string): boolean {
  const t = token();
  return !!t && like(k, t);
}

/** Both names count: the value is a secret either way, a planted one cannot match. */
export function erKiosk(verdier: (string | undefined)[]): boolean {
  const v = kioskVerdi();
  return !!v && verdier.some((c) => !!c && like(c, v));
}

export const kioskFraRequest = (req: NextRequest) =>
  erKiosk([
    req.cookies.get(`__Host-${KIOSK_COOKIE}`)?.value,
    req.cookies.get(KIOSK_COOKIE)?.value,
  ]);
