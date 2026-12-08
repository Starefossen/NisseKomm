import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  jest,
} from "@jest/globals";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { Nissespill } from "./Nissespill";
import { KAPITLER, erLaastOpp, spilldag } from "./kapitler";
import { KAPITTEL_1 } from "./kapittel1";
import * as M from "./motor";
import * as P from "./minispill";
import * as K from "./kobling";
import { GameEngine } from "@/lib/game-engine";
import { FJAER_VARSEL } from "@/lib/opplasinger";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

function mount() {
  const el = document.createElement("div");
  act(() => createRoot(el).render(<Nissespill onClose={() => {}} />));
  return el;
}

const find = (el: HTMLElement, label: string) =>
  [...el.querySelectorAll("button")].find(
    (b) =>
      b.getAttribute("aria-label") === label ||
      b.textContent?.trim() === label ||
      b.textContent?.trim() === `› ${label}`,
  );

const tap = (el: HTMLElement, label: string) =>
  act(() => {
    const btn = find(el, label);
    if (!btn) throw new Error(`no button ${label}`);
    btn.click();
  });

/** Tile labels to tap, in order, that solve the sliding puzzle shown in the DOM (BFS). */
function skyvLoesning(el: HTMLElement): string[] {
  const start = [...el.querySelectorAll("button")]
    .map((b) => b.getAttribute("aria-label") ?? "")
    .filter((l) => l === "Tomt felt" || /^Brikke \d$/.test(l))
    .map((l) => (l === "Tomt felt" ? P.HULL : Number(l.slice(7)) - 1));
  expect(start).toHaveLength(9);
  const key = (s: number[]) => s.join("");
  const forrige = new Map<string, [string, number] | null>([
    [key(start), null],
  ]);
  const koe = [start];
  while (koe.length) {
    const s = koe.shift()!;
    if (P.skyvLost(s)) {
      const ut: string[] = [];
      for (let k = key(s), p = forrige.get(k); p; k = p[0], p = forrige.get(k))
        ut.unshift(`Brikke ${p[1] + 1}`);
      return ut;
    }
    for (let i = 0; i < 9; i++) {
      const n = P.skyvFlytt(s, i);
      if (n !== s && !forrige.has(key(n))) {
        forrige.set(key(n), [key(s), s[i]]);
        koe.push(n);
      }
    }
  }
  throw new Error("uløselig");
}

const env = process.env as Record<string, string | undefined>;

describe("Nissespill: kapitler låses opp etter dag", () => {
  afterEach(() => {
    delete env.NEXT_PUBLIC_MOCK_DAY;
    delete env.NEXT_PUBLIC_MOCK_MONTH;
    delete env.NEXT_PUBLIC_TEST_MODE;
  });

  it("dag 4, 10, 16, 22 i desember; ingenting utenfor desember", () => {
    env.NEXT_PUBLIC_MOCK_MONTH = "12";
    env.NEXT_PUBLIC_MOCK_DAY = "4";
    expect(KAPITLER.map((k) => erLaastOpp(k, spilldag()))).toEqual([
      true,
      false,
      false,
      false,
    ]);
    env.NEXT_PUBLIC_MOCK_DAY = "22";
    expect(KAPITLER.every((k) => erLaastOpp(k, spilldag()))).toBe(true);
    env.NEXT_PUBLIC_MOCK_MONTH = "11";
    expect(spilldag()).toBe(0);
    env.NEXT_PUBLIC_TEST_MODE = "true";
    expect(spilldag()).toBe(22);
  });

  it("dag 4 låser opp modulen NISSESPILL, ikke dag 3", () => {
    const day4 = GameEngine.getAllQuests().find((q) => q.dag === 4);
    expect(day4?.reveals?.modules).toContain("NISSESPILL");
    expect(
      GameEngine.getAllQuests()
        .filter((q) => q.dag < 4)
        .flatMap((q) => q.reveals?.modules ?? []),
    ).not.toContain("NISSESPILL");
  });
});

const FJAER_K1 = KAPITLER[0].scener.filter((s) => s.fjaer).length;

describe("Nissespill: kapittel 1 spilles gjennom", () => {
  beforeEach(() => {
    localStorage.clear();
    env.NEXT_PUBLIC_MOCK_MONTH = "12";
    env.NEXT_PUBLIC_MOCK_DAY = "4";
  });
  afterEach(() => {
    delete env.NEXT_PUBLIC_MOCK_DAY;
    delete env.NEXT_PUBLIC_MOCK_MONTH;
  });

  it("menyen viser bare kapittel 1 som spillbart på dag 4", () => {
    const el = mount();
    expect(el.textContent).toContain("Kapittel 1: Senga i postkassen");
    expect(el.textContent).toContain("ÅPNER DAG 10");
    expect(el.textContent).toContain("Noe tygger på noe");
    expect(find(el, "SPILL")).toBeDefined();
    expect(
      [...el.querySelectorAll("button")].filter(
        (b) => b.textContent === "SPILL",
      ),
    ).toHaveLength(1);
  });

  it("hele kjeden i jsdom, lagret gjennom GameEngine, gjenopptas etter remount", () => {
    let el = mount();
    tap(el, "SPILL");
    // Opener: camera boots, Floke wakes, then Rampenissen's three lines
    expect(el.textContent).toContain("FLOKE TILKOBLET");
    tap(el, "VIDERE");
    expect(el.textContent).toContain("Floke våkner");
    tap(el, "VIDERE");
    expect(el.textContent).toContain("hvisker fra hylla");
    expect(el.textContent).toContain("DOKKER Floke");
    tap(el, "HOPP OVER");
    expect(GameEngine.getEventyrSave()?.flags).toContain("k1_intro");
    expect(GameEngine.isIntroSeen("ugle-k1")).toBe(true);

    // The pad is in plain sight; Winter explains what it is for
    expect(find(el, "Stempelputa")).toBeDefined();
    tap(el, "Winter");
    expect(el.textContent).toContain("Halt!");
    tap(el, "Vi leter etter en garnkurv. Med en bjelle i.");
    // Rampenissen's aside waits for his button instead of cutting in
    expect(el.textContent).not.toContain("SENGA mi i postkassen");
    tap(el, "Og stempelet?");
    tap(el, "Skjønner. Vi finner noe rødt.");
    tap(el, "RAMPENISSEN");
    expect(el.textContent).toContain("SENGA mi i postkassen");
    tap(el, "RAMPENISSEN");

    // Berries, then up to the workshop for the cup and the form
    tap(el, "Julebodene");
    expect(GameEngine.getEventyrSave()?.inventory).toEqual(["tyttebaer"]);
    expect(el.textContent).toContain("LAGRET");
    tap(el, "Trappa");
    expect(el.textContent).toContain("IQs verksted");
    tap(el, "Kaffekoppen");
    tap(el, "Sidebordet");
    expect(GameEngine.getEventyrSave()?.inventory).toEqual([
      "tyttebaer",
      "kaffekopp",
      "skjema",
    ]);

    // Wrong combination gets a shrug; the right one makes juice
    tap(el, "Skjema 4112-B");
    tap(el, "Frosne tyttebær");
    expect(el.textContent).toMatch(/Rampenissen: «/);
    tap(el, "Frosne tyttebær");
    tap(el, "IQs kaffekopp");
    expect(el.textContent).toContain("knallrød");
    expect(GameEngine.getEventyrSave()?.inventory).toEqual([
      "skjema",
      "baersaft",
    ]);

    // The form goes under IQ's door for a signature
    tap(el, "Skjema 4112-B");
    tap(el, "IQs dør");
    expect(el.textContent).toContain("brunsvidd hjørne");
    expect(GameEngine.getEventyrSave()?.inventory).toEqual([
      "baersaft",
      "skjema_signert",
    ]);

    // Remount mid-game: same scene and pockets
    el = mount();
    expect(el.textContent).toContain("IQs verksted");
    tap(el, "→ Ned trappa til torget");

    // Signed form with a dry pad is refused, juice wets the pad, then it passes
    tap(el, "Skjema 4112-B, signert");
    tap(el, "Winter");
    expect(el.textContent).toContain("helt nei");
    tap(el, "Kopp med tyttebærsaft");
    tap(el, "Stempelputa");
    expect(el.textContent).toContain("skogsbær");
    expect(GameEngine.getEventyrSave()?.inventory).toEqual([
      "skjema_signert",
      "kaffekopp",
    ]);
    tap(el, "Skjema 4112-B, signert");
    tap(el, "Winter");
    expect(el.textContent).toContain("Skrinet er låst");

    // The stamp box: wheels to 1-6-4-0 (the sign's emptying time)
    jest.useFakeTimers();
    tap(el, "Stempelskrinet");
    expect(el.textContent).toContain("Stempelskrinet");
    for (const [hjul, n] of [
      [1, 1],
      [2, 6],
      [3, 4],
    ])
      for (let i = 0; i < n; i++) tap(el, `Hjul ${hjul} ned`);
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(el.textContent).toContain("som en liten konge");
    tap(el, "Skjema 4112-B, signert");
    tap(el, "Winter");
    expect(el.textContent).toContain("til nød gyldig");

    // Frozen hatch: warm cup, then the postcard tiles
    tap(el, "Postkassen");
    expect(el.textContent).toContain("frosset fast");
    tap(el, "IQs kaffekopp");
    tap(el, "Postkassen");
    expect(el.textContent).toContain("Paragraf 101");
    tap(el, "Luka");
    for (const brikke of skyvLoesning(el)) tap(el, brikke);
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    jest.useRealTimers();
    // The end text is read first; closing it starts the outro
    expect(el.textContent).toContain("Siste bit glir på plass");
    expect(el.textContent).not.toContain("TIL KAPITLENE");
    tap(el, "Lukk tekst");
    expect(el.textContent).toContain("TIL KAPITLENE");
    expect(el.textContent).toContain("KAPITTEL 1 FULLFØRT");
    expect(el.textContent).toContain(`Uglefjær 0/${FJAER_K1} · Ingen tips`);
    const save = GameEngine.getEventyrSave();
    expect(save?.flags).toContain("k1_ferdig");
    tap(el, "TIL KAPITLENE");
    expect(el.textContent).toContain(
      `Fullført · Uglefjær 0/${FJAER_K1} · Ingen tips`,
    );
  });

  it("fjæra plukkes med SE, telles og overlever nytt kapittel", () => {
    const el = mount();
    tap(el, "SPILL");
    tap(el, "HOPP OVER");
    tap(el, "SE");
    tap(el, "Noe lite");
    expect(el.textContent).toContain(`Uglefjær 1/${FJAER_K1}`);
    expect(find(el, "Noe lite")).toBeUndefined();
    expect(GameEngine.getEventyrSave()?.fjaer).toEqual(["1:torget"]);
  });

  it("et trykk på scenen eller panelet lukker dialog, tekst og Rampenissen", () => {
    const el = mount();
    tap(el, "SPILL");
    tap(el, "HOPP OVER");
    const scene = () => el.querySelector<HTMLElement>(".aspect-video")!;
    tap(el, "Winter");
    expect(el.textContent).toContain("Halt!");
    act(() => scene().click());
    expect(el.textContent).not.toContain("Halt!");
    expect(find(el, "Winter")).toBeDefined();

    tap(el, "RAMPENISSEN");
    expect(el.textContent).toContain("hvisker fra hylla");
    act(() =>
      (el.querySelector('[aria-label="Rampenissen"] p') as HTMLElement).click(),
    );
    expect(el.textContent).not.toContain("hvisker fra hylla");

    tap(el, "SE");
    tap(el, "Stempelputa");
    expect(find(el, "Lukk tekst")).toBeDefined();
    act(() => scene().click());
    expect(find(el, "Lukk tekst")).toBeUndefined();
  });

  it("NOTAT åpner notatboka med dagens mål", () => {
    const el = mount();
    tap(el, "SPILL");
    tap(el, "HOPP OVER");
    tap(el, "NOTAT");
    expect(el.textContent).toContain("Hva gjør vi nå?");
    expect(el.textContent).toContain("garnkurven");
    expect(el.textContent).not.toContain("Noe rødt og tynt");
    tap(el, "Lukk notatboka");
    expect(el.textContent).not.toContain("Hva gjør vi nå?");
  });

  it("RAMPENISSEN-knappens TIPS følger første uløste gåte og stopper på nivå 3", () => {
    const el = mount();
    tap(el, "SPILL");
    tap(el, "HOPP OVER");
    tap(el, "RAMPENISSEN");
    tap(el, "TIPS");
    expect(el.textContent).toContain("Han med skjerfet");
    tap(el, "TIPS");
    tap(el, "TIPS");
    tap(el, "TIPS");
    expect(el.textContent).toContain("Han elske å forklare");
    expect(GameEngine.getEventyrSave()?.hints.winter).toBe(3);
  });
});

describe("Nissespill: motor", () => {
  it("nytt kapittel beholder bare andre kapitlers k<n>_-flagg", () => {
    const s = M.nyttKapittel(KAPITTEL_1, {
      kapittel: 1,
      sceneId: "x",
      inventory: ["bjelle"],
      flags: ["k1_ferdig", "winter_snakket", "k2_ferdig"],
      hints: { winter: 3, rudolf: 1 },
    });
    expect(s).toEqual({
      kapittel: 1,
      sceneId: "torget",
      inventory: [],
      flags: ["k2_ferdig"],
      hints: { rudolf: 1 },
      feil: {},
      fjaer: [],
      parkert: {},
    });
  });

  it.each(KAPITLER.filter((k) => k.klar).map((k) => [k.n, k] as const))(
    "alle referanser i kapittel %i peker på noe som finnes",
    (_n, k) => {
      const items = new Set(Object.keys(k.gjenstander));
      const scener = new Set(k.scener.map((s) => s.id));
      for (const s of k.scener) {
        for (const u of s.utganger) expect(scener.has(u.til)).toBe(true);
        for (const h of s.hotspots) {
          if (h.ta) expect(items.has(h.ta.item)).toBe(true);
          if (h.snakk) expect(k.dialoger[h.snakk]).toBeDefined();
          if (h.gaaTil) expect(scener.has(h.gaaTil)).toBe(true);
          for (const b of h.bruker ?? []) {
            expect(items.has(b.item)).toBe(true);
            if (b.gir) expect(items.has(b.gir)).toBe(true);
          }
          for (const f of Object.keys(h.feil ?? {}))
            expect(items.has(f)).toBe(true);
        }
      }
      for (const d of Object.values(k.dialoger)) {
        for (const n of Object.values(d.noder)) {
          for (const v of n.valg ?? []) {
            if (v.neste) expect(d.noder[v.neste]).toBeDefined();
            if (v.harItem) expect(items.has(v.harItem)).toBe(true);
          }
        }
      }
      // 10+ funny SE lines
      const seLinjer = k.scener.flatMap((s) => s.hotspots.map((h) => h.se));
      expect(seLinjer.length).toBeGreaterThanOrEqual(10);
      // Every scene is reachable from the start and leads back (no dead end)
      const naboer = (id: string) => {
        const sc = k.scener.find((x) => x.id === id)!;
        return [
          ...sc.utganger.map((u) => u.til),
          ...sc.hotspots.flatMap((h) => (h.gaaTil ? [h.gaaTil] : [])),
        ];
      };
      const fra = (start: string) => {
        const sett = new Set([start]);
        for (const id of sett) naboer(id).forEach((n) => sett.add(n));
        return sett;
      };
      expect([...fra(k.start)].sort()).toEqual([...scener].sort());
      for (const sc of k.scener) expect(fra(sc.id).has(k.start)).toBe(true);
    },
  );

  /** Every chapter is solvable from a fresh save with the steps below (no softlock). */
  const spill = (kap: M.Kapittel, steg: [string, string, string?][]) => {
    let save = M.nyttKapittel(kap);
    const hot = (scene: string, id: string) => {
      const h = kap.scener
        .find((s) => s.id === scene)!
        .hotspots.find((x) => x.id === id)!;
      expect(M.synlige(M.scene(kap, save), save)).toContain(h);
      return h;
    };
    for (const st of steg) {
      if (st[0] === "+") {
        const u = M.kombiner(kap, save, st[1], st[2] ?? "");
        expect(u.lyd).toBe("success");
        save = u.save;
        continue;
      }
      if (st[0] === "!") {
        // Mini-puzzle: BRUK on the hotspot must open it, then the UI reports it solved
        const [scene, id] = st[1].split("/");
        save = M.gaa(save, scene).save;
        const u = M.trykk(kap, save, hot(scene, id), null, null);
        expect(u.puslespill).toBe(st[2]);
        const l = M.losPuslespill(kap, save, st[2]!);
        expect(l.lyd).toBe("success");
        save = l.save;
        continue;
      }
      if (st[0] === "?") {
        // Dialog choice by its text; must be offered in the current save
        const d = kap.dialoger[st[1]];
        const n = Object.values(d.noder).find((x) =>
          x.valg?.some((v) => v.tekst === st[2]),
        )!;
        const v = M.valgSomVises(n, save).find((x) => x.tekst === st[2]);
        expect(v?.tekst).toBe(st[2]);
        save = M.velgSvar(save, v!);
        continue;
      }
      save = M.gaa(save, st[0]).save;
      const u = M.trykk(kap, save, hot(st[0], st[1]), null, st[2] ?? null);
      expect([u.tekst, u.lyd]).toEqual([u.tekst, "success"]);
      save = u.save;
    }
    expect(save.flags).toContain(kap.slutt);
    return save;
  };

  it("kapittel 1 kan spilles gjennom", () => {
    spill(KAPITLER[0], [
      ["torget", "bodene"],
      ["verksted", "kaffekoppen"],
      ["verksted", "sidebordet"],
      ["verksted", "doera", "skjema"],
      ["+", "tyttebaer", "kaffekopp"],
      ["torget", "stempelputa", "baersaft"],
      ["!", "torget/skrinet", "skrin"],
      ["torget", "winter", "skjema_signert"],
      ["torget", "postkassen", "kaffekopp"],
      ["!", "torget/luka", "frostluke"],
    ]);
  });

  it("kapittel 1 kan spilles gjennom via de nye stedene fra torget", () => {
    const save = spill(KAPITLER[0], [
      ["?", "hjerterud", "Vi leter etter Rampenissens garnkurv."],
      ["?", "hjerterud", "Kan vi få en bolle?"],
      ["julebodene", "baerkurvene_h"],
      ["!", "klokketaarnet/skiva", "taarnuret"],
      ["verksted", "kaffekoppen"],
      ["verksted", "sidebordet"],
      ["verksted", "doera", "skjema"],
      ["+", "tyttebaer", "kaffekopp"],
      ["torget", "stempelputa", "baersaft"],
      ["!", "torget/skrinet", "skrin"],
      ["torget", "winter", "skjema_signert"],
      ["torget", "postkassen", "kaffekopp"],
      ["!", "torget/luka", "frostluke"],
    ]);
    expect(save.inventory).toContain("bolle");
    expect(save.flags).toContain("klokka_stilt");
    // The side goal never steals the chain's TIPS or NOTAT before the end
    const k1 = KAPITLER[0];
    const fersk = M.nyttKapittel(k1);
    expect(M.tips(k1, fersk).tekst).toContain("skjerfet");
    expect(M.tips(k1, fersk, "klokka_stilt").tekst).toContain("plata");
    expect(M.notater(k1, fersk).map((n) => n.tekst)).not.toContain(
      "Still den lille skiva i klokketårnet.",
    );
  });

  it("kapittel 2 kan spilles gjennom", () => {
    spill(KAPITLER[1], [
      ["!", "tjernet/hytta", "hyttelaas"],
      ["tjernet", "hytta"],
      ["tjernet", "benken"],
      ["verksted", "tavla"],
      ["verksted", "hyllene"],
      ["verksted", "sidebordet"],
      ["verksted", "krakken"],
      ["+", "sirup", "knekkebroed"],
      ["+", "blikkboks", "grytevott"],
      ["verksted", "radioroerene", "boks_i_vott"],
      ["tjernet", "rudolf", "sirupbroed"],
      ["tjernet", "tannhjulet", "varmboks"],
      // The box is cold again; the frozen water cup needs a second round
      ["verksted", "radioroerene", "boks_i_vott"],
      ["tjernet", "peileskiva", "varmboks"],
      ["tjernet", "peileskiva", "magnetnaal"],
      ["!", "tjernet/mottakeren", "mottaker"],
    ]);
  });

  it("kapittel 3 kan spilles gjennom", () => {
    spill(KAPITLER[2], [
      ["kontor", "lysene"],
      ["?", "hjerterud", "Rampenissen vil gi et lys til det som er i grotta."],
      ["?", "hjerterud", "Vi skal passe på den."],
      ["kontor", "tekoppen"],
      ["+", "stearinlys", "tesil"],
      // The lantern held to the clear shelf shows the chain and thaws the shard
      ["grotten", "klarekrystallene", "tesil_lanterne"],
      ["grotten", "klarekrystallene"],
      ["grotten", "sokkelen", "tesil_lanterne"],
      ["grotten", "sokkelen", "krystallskaar"],
      ["!", "grotten/lyshylla", "lysveien"],
      ["!", "grotten/knottene", "stemme"],
      ["?", "radioen", "Skal vi si noe?"],
      ["?", "radioen", "Vi lar lyset stå."],
      ["?", "radioen", "Vi går. Lyset blir."],
    ]);
  });

  it("kapittel 3: lanterna kan stå på sokkelen før skåret er løst", () => {
    spill(KAPITLER[2], [
      ["kontor", "lysene"],
      ["?", "hjerterud", "Rampenissen vil gi et lys til det som er i grotta."],
      ["?", "hjerterud", "Vi skal passe på den."],
      ["kontor", "tekoppen"],
      ["+", "stearinlys", "tesil"],
      ["grotten", "sokkelen", "tesil_lanterne"],
      // The pedestal light reaches the lowest crystal, so the shard is loose (en_av)
      ["grotten", "klarekrystallene"],
      ["grotten", "sokkelen", "krystallskaar"],
      ["!", "grotten/lyshylla", "lysveien"],
      ["!", "grotten/knottene", "stemme"],
      ["?", "radioen", "Vi lar lyset stå."],
      ["?", "radioen", "Vi går. Lyset blir."],
    ]);
  });

  it("kapittel 4 kan spilles gjennom i valgfri rekkefølge", () => {
    // Port first, then bell, then glasses: Winter's list is no longer ordered
    spill(KAPITLER[3], [
      ["?", "winter", "Hva står på listen?"],
      ["?", "winter", "Kan vi få litt talg fra lanterna?"],
      ["porten", "lanterne_v"],
      ["porten", "hengslet", "talgstump"],
      ["kontor", "taletrakten"],
      ["kontor", "brevbunken"],
      ["+", "magnet", "hyssing"],
      ["kontor", "vedkassa", "fiskesnoere"],
      ["!", "kontor/sprekken", "fiskevei"],
      ["kontor", "vedkassa"],
      ["porten", "sleden", "bjelle"],
      ["kontor", "blekkhuset"],
      ["kontor", "brevfuglen", "fjaerpenn"],
      ["kontor", "skaala"],
      ["kontor", "brevfuglen", "klementin"],
      ["kontor", "julius", "briller"],
      ["?", "winter", "Alt på lista er gjort. Sjekk!"],
      ["!", "porten/skriveplata", "avgangsstempel"],
    ]);
  });

  it("kapittel 4: Winter godtar ikke sjekk før alle tre punkter er gjort", () => {
    const kap = KAPITLER[3];
    const start = kap.dialoger.winter.noder.start;
    const med = (...flags: string[]) =>
      M.valgSomVises(start, { ...M.nyttKapittel(kap), flags }).map(
        (v) => v.tekst,
      );
    expect(med("winter_snakket", "briller_levert", "port_smurt")).toContain(
      "Vi tror vi er ferdige. Sjekk!",
    );
    expect(med("briller_levert", "port_smurt")).not.toContain(
      "Alt på lista er gjort. Sjekk!",
    );
    expect(med("briller_levert", "bjelle_montert", "port_smurt")).toContain(
      "Alt på lista er gjort. Sjekk!",
    );
  });
});

describe("Nissespill: kartplate og koblinger til NisseKomm", () => {
  const lagre = (save: Partial<ReturnType<typeof M.nyttKapittel>>) =>
    GameEngine.saveEventyr({
      kapittel: 1,
      sceneId: "torget",
      inventory: [],
      flags: [],
      hints: {},
      fjaer: [],
      ...save,
    });
  beforeEach(() => {
    localStorage.clear();
    env.NEXT_PUBLIC_MOCK_MONTH = "12";
  });
  afterEach(() => {
    delete env.NEXT_PUBLIC_MOCK_DAY;
    delete env.NEXT_PUBLIC_MOCK_MONTH;
  });

  it("kartplata viser låste steder med ÅPNER DAG N, åpne uten", () => {
    env.NEXT_PUBLIC_MOCK_DAY = "4";
    let kart = mount().querySelector("[data-testid=kartplate]")!;
    expect(kart.textContent).toContain("Torget i Snøfall");
    for (const k of KAPITLER.slice(1))
      expect(kart.textContent).toContain(`ÅPNER DAG ${k.dag}`);
    env.NEXT_PUBLIC_MOCK_DAY = "22";
    kart = mount().querySelector("[data-testid=kartplate]")!;
    expect(kart.textContent).not.toContain("ÅPNER DAG");
    expect(kart.textContent).toContain("Byporten");
  });

  it("brevene til Julius ligger på pulten med navn og utdrag", () => {
    env.NEXT_PUBLIC_MOCK_DAY = "16";
    GameEngine.addSantaLetter(3, "Kjære Julius, jeg ønsker meg ski", "Håkon");
    GameEngine.addSantaLetter(5, "Hei Julius. Takk for i fjor", "Kristian");
    lagre({ kapittel: 3, sceneId: "kontor", flags: ["k3_intro"] });
    const el = mount();
    tap(el, "Brevbunken");
    expect(el.textContent).toContain(
      "ett fra Håkon («Kjære Julius, jeg ønsker meg ski»)",
    );
    expect(el.textContent).toContain("ett fra Kristian");
    expect(el.textContent).not.toContain("{{brev}}");
  });

  it("uten brev står plassen tom", () => {
    expect(K.brevTekst([])).toContain("tom plass");
  });

  it("lappen på tavla tegnes i frostruner, ulærte bokstaver som frost", () => {
    env.NEXT_PUBLIC_MOCK_DAY = "4";
    lagre({ sceneId: "verksted", flags: ["k1_intro"] });
    const el = mount();
    tap(el, "Tavla");
    expect(el.textContent).not.toContain("ᚱ:");
    // Nothing solved yet, so every letter of «IKKE RIST» is frost
    expect(
      el.querySelector('[role=img][aria-label="**** ****"]'),
    ).not.toBeNull();
  });

  it("Winters bakside viser Sledeflukt-rekorder per spiller", () => {
    env.NEXT_PUBLIC_MOCK_DAY = "22";
    GameEngine.recordSledeResultat("tundra", 1240, 3, "Kristian");
    GameEngine.recordSledeResultat("ringer", 980, 2, "Kristian");
    lagre({
      kapittel: 4,
      sceneId: "porten",
      flags: ["k4_intro", "winter_snakket"],
    });
    const el = mount();
    tap(el, "Winter");
    tap(el, "Hva står på baksiden av skriveplata?");
    expect(el.textContent).toContain(
      "Kristian: 1 240 poeng på Tundra-testen, 3 bjeller.",
    );
    expect(el.textContent).not.toContain("Håkon:");
    expect(K.rekordTekst({})).toContain("Tomme linjer");
  });

  it("åtte fjær åpner MORO-fila og Rampenissens linje til den er lest", () => {
    env.NEXT_PUBLIC_MOCK_DAY = "10";
    lagre({ fjaer: ["1:a", "1:b", "1:c", "1:d", "1:e", "1:f", "2:a", "2:b"] });
    expect(GameEngine.getUglefjaer()).toBe(8);
    const varsler = () => GameEngine.getDailyAlerts(10).map((a) => a.tekst);
    expect(varsler()).toContain(FJAER_VARSEL);
    GameEngine.markIntroSeen("ny-nissenet-fjaer");
    expect(varsler()).not.toContain(FJAER_VARSEL);
  });
});

describe("Nissespill: softlock-revisjon av kapitteldata", () => {
  // Flags the engine or UI sets itself, not chapter data
  const motorFlagg = (f: string) =>
    /^k\d+_(intro|utro)$/.test(f) ||
    f === "hint_bruk" ||
    /^(ny|spurt|rp|hoert):/.test(f);

  const samle = (o: unknown, nokler: string[], ut: string[] = []): string[] => {
    if (Array.isArray(o)) o.forEach((x) => samle(x, nokler, ut));
    else if (o && typeof o === "object")
      for (const [k, v] of Object.entries(o)) {
        if (nokler.includes(k) && typeof v === "string") ut.push(v);
        else if (nokler.includes(k) && Array.isArray(v))
          ut.push(...v.filter((x): x is string => typeof x === "string"));
        else samle(v, nokler, ut);
      }
    return ut;
  };

  it.each(KAPITLER.filter((k) => k.klar).map((k) => [k.n, k] as const))(
    "kapittel %i: alle flagg som leses settes, alle ting kan skaffes, rects ligger i bildet",
    (n, k) => {
      const satt = new Set([
        ...samle(k, ["flagg"]),
        ...k.scener.flatMap((s) =>
          s.hotspots.flatMap((h) => (h.ta ? [`tok_${h.ta.item}`] : [])),
        ),
      ]);
      const lest = samle(k, ["hvis", "uten"]).filter(
        // Other chapters' facts are set there
        (f) => !motorFlagg(f) && !(/^k\d+_/.test(f) && !f.startsWith(`k${n}_`)),
      );
      for (const f of lest) expect([f, satt.has(f)]).toEqual([f, true]);
      for (const g of k.gaater)
        expect([g.ferdig, satt.has(g.ferdig)]).toEqual([g.ferdig, true]);

      const skaffes = new Set([
        ...k.scener.flatMap((s) =>
          s.hotspots.flatMap((h) => [
            ...(h.ta ? [h.ta.item] : []),
            ...(h.bruker ?? []).flatMap((b) => (b.gir ? [b.gir] : [])),
          ]),
        ),
        ...k.kombinasjoner.map((x) => x.gir),
        ...samle(k.dialoger, ["gir"]),
      ]);
      for (const id of Object.keys(k.gjenstander))
        expect([id, skaffes.has(id)]).toEqual([id, true]);

      for (const s of k.scener)
        for (const h of s.hotspots) {
          const r = h.rect;
          expect(
            r.x >= 0 && r.y >= 0 && r.x + r.w <= 100 && r.y + r.h <= 100,
          ).toBe(true);
        }
    },
  );

  it("målene har unike id-er på tvers av kapitlene (tips telles per id)", () => {
    const ids = KAPITLER.flatMap((k) => k.gaater.map((g) => g.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("figurer og ikoner følger asset-kontrakten", () => {
    const FIGURER = [
      "rudolf",
      "rudolf-busk",
      "tannhjul",
      "peileskive",
      "hjerterud",
      "julius",
      "brevfugl",
      "blaafugl",
      "winter",
      "slede",
      "skriveplate",
    ];
    const brukt = KAPITLER.flatMap((k) =>
      k.scener.flatMap((s) =>
        s.hotspots.flatMap((h) => (h.figur ? [h.figur] : [])),
      ),
    );
    expect([...new Set(brukt)].sort()).toEqual([...FIGURER].sort());
    for (const k of KAPITLER)
      for (const [id, g] of Object.entries(k.gjenstander)) {
        expect(g.id).toBe(id);
        expect(/^[a-z_]+$/.test(id)).toBe(true);
      }
  });
});

describe("Nissespill: parkering per kapittel", () => {
  const K1 = KAPITLER[0];
  const K2 = KAPITLER[1];
  it("bytte av kapittel parkerer det gamle og henter det fram igjen", () => {
    let s = M.nyttKapittel(K1);
    s = {
      ...s,
      sceneId: "verksted",
      inventory: ["kaffekopp"],
      flags: [...s.flags, "winter_snakket"],
    };
    const i2 = M.byttKapittel(K2, s);
    expect(i2.kapittel).toBe(2);
    expect(i2.inventory).toEqual([]);
    expect(i2.parkert?.[1]?.inventory).toEqual(["kaffekopp"]);
    const tilbake = M.byttKapittel(K1, {
      ...i2,
      flags: [...i2.flags, "k2_ferdig"],
    });
    expect(tilbake.sceneId).toBe("verksted");
    expect(tilbake.inventory).toEqual(["kaffekopp"]);
    expect(tilbake.flags).toEqual(
      expect.arrayContaining(["winter_snakket", "k2_ferdig"]),
    );
    expect(tilbake.parkert?.[2]).toBeDefined();
    expect(tilbake.parkert?.[1]).toBeUndefined();
    // Restart wipes only this chapter; the parked one survives
    const paaNytt = M.nyttKapittel(K1, tilbake);
    expect(paaNytt.inventory).toEqual([]);
    expect(paaNytt.flags).not.toContain("winter_snakket");
    expect(paaNytt.parkert?.[2]).toBeDefined();
    expect(M.erFullfort(paaNytt, K2)).toBe(true);
  });

  beforeEach(() => {
    localStorage.clear();
    env.NEXT_PUBLIC_MOCK_MONTH = "12";
    env.NEXT_PUBLIC_MOCK_DAY = "10";
  });
  afterEach(() => {
    delete env.NEXT_PUBLIC_MOCK_DAY;
    delete env.NEXT_PUBLIC_MOCK_MONTH;
  });

  it("«Start kapittelet på nytt» spør først, og Nei beholder alt", () => {
    GameEngine.saveEventyr({
      ...M.nyttKapittel(K1),
      inventory: ["kaffekopp"],
      flags: ["k1_intro"],
    });
    const el = mount();
    tap(el, "MENY");
    tap(el, "Start kapittelet på nytt");
    expect(el.textContent).toContain("Starte kapittel 1 på nytt?");
    tap(el, "Nei");
    expect(GameEngine.getEventyrSave()?.inventory).toEqual(["kaffekopp"]);
  });
});

describe("Nissespill: myk lås mellom skjermer", () => {
  beforeEach(() => {
    localStorage.clear();
    env.NEXT_PUBLIC_MOCK_MONTH = "12";
    env.NEXT_PUBLIC_MOCK_DAY = "4";
  });
  afterEach(() => {
    delete env.NEXT_PUBLIC_MOCK_DAY;
    delete env.NEXT_PUBLIC_MOCK_MONTH;
  });

  it("en lagring fra den andre skjermen tas inn og viser «<navn> spiller nå»", () => {
    GameEngine.saveEventyr({
      ...M.nyttKapittel(KAPITTEL_1),
      flags: ["k1_intro"],
    });
    const el = mount();
    expect(el.textContent).not.toContain("spiller nå");
    // The other screen's save lands in storage via the sync pull
    GameEngine.saveEventyr({
      ...M.nyttKapittel(KAPITTEL_1),
      sceneId: "verksted",
      flags: ["k1_intro", "winter_snakket"],
      skjerm: { id: "ipad", navn: "Kristian", tid: Date.now() },
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(el.textContent).toContain("Kristian spiller nå");
    tap(el, "TA OVER");
    expect(el.textContent).not.toContain("spiller nå");
    // Adopted, not overwritten: the next action builds on the other screen's progress
    tap(el, "NOTAT");
    expect(GameEngine.getEventyrSave()?.sceneId).toBe("verksted");
    expect(GameEngine.getEventyrSave()?.flags).toContain("winter_snakket");
  });

  it("egen lagring gir ingen lås, og en gammel lås fra den andre er utløpt", () => {
    GameEngine.saveEventyr({
      ...M.nyttKapittel(KAPITTEL_1),
      flags: ["k1_intro"],
      skjerm: { id: "ipad", navn: "Håkon", tid: Date.now() - 10 * 60_000 },
    });
    expect(mount().textContent).not.toContain("spiller nå");
  });
});
