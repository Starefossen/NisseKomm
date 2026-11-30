/** @jest-environment node */
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { GET as hentVurderinger, POST } from "@/app/api/media/vurdering/route";
import { GET as hentKo } from "@/app/api/media/ko/route";
import { POST as svarPOST } from "@/app/api/media/svar/route";
import { POST as taIBrukPOST } from "@/app/api/media/ta-i-bruk/route";
import { memoryStore } from "@/lib/db";
import { mediaStatus } from "@/lib/media-server";
import { versionKey } from "@/lib/media-status";
import { segmentId } from "@/lib/segmenter";
import { prioriter, svarVurdering } from "@/lib/vurdering-lager";
import type { Sesong } from "../../_kveld/felles";
import { lagre, settTagning } from "../../vurdering";
import { alleElementer, egenVurdering } from "../elementer";
import { byggKo, koElementer, ulesteSvar, type KoServer } from "../ko";

/**
 * One press of G on an item in «Venter på deg» takes it out of the queue, for every kind
 * of queue line. The press goes through `lagre` (what the buttons call) into the real
 * route and store; the queue is built from the real routes' answers.
 */
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const auth = { cookie: "__Host-nissekomm-guide=parent" };
const sesong = {
  dager: Array.from({ length: 24 }, () => ({ utskrifter: [] })),
  for: { radio: [] },
  historien: [],
} as unknown as Sesong;

let dir: string;
const fil = (rel: string, innhold = rel) => {
  mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  writeFileSync(path.join(dir, rel), innhold);
};
const segmenter = (
  video: string,
  segs: { s: number; raw: string; flagg?: string[] }[],
) =>
  fil(
    video.replace(/\.mp4$/, ".segmenter.json"),
    JSON.stringify(
      segs.map((x) => ({ start: 0, slutt: 1, hash: "h", flagg: [], ...x })),
    ),
  );
const lager = (elementer: Record<string, unknown>) =>
  fil(
    "media-vurdering.json",
    JSON.stringify({ format: 2, sesong: 2026, elementer }),
  );

beforeEach(async () => {
  dir = mkdtempSync(path.join(tmpdir(), "etttrykk-"));
  process.env.MEDIA_DIR = dir;
  process.env.NISSEKOMM_MODE = "lan";
  process.env.MCP_DEV_TOKEN = "read:readtoken1,parent:parenttoken1";
  jest.spyOn(process, "cwd").mockReturnValue(dir);
  memoryStore.reset();
  await memoryStore.setSession(sha("parent"), {
    role: "parent",
    expires: Date.now() + 60_000,
  });
  settTagning.clear();
  // The buttons' fetch, straight into the route.
  globalThis.fetch = (async (url: string, init?: RequestInit) =>
    POST(
      new NextRequest(`http://lan${url}`, {
        method: "POST",
        headers: { ...auth, "Content-Type": "application/json" },
        body: init?.body as string,
      }),
    )) as typeof fetch;
});
afterEach(() => {
  jest.restoreAllMocks();
  rmSync(dir, { recursive: true, force: true });
  delete process.env.MEDIA_DIR;
  delete process.env.NISSEKOMM_MODE;
});

const get = (url: string) =>
  new NextRequest(`http://lan${url}`, { headers: auth });

async function ko() {
  const filer = await mediaStatus(dir);
  const vurderinger = await (
    await hentVurderinger(get("/api/media/vurdering"))
  ).json();
  const s = (await (await hentKo(get("/api/media/ko"))).json()) as KoServer;
  const liste = alleElementer("dag", sesong, filer, 0);
  const b = byggKo(liste, { filer, vurderinger }, s);
  return { liste, b, s, venter: koElementer(b.venter, liste) };
}

/** The ids the visible buttons of the element save to, for the lines it has in the queue. */
function knapper(k: Awaited<ReturnType<typeof ko>>, id: string): string[] {
  const linjer = k.b.venter.filter((l) => l.id === id);
  // A script day has no box of its own: «Godkjenn alle» saves every segment.
  if (!egenVurdering(id))
    return k.s.manus[Number(id.slice(-2))].map((n) => `${id}#s${n}`);
  const seg = linjer.flatMap((l) => {
    const n = l.seg ?? Number(l.prioritet?.fil.match(/#s(\d+)$/)?.[1]);
    return n ? [segmentId(id, n)] : [];
  });
  return seg.length ? seg : [id];
}

/** In the queue, one G on what the element shows, out of the queue. */
async function ettTrykk(id: string, verdikt = "godkjent") {
  const før = await ko();
  expect(før.venter).toContain(id);
  for (const k of knapper(før, id)) await lagre(k, verdikt, "");
  const etter = await ko();
  // By family: G on a candidate also takes it into use, and the element is then the plain name.
  expect(
    etter.b.venter.filter((l) => versionKey(l.id) === versionKey(id)),
  ).toEqual([]);
  return etter;
}

describe("ett trykk på G tar elementet ut av «Venter på deg»", () => {
  it("ny kandidat (-vN): radio, TV, bilde", async () => {
    fil("audio/rampenissen/dag-02.mp3");
    fil("audio/rampenissen/dag-02-v2.mp3");
    fil("video/tv/landsby-rolig.mp4");
    fil("video/tv/landsby-rolig-v2.mp4");
    fil("spill/piksel/ikon/hyssing.png");
    fil("spill/piksel/ikon/hyssing-v3.png");
    await lagre("video/tv/landsby-rolig.mp4", "godkjent", "");
    await lagre("manus/radio/dag-02", "godkjent", "");
    await ettTrykk("audio/rampenissen/dag-02-v2.mp3");
    // The TV loop in use is approved: the line is the candidate's, and so are the buttons.
    await ettTrykk("video/tv/landsby-rolig-v2.mp4");
    await ettTrykk("spill/piksel/ikon/hyssing-v3.png", "ok");
  });

  it("en -vN eldre enn filen i bruk er historikk: elementet er filen i bruk", async () => {
    fil("video/julius/dag-12.mp4");
    fil("video/julius/dag-12.mp4.meta.json", '{"fra_versjon":3}');
    fil("video/julius/dag-12-v2.mp4");
    segmenter("video/julius/dag-12-v2.mp4", [
      { s: 1, raw: "gammel", flagg: ["x"] },
    ]);
    const k = await ko();
    expect(k.venter).not.toContain("video/julius/dag-12-v2.mp4");
    // The stale join's machine flags are no queue lines either.
    expect(k.s.flagg?.["12"]).toBeUndefined();
    await ettTrykk("video/julius/dag-12.mp4");
  });

  it("radiomanus før radio", async () => {
    fil("audio/rampenissen/dag-03.mp3");
    await ettTrykk("manus/radio/dag-03");
  });

  it("aldri vurdert dagseksjon, og seksjon med notat uten vurdering", async () => {
    await ettTrykk("dag/05/kveld");
    await lagre("dag/06/kveld", null, "se på denne");
    await ettTrykk("dag/06/kveld", "ok");
  });

  it("rampestrek med ny skisse og prioritet på skissen", async () => {
    fil("strek/dag10.png");
    fil("strek/dag10-v1.png");
    await prioriter(
      dir,
      { id: "strek/dag10.png", grunn: "ny skisse" },
      "agent:t",
    );
    const etter = await ettTrykk("dag/10/rampestrek");
    expect(etter.s.prioriteter).toEqual({});
  });

  it("manusdag: segmenter venter, og prioritet på dagen lukkes når alle har dom", async () => {
    await prioriter(
      dir,
      { id: "manus/julius/dag-04", grunn: "les først" },
      "agent:t",
    );
    const etter = await ettTrykk("manus/julius/dag-04");
    expect(etter.s.prioriteter).toEqual({});
  });

  it("prioritet på noe som alt er godkjent: samme dom en gang til lukker den", async () => {
    await lagre("manus/julius/dag-04#s2", "godkjent", "");
    for (const n of [1, 3, 4])
      await lagre(`manus/julius/dag-04#s${n}`, "ok", "");
    await prioriter(
      dir,
      { id: "manus/julius/dag-04#s2", grunn: "endret" },
      "agent:t",
    );
    await ettTrykk("manus/julius/dag-04");
    fil("video/tv/kontor-tom.mp4");
    await lagre("video/tv/kontor-tom.mp4", "ok", "");
    await prioriter(
      dir,
      { id: "video/tv/kontor-tom.mp4", grunn: "se igjen" },
      "agent:t",
    );
    await ettTrykk("video/tv/kontor-tom.mp4", "ok");
  });

  it("Julius-video: flagget segment, kuttsjekk, prioritert segment, så hele videoen", async () => {
    const v = "video/julius/dag-04-v2.mp4";
    fil("video/julius/dag-04.mp4");
    fil(v);
    segmenter(v, [
      { s: 1, raw: "r1", flagg: ["0:01 mumler"] },
      { s: 2, raw: "r2" },
      { s: 3, raw: "r3" },
      { s: 4, raw: "r4" },
    ]);
    for (const n of [1, 2, 3, 4]) settTagning.set(segmentId(v, n), `r${n}`);
    const sid = (n: number) => `video/julius/dag-04#s${n}`;
    // s2: the cut take carries the old ✓ and an open cut check; s3 is ✓ and prioritised.
    lager({
      [sid(2)]: {
        historikk: [],
        vurderinger: [
          {
            fil: sid(2),
            hash: "r2",
            versjon: "r2",
            vurdering: "godkjent",
            kuttsjekk: { retning: "slutt", t: 1 },
          },
        ],
      },
    });
    await lagre(sid(3), "godkjent", "");
    await prioriter(dir, { id: sid(3), grunn: "lytt" }, "agent:t");
    let k = await ko();
    expect(k.b.venter.filter((l) => l.id === v).map((l) => l.seg)).toEqual(
      expect.arrayContaining([1, 2, 3]),
    );
    // One G per waiting segment: the flag, the cut check and the priority are gone.
    k = await ettTrykk(v);
    expect(k.b.venter.filter((l) => l.id === v && l.seg)).toEqual([]);
    expect(k.s.prioriteter).toEqual({});
    await lagre(sid(4), "ok", "");
    // Every segment ✓/◐: the video's own line, closed by G on the whole video.
    await ettTrykk(v);
  });

  it("svar fra agent og levert «trenger mer»", async () => {
    await lagre("dag/07/kveld", "lag_paa_nytt", "hva er dette?");
    await svarVurdering(
      dir,
      { id: "dag/07/kveld", tekst: "en lykt" },
      "agent:t",
    );
    await ettTrykk("dag/07/kveld");
    await POST(
      new NextRequest("http://lan/api/media/vurdering", {
        method: "POST",
        headers: { ...auth, "Content-Type": "application/json" },
        body: JSON.stringify({
          path: "dag/08/kveld",
          trenger: { hva: "forklaring" },
        }),
      }),
    );
    await POST(
      new NextRequest("http://lan/api/media/vurdering", {
        method: "POST",
        headers: {
          authorization: "Bearer parenttoken1",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ path: "dag/08/kveld", forklaring: "slik" }),
      }),
    );
    await ettTrykk("dag/08/kveld");
  });

  it("svar på segmentene til en godkjent Julius-video: å åpne videoen (eller «Lest ✓») tar alle ut", async () => {
    const v = "video/julius/dag-08.mp4";
    fil(v);
    segmenter(
      v,
      [1, 2, 3, 4].map((s) => ({ s, raw: `r${s}` })),
    );
    const sid = (n: number) => `video/julius/dag-08#s${n}`;
    for (const n of [1, 2, 3, 4]) {
      settTagning.set(segmentId(v, n), `r${n}`);
      await lagre(sid(n), "godkjent", "");
    }
    await lagre(v, "godkjent", "");
    for (const n of [2, 3, 4])
      await svarVurdering(dir, { id: sid(n), tekst: `svar ${n}` }, "agent:t");
    const før = await ko();
    expect(
      før.b.venter.filter((l) => l.id === v).map((l) => [l.hva, l.seg]),
    ).toEqual([2, 3, 4].map((n) => ["Svar fra agent", n]));
    // What the «Agent og deg» box marks: every unread thread, not only the first one found.
    const uleste = ulesteSvar(
      v,
      før.s.svar ?? {},
      før.liste.find((e) => e.id === v)!.media,
    );
    expect(uleste).toEqual([2, 3, 4].map(sid));
    for (const id of uleste)
      await svarPOST(
        new NextRequest("http://lan/api/media/svar", {
          method: "POST",
          headers: { ...auth, "Content-Type": "application/json" },
          body: JSON.stringify({ id, sett: true }),
        }),
      );
    const etter = await ko();
    expect(etter.b.venter.filter((l) => l.id === v)).toEqual([]);
    expect(etter.venter).not.toContain(v);
  });
});

describe("G eller O på en kandidat tar den i bruk", () => {
  const les = (rel: string) => readFileSync(path.join(dir, rel), "utf8");
  const trykk = async (id: string, vurdering: string, headers = auth) =>
    (
      await POST(
        new NextRequest("http://lan/api/media/vurdering", {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({
            path: id,
            vurdering,
            ...(settTagning.has(id) ? { raw: settTagning.get(id) } : {}),
          }),
        }),
      )
    ).json();

  it("radio -v2: O flytter den til det rene navnet, og dommen følger med", async () => {
    fil("audio/rampenissen/dag-02.mp3", "gammel");
    fil("audio/rampenissen/dag-02-v2.mp3", "ny");
    await lagre("manus/radio/dag-02", "godkjent", "");
    // An agent's verdict promotes nothing: «Ta i bruk» is Hans' call.
    const agent = await trykk("audio/rampenissen/dag-02-v2.mp3", "ok", {
      authorization: "Bearer parenttoken1",
    } as unknown as typeof auth);
    expect(agent.taIBruk).toBeUndefined();
    const svar = await trykk("audio/rampenissen/dag-02-v2.mp3", "ok");
    expect(svar.taIBruk).toEqual({
      tatt: "audio/rampenissen/dag-02-v2.mp3",
      key: "audio/rampenissen/dag-02.mp3",
    });
    expect(les("audio/rampenissen/dag-02.mp3")).toBe("ny");
    expect(les("audio/rampenissen/dag-02.old-1.mp3")).toBe("gammel");
    expect(svar.vurderinger["audio/rampenissen/dag-02.mp3"].vurdering).toBe(
      "ok",
    );
    const k = await ko();
    expect(k.venter).not.toContain("audio/rampenissen/dag-02.mp3");
    expect(
      k.b.agent.filter((l) => l.id === "audio/rampenissen/dag-02.mp3"),
    ).toEqual([]);
  });

  it("filen i bruk og en eldre -vN tas aldri i bruk av en dom", async () => {
    fil("video/tv/kontor-tom.mp4", "v3");
    fil("video/tv/kontor-tom.mp4.meta.json", '{"fra_versjon":3}');
    fil("video/tv/kontor-tom-v2.mp4", "v2");
    expect(
      (await trykk("video/tv/kontor-tom.mp4", "godkjent")).taIBruk,
    ).toBeUndefined();
    expect(
      (await trykk("video/tv/kontor-tom-v2.mp4", "godkjent")).taIBruk,
    ).toBeUndefined();
    expect(les("video/tv/kontor-tom.mp4")).toBe("v3");
  });

  it("Julius: sier hvilket segment den venter på, og tas i bruk med det siste trykket", async () => {
    const v = "video/julius/dag-04-v2.mp4";
    fil("video/julius/dag-04.mp4", "gammel");
    fil(v, "ny");
    segmenter(
      v,
      [1, 2, 3, 4].map((s) => ({ s, raw: `r${s}` })),
    );
    const sid = (n: number) => `video/julius/dag-04#s${n}`;
    for (const n of [1, 2, 3, 4]) settTagning.set(sid(n), `r${n}`);
    for (const n of [1, 2]) await trykk(sid(n), "godkjent");
    // No whole-video verdict yet: a segment verdict is just progress.
    expect((await trykk(sid(3), "ok")).taIBruk).toBeUndefined();
    expect((await trykk(v, "godkjent")).taIBruk).toEqual({
      venter: "s4 er ikke godkjent",
    });
    expect(existsSync(path.join(dir, v))).toBe(true);
    expect((await trykk(sid(4), "godkjent")).taIBruk).toMatchObject({
      tatt: v,
    });
    expect(les("video/julius/dag-04.mp4")).toBe("ny");
    expect(existsSync(path.join(dir, v))).toBe(false);
    const k = await ko();
    expect(
      k.b.venter.filter((l) => l.id === "video/julius/dag-04.mp4"),
    ).toEqual([]);
  });
});

describe("godkjent kandidat som aldri ble tatt i bruk", () => {
  const agent = { authorization: "Bearer parenttoken1" };
  const post = (
    rute: typeof POST,
    url: string,
    headers: Record<string, string>,
    body: unknown,
  ) =>
    rute(
      new NextRequest(`http://lan${url}`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
  // An agent's verdict promotes nothing: the state Hans' old verdicts are in.
  const dom = (path: string, raw?: string) =>
    post(POST, "/api/media/vurdering", agent, {
      path,
      vurdering: "godkjent",
      ...(raw ? { raw } : {}),
    });
  const linjer = async (id: string) =>
    (await ko()).b.venter.filter((l) => l.id === id).map((l) => l.hva);

  it("«Klar: ta i bruk vN» står i køen til «Ta i bruk» er trykket", async () => {
    const v = "audio/rampenissen/dag-02-v2.mp3";
    fil("audio/rampenissen/dag-02.mp3", "gammel");
    fil(v, "ny");
    await lagre("manus/radio/dag-02", "godkjent", "");
    await dom(v);
    expect(await linjer(v)).toEqual(["Klar: ta i bruk v2"]);
    expect((await ko()).venter).toContain(v);
    const svar = await post(taIBrukPOST, "/api/media/ta-i-bruk", auth, {
      kandidat: v,
    });
    expect(svar.status).toBe(200);
    expect(readFileSync(path.join(dir, versionKey(v)), "utf8")).toBe("ny");
    expect(
      (await ko()).b.venter.filter((l) => versionKey(l.id) === versionKey(v)),
    ).toEqual([]);
  });

  it("Julius uten fil i bruk: «Ingen versjon i bruk» først i køen, bare når alle segmenter er godkjent", async () => {
    const v = "video/julius/dag-13-v5.mp4";
    fil(v, "ny");
    segmenter(v, [
      { s: 1, raw: "r1" },
      { s: 2, raw: "r2" },
    ]);
    const sid = (n: number) => `video/julius/dag-13#s${n}`;
    await dom(sid(1), "r1");
    await dom(v);
    // s2 is open: taIBruk would refuse, so no line promises it.
    expect((await linjer(v)).join()).not.toContain("ta i bruk");
    await dom(sid(2), "r2");
    const k = await ko();
    expect(k.b.venter[0]).toMatchObject({
      id: v,
      hva: "Ingen versjon i bruk: ta i bruk v5",
      feil: true,
    });
    const svar = await post(taIBrukPOST, "/api/media/ta-i-bruk", auth, {
      kandidat: v,
    });
    expect(svar.status).toBe(200);
    expect(existsSync(path.join(dir, "video/julius/dag-13.mp4"))).toBe(true);
    expect(await linjer("video/julius/dag-13.mp4")).toEqual([]);
  });
});

describe("Hans' åpne spørsmål", () => {
  const hosAgent = async (id: string) =>
    (await ko()).b.agent.filter((l) => l.id === id).map((l) => l.hva);

  it("en ny dom lukker spørsmålet; notatet og historikken står", async () => {
    const id = "dag/09/kveld";
    await lagre(id, "ok", "Er dette bra nok?");
    // Asked with the verdict: it is the agent's until a reply or the next verdict.
    expect(await hosAgent(id)).toEqual([
      "Spørsmål fra Hans: Er dette bra nok?",
    ]);
    // The button sends the note in the field with the verdict.
    await lagre(id, "godkjent", "Er dette bra nok?");
    const k = await ko();
    expect(k.b.agent.filter((l) => l.id === id)).toEqual([]);
    const lagret = JSON.parse(
      readFileSync(path.join(dir, "media-vurdering.json"), "utf8"),
    ).elementer[id];
    expect(lagret.vurderinger[0]).toMatchObject({
      vurdering: "godkjent",
      notat: "Er dette bra nok?",
    });
    expect(
      lagret.historikk.map((h: { merknad?: string }) => h.merknad),
    ).toContain("spørsmål lukket av dom");
    // The same verdict once more, or a tag-free note save, never asks it again.
    await lagre(id, "godkjent", "Er dette bra nok?");
    expect(await hosAgent(id)).toEqual([]);
    // A new question is a new question.
    await lagre(id, "godkjent", "Og fargen?");
    expect(await hosAgent(id)).toEqual(["Spørsmål fra Hans: Og fargen?"]);
  });

  it("et besvart spørsmål åpnes ikke av at dommen bekreftes; spørsmål på en eldre versjon lukkes av dom på den nye", async () => {
    const id = "dag/11/kveld";
    await lagre(id, "ok", "Hvorfor så mørk?");
    await svarVurdering(dir, { id, tekst: "det er natt" }, "agent:t");
    await lagre(id, "ok", "Hvorfor så mørk?");
    expect(await hosAgent(id)).toEqual([]);

    fil("video/tv/kontor-tom.mp4");
    await lagre(
      "video/tv/kontor-tom.mp4",
      "lag_paa_nytt",
      "Hvorfor ryker det?",
    );
    fil("video/tv/kontor-tom-v2.mp4");
    const el = "video/tv/kontor-tom-v2.mp4";
    expect((await hosAgent(el)).join()).toContain("Spørsmål fra Hans");
    await lagre(el, "godkjent", "");
    expect(
      (await ko()).b.agent.filter(
        (l) => versionKey(l.id) === "video/tv/kontor-tom.mp4",
      ),
    ).toEqual([]);
  });
});
