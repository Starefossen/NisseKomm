import "server-only";
import type { Vær } from "@/components/windows/snofall-tv/vaer";

const URL_BASE = "https://api.met.no/weatherapi/locationforecast/2.0/compact";
const CACHE_MS = 30 * 60 * 1000;
const FEIL_MS = 5 * 60 * 1000;
// A far Expires must not pin stale weather for hours.
const MAKS_MS = 2 * 60 * 60 * 1000;

interface MetData {
  instant?: {
    details?: {
      wind_speed?: number;
      cloud_area_fraction?: number;
      air_temperature?: number;
    };
  };
  next_1_hours?: { details?: { precipitation_amount?: number } };
}

/** MET compact timeseries[0].data to the village weather. */
export function tilVær(d: MetData): Vær {
  const i = d.instant?.details ?? {};
  const mm = d.next_1_hours?.details?.precipitation_amount ?? 0;
  const vind = i.wind_speed ?? 0;
  const nedbør: Vær["nedbør"] =
    mm <= 0
      ? "ingen"
      : mm >= 2.5 || vind >= 10
        ? "storm"
        : mm < 0.5
          ? "lett"
          : "tung";
  return {
    nedbør,
    skydekke: (i.cloud_area_fraction ?? 0) / 100,
    vind,
    temperatur: i.air_temperature,
  };
}

// shortcut: per process; one replica in production.
let cache: { vær: Vær | null; til: number; endret: string | null } | null =
  null;
export const _nullstillVær = () => {
  cache = null;
};

/**
 * Weather over the house (VAER_LAT/VAER_LON) from MET locationforecast,
 * cached 30 min or until Expires (at most 2 h). Failures (retried after 5 min) give the last good value or
 * null (plain loop); never throws.
 */
export async function hentVær(nå = Date.now()): Promise<Vær | null> {
  const lat = Number(process.env.VAER_LAT);
  const lon = Number(process.env.VAER_LON);
  if (!process.env.VAER_LAT || !process.env.VAER_LON) return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (cache && nå < cache.til) return cache.vær;
  try {
    const headers: Record<string, string> = { "User-Agent": "nissekomm/1.0" };
    if (cache?.endret) headers["If-Modified-Since"] = cache.endret;
    const r = await fetch(
      `${URL_BASE}?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`,
      { headers, signal: AbortSignal.timeout(5000), cache: "no-store" },
    );
    const exp = Date.parse(r.headers.get("expires") ?? "");
    const til = Math.min(
      nå + MAKS_MS,
      Math.max(nå + CACHE_MS, Number.isFinite(exp) ? exp : 0),
    );
    if (r.status === 304 && cache?.vær) {
      cache.til = til;
      return cache.vær;
    }
    if (!r.ok) throw new Error(`MET ${r.status}`);
    const j = await r.json();
    const vær = tilVær(j?.properties?.timeseries?.[0]?.data ?? {});
    cache = { vær, til, endret: r.headers.get("last-modified") };
    return vær;
  } catch (e) {
    console.warn(`[vær] ${e instanceof Error ? e.message : e}`);
    // Wait 5 min before asking MET again, keeping the last good value.
    cache = {
      vær: cache?.vær ?? null,
      til: nå + FEIL_MS,
      endret: cache?.endret ?? null,
    };
    return cache.vær;
  }
}
