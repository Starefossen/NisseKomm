import { describe, it, expect } from "@jest/globals";
import { mkdtemp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { arvFraHeleVideoen, iPromoteringsKø, taIBruk } from "./media-promote";
import { flat, lesLager } from "./vurdering-lager";

async function oppsett(vurd: Record<string, unknown>) {
  const dir = await mkdtemp(path.join(tmpdir(), "ta-i-bruk-"));
  const j = path.join(dir, "video/julius");
  await mkdir(j, { recursive: true });
  for (const f of [
    "dag-01.mp4",
    "dag-01.mp4.meta.json",
    "dag-01.jpg",
    "dag-01.old-1.mp4",
    "dag-01-v4.mp4",
    "dag-01-v4.mp4.meta.json",
    "dag-01-v4.jpg",
    "dag-01-v4.segmenter.json",
  ])
    await writeFile(path.join(j, f), f);
  await writeFile(path.join(dir, "media-vurdering.json"), JSON.stringify(vurd));
  await writeFile(
    path.join(dir, "media-inventar.json"),
    JSON.stringify([
      { path: "video/julius/dag-01.mp4", status: "current", reasons: [] },
      { path: "video/julius/dag-01-v4.mp4", status: "kandidat", reasons: [] },
    ]),
  );
  return { dir, j };
}

describe("taIBruk", () => {
  it("flytter i bruk til .old-N og kandidaten til det rene navnet", async () => {
    const { dir, j } = await oppsett({
      "video/julius/dag-01.mp4": { notat: "munn" },
      "video/julius/dag-01-v4.mp4": { vurdering: "godkjent" },
    });
    await taIBruk(dir, "video/julius/dag-01-v4.mp4");
    const les = (f: string) => readFile(path.join(j, f), "utf8");
    expect(await les("dag-01.mp4")).toBe("dag-01-v4.mp4");
    expect(await les("dag-01.mp4.meta.json")).toBe("dag-01-v4.mp4.meta.json");
    expect(await les("dag-01.jpg")).toBe("dag-01-v4.jpg");
    expect(await les("dag-01.old-2.mp4")).toBe("dag-01.mp4");
    expect(await les("dag-01.old-2.mp4.meta.json")).toBe(
      "dag-01.mp4.meta.json",
    );
    expect(await les("dag-01.old-2.jpg")).toBe("dag-01.jpg");
    expect(await les("dag-01.old-1.mp4")).toBe("dag-01.old-1.mp4");
    expect(await les("dag-01.segmenter.json")).toBe("dag-01-v4.segmenter.json");
    expect((await readdir(j)).filter((f) => f.includes("-v4"))).toEqual([]);
    const vurd = flat(await lesLager(dir));
    expect(vurd).toEqual({
      "video/julius/dag-01.old-2.mp4": { notat: "munn" },
      "video/julius/dag-01.mp4": {
        vurdering: "godkjent",
        versjon: expect.stringMatching(/^13-\d+$/),
      },
    });
    const inv = JSON.parse(
      await readFile(path.join(dir, "media-inventar.json"), "utf8"),
    );
    expect(
      inv.map((r: { path: string; status: string }) => [r.path, r.status]),
    ).toEqual([
      ["video/julius/dag-01.old-2.mp4", "arkiv"],
      ["video/julius/dag-01.mp4", "unknown"], // sidecar is not JSON here
    ]);
    expect(
      await readFile(path.join(dir, "media-promoteringer.log"), "utf8"),
    ).toContain("dag-01-v4.mp4 -> video/julius/dag-01.mp4");
  });

  it("gir den tatt i bruk-filen riktig status med en gang", async () => {
    const { dir, j } = await oppsett({
      "video/julius/dag-01-v4.mp4": { vurdering: "godkjent" },
    });
    // The candidate's sidecar travels with it; its source is gone, so the file reads «utdatert».
    await writeFile(
      path.join(j, "dag-01-v4.mp4.meta.json"),
      JSON.stringify({
        generator: "julius-dag.py",
        created: "2026-11-12T00:00:00+00:00",
        source: { path: "docs/finnes-ikke.md", section: "Dag 1", sha256: "x" },
        reference_images: [],
      }),
    );
    await taIBruk(dir, "video/julius/dag-01-v4.mp4");
    const inv = JSON.parse(
      await readFile(path.join(dir, "media-inventar.json"), "utf8"),
    );
    const rad = inv.find(
      (r: { path: string }) => r.path === "video/julius/dag-01.mp4",
    );
    expect(rad.status).toBe("stale");
    expect(rad.reasons[0]).toContain("kilden finnes ikke lenger");
  });

  it("arkiverer eldre kandidater og lar nyere stå", async () => {
    const { dir, j } = await oppsett({
      "video/julius/dag-01-v3.mp4": { vurdering: "lag_paa_nytt" },
      "video/julius/dag-01-v4.mp4": { vurdering: "godkjent" },
    });
    for (const f of [
      "dag-01-v2.mp4",
      "dag-01-v3.mp4",
      "dag-01-v3.mp4.meta.json",
      "dag-01-v3.jpg",
      "dag-01-v5.mp4",
    ])
      await writeFile(path.join(j, f), f);
    await writeFile(path.join(j, "dag-01-v4.mp4.meta.json"), "{}");
    await taIBruk(dir, "video/julius/dag-01-v4.mp4");
    const les = (f: string) => readFile(path.join(j, f), "utf8");
    expect(await les("dag-01.old-2.mp4")).toBe("dag-01.mp4");
    expect(await les("dag-01.old-3.mp4")).toBe("dag-01-v2.mp4");
    expect(await les("dag-01.old-4.mp4")).toBe("dag-01-v3.mp4");
    expect(await les("dag-01.old-4.mp4.meta.json")).toBe(
      "dag-01-v3.mp4.meta.json",
    );
    expect(await les("dag-01.old-4.jpg")).toBe("dag-01-v3.jpg");
    expect(await les("dag-01-v5.mp4")).toBe("dag-01-v5.mp4");
    expect((await readdir(j)).filter((f) => /-v[234]/.test(f))).toEqual([]);
    expect(JSON.parse(await les("dag-01.mp4.meta.json"))).toEqual({
      fra_versjon: 4,
    });
    const vurd = flat(await lesLager(dir));
    expect(vurd["video/julius/dag-01.old-4.mp4"]).toEqual({
      vurdering: "lag_paa_nytt",
    });
    expect(
      await readFile(path.join(dir, "media-promoteringer.log"), "utf8"),
    ).toContain("dag-01-v3.mp4 -> video/julius/dag-01.old-4.mp4");
  });

  it("nekter en kandidat som er endret etter godkjenningen, og godtar ok", async () => {
    const { dir, j } = await oppsett({});
    const { endreLager, settVurdering } = await import("./vurdering-lager");
    const kand = "video/julius/dag-01-v4.mp4";
    await endreLager(dir, (l) =>
      settVurdering(dir, l, kand, { vurdering: "ok" }),
    );
    await writeFile(path.join(j, "dag-01-v4.mp4"), "en annen tagning");
    await expect(taIBruk(dir, kand)).rejects.toThrow(/endret etter/);
    expect(await readFile(path.join(j, "dag-01.mp4"), "utf8")).toBe(
      "dag-01.mp4",
    );
    await endreLager(dir, (l) =>
      settVurdering(dir, l, kand, { vurdering: "ok" }),
    );
    await taIBruk(dir, kand);
    expect(await readFile(path.join(j, "dag-01.mp4"), "utf8")).toBe(
      "en annen tagning",
    );
  });

  it("nekter en kandidat med åpen kuttsjekk (409-meldingen), og godtar etter G", async () => {
    const { dir, j } = await oppsett({});
    const { endreLager, settVurdering } = await import("./vurdering-lager");
    const kand = "video/julius/dag-01-v4.mp4";
    await writeFile(
      path.join(j, "dag-01-v4.segmenter.json"),
      JSON.stringify([{ s: 1, raw: "r1", start: 0, slutt: 3 }]),
    );
    await endreLager(dir, async (l) => {
      await settVurdering(dir, l, kand, { vurdering: "godkjent" });
      await settVurdering(
        dir,
        l,
        "video/julius/dag-01#s1",
        { vurdering: "ok", kuttsjekk: { retning: "slutt", t: 2 } },
        "r1",
      );
    });
    await expect(taIBruk(dir, kand)).rejects.toThrow(/s1 venter på kuttsjekk/);
    await endreLager(dir, (l) =>
      settVurdering(
        dir,
        l,
        "video/julius/dag-01#s1",
        { vurdering: "godkjent" },
        "r1",
      ),
    );
    await taIBruk(dir, kand);
  });

  it("nekter en kandidat som ikke er godkjent, og rører ingenting", async () => {
    const { dir, j } = await oppsett({});
    const før = (await readdir(j)).sort();
    await expect(taIBruk(dir, "video/julius/dag-01-v4.mp4")).rejects.toThrow(
      "ikke godkjent",
    );
    expect((await readdir(j)).sort()).toEqual(før);
  });
});

describe("arvFraHeleVideoen", () => {
  it("an approved whole video gives its verdict to unjudged segments, and Ta i bruk then works", async () => {
    const { dir, j } = await oppsett({
      "video/julius/dag-01-v4.mp4": { vurdering: "ok", notat: "fin" },
    });
    await writeFile(
      path.join(j, "dag-01-v4.segmenter.json"),
      JSON.stringify([
        { s: 1, raw: "aaa" },
        { s: 2, raw: "bbb" },
      ]),
    );
    await expect(taIBruk(dir, "video/julius/dag-01-v4.mp4")).rejects.toThrow(
      /ikke godkjent/,
    );
    const l = await lesLager(dir);
    expect(await arvFraHeleVideoen(dir, l)).toEqual([
      "video/julius/dag-01#s1",
      "video/julius/dag-01#s2",
    ]);
    expect(l.elementer["video/julius/dag-01#s2"].vurderinger[0]).toMatchObject({
      vurdering: "ok",
      hash: "bbb",
      merknad: "arvet fra hele videoen",
    });
    // Second run: nothing new.
    expect(await arvFraHeleVideoen(dir, l)).toEqual([]);
    await writeFile(path.join(dir, "media-vurdering.json"), JSON.stringify(l));
    await taIBruk(dir, "video/julius/dag-01-v4.mp4");
  });

  it("iPromoteringsKø runs one promotion at a time and recovers after an error", async () => {
    const logg: string[] = [];
    let slipp!: () => void;
    const første = iPromoteringsKø(async () => {
      logg.push("start-1");
      await new Promise<void>((r) => {
        slipp = r;
      });
      logg.push("slutt-1");
      throw new Error("feil");
    });
    const andre = iPromoteringsKø(async () => {
      logg.push("start-2");
      return "ok";
    });
    await Promise.resolve();
    expect(logg).toEqual(["start-1"]);
    slipp();
    await expect(første).rejects.toThrow("feil");
    await expect(andre).resolves.toBe("ok");
    expect(logg).toEqual(["start-1", "slutt-1", "start-2"]);
  });
});
