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

const WINDOW_MS = 10 * 60 * 1000;
const IP_LIMIT = 10;
// Signed media URLs live 24 h; the page reloads at midnight, well before.
export const SIGNATUR_SEK = 24 * 60 * 60;

/**
 * Checks `?k=` against KIOSK_TOKEN, counted before the comparison like
 * login; the right token always gets in. Never logs the token.
 */
export async function prøvToken(
  k: string,
  ip: string,
): Promise<"ok" | "feil" | { retryAfter: number }> {
  const { getStore } = await import("@/lib/db");
  const store = getStore();
  const { n, until } = await store.hits(`kiosk:${ip}`, WINDOW_MS);
  if (riktigToken(k)) {
    await store.clearHits(`kiosk:${ip}`);
    return "ok";
  }
  console.warn(`[kiosk] feil token ip=${ip}`);
  if (ip !== "delt" && n > IP_LIMIT)
    return { retryAfter: Math.max(1, Math.ceil((until - Date.now()) / 1000)) };
  return "feil";
}

const mediaNøkkel = (t: string) =>
  createHmac("sha256", t).update("kiosk-media-v1").digest();
const mac = (t: string, sti: string, exp: number) =>
  createHmac("sha256", mediaNøkkel(t))
    .update(`${sti.normalize("NFC")}\n${exp}`)
    .digest("base64url");

/** `kt` for one media path (as given to mediaUrl), valid SIGNATUR_SEK. */
export function signer(sti: string, nå = Date.now()): string | null {
  const t = token();
  if (!t) return null;
  const exp = Math.floor(nå / 1000) + SIGNATUR_SEK;
  return `${exp}.${mac(t, sti, exp)}`;
}

export function gyldigSignatur(sti: string, kt: string, nå = Date.now()) {
  const t = token();
  const m = /^(\d{1,12})\.([\w-]{43})$/.exec(kt);
  if (!t || !m) return false;
  const exp = Number(m[1]);
  const s = nå / 1000;
  if (exp < s || exp > s + SIGNATUR_SEK + 60) return false;
  return like(m[2], mac(t, sti, exp));
}

/** Kiosk access to one media file: the cookie, or a signed URL (iframe, no cookies). */
export function kioskMedia(req: NextRequest, parts: string[]): boolean {
  const kt = req.nextUrl.searchParams.get("kt");
  return kt ? gyldigSignatur(parts.join("/"), kt) : kioskFraRequest(req);
}
