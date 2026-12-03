import { expect, test } from "@jest/globals";
import { forTregt, variantNavn, velgVariant, type Vær } from "./vaer";

const v = (nedbør: Vær["nedbør"], skydekke = 0): Vær => ({
  nedbør,
  skydekke,
  vind: 3,
});

test("variant name from the weather", () => {
  expect(variantNavn(null)).toBe("landsby-rolig.mp4");
  expect(variantNavn(v("ingen"))).toBe("landsby-rolig.mp4");
  expect(variantNavn(v("ingen", 0.9))).toBe("landsby-rolig-overskyet.mp4");
  expect(variantNavn(v("storm"))).toBe("landsby-rolig-storm.mp4");
});

test("a missing variant file falls back to the plain loop", async () => {
  const har = (navn: string) =>
    Promise.resolve(navn === "landsby-rolig-lett.mp4");
  expect(await velgVariant(v("lett"), har)).toBe("landsby-rolig-lett.mp4");
  expect(await velgVariant(v("tung"), har)).toBe("landsby-rolig.mp4");
  expect(
    await velgVariant(v("tung"), () => Promise.reject(new Error("nett"))),
  ).toBe("landsby-rolig.mp4");
});

test("overlays go off when the median frame passes 60 ms over 5 s", () => {
  expect(forTregt(Array(60).fill(70))).toBe(false); // 4.2 s
  expect(forTregt(Array(150).fill(40))).toBe(false); // 50 Hz screen
  expect(forTregt(Array(80).fill(70))).toBe(true);
  expect(forTregt([...Array(70).fill(80), ...Array(80).fill(30)])).toBe(false);
});
