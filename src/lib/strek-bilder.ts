import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { variantOf, versionKey } from "./media-status";

/** Per day: the plain file in use, else the newest -vN candidate (same rules as the media overview). */
export function strekBilder(
  dir: string,
): ({ fil: string; kandidat: boolean; liten?: string } | null)[] {
  let filer: string[] = [];
  try {
    filer = readdirSync(path.join(dir, "strek")).filter((f) =>
      /^dag\d\d(-v\d+)?\.png$/.test(f),
    );
  } catch {}
  return Array.from({ length: 24 }, (_, i) => {
    const nøkkel = `dag${String(i + 1).padStart(2, "0")}.png`;
    const treff = filer.filter((f) => versionKey(f) === nøkkel);
    // Print sheets load 23 sketches at once; ~1.3 MB PNGs left boxes blank in Safari.
    const liten = `liten/${nøkkel.replace(".png", ".jpg")}`;
    if (treff.includes(nøkkel))
      return {
        fil: nøkkel,
        kandidat: false,
        ...(nyere(
          path.join(dir, "strek", liten),
          path.join(dir, "strek", nøkkel),
        )
          ? { liten }
          : {}),
      };
    const ny = treff.sort((a, b) => variantOf(b) - variantOf(a))[0];
    return ny ? { fil: ny, kandidat: true } : null;
  });
}

// A small copy counts only while it is newer than the sketch it was made from.
const nyere = (a: string, b: string) => {
  try {
    return statSync(a).mtimeMs >= statSync(b).mtimeMs;
  } catch {
    return false;
  }
};
