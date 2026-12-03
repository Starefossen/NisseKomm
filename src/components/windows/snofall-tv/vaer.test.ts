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

test("overlays go off when the median frame passes 40 ms", () => {
  expect(forTregt(Array(59).fill(100))).toBe(false);
  expect(forTregt(Array(60).fill(33))).toBe(false);
  expect(forTregt([...Array(31).fill(50), ...Array(29).fill(20)])).toBe(true);
});
