import { FØRSTE_DAG, type SesongFase } from "@/lib/date-utils";

export const GJENNOMGANG = "/nissemor-guide/gjennomgang";

/**
 * Where «I dag» (the installed guide's start_url) goes. Outside advent there is
 * no day to run, so a non-empty «Venter på deg» wins; `venter` is 0 when the
 * page was not asked (advent, or not the first open of the session).
 */
export function startMål(fase: SesongFase, dag: number, venter: number) {
  if (fase !== "advent" && venter > 0) return GJENNOMGANG;
  if (fase === "før") return "/nissemor-guide/forberedelser";
  return `/nissemor-guide/dag/${fase === "advent" ? dag : FØRSTE_DAG}`;
}

/** Elements in Gjennomgang's «Venter på deg»; null when the server did not answer. */
export const hentVenter = (): Promise<number | null> =>
  fetch("/api/media/ko/venter")
    .then((r) => (r.ok ? r.json() : null))
    .then((v: { n: number } | null) => v?.n ?? null)
    .catch(() => null);
