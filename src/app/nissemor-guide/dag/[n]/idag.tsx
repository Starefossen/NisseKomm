"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DagBilde } from "@/lib/framdrift";
import { useOppfrisk } from "../../vurdering";
import { Lagremelding, useLagring } from "../../lagring";

const OPPDATERT = "nissekomm-framdrift-oppdatert";

/**
 * «I dag» in the day view: the four evening questions from the event log
 * (lib/framdrift.ts). Fetched again on focus and after a hint is noted; an
 * answer asked before a newer one is dropped.
 */
export function IDagKort({ n }: { n: number }) {
  const [b, setB] = useState<DagBilde | null>(null);
  const [feil, setFeil] = useState(false);
  const nr = useRef(0);
  const hent = useCallback(() => {
    const mitt = ++nr.current;
    fetch(`/api/guide/framdrift?dag=${n}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: DagBilde) => {
        if (mitt === nr.current) (setB(d), setFeil(false));
      })
      .catch(() => mitt === nr.current && setFeil(true));
  }, [n]);
  useEffect(() => {
    hent();
    window.addEventListener(OPPDATERT, hent);
    return () => window.removeEventListener(OPPDATERT, hent);
  }, [hent]);
  useOppfrisk(hent);

  const ukjent = b && !b.kjent;
  const linje = (spm: string, svar: string) => (
    <li>
      <b>{spm}</b> {svar}
    </li>
  );
  const fast = b
    ? [
        b.fast.feilKoder > 0 && `${b.fast.feilKoder} feil koder`,
        !ukjent && b.fast.hint > 0 && `${b.fast.hint} hint gitt`,
        ...(ukjent
          ? []
          : b.fast.ugle.map(
              (u) => `Ugleposten kapittel ${u.kap}: ${u.feil} feil på en gåte`,
            )),
      ].filter(Boolean)
    : [];

  return (
    <section
      data-testid="idag-kort"
      className="border-2 border-(--neon-green) bg-black p-3 sm:p-4 mb-4"
    >
      <h2 className="text-2xl text-(--gold) mb-2">I dag hos barna</h2>
      {feil && !b && <p>Fant ikke dagens bilde. Prøv igjen senere.</p>}
      {b && (
        <ul className="space-y-1">
          {linje(
            "Åpnet:",
            ukjent
              ? "–"
              : b.aapnet.length
                ? b.aapnet
                    .map(
                      (a) =>
                        `${a.navn} (${a.min} min${a.spillere.length ? `, ${a.spillere.join(" og ")}` : ""})`,
                    )
                    .join(", ")
                : "Ingenting ennå",
          )}
          {linje(
            "Ikke rørt:",
            ukjent ? "–" : b.hoppetOver.join(", ") || "Ingenting",
          )}
          {linje("Står fast:", fast.join(", ") || (ukjent ? "–" : "Nei"))}
          {linje(
            "Spilte:",
            ukjent ? "–" : b.spilte.join(", ") || "Ingen ennå",
          )}
        </ul>
      )}
      {ukjent && (
        <p className="text-sm opacity-70 mt-2">
          {b.loggetFra
            ? `Logget fra dag ${b.loggetFra}.`
            : "Ingenting logget ennå."}
        </p>
      )}
    </section>
  );
}

/** One tap in the Hint fold: notes an oral hint for the day (PRD §13.4). */
export function HintGitt({ n }: { n: number }) {
  const { status, lagrer, kjør } = useLagring();
  const gi = () =>
    kjør(async () => {
      const r = await fetch("/api/hendelser", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hendelser: [{ type: "hint", dag: n }] }),
      });
      if (!r.ok) throw new Error(`svar ${r.status}`);
      window.dispatchEvent(new Event(OPPDATERT));
    }, "✓ Hint notert");
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={gi}
        disabled={lagrer}
        className="min-h-11 px-3 border-2 border-(--neon-green) hover:bg-(--neon-green)/20"
      >
        Jeg ga et hint
      </button>
      <Lagremelding status={status} />
    </span>
  );
}
