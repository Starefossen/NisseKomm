/** @jest-environment node */
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { alleElementer } from "@/app/nissemor-guide/gjennomgang/elementer";
import { byggKo, fremdrift } from "@/app/nissemor-guide/gjennomgang/ko";
import type { MediaVurderinger } from "@/app/api/media/vurdering/route";
import type { Sesong } from "@/app/nissemor-guide/_kveld/felles";
import { startMål } from "@/app/nissemor-guide/start";
import { dagListe, forSesongen, historien } from "@/lib/guide-sesong";
import { inventar, koServer, venterIds } from "@/lib/ko-server";
import { mediaStatus } from "@/lib/media-server";
import { getAllOppdrag } from "@/lib/oppdrag";
import { lesLager, visning } from "@/lib/vurdering-lager";

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "ko-server-"));
  process.env.MEDIA_DIR = dir;
  jest.spyOn(process, "cwd").mockReturnValue(dir);
});
afterEach(() => {
  jest.restoreAllMocks();
  rmSync(dir, { recursive: true, force: true });
  delete process.env.MEDIA_DIR;
});

/** The count the Gjennomgang page shows: the progress bar's «Venter på deg» (useKo). */
async function sidensTall() {
  const filer = await mediaStatus(dir);
  const k = {
    filer,
    vurderinger: (await visning(dir, await lesLager(dir))) as MediaVurderinger,
    inventar: new Map((await inventar(dir)).map((r) => [r.path, r])),
  };
  const s = await koServer(dir);
  const sesong = {
    dager: dagListe(),
    for: forSesongen(),
    historien: historien(),
  } as Sesong;
  const liste = alleElementer(
    "dag",
    sesong,
    filer,
    getAllOppdrag().filter((q) => q.decryption_challenge).length,
  );
  return fremdrift(liste, k, byggKo(liste, k, s), s).total.telling.venter;
}

describe("venterIds", () => {
  it("is the page's «Venter på deg», and a new file adds to it", async () => {
    const før = await venterIds(dir);
    expect(før.length).toBe(await sidensTall());
    mkdirSync(path.join(dir, "video/julius"), { recursive: true });
    writeFileSync(path.join(dir, "video/julius/dag-05.mp4"), "ny video");
    const etter = await venterIds(dir);
    expect(etter.length).toBe(await sidensTall());
    expect(etter.filter((id) => !før.includes(id))).toEqual([
      "video/julius/dag-05.mp4",
    ]);
  });
});

describe("startMål", () => {
  it("outside advent a waiting queue wins, in advent the day does", () => {
    expect(startMål("før", 0, 3)).toBe("/nissemor-guide/gjennomgang");
    expect(startMål("romjul", 24, 1)).toBe("/nissemor-guide/gjennomgang");
    expect(startMål("stengt", 0, 1)).toBe("/nissemor-guide/gjennomgang");
    expect(startMål("før", 0, 0)).toBe("/nissemor-guide/forberedelser");
    expect(startMål("romjul", 24, 0)).toBe("/nissemor-guide/dag/2");
    expect(startMål("advent", 7, 5)).toBe("/nissemor-guide/dag/7");
  });
});
