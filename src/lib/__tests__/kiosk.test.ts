/** @jest-environment node */
import { afterEach, beforeEach, expect, jest, test } from "@jest/globals";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { memoryStore } from "../db";
import { hasRole } from "../auth";
import { kioskVerdi } from "../kiosk";
import { GET as kiosk, POST as forny } from "../../app/api/kiosk/route";
import { GET as media } from "../../app/media/[...path]/route";

const TOKEN = "k".repeat(40);
const inn = (k: string) =>
  kiosk(new NextRequest(`http://lan/api/kiosk?k=${encodeURIComponent(k)}`));

beforeEach(() => {
  memoryStore.reset();
  process.env.NISSEKOMM_MODE = "public";
  process.env.KIOSK_TOKEN = TOKEN;
  delete process.env.TRUST_PROXY;
});
afterEach(() => {
  delete process.env.KIOSK_TOKEN;
  jest.useRealTimers();
});

test("off without a token (or a short one): 404", async () => {
  delete process.env.KIOSK_TOKEN;
  expect((await inn(TOKEN)).status).toBe(404);
  process.env.KIOSK_TOKEN = "kort";
  expect((await inn("kort")).status).toBe(404);
  expect(kioskVerdi()).toBeNull();
});

test("wrong token is 401 and sets no cookie; right token redirects without it", async () => {
  const feil = await inn(TOKEN + "x");
  expect(feil.status).toBe(401);
  expect(feil.headers.get("set-cookie")).toBeNull();
  const ok = await inn(TOKEN);
  expect(ok.status).toBe(303);
  expect(ok.headers.get("location")).toBe("/tv/landsby");
  const c = ok.headers.get("set-cookie") ?? "";
  expect(c).toContain("HttpOnly");
  expect(c).not.toContain(TOKEN);
});

test("wrong tokens from one address are limited, the right one still gets in", async () => {
  process.env.TRUST_PROXY = "1";
  const fra = (k: string) =>
    kiosk(
      new NextRequest(`http://lan/api/kiosk?k=${k}`, {
        headers: { "x-forwarded-for": "10.0.0.9" },
      }),
    );
  for (let i = 0; i < 11; i++) await fra("feil");
  expect((await fra("feil")).status).toBe(429);
  expect((await fra(TOKEN)).status).toBe(303);
});

test("the kiosk cookie opens today's TV loops only", async () => {
  jest.useFakeTimers({
    now: Date.UTC(2026, 11, 3, 11),
    doNotFake: [
      "nextTick",
      "setImmediate",
      "setTimeout",
      "setInterval",
      "queueMicrotask",
    ],
  });
  const dir = mkdtempSync(path.join(tmpdir(), "kiosk-"));
  for (const f of [
    "video/tv/landsby-rolig.mp4",
    "video/tv/landsby-dag24.mp4",
    "video/julius/dag-03.mp4",
    "audio/a.mp3",
    "feed/snøfall-day.png",
    "feed/snøfall-storm.png",
    "feed/annet.png",
  ]) {
    mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    writeFileSync(path.join(dir, f), "x");
  }
  process.env.MEDIA_DIR = dir;
  const cookie = `__Host-nissekomm-kiosk=${kioskVerdi()}`;
  const get = async (p: string, c = cookie) =>
    (
      await media(
        new NextRequest(`http://lan/media/${p}`, { headers: { cookie: c } }),
        {
          params: Promise.resolve({ path: p.split("/") }),
        },
      )
    ).status;
  expect(await get("video/tv/landsby-rolig.mp4")).toBe(200);
  expect(await get("video/tv/landsby-dag24.mp4")).toBe(403);
  expect(await get("video/julius/dag-03.mp4")).toBe(401);
  expect(await get("audio/a.mp3")).toBe(401);
  expect(await get("feed/snøfall-day.png")).toBe(200);
  expect(await get("feed/snøfall-storm.png")).toBe(200);
  expect(await get("feed/annet.png")).toBe(401);
  expect(
    await get("video/tv/landsby-rolig.mp4", "__Host-nissekomm-kiosk=feil"),
  ).toBe(401);
  // A rotated token logs the screen out.
  process.env.KIOSK_TOKEN = "z".repeat(40);
  expect(await get("video/tv/landsby-rolig.mp4")).toBe(401);
});

test("the kiosk cookie is no session: /api/state and the guide stay closed", async () => {
  const req = new NextRequest("http://lan/api/state", {
    headers: {
      cookie: `__Host-nissekomm-kiosk=${kioskVerdi()}; nissekomm-kiosk=${kioskVerdi()}`,
    },
  });
  expect(await hasRole(req, "kid")).toBe(false);
  expect(await hasRole(req, "parent")).toBe(false);
});

test("a valid kiosk cookie is renewed; none is refused", async () => {
  const med = (c: string) =>
    forny(
      new NextRequest("http://lan/api/kiosk", {
        method: "POST",
        headers: { cookie: c },
      }),
    );
  const ok = await med(`__Host-nissekomm-kiosk=${kioskVerdi()}`);
  expect(ok.status).toBe(204);
  expect(ok.headers.get("set-cookie")).toContain(`${kioskVerdi()}`);
  expect((await med("__Host-nissekomm-kiosk=feil")).status).toBe(401);
});

test("signed media URLs (iframe, no cookie)", async () => {
  jest.useFakeTimers({
    now: Date.UTC(2026, 11, 3, 11),
    doNotFake: [
      "nextTick",
      "setImmediate",
      "setTimeout",
      "setInterval",
      "queueMicrotask",
    ],
  });
  const { signer, gyldigSignatur } = await import("../kiosk");
  const dir = mkdtempSync(path.join(tmpdir(), "kiosk-kt-"));
  for (const f of [
    "video/tv/landsby-rolig.mp4",
    "video/tv/landsby-dag24.mp4",
    "video/julius/dag-03.mp4",
    "feed/snøfall-day.png",
    "feed/snøfall-storm.png",
  ]) {
    mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    writeFileSync(path.join(dir, f), "x");
  }
  process.env.MEDIA_DIR = dir;
  const get = async (p: string, kt: string | null) => {
    const r = await media(
      new NextRequest(
        `http://lan/media/${encodeURI(p)}${kt === null ? "" : `?kt=${kt}`}`,
      ),
      { params: Promise.resolve({ path: p.split("/") }) },
    );
    return { s: r.status, ref: r.headers.get("referrer-policy") };
  };
  const R = "video/tv/landsby-rolig.mp4";
  const ok = await get(R, signer(R));
  expect(ok).toEqual({ s: 200, ref: "no-referrer" });
  expect(
    (await get("feed/snøfall-day.png", signer("feed/snøfall-day.png"))).s,
  ).toBe(200);
  expect(
    (await get("feed/snøfall-storm.png", signer("feed/snøfall-storm.png"))).s,
  ).toBe(200);
  // Signed for another path, tampered, missing
  expect((await get("video/tv/landsby-dag24.mp4", signer(R))).s).toBe(401);
  const t = signer(R)!;
  expect((await get(R, t.slice(0, -1) + (t.endsWith("A") ? "B" : "A"))).s).toBe(
    401,
  );
  expect((await get(R, null)).s).toBe(401);
  // Future day: signature fine, the day rule still says no
  expect(
    (
      await get(
        "video/tv/landsby-dag24.mp4",
        signer("video/tv/landsby-dag24.mp4"),
      )
    ).s,
  ).toBe(403);
  // Only TV files and the still, whatever is signed
  expect(
    (await get("video/julius/dag-03.mp4", signer("video/julius/dag-03.mp4"))).s,
  ).toBe(401);
  // Expired, and too far ahead
  const gammel = signer(R, Date.now() - 25 * 3600_000)!;
  expect(gyldigSignatur(R, gammel)).toBe(false);
  expect(gyldigSignatur(R, signer(R, Date.now() + 3600_000)!)).toBe(false);
  // Rotation invalidates
  process.env.KIOSK_TOKEN = "z".repeat(40);
  expect(gyldigSignatur(R, t)).toBe(false);
});

test("prøvToken: right token, wrong token, limit", async () => {
  const { prøvToken } = await import("../kiosk");
  expect(await prøvToken(TOKEN, "1.2.3.4")).toBe("ok");
  expect(await prøvToken("feil", "1.2.3.4")).toBe("feil");
  expect(await prøvToken("", "1.2.3.4")).toBe("feil");
  expect(await prøvToken(TOKEN.slice(0, -1) + "q", "1.2.3.4")).toBe("feil");
  expect(await prøvToken(TOKEN + "x", "1.2.3.4")).toBe("feil");
  for (let i = 0; i < 11; i++) await prøvToken("feil", "1.2.3.5");
  expect(await prøvToken("feil", "1.2.3.5")).toHaveProperty("retryAfter");
  expect(await prøvToken(TOKEN, "1.2.3.5")).toBe("ok");
});

test("only /tv/landsby may be framed by the skjerm dashboard", async () => {
  const { buildCsp, KIOSK_RAMME } = await import("../../proxy");
  expect(buildCsp("n")).toMatch(/frame-ancestors 'self'$/);
  expect(buildCsp("n")).not.toContain("skjerm");
  expect(buildCsp("n", false, KIOSK_RAMME)).toContain(
    "frame-ancestors 'self' https://skjerm.skjerm.fn.flaatten.org",
  );
  const { default: cfg } = await import("../../../next.config");
  const regler = await cfg.headers!();
  const treff = (sti: string) =>
    regler.filter((r) => new RegExp(`^${r.source}$`).test(sti));
  const kiosk = treff("/tv/landsby").flatMap((r) => r.headers);
  expect(kiosk.find((h) => h.key === "X-Frame-Options")).toBeUndefined();
  expect(
    kiosk.find((h) => h.key === "Content-Security-Policy"),
  ).toBeUndefined();
  expect(kiosk.find((h) => h.key === "Referrer-Policy")?.value).toBe(
    "no-referrer",
  );
  for (const sti of [
    "/",
    "/nissemor-guide/i-dag",
    "/tv/landsby2",
    "/tv/landsby/x",
  ]) {
    const h = treff(sti).flatMap((r) => r.headers);
    expect(h.find((x) => x.key === "X-Frame-Options")?.value).toBe(
      "SAMEORIGIN",
    );
    expect(h.find((x) => x.key === "Content-Security-Policy")?.value).toBe(
      "frame-ancestors 'self'",
    );
  }
});

test("proxy: only /tv/landsby gets the skjerm frame-ancestors", async () => {
  const { proxy, KIOSK_RAMME } = await import("../../proxy");
  const csp = (sti: string) =>
    proxy(new NextRequest(`http://lan${sti}`)).headers.get(
      "content-security-policy",
    ) ?? "";
  expect(csp("/tv/landsby")).toContain(`frame-ancestors 'self' ${KIOSK_RAMME}`);
  for (const sti of ["/tv/landsby2", "/tv/landsby/x", "/TV/landsby", "/"])
    expect(csp(sti)).toMatch(/frame-ancestors 'self'$/);
});

test("the page checks ?k= through the rate limit, not riktigToken", () => {
  // shortcut: source check, since rendering the page needs next/headers mocks.
  const src = readFileSync(
    path.join(__dirname, "../../app/tv/landsby/page.tsx"),
    "utf8",
  );
  expect(src).toMatch(/prøvToken\(k,/);
  expect(src).not.toMatch(/riktigToken/);
});
