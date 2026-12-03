/** Weather for the village loop. `hentVær()` (src/lib/vaer.ts) fills it on the server. */
export interface Vær {
  nedbør: "ingen" | "lett" | "tung" | "storm";
  /** 0–1 */
  skydekke: number;
  /** m/s */
  vind: number;
  /** °C, the real reading; unused so far. */
  temperatur?: number;
}

export const ROLIG = "landsby-rolig.mp4";

/** Loop file name for the weather: landsby-rolig-<vær>.mp4, or the plain loop. */
export function variantNavn(v: Vær | null | undefined): string {
  if (!v) return ROLIG;
  if (v.nedbør !== "ingen") return `landsby-rolig-${v.nedbør}.mp4`;
  return v.skydekke > 0.7 ? "landsby-rolig-overskyet.mp4" : ROLIG;
}

/** The variant if its file exists, else the plain loop. */
export async function velgVariant(
  v: Vær | null | undefined,
  finnes: (navn: string) => Promise<boolean>,
): Promise<string> {
  const navn = variantNavn(v);
  if (navn === ROLIG) return ROLIG;
  return (await finnes(navn).catch(() => false)) ? navn : ROLIG;
}

/** Median frame interval over the last frames is too slow for overlays (> 40 ms). */
export function forTregt(intervaller: number[]): boolean {
  if (intervaller.length < 60) return false;
  const s = [...intervaller].sort((a, b) => a - b);
  return s[s.length >> 1] > 40;
}
