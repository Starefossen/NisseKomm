"use client";

import { useEffect, useState } from "react";
import { Lagremelding, useLagring } from "../../lagring";
import { TaggKnapp } from "../../vurdering";
import { LOGG_TAGGER, MAKS_TEGN, type Loggpost } from "@/lib/sesonglogg";

/** Hans' season log for one day: how it went with the kids. Not a verdict, never in Gjennomgang. */
export function Sesonglogg({ n }: { n: number }) {
  const [poster, setPoster] = useState<Loggpost[]>([]);
  const [tekst, setTekst] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const { status, lagrer, kjør } = useLagring();

  useEffect(() => {
    let aktiv = true;
    fetch(`/api/guide/logg?dag=${n}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((l: Loggpost[]) => aktiv && setPoster(l))
      .catch(() => {});
    return () => {
      aktiv = false;
    };
  }, [n]);

  const lagre = () => {
    if (!tekst.trim() || lagrer) return;
    void kjør(async () => {
      const r = await fetch("/api/guide/logg", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ dag: n, tekst, tags }),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const p: Loggpost = await r.json();
      setPoster((l) => [p, ...l]);
      setTekst("");
      setTags([]);
    });
  };

  return (
    <section
      id="logg"
      className="border-2 border-(--cold-blue) bg-black p-3 sm:p-4 mb-4"
    >
      <h2 className="text-2xl text-(--cold-blue) mb-2">Logg for dag {n}</h2>
      <div className="flex flex-col sm:flex-row gap-2 items-stretch">
        <textarea
          value={tekst}
          maxLength={MAKS_TEGN}
          rows={2}
          onChange={(e) => setTekst(e.target.value)}
          // Enter saves, as in Gjennomgang's review box; Shift+Enter is a new line.
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              lagre();
            }
          }}
          placeholder="Hvordan gikk dagen? (Enter lagrer)"
          className="flex-1 min-h-11 bg-black border border-(--neon-green)/60 p-2 text-lg"
        />
        <button
          type="button"
          onClick={lagre}
          disabled={!tekst.trim()}
          className="min-h-11 min-w-11 px-3 border-2 border-(--neon-green) hover:bg-(--neon-green)/20 disabled:opacity-40"
        >
          Lagre
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-1 mt-1 text-base">
        {LOGG_TAGGER.map((t) => {
          const på = tags.includes(t);
          return (
            <TaggKnapp
              key={t}
              på={på}
              onClick={() =>
                setTags(på ? tags.filter((x) => x !== t) : [...tags, t])
              }
            >
              {t}
            </TaggKnapp>
          );
        })}
        <Lagremelding status={status} />
      </div>
      {poster.length > 0 && (
        <ul className="mt-2 text-base">
          {poster.map((p) => (
            <li key={p.id} className="border-t border-(--neon-green)/30 py-1">
              <span className="opacity-70">
                {new Date(p.tid).toLocaleString("nb-NO", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
              {p.tags?.length ? (
                <span className="text-(--cold-blue)">
                  {" "}
                  [{p.tags.join(", ")}]
                </span>
              ) : null}{" "}
              <span className="whitespace-pre-wrap">{p.tekst}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
