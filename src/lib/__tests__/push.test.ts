/**
 * @jest-environment node
 */
import { describe, expect, it, jest } from "@jest/globals";
import { createMemoryStore } from "@/lib/db";
import { alleKoder, getAllOppdrag } from "@/lib/oppdrag";
import { antallKveldTing } from "@/lib/guide-sesong";
import {
  fjernSub,
  koMelding,
  kveldMelding,
  lagreSub,
  lekkerTekst,
  lesSubs,
  pushVert,
  renskSub,
  sendKo,
  sendKveld,
} from "@/lib/notify/push";
import { eventsForWrite } from "@/lib/notify/events";

const sub = (endpoint: string, typer?: string[]) =>
  renskSub({
    subscription: { endpoint, keys: { p256dh: "p", auth: "a" } },
    typer,
  });

describe("push subscriptions", () => {
  it("validates and keeps only known types", () => {
    expect(sub("http://x")).toBeNull();
    expect(renskSub({ subscription: { endpoint: "https://x" } })).toBeNull();
    expect(
      sub("https://web.push.apple.com/x", ["kode", "tull"])?.typer,
    ).toEqual(["kode"]);
    expect(sub("https://web.push.apple.com/x")?.typer).toEqual([
      "kveld",
      "kode",
      "feil",
      "agent",
    ]);
  });

  it("allows only the browser push services (SSRF)", () => {
    for (const ok of [
      "https://web.push.apple.com/abc",
      "https://fcm.googleapis.com/fcm/send/abc",
      "https://updates.push.services.mozilla.com/wpush/v2/abc",
      "https://wns2-db5p.notify.windows.com/w/?token=abc",
      "https://jmt17.google.com/fcm/send/abc",
    ])
      expect(pushVert(ok)).toBe(true);
    for (const nei of [
      "https://localhost/x",
      "https://10.0.0.1/x",
      "https://fcm.googleapis.com.evil.no/x",
      "https://storage.googleapis.com/x",
      "https://android.googleapis.com/gcm/send/x",
      "https://www.google.com/x",
      "https://x.jmt17.google.com/x",
      "https://evilpush.apple.com/x",
      "https://fcm.googleapis.com:8443/x",
      "http://fcm.googleapis.com/x",
    ])
      expect(pushVert(nei)).toBe(false);
  });

  it("agent text filter catches names and word codes", () => {
    expect(lekkerTekst("Se på dag 4", ["Kristian"], ["NORDLYS"])).toBe(false);
    expect(lekkerTekst("hei kristian", ["Kristian"], ["NORDLYS"])).toBe(true);
    expect(lekkerTekst("koden er nordlys", ["Kristian"], ["NORDLYS"])).toBe(
      true,
    );
    expect(lekkerTekst("dag 12", [], ["12"])).toBe(false);
    expect(lekkerTekst("koden er ørn.", [], ["ØRN"])).toBe(true);
    expect(lekkerTekst("ta med snø", [], ["SNØ"])).toBe(true);
    expect(lekkerTekst("ÅRE!", [], ["ÅRE"])).toBe(true);
    expect(lekkerTekst("snøfall og bjørnen", [], ["SNØ", "ØRN"])).toBe(false);
  });

  it("agent text filter knows the bonus quests' parent codes too", () => {
    const bonus = getAllOppdrag().flatMap(
      (o) => o.bonusoppdrag?.foreldre_kode ?? [],
    );
    expect(bonus.length).toBeGreaterThan(0);
    for (const k of bonus)
      expect(
        lekkerTekst(`si ${k.toLowerCase()} til barna`, [], alleKoder()),
      ).toBe(true);
  });

  it("stores one per device and removes", async () => {
    const store = createMemoryStore();
    await lagreSub(store, sub("https://fcm.googleapis.com/a", ["kode"])!);
    await lagreSub(store, sub("https://fcm.googleapis.com/a", ["kveld"])!);
    await lagreSub(store, sub("https://fcm.googleapis.com/b")!);
    expect((await lesSubs(store)).map((s) => [s.endpoint, s.typer])).toEqual([
      ["https://fcm.googleapis.com/a", ["kveld"]],
      ["https://fcm.googleapis.com/b", ["kveld", "kode", "feil", "agent"]],
    ]);
    await fjernSub(store, "https://fcm.googleapis.com/a");
    expect((await lesSubs(store)).map((s) => s.endpoint)).toEqual([
      "https://fcm.googleapis.com/b",
    ]);
  });
});

describe("20:00 I kveld", () => {
  const ting = () => 5;
  it("only from 20:00 Oslo, 30 Nov–23 Dec, for tomorrow", () => {
    // 19:59 and 20:00 Oslo (UTC+1)
    expect(kveldMelding(new Date("2026-12-07T18:59:00Z"), ting)).toBeNull();
    expect(kveldMelding(new Date("2026-12-07T19:00:00Z"), ting)?.body).toBe(
      "I kveld: 5 ting å sette opp til dag 8.",
    );
    // The season starts 2 Dec: nothing to set up for 1 Dec, 1 Dec sets up day 2
    expect(kveldMelding(new Date("2026-11-30T19:30:00Z"), ting)).toBeNull();
    expect(kveldMelding(new Date("2026-12-01T19:30:00Z"), ting)?.body).toMatch(
      /dag 2\.$/,
    );
    expect(kveldMelding(new Date("2026-12-02T19:30:00Z"), ting)?.body).toMatch(
      /dag 3\.$/,
    );
    expect(kveldMelding(new Date("2026-12-23T19:30:00Z"), ting)?.body).toMatch(
      /dag 24\.$/,
    );
    expect(kveldMelding(new Date("2026-12-24T19:30:00Z"), ting)).toBeNull();
    expect(kveldMelding(new Date("2026-12-07T19:30:00Z"), () => 0)).toBeNull();
  });

  it("does not use up the evening when nothing was delivered", async () => {
    const store = createMemoryStore();
    // No VAPID keys in tests: sendPush delivers nothing.
    expect(await sendKveld(store, ting, new Date("2026-12-07T19:05:00Z"))).toBe(
      false,
    );
    expect(await store.hit("nissekomm-push-sendt:2026-12-07", 1000)).toBe(1);
  });

  it("gives up after three evenings' tries with nothing delivered", async () => {
    const store = createMemoryStore();
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    const nå = new Date("2026-12-07T19:05:00Z");
    for (let i = 0; i < 5; i++)
      expect(await sendKveld(store, ting, nå)).toBe(false);
    // The claim stays after try three, so tries four and five stop at it.
    expect(
      await store.hit("nissekomm-push-sendt:2026-12-07:forsøk", 1000),
    ).toBe(4);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("counts every evening's checklist", () => {
    for (let d = 2; d <= 24; d++) expect(antallKveldTing(d)).toBeGreaterThan(0);
  });
});

describe("agent push for the queue", () => {
  it("tells once about new elements, at most one push an hour", async () => {
    const store = createMemoryStore();
    // What waits at the first look is the baseline, not news.
    expect(await sendKo(store, ["a", "b"])).toBe(0);
    expect(await sendKo(store, ["a", "b"])).toBe(0);
    expect(await sendKo(store, ["a", "b", "c"])).toBe(1);
    expect(koMelding(1).body).toBe("1 ny i Gjennomgang");
    // Inside the hour: held back, and counted with what comes later.
    expect(await sendKo(store, ["a", "b", "c", "d"])).toBe(0);
    await store.clearHits("nissekomm-push-sendt:ko");
    expect(await sendKo(store, ["a", "b", "c", "d", "e"])).toBe(2);
    expect(koMelding(2).body).toBe("2 nye i Gjennomgang");
    // An element that left the queue and comes back (a new version) is new again.
    await store.clearHits("nissekomm-push-sendt:ko");
    expect(await sendKo(store, ["a"])).toBe(0);
    expect(await sendKo(store, ["a", "b"])).toBe(1);
  });
});

describe("push text leaks nothing", () => {
  it("no codes or names in any push title or body", async () => {
    const texts: string[] = [];
    for (const q of getAllOppdrag()) {
      const d = q.dag;
      texts.push(
        kveldMelding(
          new Date(
            `2026-12-${String(Math.max(d - 1, 1)).padStart(2, "0")}T19:30:00Z`,
          ),
          antallKveldTing,
        )?.body ?? "",
      );
      for (const n of eventsForWrite(
        "nissekomm-codes",
        [],
        [{ kode: q.kode, day: d }],
      ))
        if (n.event === "day_solved")
          texts.push(n.title, "Dagens kode er løst.");
    }
    for (const n of [1, 2, 24]) {
      const m = koMelding(n);
      texts.push(m.title, m.body);
    }
    const all = texts.join("\n").toUpperCase();
    // A one- or two-digit code reads like a day number; those are allowed.
    for (const o of getAllOppdrag().filter((o) => !/^\d{1,2}$/.test(o.kode)))
      expect(all).not.toMatch(new RegExp(`\\b${o.kode.toUpperCase()}\\b`));
    expect(all).not.toMatch(/KRISTIAN|HÅKON|HANNA|LANDÅS/);
  });
});
