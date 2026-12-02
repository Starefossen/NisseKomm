/** @jest-environment node */
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { memoryStore, STATE_KEYS } from "@/lib/db";
import { callTool } from "@/lib/mcp/tools";
import { DELETE, GET, PATCH, POST } from "@/app/api/guide/logg/route";
import {
  lagrePost,
  lesLogg,
  renskPost,
  SESONGLOGG_KEY,
} from "@/lib/sesonglogg";
import { PARENT_KEYS } from "@/lib/storage-adapter";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const parent = { cookie: "__Host-nissekomm-guide=parent" };
const kid = { cookie: "__Host-nissekomm=kid" };
const url = "http://lan/api/guide/logg";
const post = (
  body: unknown,
  h: Record<string, string> = parent,
  method: "POST" | "PATCH" = "POST",
) => {
  const b = JSON.stringify(body);
  return (method === "POST" ? POST : PATCH)(
    new NextRequest(url, {
      method,
      headers: {
        "content-type": "application/json",
        "content-length": String(Buffer.byteLength(b)),
        origin: "http://lan",
        host: "lan",
        ...h,
      },
      body: b,
    }),
  );
};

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

describe("sesonglogg", () => {
  it("parent writes, kid and nobody cannot read or write", async () => {
    const r = await post({
      dag: 3,
      tekst: "For lett",
      tags: ["for lett", "x"],
    });
    expect(r.status).toBe(200);
    expect((await post({ dag: 3, tekst: "x" }, kid)).status).toBe(403);
    expect((await post({ dag: 3, tekst: "x" }, {})).status).toBe(401);
    expect(
      (await post({ dag: 3, tekst: "x" }, { ...parent, origin: "http://ond" }))
        .status,
    ).toBe(403);
    expect((await GET(new NextRequest(url, { headers: kid }))).status).toBe(
      403,
    );
    expect((await GET(new NextRequest(url))).status).toBe(401);
    const l = await (
      await GET(new NextRequest(`${url}?dag=3`, { headers: parent }))
    ).json();
    expect(l).toEqual([
      expect.objectContaining({
        dag: 3,
        tekst: "For lett",
        tags: ["for lett"],
      }),
    ]);
    expect(await callTool("parent", "list_sesonglogg", { dag: 3 })).toMatch(
      /^LOGG dag 3 \| .*For lett$/,
    );
    // Never a synced kid key.
    expect(STATE_KEYS.has(SESONGLOGG_KEY)).toBe(false);
    expect(PARENT_KEYS.has(SESONGLOGG_KEY)).toBe(false);
  });

  it("validates day and text", async () => {
    for (const b of [
      { dag: 1, tekst: "a" },
      { dag: 25, tekst: "a" },
      { dag: "3", tekst: "a" },
      { dag: 3, tekst: "  " },
      { dag: 3, tekst: "a".repeat(2001) },
    ])
      expect((await post(b)).status).toBe(400);
    expect(
      (await GET(new NextRequest(`${url}?dag=99`, { headers: parent }))).status,
    ).toBe(400);
  });

  it("keeps the newest 500", async () => {
    for (let i = 0; i < 505; i++)
      await lagrePost(memoryStore, renskPost({ dag: 4, tekst: `m${i}` })!);
    const l = await lesLogg(memoryStore);
    expect(l).toHaveLength(500);
    expect(l[0].tekst).toBe("m504");
  });

  it("keeps both of two saves at the same instant", async () => {
    const r = await Promise.all(
      Array.from({ length: 8 }, (_, i) => post({ dag: 5, tekst: `s${i}` })),
    );
    expect(r.map((x) => x.status)).toEqual(Array(8).fill(200));
    expect(await lesLogg(memoryStore, 5)).toHaveLength(8);
  });

  it("edits, soft-deletes and tags a section", async () => {
    const p = await (
      await post({ dag: 6, tekst: "a", seksjon: "hint" })
    ).json();
    expect(p.seksjon).toBe("hint");
    expect((await post({ dag: 6, tekst: "a", seksjon: "x" })).status).toBe(400);
    const e = await (
      await post({ id: p.id, tekst: "b", tags: ["elsket"] }, parent, "PATCH")
    ).json();
    expect(e).toMatchObject({ tekst: "b", tags: ["elsket"], dag: 6 });
    expect(e.seksjon).toBeUndefined();
    expect(e.endret).toBeDefined();
    expect((await post({ id: p.id, tekst: "c" }, kid, "PATCH")).status).toBe(
      403,
    );
    expect(
      (await post({ id: "nei", tekst: "c" }, parent, "PATCH")).status,
    ).toBe(400);
    const del = (id: string, h: Record<string, string>) =>
      DELETE(
        new NextRequest(`${url}?id=${id}`, {
          method: "DELETE",
          headers: { origin: "http://lan", host: "lan", ...h },
        }),
      );
    expect((await del(p.id, { ...parent, origin: "http://ond" })).status).toBe(
      403,
    );
    expect((await del(p.id, kid)).status).toBe(403);
    expect((await del(p.id, parent)).status).toBe(200);
    expect((await del(p.id, parent)).status).toBe(404);
    expect(await lesLogg(memoryStore, 6)).toEqual([]);
    expect(await callTool("parent", "list_sesonglogg", { dag: 6 })).toBe(
      "ingen loggnotater",
    );
    expect(
      await callTool("parent", "list_sesonglogg", { dag: 6, alle: true }),
    ).toMatch(/\(slettet\)/);
    await post({ dag: 6, tekst: "k", seksjon: "kveld" });
    expect(await callTool("parent", "list_sesonglogg", { dag: 6 })).toMatch(
      /^LOGG dag 6 \[kveld\] \| /,
    );
  });
});
