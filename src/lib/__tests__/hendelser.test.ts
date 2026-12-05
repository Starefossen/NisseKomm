/** @jest-environment node */
// One test per guard (PRD engasjement §10): each fails when its guard is removed.
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import type { Pool } from "pg";
import {
  ARKIV_HENDELSER,
  arkiverOgNullstill,
  createMemoryStore,
  createPgStore,
  memoryStore,
  samleØkter,
  ØKT_MAKS_SEK,
  type NyHendelse,
} from "@/lib/db";
import { GET, POST } from "@/app/api/hendelser/route";
import { POST as KODE } from "@/app/api/kode/route";
import { VINDUER } from "@/lib/hendelser";
import { callTool } from "@/lib/mcp/tools";
import { SEASON } from "@/lib/storage-adapter";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const parent = { cookie: "__Host-nissekomm-guide=parent" };
const kid = { cookie: "__Host-nissekomm=kid" };
const url = "http://lan/api/hendelser";
const req = (u: string, body: unknown, h: Record<string, string> = kid) => {
  const b = typeof body === "string" ? body : JSON.stringify(body);
  return new NextRequest(u, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "content-length": String(Buffer.byteLength(b)),
      origin: "http://lan",
      host: "lan",
      ...h,
    },
    body: b,
  });
};
const post = (body: unknown, h?: Record<string, string>) =>
  POST(req(url, body, h));
const vindu = (v = "nissemail", sek = 30) => ({ type: "vindu", vindu: v, sek });
const alle = () => memoryStore.lesHendelser({ sesong: SEASON });

beforeAll(() => {
  // Day 5 in Oslo; timers stay real.
  jest.useFakeTimers({
    now: new Date("2026-12-05T10:00:00Z"),
    doNotFake: [
      "setTimeout",
      "setInterval",
      "setImmediate",
      "nextTick",
      "queueMicrotask",
    ],
  });
});
afterAll(() => {
  jest.useRealTimers();
});
beforeEach(async () => {
  process.env.NISSEKOMM_MODE = "lan";
  process.env.MCP_DEV_TOKEN = "parent:parenttoken1";
  memoryStore.reset();
  for (const role of ["kid", "parent"] as const)
    await memoryStore.setSession(sha(role), {
      role,
      expires: Date.now() + 60_000,
    });
});
afterEach(() => {
  delete process.env.NISSEKOMM_MODE;
});

describe("POST /api/hendelser", () => {
  it("stores a valid batch with server day and time", async () => {
    const r = await post({
      hendelser: [vindu(), { type: "tv_kanal", kanal: 3 }],
    });
    expect(r.status).toBe(204);
    const l = await alle();
    expect(l.map((h) => h.type).sort()).toEqual(["tv_kanal", "vindu"]);
    expect(l.every((h) => h.dag === 5)).toBe(true);
  });

  it("refuses an unknown type: the whole batch", async () => {
    expect((await post({ hendelser: [vindu(), { type: "x" }] })).status).toBe(
      400,
    );
    expect(await alle()).toEqual([]);
  });

  it("refuses kode and hint from a kid", async () => {
    expect(
      (
        await post({
          hendelser: [{ type: "kode", utfall: "løst", kode: "LYKT" }],
        })
      ).status,
    ).toBe(400);
    expect((await post({ hendelser: [{ type: "hint" }] })).status).toBe(400);
    expect((await post({ hendelser: [{ type: "innlogging" }] })).status).toBe(
      400,
    );
    expect(await alle()).toEqual([]);
  });

  it("sets dag and t on the server", async () => {
    await post({
      hendelser: [{ ...vindu(), dag: 24, t: "2020-01-01T00:00:00Z" }],
    });
    const [h] = await alle();
    expect(h.dag).toBe(5);
    expect(h.t.startsWith("2026-12-05")).toBe(true);
  });

  it("checks ids and numbers against data", async () => {
    expect((await post({ hendelser: [vindu("finnesikke")] })).status).toBe(400);
    expect((await post({ hendelser: [vindu("nissemail", 3601)] })).status).toBe(
      400,
    );
    expect(
      (await post({ hendelser: [{ type: "fri_sted", sted: "nope" }] })).status,
    ).toBe(400);
    expect(
      (await post({ hendelser: [{ type: "nissenet_fil", fil: "../x" }] }))
        .status,
    ).toBe(400);
    expect(
      (
        await post({
          hendelser: [{ type: "ugle_scene", kap: 1, scene: "nope" }],
        })
      ).status,
    ).toBe(400);
    expect(await alle()).toEqual([]);
  });

  it("keeps no free text: unknown fields are dropped", async () => {
    await post({ hendelser: [{ ...vindu(), notat: "hei", kode: "LYKT" }] });
    const [h] = await alle();
    expect(h.data).toEqual({ vindu: "nissemail", sek: 30 });
  });

  it("accepts only family names as spiller", async () => {
    await post({
      hendelser: [
        { ...vindu(), spiller: "Ola" },
        { ...vindu("sledeflukt"), spiller: "Kristian" },
      ],
    });
    const l = await alle();
    expect(l.find((h) => h.data.vindu === "nissemail")?.spiller).toBe("");
    expect(l.find((h) => h.data.vindu === "sledeflukt")?.spiller).toBe(
      "Kristian",
    );
  });

  it("caps a batch at 50 events and 16 KB", async () => {
    expect(
      (await post({ hendelser: Array.from({ length: 51 }, () => vindu()) }))
        .status,
    ).toBe(413);
    expect(
      (await post({ hendelser: [vindu()], pad: "x".repeat(17 * 1024) })).status,
    ).toBe(413);
  });

  it("limits a session to 30 calls a minute", async () => {
    for (let i = 0; i < 30; i++)
      expect((await post({ hendelser: [vindu()] })).status).toBe(204);
    expect((await post({ hendelser: [vindu()] })).status).toBe(429);
  });

  it("answers 204 when the store fails", async () => {
    const spy = jest
      .spyOn(memoryStore, "leggTilHendelser")
      .mockRejectedValueOnce(new Error("nede"));
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    expect((await post({ hendelser: [vindu()] })).status).toBe(204);
    spy.mockRestore();
    warn.mockRestore();
  });

  it("a parent session alone sends no kid types; a kid no hint", async () => {
    const kunForelder = { cookie: "__Host-nissekomm-guide=parent" };
    expect((await post({ hendelser: [vindu()] }, kunForelder)).status).toBe(
      400,
    );
    const begge = {
      cookie: "__Host-nissekomm-guide=parent; __Host-nissekomm=kid",
    };
    expect(
      (await post({ hendelser: [vindu(), { type: "hint", dag: 4 }] }, begge))
        .status,
    ).toBe(204);
  });

  it("video ids start at the first day", async () => {
    expect(
      (await post({ hendelser: [{ type: "video_ferdig", video: "dag-01" }] }))
        .status,
    ).toBe(400);
    expect(
      (await post({ hendelser: [{ type: "video_ferdig", video: "dag-02" }] }))
        .status,
    ).toBe(204);
  });

  it("lets a parent note a hint for a chosen day", async () => {
    expect(
      (await post({ hendelser: [{ type: "hint", dag: 4 }] }, parent)).status,
    ).toBe(204);
    const [h] = await alle();
    expect(h).toMatchObject({
      type: "hint",
      dag: 4,
      data: { kilde: "forelder" },
    });
  });

  it("needs a session", async () => {
    expect((await post({ hendelser: [vindu()] }, {})).status).toBe(401);
  });
});

describe("reading events", () => {
  it("only parents read: GET and list_hendelser", async () => {
    await post({ hendelser: [vindu()] });
    expect((await GET(new NextRequest(url, { headers: kid }))).status).toBe(
      403,
    );
    expect((await GET(new NextRequest(url))).status).toBe(401);
    const r = await GET(new NextRequest(`${url}?dag=5`, { headers: parent }));
    expect(await r.json()).toHaveLength(1);
    await expect(callTool("read", "list_hendelser", {})).rejects.toThrow();
    expect(
      JSON.parse(
        String(await callTool("parent", "list_hendelser", { dag: 5 })),
      ),
    ).toHaveLength(1);
  });

  it("kode events from /api/kode carry the outcome, never the text", async () => {
    await KODE(req("http://lan/api/kode", { dag: 5, kode: "FEILKODE" }));
    await new Promise((r) => setTimeout(r, 20)); // the route logs without waiting
    const l = await alle();
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({
      type: "kode",
      data: { utfall: "feil", gjelder: 5 },
    });
    expect(JSON.stringify(l)).not.toMatch(/FEILKODE/);
  });
});

describe("store", () => {
  const ny = (type: string, i = 0): NyHendelse => ({
    sesong: SEASON,
    dag: 5,
    type,
    skjerm: "",
    spiller: "",
    data: { i },
  });

  it("caps a season: oldest vindu first, kode kept", async () => {
    const s = createMemoryStore();
    await s.leggTilHendelser([ny("kode"), ny("innlogging"), ny("slede_tur")]);
    for (let i = 0; i < 20; i++)
      await s.leggTilHendelser(
        Array.from({ length: 1000 }, (_, j) => ny("vindu", i * 1000 + j)),
      );
    await s.leggTilHendelser([ny("tv_kanal")]);
    const l = await s.lesHendelser({ sesong: SEASON });
    expect(l).toHaveLength(20_000);
    expect(l.filter((h) => h.type === "kode")).toHaveLength(1);
    expect(l.filter((h) => h.type === "slede_tur")).toHaveLength(1);
    expect(l.some((h) => h.type === "vindu" && h.data.i === 0)).toBe(false);
    expect(l.some((h) => h.type === "tv_kanal")).toBe(true);
  });

  it("a kid-writable type can never fill the cap untrimmed", async () => {
    const s = createMemoryStore();
    await s.leggTilHendelser([ny("kode")]);
    for (let i = 0; i < 20; i++)
      await s.leggTilHendelser(
        Array.from({ length: 1000 }, () => ny("slede_tur")),
      );
    await s.leggTilHendelser([ny("slede_tur", 1)]);
    const l = await s.lesHendelser({ sesong: SEASON });
    expect(l).toHaveLength(20_000);
    expect(l.filter((h) => h.type === "slede_tur")).toHaveLength(19_999);
    expect(l.some((h) => h.data.i === 1)).toBe(true);
    expect(l.some((h) => h.type === "kode")).toBe(true);
  });

  it("two batches at once both land (dev file store)", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hendelser-"));
    const fil = path.join(dir, "store.json");
    const a = createMemoryStore(fil);
    const b = createMemoryStore(fil);
    await Promise.all([
      a.leggTilHendelser(Array.from({ length: 20 }, () => ny("vindu"))),
      b.leggTilHendelser(Array.from({ length: 20 }, () => ny("tv_kanal"))),
    ]);
    expect(
      await createMemoryStore(fil).lesHendelser({ sesong: SEASON }),
    ).toHaveLength(40);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("a reset archives the events, then clears them", async () => {
    const s = createMemoryStore();
    await s.putState("nissekomm-codes", [{ kode: "X", day: 2 }]);
    await s.leggTilHendelser([ny("vindu")]);
    const log = jest.spyOn(console, "log").mockImplementation(() => {});
    const a = await arkiverOgNullstill("nullstilling", SEASON, s);
    log.mockRestore();
    expect(a?.data[ARKIV_HENDELSER]).toHaveLength(1);
    expect(await s.lesHendelser({ sesong: SEASON })).toEqual([]);
  });
});

it("VINDUER lists every window page.tsx opens", () => {
  const page = fs.readFileSync(
    path.join(process.cwd(), "src/app/page.tsx"),
    "utf8",
  );
  const ids = new Set(
    [...page.matchAll(/openWindow === "([\w-]+)"/g)].map((m) => m[1]),
  );
  expect(
    [...ids].filter((i) => !(VINDUER as readonly string[]).includes(i)),
  ).toEqual([]);
});

describe("vindu sessions (one row per open window)", () => {
  const økt = (sek: number, okt = "abcdef0123456789") => ({
    ...vindu("nissemail", sek),
    okt,
  });

  it("grows one row per session id instead of one a minute", async () => {
    for (let i = 0; i < 5; i++)
      expect((await post({ hendelser: [økt(60)] })).status).toBe(204);
    await post({ hendelser: [økt(60, "0000000000000000")] });
    const l = (await alle()).filter((h) => h.type === "vindu");
    expect(l.map((h) => h.data.sek).sort()).toEqual([300, 60]);
  });

  it("merges duplicates inside one batch", async () => {
    await post({ hendelser: [økt(100), økt(100)] });
    expect((await alle()).map((h) => h.data.sek)).toEqual([200]);
  });

  it("collapses a batch before Postgres sees it (ON CONFLICT hits a row once)", () => {
    const h = {
      sesong: SEASON,
      dag: 5,
      type: "vindu",
      skjerm: "",
      spiller: "",
      data: { vindu: "nissemail", sek: 100, okt: "abcdef0123456789" },
    };
    expect(samleØkter([h, h]).map((x) => x.data.sek)).toEqual([200]);
  });

  it("a player picked later names the session; empty never clears it", async () => {
    await post({ hendelser: [økt(60)] });
    await post({ hendelser: [{ ...økt(60), spiller: "Kristian" }] });
    await post({ hendelser: [økt(60)] });
    expect((await alle())[0].spiller).toBe("Kristian");
  });

  it("the Postgres path gets one row per session per batch", async () => {
    const sendt: unknown[][] = [];
    const c = {
      query: async (sql: string, p?: unknown[]) => {
        if (sql.includes("INSERT INTO hendelser")) sendt.push(p ?? []);
        return { rows: [] };
      },
      release() {},
    };
    const store = createPgStore({ connect: async () => c } as unknown as Pool);
    const h = {
      sesong: SEASON,
      dag: 5,
      type: "vindu",
      skjerm: "",
      spiller: "",
      data: { vindu: "nissemail", sek: 60, okt: "abcdef0123456789" },
    };
    await store.leggTilHendelser([h, h]);
    expect(JSON.parse(String(sendt[0][0]))).toHaveLength(1);
  });

  it("caps one row at ØKT_MAKS_SEK", async () => {
    for (let i = 0; i < 25; i++)
      await post({ hendelser: Array.from({ length: 2 }, () => økt(300)) });
    expect((await alle())[0].data.sek).toBe(ØKT_MAKS_SEK);
  });

  it("checks the id format and the per-update cap", async () => {
    expect((await post({ hendelser: [økt(30, "ABC")] })).status).toBe(400);
    expect((await post({ hendelser: [økt(30, "a".repeat(17))] })).status).toBe(
      400,
    );
    expect((await post({ hendelser: [økt(301)] })).status).toBe(400);
    expect((await post({ hendelser: [økt(300)] })).status).toBe(204);
  });

  it("old rows without a session id still read and stay separate", async () => {
    await post({ hendelser: [vindu(), vindu()] });
    expect((await alle()).length).toBe(2);
  });
});
