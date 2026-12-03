/** @jest-environment node */
import { afterEach, beforeEach, expect, jest, test } from "@jest/globals";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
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
