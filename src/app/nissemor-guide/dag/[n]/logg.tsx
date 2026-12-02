"use client";

import { useEffect, useRef, useState } from "react";
import { Lagremelding, useLagring } from "../../lagring";
import { TaggKnapp } from "../../vurdering";
import {
  LOGG_SEKSJONER,
  LOGG_TAGGER,
  MAKS_TEGN,
  type Loggpost,
  type Loggseksjon,
} from "@/lib/sesonglogg";

const SEKSJON_NAVN: Record<Loggseksjon, string> = {
  kveld: "I kveld",
  gaatekart: "Gåtekart",
  rampestrek: "Rampestrek",
  hint: "Hint",
};
const LOGG_EVENT = "nissekomm-logg-seksjon";

/** «+ logg» beside a section heading: opens the day's log box for that section. */
export function LoggLenke({ seksjon }: { seksjon: Loggseksjon }) {
  return (
    <a
      href="#logg"
      onClick={() =>
        window.dispatchEvent(new CustomEvent(LOGG_EVENT, { detail: seksjon }))
      }
      className="inline-flex items-center min-h-11 px-2 text-base text-(--cold-blue) underline"
    >
      + logg
    </a>
  );
}

const Chip = ({ children }: { children: string }) => (
  <span className="border border-(--cold-blue) text-(--cold-blue) px-1">
    {children}
  </span>
);

/** Hans' season log for one day: how it went with the kids. Not a verdict, never in Gjennomgang. */
export function Sesonglogg({ n }: { n: number }) {
  const [poster, setPoster] = useState<Loggpost[]>([]);
  const [tekst, setTekst] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [seksjon, setSeksjon] = useState<Loggseksjon | null>(null);
  // The entry being edited; null = a new one.
  const [redigerer, setRedigerer] = useState<string | null>(null);
  const felt = useRef<HTMLTextAreaElement>(null);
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

  useEffect(() => {
    const på = (e: Event) => {
      setSeksjon((e as CustomEvent<Loggseksjon>).detail);
      felt.current?.focus({ preventScroll: true });
    };
    window.addEventListener(LOGG_EVENT, på);
    return () => window.removeEventListener(LOGG_EVENT, på);
  }, []);

  const nullstill = () => {
    setTekst("");
    setTags([]);
    setSeksjon(null);
    setRedigerer(null);
  };

  const send = (method: string, body?: object, q = "") =>
    kjør(async () => {
      const r = await fetch(`/api/guide/logg${q}`, {
        method,
        headers: body ? { "content-type": "application/json" } : undefined,
        body: body && JSON.stringify(body),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const p: Loggpost = await r.json();
      setPoster((l) =>
        p.slettet
          ? l.filter((x) => x.id !== p.id)
          : l.some((x) => x.id === p.id)
            ? l.map((x) => (x.id === p.id ? p : x))
            : [p, ...l],
      );
      if (!p.slettet) nullstill();
    });

  const lagre = () => {
    if (!tekst.trim() || lagrer) return;
    void send(redigerer ? "PATCH" : "POST", {
      ...(redigerer ? { id: redigerer } : { dag: n }),
      tekst,
      tags,
      seksjon,
    });
  };

  const rediger = (p: Loggpost) => {
    setRedigerer(p.id);
    setTekst(p.tekst);
    setTags(p.tags ?? []);
    setSeksjon(p.seksjon ?? null);
    felt.current?.focus();
  };

  const slett = (p: Loggpost) => {
    if (window.confirm("Slette notatet?"))
      void send("DELETE", undefined, `?id=${encodeURIComponent(p.id)}`);
  };

  const tid = (s: string) =>
    new Date(s).toLocaleString("nb-NO", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <section
      id="logg"
      className="border-2 border-(--cold-blue) bg-black p-3 sm:p-4 mb-4 scroll-mt-4"
    >
      <h2 className="text-2xl text-(--cold-blue) mb-2">Logg for dag {n}</h2>
      <div className="flex flex-col sm:flex-row gap-2 items-stretch">
        <textarea
          ref={felt}
          value={tekst}
          maxLength={MAKS_TEGN}
          rows={2}
          onChange={(e) => setTekst(e.target.value)}
          // Enter saves, as in Gjennomgang's review box; Shift+Enter is a new line.
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              lagre();
            } else if (e.key === "Escape") nullstill();
          }}
          placeholder="Hvordan gikk dagen? (Enter lagrer)"
          className="flex-1 min-h-11 bg-black border border-(--neon-green)/60 p-2 text-lg"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={lagre}
            disabled={!tekst.trim()}
            className="flex-1 min-h-11 min-w-11 px-3 border-2 border-(--neon-green) hover:bg-(--neon-green)/20 disabled:opacity-40"
          >
            {redigerer ? "Lagre endring" : "Lagre"}
          </button>
          {redigerer && (
            <button
              type="button"
              onClick={nullstill}
              className="min-h-11 min-w-11 px-3 border-2 border-(--gray) hover:bg-(--gray)/20"
            >
              Avbryt
            </button>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1 mt-1 text-base">
        <TaggKnapp på={seksjon === null} onClick={() => setSeksjon(null)}>
          hele dagen
        </TaggKnapp>
        {LOGG_SEKSJONER.map((s) => (
          <TaggKnapp
            key={s}
            på={seksjon === s}
            onClick={() => setSeksjon(seksjon === s ? null : s)}
          >
            {SEKSJON_NAVN[s]}
          </TaggKnapp>
        ))}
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
        // Same line style as Gjennomgang's «Historikk ▸».
        <ol className="mt-3 space-y-1 text-base border-t border-(--neon-green)/40 pt-2">
          {poster.map((p) => (
            <li
              key={p.id}
              className={`flex items-start gap-2 break-words ${redigerer === p.id ? "bg-(--cold-blue)/10" : ""}`}
            >
              <div className="flex-1 min-w-0 py-2">
                <span className="opacity-70">{tid(p.tid)}</span>{" "}
                <span className="text-(--gold)">Hans</span>
                {p.endret && (
                  <span className="opacity-60"> (endret)</span>
                )} · {p.seksjon && <Chip>{SEKSJON_NAVN[p.seksjon]}</Chip>}{" "}
                <span className="whitespace-pre-wrap">{p.tekst}</span>
                {p.tags?.length ? (
                  <span className="text-(--cold-blue)">
                    {" "}
                    · {p.tags.join(", ")}
                  </span>
                ) : null}
              </div>
              <button
                type="button"
                aria-label="Rediger"
                title="Rediger"
                onClick={() => rediger(p)}
                className="min-h-11 min-w-11 border border-(--neon-green)/50 hover:bg-(--neon-green)/20"
              >
                ✎
              </button>
              <button
                type="button"
                aria-label="Slett"
                title="Slett"
                onClick={() => slett(p)}
                className="min-h-11 min-w-11 border border-(--christmas-red)/60 text-(--christmas-red) hover:bg-(--christmas-red)/20"
              >
                ✕
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
