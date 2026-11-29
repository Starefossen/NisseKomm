import { describe, expect, it } from "@jest/globals";
import { existsSync, readFileSync } from "fs";
import path from "path";
import { versionKey } from "@/lib/media-status";
import {
  alleElementer,
  egenVurdering,
  nesteEtterDom,
  nesteUvurdert,
  naboI,
  naboer,
  type Element,
  versjonsliste,
  tilstand,
} from "./elementer";
import type { Sesong } from "../_kveld/felles";

const sesong = {
  dager: Array.from({ length: 23 }, (_, i) => ({
    dag: i + 2,
    utskrifter: i === 0 ? ["x"] : [],
  })),
  for: { radio: [{ dato: "2026-11-24", tekst: "" }] },
  historien: [{ tittel: "Kjernen", deler: [] }],
  promo: [],
} as unknown as Sesong;

describe("gjennomgang", () => {
  const liste = alleElementer("dag", sesong, [], 3);
  it("ids are unique and match the guide's (mise run vurderinger --prefiks)", () => {
    const ids = liste.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter((i) => i.startsWith("dag/04/"))).toEqual([
      "dag/04/rampestrek",
      "dag/04/gaatekart",
      "dag/04/tekster",
      "dag/04/kveld",
    ]);
    expect(ids).toContain("dag/02/utskrifter");
    expect(ids).toContain("audio/rampenissen/dag-04.mp3");
    expect(ids).toContain("manus/julius/dag-24");
    expect(ids).toContain("manus/julius/dag-02");
    expect(egenVurdering("manus/julius/dag-02")).toBe(false);
    expect(egenVurdering("manus/julius/dag-02#s2")).toBe(true);
    expect(ids).toContain("krypto/3");
    expect(ids).toContain("promo/julius-promo-A.mp4");
  });
  it("neste uvurdert skips verdicts", () => {
    expect(
      nesteUvurdert(liste, "dag/02/rampestrek", {
        "dag/02/gaatekart": { vurdering: "godkjent" },
      })?.id,
    ).toBe("video/julius/dag-02.mp4");
  });
  it("the id is the version the queue waits on: newest -vN above the one in use, else the plain name", () => {
    const k = "promo/julius-promo-A.mp4";
    expect(
      versjonsliste(k, [
        { path: k },
        { path: "promo/julius-promo-A-v2.mp4" },
        { path: "promo/julius-promo-A.old-1.mp4" },
      ]),
    ).toEqual([
      "promo/julius-promo-A-v2.mp4",
      k,
      "promo/julius-promo-A.old-1.mp4",
    ]);
    // v2 is older than the version in use (taken from v3): history, never the id.
    expect(
      versjonsliste(k, [
        { path: k, fraVersjon: 3 },
        { path: "promo/julius-promo-A-v2.mp4" },
      ]),
    ).toEqual([k, "promo/julius-promo-A-v2.mp4"]);
    // Only a candidate on disk: the missing plain name is no «eldre».
    expect(
      versjonsliste(k, [
        { path: k, size: null },
        { path: "promo/julius-promo-A-v1.mp4" },
      ]),
    ).toEqual(["promo/julius-promo-A-v1.mp4"]);
  });
});

describe("naboI", () => {
  const strek = Array.from({ length: 24 }, (_, i) => ({
    id: `dag/${String(i + 1).padStart(2, "0")}/rampestrek`,
    gruppe: "rampestrek",
    tittel: `Dag ${i + 1}`,
    dag: i + 1,
    media: [],
  }));
  it("N from day 7 gives day 8, not day 1; wraps at the end", () => {
    expect(naboI(strek, "dag/07/rampestrek", 1).e?.dag).toBe(8);
    expect(naboI(strek, "dag/07/rampestrek", -1).e?.dag).toBe(6);
    const slutt = naboI(strek, "dag/24/rampestrek", 1);
    expect(slutt.e?.dag).toBe(1);
    expect(slutt.rundt).toBe(true);
  });
});

describe("dekning", () => {
  // Real inventory when present (gitignored), else one path per kind.
  const inv = path.join(process.cwd(), "public/media-inventar.json");
  const filer: { path: string; size: number | null }[] = existsSync(inv)
    ? JSON.parse(readFileSync(inv, "utf8"))
    : [
        "video/julius/dag-02.mp4",
        "video/julius/dag-02-v2.mp4",
        "audio/rampenissen/dag-03.mp3",
        "video/tv/landsby-rolig.mp4",
        "video/tv/port-aapen.mp4",
        "strek/dag02.old-2.png",
        "strek/dag10-v1.png",
        "spill/piksel/ikon/bolle.png",
        "spill/piksel/ikon/tesil.old-1.png",
        "spill/piksel/figur/julius.png",
        "spill/piksel/kafe.png",
        "spill/portrett-iq.png",
        "spill/torget.jpg",
        "feed/landsby-rolig.jpg",
        "music/rampenissen-synger.mp3",
        "promo/julius-promo-A-v2.mp4",
      ].map((p) => ({ path: p, size: 1 }));
  const liste = alleElementer("dag", sesong, filer, 3);
  const nåbar = (p: string) =>
    liste.some((e) =>
      [e.id, ...e.media, ...(e.eldre ?? [])].some(
        (x) => x === p || versionKey(x) === versionKey(p),
      ),
    );

  it("every inventory file is an item in Gjennomgang", () => {
    expect(filer.map((f) => f.path).filter((p) => !nåbar(p))).toEqual([]);
    expect(
      liste.find((e) => e.id === "spill/piksel/ikon/bolle.png")?.gruppe,
    ).toBe("Ikoner");
  });

  it("no verdict is orphaned: open set and counts unchanged", () => {
    const verdikt = ["godkjent", "ok", "lag_paa_nytt", undefined];
    const vurd = Object.fromEntries(
      filer.map((f, i) => [f.path, { vurdering: verdikt[i % 4] }]),
    );
    const telling = (ids: string[]) =>
      ids.map((i) => vurd[i].vurdering ?? "åpen").sort();
    const alle = Object.keys(vurd);
    expect(telling(alle.filter(nåbar))).toEqual(telling(alle));
  });
});

describe("naboer (N/P)", () => {
  const el = (id: string): Element => ({
    id,
    gruppe: "g",
    tittel: id,
    media: [],
  });
  const liste = ["a", "b", "c", "d"].map(el);
  it("P undoes N, both from the queue and from the list («Alt» passes no queue)", () => {
    for (const ko of [["d", "a", "c"], null])
      for (const x of ["a", "c"]) {
        const n = naboer(liste, liste, x, ko).neste!;
        expect(naboer(liste, liste, n.id, ko).forrige?.id).toBe(x);
      }
    expect(naboer(liste, liste, "a", null).neste?.id).toBe("b");
    // The queue's own order (the Kø tab's), not the list's.
    expect(naboer(liste, liste, "a", ["d", "a", "c"]).neste?.id).toBe("c");
    expect(naboer(liste, liste, "d", ["d", "a", "c"]).neste?.id).toBe("a");
  });

  it("N after G (item left the queue) moves on, not back to skipped items", () => {
    // b was skipped, c just approved and gone from the queue: next is d, not b.
    expect(naboer(liste, liste, "c", ["b", "d"]).neste?.id).toBe("d");
  });
});

describe("naboer: one order", () => {
  it("N walks the queue as the Kø tab lists it; N after G goes to the same item as N before it", () => {
    const l = ["dag/05/x", "dag/06/kveld", "dag/06/gaatekart", "dag/07/x"].map(
      (id): Element => ({ id, gruppe: "g", tittel: id, media: [] }),
    );
    // Queue order differs from the list (a priority first): 07 before 06.
    const ko = ["dag/07/x", "dag/06/gaatekart", "dag/06/kveld"];
    expect(naboer(l, l, "dag/07/x", ko).neste?.id).toBe("dag/06/gaatekart");
    expect(naboer(l, l, "dag/06/gaatekart", ko).forrige?.id).toBe("dag/07/x");
    // G on the first line took it out of the queue: N and P go where they went before G.
    const etterG = ko.slice(1);
    expect(naboer(l, l, "dag/07/x", etterG, ko).neste?.id).toBe(
      "dag/06/gaatekart",
    );
    expect(
      naboer(l, l, "dag/06/gaatekart", etterG.slice(1), ko).neste?.id,
    ).toBe("dag/06/kveld");
    expect(naboer(l, l, "dag/06/gaatekart", ["dag/07/x"], ko).forrige?.id).toBe(
      "dag/07/x",
    );
  });
});

describe("tilstand", () => {
  it("a section's own verdict wins over its sketch (rolled back in df5dd47)", () => {
    const e = {
      id: "dag/04/rampestrek",
      gruppe: "rampestrek",
      tittel: "",
      media: ["strek/dag04.png"],
    };
    const k = {
      filer: [{ path: "strek/dag04.png", size: 1 }],
      vurderinger: { "dag/04/rampestrek": { vurdering: "godkjent" } },
    };
    expect(tilstand(e, k).celle).toBe("godkjent");
    expect(tilstand(e, { ...k, vurderinger: {} }).celle).not.toBe("godkjent");
  });
});

describe("nesteEtterDom", () => {
  it("G og O går videre til neste element; L, kutt og tomt står stille", () => {
    expect(nesteEtterDom("godkjent", "dag/02/kveld")).toEqual({
      type: "element",
      id: "dag/02/kveld",
    });
    expect(nesteEtterDom("ok", "dag/02/kveld")).toEqual({
      type: "element",
      id: "dag/02/kveld",
    });
    expect(nesteEtterDom("godkjent", undefined)).toBeNull();
    expect(nesteEtterDom("lag_paa_nytt", "dag/02/kveld")).toBeNull();
    expect(nesteEtterDom("kutt", "dag/02/kveld")).toBeNull();
    expect(nesteEtterDom(null, "dag/02/kveld")).toBeNull();
  });

  it("segmentert Julius-video: velger neste segment uten dom på sin tagning, ellers neste i køen", () => {
    const segs = [
      { s: 1, raw: "r1" },
      { s: 2, raw: "r2" },
      { s: 3, raw: "r3" },
    ];
    // s2 er allerede godkjent på sitt råklipp; s3 mangler dom → velger s3.
    expect(
      nesteEtterDom("godkjent", "dag/02/kveld", {
        segs,
        valgt: 1,
        dom: (s) =>
          s === 2 ? { vurdering: "godkjent", versjon: "r2" } : undefined,
      }),
    ).toEqual({ type: "segment", s: 3 });

    // s2 har bare en dom på et gammelt råklipp → teller som uvurdert og velges.
    expect(
      nesteEtterDom("ok", "dag/02/kveld", {
        segs,
        valgt: 1,
        dom: (s) =>
          s === 2
            ? { vurdering: "godkjent", versjon: "gammel" }
            : { vurdering: "godkjent", versjon: `r${s}` },
      }),
    ).toEqual({ type: "segment", s: 2 });

    // Går rundt til s1 når s3 var valgt og s1 mangler dom.
    expect(
      nesteEtterDom("godkjent", "dag/02/kveld", {
        segs,
        valgt: 3,
        dom: (s) => (s === 2 ? { vurdering: "ok", versjon: "r2" } : undefined),
      }),
    ).toEqual({ type: "segment", s: 1 });

    // Alle andre segmenter er vurdert på sin tagning → videre til neste i køen.
    expect(
      nesteEtterDom("godkjent", "dag/02/kveld", {
        segs,
        valgt: 3,
        dom: (s) => ({ vurdering: "godkjent", versjon: `r${s}` }),
      }),
    ).toEqual({ type: "element", id: "dag/02/kveld" });

    // Hele videoen (valgt: null) → neste i køen, ikke et segment.
    expect(
      nesteEtterDom("godkjent", "dag/02/kveld", {
        segs,
        valgt: null,
        dom: () => undefined,
      }),
    ).toEqual({ type: "element", id: "dag/02/kveld" });

    // L på valgt segment går aldri videre.
    expect(
      nesteEtterDom("lag_paa_nytt", "dag/02/kveld", {
        segs,
        valgt: 1,
        dom: () => undefined,
      }),
    ).toBeNull();
  });
});
