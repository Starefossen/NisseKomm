import "server-only";
import type { Vær } from "@/components/windows/snofall-tv/vaer";

/**
 * Weather over Snøfall for the village loop variant.
 * TODO: wire the weather MCP Hans mentioned once it is reachable from this
 * server; no weather MCP or API exists in this repo (searched 2026-12-03).
 */
export async function hentVær(): Promise<Vær | null> {
  return null;
}
