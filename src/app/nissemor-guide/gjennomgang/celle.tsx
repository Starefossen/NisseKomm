"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { GameEngine } from "@/lib/game-engine";
import { brukbar, celleAv, celleFor, MERKE } from "@/lib/media-status";
import { videoStatus } from "@/lib/segmenter";
import type { Laerdom } from "@/lib/laerdom";
import { useSesong, type Sesong } from "../_kveld/felles";
import { kilde, useMediaData } from "../media/kort";
import {
  FILER_BYTTET,
  lastVurderinger,
  StatusI,
  useOppfrisk,
  useVisVurdering,
  useVurderinger,
} from "../vurdering";
import { versionKey } from "@/lib/media-status";
import { alleElementer, tilstand, type Element } from "./elementer";
import {
  arbeidTekst,
  byggKo,
  fremdrift,
  prioritetFor,
  type Fremdrift,
  type KoServer,
} from "./ko";

/** Everything Gjennomgang (and Filer) derive status from. */
export function useData() {
  const sesong = useSesong();
  const media = useMediaData();
  const vurd = useVurderinger();
  const krypto = GameEngine.getAllQuests().filter(
    (q) => q.decryption_challenge,
  ).length;
  const [server, setServer] = useState<KoServer | null>(null);
  // Newest request wins; the same answer as last time renders nothing.
  const sist = useRef({ nr: 0, tekst: "" });
  const hentKo = useCallback(() => {
    const n = ++sist.current.nr;
    fetch("/api/media/ko")
      .then((r) => (r.ok ? r.json() : null))
      .then((v: KoServer | null) => {
        const t = JSON.stringify(v);
        if (n !== sist.current.nr || !v || t === sist.current.tekst) return;
        sist.current.tekst = t;
        setServer(v);
      })
      .catch(() => {});
  }, []);
  // The queue's server half (priorities, questions, replies, duplicates) follows every
  // verdict: fetched at mount and again whenever the verdicts change, here or elsewhere.
  useEffect(hentKo, [hentKo, vurd]);
  // New files, agents' verdicts and marks, the other tab or phone: no reload needed.
  const { load } = media;
  useOppfrisk(() => {
    void load();
    lastVurderinger();
    hentKo();
  });
  // A verdict that took a candidate into use renamed files: show them at once.
  useEffect(() => {
    const frisk = () => void load();
    window.addEventListener(FILER_BYTTET, frisk);
    return () => window.removeEventListener(FILER_BYTTET, frisk);
  }, [load]);
  // A local edit ahead of the server: the next answer always counts.
  const settServer = (f: (s: KoServer) => KoServer) => {
    sist.current.tekst = "";
    setServer((s) => (s ? f(s) : s));
  };
  const settLaerdom = (laerdom: Laerdom) =>
    settServer((s) => ({ ...s, laerdom }));
  return { sesong, media, vurd, krypto, server, settLaerdom, settServer };
}
export type Data = ReturnType<typeof useData>;

export function useKo(d: Data, sesong: Sesong) {
  const liste = alleElementer("dag", sesong, d.media.files, d.krypto);
  const k = { ...kilde(d.media), vurderinger: d.vurd ?? {} };
  const ko = d.server ? byggKo(liste, k, d.server) : null;
  const fd = ko ? fremdrift(liste, k, ko, d.server ?? {}) : null;
  return { liste, ko, fd };
}

/** Cell words and fills, the same colours as the progress bar. */
export const CELLE: Record<Fremdrift, [string, string]> = {
  godkjent: ["✓ godkjent", "bg-(--gold) text-black"],
  ok: ["◐ OK", "bg-amber-300 text-black"],
  venter: ["● Venter på deg", "bg-(--cold-blue) text-black"],
  agent: ["✗ Hos agent", "bg-(--christmas-red) text-white"],
  mangler: ["⊘ mangler", "bg-(--gray) text-black"],
  valgfri: ["valgfri", "bg-(--gray)/30"],
  ikke: ["ikke aktuelt", "bg-(--gray)/30"],
};

/** Without the queue (still loading): the verdict alone. */
const statusAvCelle = (c: ReturnType<typeof tilstand>["celle"]): Fremdrift =>
  c === "godkjent" || c === "ok" || c === "mangler" || c === "valgfri"
    ? c
    : c === "lag_paa_nytt"
      ? "agent"
      : "venter";

export interface CelleData {
  e: Element;
  status: Fremdrift;
  /** «kuttes» or a Julius progress line, replacing the status word. */
  ord?: string;
  /** «+v4 ✓»: a newer candidate under the main status. */
  kandidat?: string;
  notat?: string;
  celle: string;
  /** «agent · hva · siden 14:32» while an agent works on it. */
  arbeid?: string;
}

/** One element's matrix cell: the progress bar's status, Julius per segment. */
export function useCelle(d: Data, sesong: Sesong) {
  const vurd = d.vurd ?? {};
  const k = { ...kilde(d.media), vurderinger: vurd };
  const { fd } = useKo(d, sesong);
  const status = new Map<string, Fremdrift>(
    (fd?.poster ?? []).map((x) => [x.id, x.status]),
  );
  return (e: Element): CelleData => {
    const ti = tilstand(e, k);
    const st = status.get(e.id) ?? statusAvCelle(ti.celle);
    let ord: string | undefined;
    // A segmented Julius day: «3/4 ✓», or the cut/take the worst segment waits for.
    const segs = e.gruppe === "julius" && e.dag ? d.server?.manus[e.dag] : null;
    const sid = (n: number) =>
      `video/julius/dag-${String(e.dag).padStart(2, "0")}#s${n}`;
    if (segs?.length && segs.some((n) => vurd[sid(n)])) {
      const vs = videoStatus(
        segs.map((s) => ({ s })),
        (n) => vurd[sid(n)],
      );
      const ok = segs.filter((n) => brukbar(celleAv(vurd[sid(n)]))).length;
      if (vs.steg === "kutt") ord = "kuttes";
      if (vs.steg === "vurder" && st === "venter")
        ord = `● ${ok}/${segs.length} ✓`;
    }
    const arbeid = prioritetFor(e.id, d.server?.arbeid ?? {}, e.media);
    const fam = e.media.length ? celleFor(e.media, k).familie : undefined;
    const kand = fam?.kandidat;
    return {
      e,
      status: st,
      ord,
      kandidat: kand
        ? `+${kand.navn} ${MERKE[kand.celle][0]}${brukbar(kand.celle) ? " klar" : ""}`
        : undefined,
      notat: ti.notat,
      ...(arbeid ? { arbeid: arbeidTekst(arbeid) } : {}),
      celle:
        MERKE[ti.celle][2] +
        (fam?.iBruk.utdatert ? ` · ${fam.iBruk.utdatert}` : ""),
    };
  };
}

/** The cell as a link into the element view; the matrix and Filer both use it. */
export function StatusBrikke({
  c,
  href,
  dempet = false,
  pille = false,
}: {
  c: CelleData;
  href: string;
  dempet?: boolean;
  /** One text line high, for the review box's header (the hit area stays 44 px). */
  pille?: boolean;
}) {
  const [ord, farge] = CELLE[c.status];
  if (pille)
    return (
      <Link
        href={href}
        data-status={c.status}
        title={`i bruk ${c.celle}${c.notat ? ` – ${c.notat}` : ""}`}
        className="inline-flex items-center min-h-11 shrink-0 whitespace-nowrap hover:opacity-70"
      >
        <span className={`px-2 rounded-full text-base leading-6 ${farge}`}>
          {c.ord ?? ord}
          {c.kandidat && ` ${c.kandidat}`}
          {c.arbeid && " · under arbeid"}
        </span>
      </Link>
    );
  return (
    <Link
      href={href}
      data-status={c.status}
      title={`${c.e.tittel}: i bruk ${c.celle}${c.notat ? ` – ${c.notat}` : ""}${c.arbeid ? ` · under arbeid: ${c.arbeid}` : ""}`}
      className={`flex flex-col items-center justify-center min-h-11 min-w-11 px-1 whitespace-nowrap hover:opacity-70 ${farge} ${dempet ? "opacity-40" : ""}`}
    >
      {c.ord ?? ord}
      {c.kandidat && <span className="text-sm">{c.kandidat}</span>}
      {c.arbeid && (
        <span className="text-sm" title={c.arbeid}>
          · under arbeid
        </span>
      )}
    </Link>
  );
}

/** The day view's status cells: each id → its element's StatusBrikke, linked into Gjennomgang. */
export function DagStatus({ children }: { children: ReactNode }) {
  const d = useData();
  const vis = useVisVurdering();
  if (!vis || !d.sesong || !d.vurd || !d.media.files)
    return <StatusI.Provider value={() => null}>{children}</StatusI.Provider>;
  return (
    <MedStatus d={d} sesong={d.sesong}>
      {children}
    </MedStatus>
  );
}

function MedStatus({
  d,
  sesong,
  children,
}: {
  d: Data;
  sesong: Sesong;
  children: ReactNode;
}) {
  const celle = useCelle(d, sesong);
  const liste = alleElementer("dag", sesong, d.media.files, d.krypto);
  const fn = (id: string) => {
    const e = liste.find(
      (x) =>
        x.id === id || x.media.some((p) => versionKey(p) === versionKey(id)),
    );
    return e ? (
      <StatusBrikke
        c={celle(e)}
        href={`/nissemor-guide/gjennomgang?id=${encodeURIComponent(e.id)}${e.dag ? `&dag=${e.dag}` : ""}`}
      />
    ) : null;
  };
  return <StatusI.Provider value={fn}>{children}</StatusI.Provider>;
}

const SEG_FARGE: Record<string, string> = {
  godkjent: "bg-(--gold)",
  ok: "bg-amber-300",
  kutt: "bg-(--cold-blue)",
  lag_paa_nytt: "bg-(--christmas-red)",
};

/** «4 av 5 godkjent» as one small box per segment; a click jumps to it. */
export function SegmentBar({
  segs,
  velg,
}: {
  segs: { s: number; v?: string }[];
  velg: (s: number) => void;
}) {
  const ferdig = segs.filter((x) => x.v === "godkjent" || x.v === "ok");
  return (
    <span data-testid="manus-status" className="inline-flex items-center gap-2">
      <span className="inline-flex">
        {segs.map((x) => (
          <button
            key={x.s}
            type="button"
            title={`s${x.s}: ${x.v?.replace(/_/g, " ") ?? "ikke vurdert"}`}
            aria-label={`Segment ${x.s}`}
            onClick={() => velg(x.s)}
            className="h-11 w-5 inline-flex items-center justify-center hover:opacity-70"
          >
            <span
              className={`block h-3 w-3.5 border border-(--neon-green)/50 ${SEG_FARGE[x.v ?? ""] ?? "bg-(--gray)"}`}
            />
          </button>
        ))}
      </span>
      <span className="text-sm text-(--gold) whitespace-nowrap">
        {ferdig.length} av {segs.length} godkjent
      </span>
    </span>
  );
}
