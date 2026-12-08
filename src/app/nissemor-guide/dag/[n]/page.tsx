"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { GuideAuth } from "@/components/nissemor/GuideAuth";
import { GuideNavigation } from "@/components/nissemor/GuideNavigation";
import { useMediaData } from "../../media/kort";
import { DagStatus } from "../../gjennomgang/celle";
import { juliusFiles } from "../../media/oversikt";
import type { dagInnhold } from "@/lib/guide-innhold";
import { Foreldredel, Rampestrek } from "./foreldre";
import { Gaatekart, skjul } from "./gaatekart";
import { Sesonglogg } from "./logg";
import { IDagKort } from "./idag";
import { Lukkbar, StatusFor, useVisVurdering, Vurder } from "../../vurdering";
import {
  effektivDag,
  FØRSTE_DAG,
  sesongFase,
  SPILLDAGER,
} from "@/lib/date-utils";
import { GJENNOMGANG, hentVenter } from "../../start";

type Dag = Awaited<ReturnType<typeof dagInnhold>>;

const box = "border-2 border-(--neon-green) bg-black p-3 sm:p-4 mb-4";
const knapp =
  "flex items-center justify-center min-h-11 min-w-11 px-3 border-2 border-(--neon-green) hover:bg-(--neon-green)/20";

const SKJUL_KEY = "nissekomm-guide-skjul-fasit";

const ren = (s: string) => s.replace(/\*\*/g, "").replace(/`/g, "");

function Seksjon({
  tittel,
  children,
}: {
  tittel: string;
  children: ReactNode;
}) {
  return (
    <section className={box}>
      <h2 className="text-2xl text-(--gold) mb-2">{tittel}</h2>
      {children}
    </section>
  );
}

function DagInnhold() {
  const n = Number(useParams<{ n: string }>().n);
  const gyldig = Number.isInteger(n) && n >= FØRSTE_DAG && n <= 24;
  const visVurdering = useVisVurdering();
  const [dag, setDag] = useState<Dag | null>(null);
  const [feil, setFeil] = useState(false);
  // Answers stay hidden until «Vis fasit» is clicked; the choice is kept per device ("0" = shown).
  // GuideAuth mounts this only on the client, after login.
  const [vis, setVisState] = useState(
    () =>
      typeof window !== "undefined" && localStorage.getItem(SKJUL_KEY) === "0",
  );
  const setVis = (v: boolean) => {
    localStorage.setItem(SKJUL_KEY, v ? "0" : "1");
    setVisState(v);
  };
  const media = useMediaData();
  const dd = String(n).padStart(2, "0");
  // Today's page in advent is the guide's start page: say what waits in Gjennomgang.
  const [venter, setVenter] = useState(0);
  useEffect(() => {
    if (sesongFase() === "advent" && n === effektivDag())
      void hentVenter().then((v) => setVenter(v ?? 0));
  }, [n]);

  useEffect(() => {
    let aktiv = true;
    fetch(`/api/guide/dag/${n}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => aktiv && (setDag(d), setFeil(false)))
      .catch(() => aktiv && setFeil(true));
    return () => {
      aktiv = false;
    };
  }, [n]);

  // Content loads after the page, so the browser misses #kveld, #fasit and the like.
  useEffect(() => {
    if (!dag || !location.hash) return;
    const el = document.getElementById(location.hash.slice(1));
    if (el instanceof HTMLDetailsElement) el.setAttribute("open", "");
    el?.scrollIntoView();
  }, [dag]);

  const q = dag?.oppdrag;
  const t = (s: string | undefined | null) => skjul(ren(s ?? ""), q?.kode, vis);
  const ps: [string, string | undefined][] = q
    ? [
        ["PS", q.julius_ps],
        ["PS med bonus", q.julius_ps_bonus],
        ["PS når krypto mangler", q.julius_ps_krypto_mangler],
      ]
    : [];

  return (
    <DagStatus>
      <div className="min-h-screen bg-(--dark-crt) text-(--neon-green) font-retro p-3 sm:p-4 md:p-8">
        <GuideNavigation />
        <div className="max-w-4xl mx-auto text-lg">
          {venter > 0 && (
            <Link
              href={GJENNOMGANG}
              data-testid="venter-linje"
              className="flex items-center min-h-11 mb-2 text-(--cold-blue) underline"
            >
              {venter} venter i Gjennomgang →
            </Link>
          )}
          {visVurdering && gyldig && (
            <Link
              href={`/nissemor-guide/gjennomgang?dag=${n}`}
              data-testid="vurder-dag"
              className={`${knapp} max-sm:w-fit max-sm:mb-2 sm:float-right`}
            >
              Vurder dag {n} →
            </Link>
          )}
          <nav aria-label="Dager" className="flex items-center gap-2 mb-3">
            <Link
              href={`/nissemor-guide/dag/${Math.max(1, n - 1)}`}
              aria-label="Forrige dag"
              className={knapp}
            >
              ‹
            </Link>
            <ol className="flex gap-1 overflow-x-auto flex-1 py-1">
              {SPILLDAGER.map((d) => (
                <li key={d}>
                  <Link
                    href={`/nissemor-guide/dag/${d}`}
                    aria-current={d === n ? "page" : undefined}
                    className={`${knapp} ${d === n ? "bg-(--gold) text-black border-(--gold)" : ""}`}
                  >
                    {d}
                  </Link>
                </li>
              ))}
            </ol>
            <Link
              href={`/nissemor-guide/dag/${Math.min(24, n + 1)}`}
              aria-label="Neste dag"
              className={knapp}
            >
              ›
            </Link>
          </nav>

          {(feil || !gyldig) && (
            <p className="text-(--christmas-red)">Fant ikke dagen.</p>
          )}
          {!dag && !feil && gyldig && <p>Laster …</p>}

          {dag && (
            <>
              <header className="border-4 border-(--neon-green) bg-black p-4 mb-4">
                <h1 className="text-3xl">
                  Dag {n}: {q?.tittel}
                </h1>
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <button
                    type="button"
                    onClick={() => setVis(!vis)}
                    className={`${knapp} ${vis ? "bg-(--gold) text-black" : ""}`}
                  >
                    {vis ? "Skjul fasit" : "Vis fasit"}
                  </button>
                  <span>
                    Kode:{" "}
                    <strong className="text-(--gold)">
                      {vis ? q?.kode : "•".repeat(q?.kode.length ?? 0)}
                    </strong>
                  </span>
                </div>
              </header>

              <Foreldredel
                n={n}
                d={dag.kveld}
                t={t}
                scene={dag.scene}
                lever={dag.lever}
              />

              <IDagKort n={n} />

              <Sesonglogg n={n} />

              <Rampestrek n={n} d={dag.kveld} t={t} />

              {dag.kveld && (
                <Gaatekart
                  vid={`dag/${dd}/gaatekart`}
                  k={dag.kart}
                  d={dag.kveld}
                  epost={q?.nissemail_tekst ?? ""}
                  vis={vis}
                  kode={q?.kode}
                  t={(s) => skjul(s, q?.kode, vis)}
                />
              )}

              <details className={box}>
                <summary className="text-2xl text-(--gold) cursor-pointer min-h-11">
                  Dagen i storyboardet
                </summary>
                <p className="whitespace-pre-wrap mt-2">
                  {t(dag.sammendrag.replace(/^#+ .*\n/, ""))}
                </p>
              </details>

              <Lukkbar
                id="delsystemer"
                tittel="Delsystemer i dag"
                className={box}
              >
                <dl className="space-y-2">
                  {dag.delsystemer.map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-(--gold)">{k}</dt>
                      <dd>{t(v)}</dd>
                    </div>
                  ))}
                </dl>
                <Vurder id={`dag/${dd}/delsystemer`} />
              </Lukkbar>

              <Lukkbar
                id="varden"
                tittel="Det hjemmeassistenten ser"
                className={box}
              >
                <p className="text-sm mb-2">
                  Det hjemmeassistenten ser kl. 12 denne dagen, når alle
                  tidligere dager er løst. «[skjult]» betyr at Varden ikke får
                  se teksten.
                </p>
                {(
                  [
                    ["Før koden", dag.varden.uloest],
                    ["Etter koden", dag.varden.loest],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k} className="mb-3">
                    <h3 className="text-(--gold)">{k}</h3>
                    <p className="text-sm break-words font-mono">{t(v.dag)}</p>
                    <p className="text-sm">
                      {v.filer} filer, {v.symboler} symboler, {v.bytes} byte
                      {v.avkortet && " (avkortet)"}
                      {v.skjulte.length > 0 &&
                        ` · skjult: ${v.skjulte.join(", ")}`}
                    </p>
                  </div>
                ))}
                <Vurder id={`dag/${dd}/varden`} />
              </Lukkbar>

              <Lukkbar
                id="manus"
                tittel="Manus og media for dagen"
                className={box}
              >
                <Seksjon tittel="Julius' video">
                  <StatusFor ids={juliusFiles(n, media.files).slice(0, 1)} />
                  {dag.julius ? (
                    <>
                      <p className="text-sm text-(--cold-blue) whitespace-pre-wrap mb-3">
                        {t(dag.julius.intro)}
                      </p>
                      <ol className="space-y-3">
                        {dag.julius.segmenter.map((s, i) => (
                          <li
                            key={i}
                            className="border border-(--neon-green)/40 p-2"
                          >
                            <p>
                              <span className="text-(--gold)">{i + 1}.</span> «
                              {t(s.replikk)}»
                            </p>
                            <p className="text-sm mt-1">
                              {s.ord} ord · {s.sek} s
                              {s.laast && " · låst brikke"}
                              {s.varsler.length === 0 ? (
                                <span className="text-(--gold)">
                                  {" "}
                                  · innenfor budsjett
                                </span>
                              ) : (
                                <span className="text-(--christmas-red)">
                                  {" "}
                                  · {s.varsler.join("; ")}
                                </span>
                              )}
                            </p>
                            <p className="text-sm">Handling: {t(s.handling)}</p>
                            <p className="text-sm text-(--cold-blue)">
                              Kulde: {t(s.kulde)}
                            </p>
                          </li>
                        ))}
                      </ol>
                    </>
                  ) : (
                    <p>Ikke noe manus for dagen.</p>
                  )}
                </Seksjon>

                <Seksjon tittel="Rampenissens radio">
                  <StatusFor ids={[dag.medier[1]]} />
                  {dag.radio && (
                    <dl className="space-y-2">
                      {[
                        ["Strek", dag.radio.strek],
                        ["Rekvisitter", q?.materialer_nødvendig.join(" · ")],
                        ["Introlinje", dag.radio.intro_hint],
                        ["Reaksjon", dag.radio.reaksjon_hint],
                        ["Lydregi", dag.radio.lydregi],
                        ["Klipp", dag.radio.klipp],
                      ]
                        .filter(([, v]) => v)
                        .map(([k, v]) => (
                          <div key={k}>
                            <dt className="text-(--gold)">{k}</dt>
                            <dd>{t(v)}</dd>
                          </div>
                        ))}
                    </dl>
                  )}
                </Seksjon>

                {q && (
                  <>
                    <Seksjon tittel="NisseMail">
                      <p className="whitespace-pre-wrap">
                        {t(q.nissemail_tekst)}
                      </p>
                    </Seksjon>
                    <Seksjon tittel="Julius' PS">
                      {ps
                        .filter(([, v]) => v)
                        .map(([k, v]) => (
                          <p key={k} className="mb-2">
                            <span className="text-(--gold)">{k}: </span>
                            {t(v)}
                          </p>
                        ))}
                    </Seksjon>
                    <Seksjon tittel="Varsler">
                      {dag.varsler.length === 0 && <p>Ingen.</p>}
                      {dag.varsler.map((a, i) => (
                        <p key={i}>{t(a.tekst)}</p>
                      ))}
                    </Seksjon>
                    <Seksjon tittel="Spor og brikke">
                      <p className="mb-2">
                        <span className="text-(--gold)">Rampestrek: </span>
                        {t(q.rampenissen_rampestrek)}
                      </p>
                      <p className="mb-2">
                        <span className="text-(--gold)">Fysisk spor: </span>
                        {t(q.fysisk_hint)}
                      </p>
                      <p className="text-sm">
                        Rom: {q.beste_rom} · Oppsett: {q.oppsett_tid}
                      </p>
                    </Seksjon>
                  </>
                )}

                <Seksjon tittel="Låses opp i dag">
                  {dag.opplasinger.length === 0 && <p>Ingenting nytt.</p>}
                  {dag.opplasinger.map((o, i) => (
                    <p key={i} className="mb-1">
                      {t(o.tekst)}
                      {o.varsel && (
                        <span className="block text-sm text-(--cold-blue)">
                          {t(o.varsel)}
                        </span>
                      )}
                    </p>
                  ))}
                </Seksjon>

                {(dag.kapitler.length > 0 || dag.etapper.length > 0) && (
                  <Seksjon tittel="Spill">
                    {dag.kapitler.map((k) => (
                      <div key={k.n} className="mb-3">
                        <h3 className="text-(--gold)">
                          Ugleposten kapittel {k.n}: {k.tittel}
                          {!k.klar && " (skisse)"}
                        </h3>
                        {k.intro.map((l, i) => (
                          <p key={i}>{t(l)}</p>
                        ))}
                      </div>
                    ))}
                    {dag.etapper.map((e) => (
                      <div key={e.id} className="mb-3">
                        <h3 className="text-(--gold)">Sledeflukt: {e.navn}</h3>
                        <p>{t(e.intro)}</p>
                      </div>
                    ))}
                    <StatusFor ids={dag.medier.slice(2)} />
                  </Seksjon>
                )}
              </Lukkbar>
            </>
          )}
        </div>
      </div>
    </DagStatus>
  );
}

export default function DagSide() {
  return (
    <GuideAuth>
      <DagInnhold />
    </GuideAuth>
  );
}
