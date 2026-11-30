import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import manus from "@/data/julius-manus.json";
import { forbruk } from "@/lib/forbruk";
import { kuttStatus } from "@/lib/kutt-jobb";
import { mediaDir, mediaStatus } from "@/lib/media-server";
import { versionKey } from "@/lib/media-status";
import {
  byggKo,
  koElementer,
  type KoServer,
} from "@/app/nissemor-guide/gjennomgang/ko";
import { alleElementer } from "@/app/nissemor-guide/gjennomgang/elementer";
import type { MediaVurderinger } from "@/app/api/media/vurdering/route";
import type { Sesong } from "@/app/nissemor-guide/_kveld/felles";
import { dagListe, forSesongen, historien } from "@/lib/guide-sesong";
import { getAllOppdrag } from "@/lib/oppdrag";
import {
  filHash,
  flat,
  lesLager,
  nyesteSegmenter,
  prioriteter,
  sløyfe,
  visning,
} from "@/lib/vurdering-lager";
import { lesLaerdom } from "@/lib/laerdom";
import { lesBeslutninger } from "@/lib/beslutninger";
import { SPILLDAGER } from "@/lib/date-utils";

/** The queue's server half: budget, duplicate files and image job ids (assets/ only exists in a checkout). */
export async function koServer(dir = mediaDir()): Promise<KoServer> {
  const lager = await lesLager(dir);
  const vurdert = flat(lager);
  // Same bytes as a reviewed version of the family: nothing new to look at.
  const kjente = new Map<string, Set<string>>();
  for (const [key, e] of Object.entries(lager.elementer))
    kjente.set(
      versionKey(key),
      new Set(e.vurderinger.filter((v) => v.vurdering).map((v) => v.hash)),
    );
  const duplikater: string[] = [];
  await Promise.all(
    (await mediaStatus(dir)).map(async (f) => {
      const hasher = kjente.get(versionKey(f.path));
      if (!hasher?.size || f.size === null || vurdert[f.path]?.vurdering)
        return;
      const info = await stat(path.join(dir, f.path)).catch(() => null);
      if (!info?.isFile()) return;
      const h = await filHash(
        path.join(dir, f.path),
        `${info.size}-${Math.round(info.mtimeMs)}`,
      );
      if (hasher.has(h)) duplikater.push(f.path);
    }),
  );
  const logg =
    process.env.FORBRUK_LOGG ??
    path.join(process.cwd(), "assets/out/forbruk.jsonl");
  const medier = JSON.parse(
    await readFile(
      path.join(process.cwd(), "assets/medier.json"),
      "utf8",
    ).catch(() => "{}"),
  ) as Record<string, { ut?: string }>;
  const jobber = Object.fromEntries(
    Object.entries(medier)
      .filter(([, j]) => j.ut)
      .map(([k, j]) => [j.ut!, k.replace("/", ":")]),
  );
  // Machine flags per segment of the day's newest join (a candidate -vN before the plain name).
  const flagg: KoServer["flagg"] = {};
  const segtid: NonNullable<KoServer["segtid"]> = {};
  await Promise.all(
    Object.keys(manus).map(async (d) => {
      const segs = await nyesteSegmenter<{
        s: number;
        start: number;
        slutt: number;
        flagg?: string[];
      }>(dir, Number(d));
      const f = segs
        .filter((x) => x.flagg?.length)
        .map((x) => ({ s: x.s, flagg: x.flagg! }));
      if (f.length) flagg[d] = f;
      segtid[d] = segs.map(({ s, start, slutt }) => ({ s, start, slutt }));
    }),
  );
  // Automatic cuts that failed: a red line in «Hos agent» with the log path.
  const kuttFeil: Record<string, string> = {};
  const sl = sløyfe(lager);
  for (const d of SPILLDAGER) {
    const k = kuttStatus(d);
    if (k.status === "feil") kuttFeil[d] = k.logg;
    // A running cut is «under arbeid» on its own: the run is the update.
    if (k.status === "kjorer") {
      const fil = `video/julius/dag-${String(d).padStart(2, "0")}.mp4`;
      sl.arbeid[versionKey(fil)] = {
        fil,
        av: "agent:kutt",
        hva: k.ko ? "kutter (en til i kø)" : "kutter",
        når: new Date(Date.now()).toISOString(),
      };
    }
  }
  return {
    prioriteter: prioriteter(lager),
    ...sl,
    flagg,
    kuttFeil,
    segtid,
    laerdom: await lesLaerdom(),
    beslutninger: await lesBeslutninger(),
    forbruk: forbruk(await readFile(logg, "utf8").catch(() => "")),
    duplikater,
    jobber,
    manus: Object.fromEntries(
      Object.entries(manus).map(([d, segs]) => [d, segs.map((x) => x.s)]),
    ),
  };
}

export interface InventarRad {
  path: string;
  status:
    | "current"
    | "stale"
    | "unknown"
    | "missing"
    | "valgfri"
    | "kandidat"
    | "arkiv";
  reasons: string[];
  meta?: unknown;
}

const mtime = async (p: string) => (await stat(p).catch(() => null))?.mtimeMs;

/**
 * One row per file on disk, plus the jobs without a file yet. Presence, metadata
 * and the sidecar come from disk on every request; the status (assets/bin/medie.py
 * needs the docs and prompts, which the image lacks) comes from media-inventar.json,
 * which generators rewrite after each sidecar. A file or sidecar newer than that
 * inventory shows as «ukjent» rather than a status that may be out of date.
 */
export async function inventar(dir = mediaDir()): Promise<InventarRad[]> {
  const invPath = path.join(dir, "media-inventar.json");
  const inv: InventarRad[] = await readFile(invPath, "utf8")
    .then((t) => JSON.parse(t))
    .catch(() => []);
  const invTime = (await mtime(invPath)) ?? 0;
  const byPath = new Map(inv.map((r) => [r.path, r]));
  const onDisk = await mediaStatus(dir);
  const rows: InventarRad[] = await Promise.all(
    onDisk.map(async (f) => {
      const row = byPath.get(f.path);
      if (f.size === null) {
        return {
          path: f.path,
          status: row?.status === "valgfri" ? row.status : "missing",
          reasons: row?.reasons ?? [],
        };
      }
      const side = path.join(dir, `${f.path}.meta.json`);
      const meta = await readFile(side, "utf8")
        .then((t) => {
          const m = JSON.parse(t);
          return {
            generator: m.generator,
            created: m.created,
            source: m.source,
            bakfylt: m.bakfylt,
          };
        })
        .catch(() => null);
      const changed = Math.max(
        (await mtime(path.join(dir, f.path))) ?? 0,
        (await mtime(side)) ?? 0,
      );
      if (!row || changed > invTime) {
        return {
          path: f.path,
          status: "unknown" as const,
          reasons: ["inventaret er eldre enn filen: kjør mise run inventar"],
          meta,
        };
      }
      return { ...row, meta };
    }),
  );
  // medier.json jobs with no file yet that the upload manifest does not list
  const listed = new Set(onDisk.map((f) => f.path));
  rows.push(
    ...inv.filter(
      (r) =>
        (r.status === "missing" || r.status === "valgfri") &&
        !listed.has(r.path),
    ),
  );
  return rows;
}

/**
 * The elements of Gjennomgang's «Venter på deg», built on the server from the
 * same inputs and the same byggKo the page uses (useKo in gjennomgang/celle.tsx):
 * the start page's count and the agent push read it.
 */
export async function venterIds(dir = mediaDir()): Promise<string[]> {
  const [filer, rader, lager, server] = await Promise.all([
    mediaStatus(dir),
    inventar(dir),
    lesLager(dir),
    koServer(dir),
  ]);
  // As useMediaData: inventory jobs without a file yet are files of size null.
  const har = new Set(filer.map((f) => f.path));
  filer.push(
    ...rader
      .filter(
        (r) =>
          (r.status === "missing" || r.status === "valgfri") &&
          !har.has(r.path),
      )
      .map((r) => ({ path: r.path, size: null })),
  );
  const sesong = {
    dager: dagListe(),
    for: forSesongen(),
    historien: historien(),
  } as Sesong;
  const krypto = getAllOppdrag().filter((q) => q.decryption_challenge).length;
  const liste = alleElementer("dag", sesong, filer, krypto);
  const ko = byggKo(
    liste,
    {
      filer,
      // The page reads this as JSON from /api/media/vurdering.
      vurderinger: (await visning(dir, lager)) as MediaVurderinger,
      inventar: new Map(rader.map((r) => [r.path, r])),
    },
    server,
  );
  return koElementer(ko.venter, liste);
}
