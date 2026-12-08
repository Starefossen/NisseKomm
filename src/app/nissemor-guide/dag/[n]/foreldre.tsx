"use client";

import { LysbordBilde } from "../../lysbord";
import { LoggLenke } from "./logg";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { GameEngine } from "@/lib/game-engine";
import type { kveldDag, Leveres, scene } from "@/lib/guide-sesong";
import { Lukkbar, Vurder } from "../../vurdering";
import { utskriftHref, utskriftTittel } from "../../printout/filer";
import {
  Avkrysning,
  medUtskrifter,
  useAvkrysning,
  useSynk,
} from "../../_kveld/felles";
import { medVarer, useHandlet } from "../../_kveld/handel";

const box =
  "border-2 border-(--neon-green) bg-black p-3 sm:p-4 mb-4 scroll-mt-4";
const knapp =
  "inline-flex items-center min-h-11 px-3 border-2 border-(--neon-green) hover:bg-(--neon-green)/20";
const lenke = "underline inline-block py-3";

function Seksjon({
  id,
  tittel,
  farge = "border-(--neon-green)",
  children,
}: {
  id: string;
  tittel: string;
  farge?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={`${box} ${farge} space-y-2`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <h2 className="text-2xl text-(--gold)">{tittel}</h2>
        {(id === "kveld" || id === "rampestrek") && <LoggLenke seksjon={id} />}
      </div>
      {children}
    </section>
  );
}

// What each print of the first day is for: gaater «Dag 2: byggeplan» and the prints' own `instruks`.
const SCENE_UTSKRIFTER: [string, string][] = [
  [
    "dag02-frakt",
    "Etiketter til klementineskene: 4 fraktetiketter, 4 SKJØRT-merker og 8 stempler. Limes med limstift på de fulle og de tomme eskene. Nummerer for hånd: «SENDING 1 AV 4» osv. «TRYKKSKADET» skjevt over revnen på den revnede esken, de andre stemplene skjevt der det passer.",
  ],
  [
    "dag02-ferdskriver",
    "Tre merker til den svarte skoesken: toppmerket på lokket, langsidemerket på esken, kortsidemerket i enden. Én «FORSEGLET – IQ»-strimmel limes på maskeringsteipen over lokkekanten i kveld; den andre er reserve.",
  ],
  [
    "dag02-flylogg",
    "To strimler. Lim enden av del 1 over limfeltet på del 2, rull strimmelen fra slutten og hold den med en binders. Ligger i ferdskriveren, etter IQs konvolutt.",
  ],
  [
    "dag02-linjekort",
    "Tykt papir. Barnas passord og adressen er trykt på kortet; skriv passordet med tusj hvis linja er tom. Kortet ligger i C6-konvolutten med påskriften, øverst i ferdskriveren. Lappen «LINJE 90,0» teipes under TV-foten, «RESERVE – IQ» på klementinen i ferdskriveren.",
  ],
  [
    "dag02-tradkort",
    "Åtte kort, tykt og tosidig. Seks trådkort (prikker bak, 1–6) klypes på det røde garnet i rekkefølge fra TV-enden. De to løse kortene har ingen prikker og ligger i elva mellom klementinene, uten klype.",
  ],
  [
    "runetavle",
    "Tykt papir, klippes til A5. I ferdskriveren sammen med operasjonsbrettet. Etter koden limes den i feltet «RUNETAVLE HER» på brettet.",
  ],
  [
    "operasjonsbrett",
    "A3 limt av to ark, brettet i fire så det får plass i ferdskriveren, sammen med et ark med seks runde gullklistremerker. Etter koden henges det opp ved skjermen, og første sirkel får sitt klistremerke.",
  ],
];

/** The first day's scene: what the prints are for, the props and tonight's steps. */
function Scene({
  s,
  vis,
}: {
  s: ReturnType<typeof scene>;
  vis: (p: string) => ReactNode;
}) {
  const h3 = "text-xl text-(--gold) pt-2";
  return (
    <Lukkbar
      id="scene"
      tittel="Slik bygger du scenen"
      className="border border-(--neon-green)/60 p-2 space-y-2"
    >
      <h3 className={h3}>Utskriftene og hva de er til</h3>
      <ul className="space-y-2">
        {SCENE_UTSKRIFTER.map(([fil, tekst]) => (
          <li key={fil}>
            <Link
              href={utskriftHref(fil)}
              className="underline text-(--gold) inline-flex items-center min-h-11"
            >
              {utskriftTittel(fil).replace(/ \(dag \d+\)$/, "")}
            </Link>
            <br />
            {tekst}
          </li>
        ))}
      </ul>
      <h3 className={h3}>Skredet</h3>
      {s.skred.map((p) => (
        <p key={p}>{vis(p)}</p>
      ))}
      <h3 className={h3}>Rekvisitter</h3>
      {s.rekvisitter.map((r) => (
        <p key={r.navn}>
          <b className="text-(--gold)">{r.navn}.</b> {vis(r.tekst)}
        </p>
      ))}
      <p>{vis(s.trygghet)}</p>
      <h3 className={h3}>{s.kveld.tittel}</h3>
      <ol className="space-y-2">
        {s.kveld.steg.map((x, i) => (
          <li key={x.tekst} className="flex gap-2">
            <span className="text-(--gold) shrink-0 w-6">{i + 1}</span>
            <span className="grow">{vis(x.tekst)}</span>
            <span className="opacity-70 shrink-0">{x.min} min</span>
          </li>
        ))}
      </ol>
    </Lukkbar>
  );
}

const klokka = (iso: string) =>
  new Date(iso).toLocaleString("nb-NO", {
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

/**
 * Morning status, answer, tonight's preparation and bonus for one day.
 * `t` hides the code until «Vis fasit» is on.
 */
const NÅR = {
  kveld: "I kveld, før barna står opp",
  løst: "Etter at koden er løst",
  vist: "Når barna viser det",
} as const;

function Lever({ n, lever }: { n: number; lever: Leveres[] }) {
  return (
    <>
      <h3 id="lever" className="text-xl text-(--gold)">
        Lever til dag {n}
      </h3>
      {(Object.keys(NÅR) as (keyof typeof NÅR)[]).map((k) => {
        const l = lever.filter((x) => x.når === k);
        return (
          l.length > 0 && (
            <div key={k}>
              <p className="text-(--cold-blue)">{NÅR[k]}:</p>
              <ul className="ml-6 list-disc">
                {l.map((x) => (
                  <li key={x.ting}>
                    {x.utskrift ? (
                      <a href={utskriftHref(x.utskrift)} className={lenke}>
                        {x.ting}
                      </a>
                    ) : (
                      x.ting
                    )}
                    {x.ting.startsWith("Symbolkort") && (
                      <>
                        {" "}
                        <Link href="/nissemor-guide/symboler" className={lenke}>
                          Skriv ut symbolkort
                        </Link>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )
        );
      })}
    </>
  );
}

export function Foreldredel({
  n,
  d,
  t,
  bareKveld,
  scene: sc,
  lever,
}: {
  n: number;
  d: ReturnType<typeof kveldDag>;
  /** The first day only: how the scene is built. */
  scene?: ReturnType<typeof scene> | null;
  t: (s: string) => string;
  /** Gjennomgang: tonight's checklist only. The answer is in the Gåtekart. */
  bareKveld?: boolean;
  /** Physical things to put out, from data (guide-sesong `leverIKveld`). */
  lever?: Leveres[];
}) {
  useSynk();
  const q = GameEngine.getAllQuests().find((x) => x.dag === n);
  const { krysset, veksle } = useAvkrysning(`kveld-${n}`);
  const handlet = useHandlet();
  const [, setTikk] = useState(0);
  if (!d || !q) return null;
  const merk = medVarer(d.varer, handlet);
  const f = t;
  const dd = String(n).padStart(2, "0");

  const lost = GameEngine.isQuestCompleted(n);
  const nar = GameEngine.getSubmittedCodes().find((c) => c.day === n)?.dato;
  const feil = GameEngine.getFailedAttempts(n);
  const symbol = q.symbol_clue;
  const funnet =
    symbol &&
    GameEngine.getCollectedSymbols().some(
      (s) => s.symbolId === symbol.symbolId,
    );
  const bonus = q.bonusoppdrag;
  const bonusOk = GameEngine.isBonusOppdragCompleted(q);

  return (
    <>
      <Seksjon id="kveld" tittel={`I kveld: klar til dag ${n}`}>
        <p>Avkrysningen deles med den andre forelderen.</p>
        <Avkrysning
          punkter={d.sjekkliste}
          krysset={krysset}
          veksle={veksle}
          vis={medUtskrifter((s) => merk(f(s)))}
        />
        {sc && <Scene s={sc} vis={medUtskrifter((x) => merk(f(x)))} />}
        <h3 className="text-xl text-(--gold)">Trenger ({d.oppsett})</h3>
        <p>
          <b>Materialer:</b> {merk(f(d.materialer))}
        </p>
        <p>
          <b>Utskrifter:</b> {f(d.utskrifterTekst)}
        </p>
        {!!lever?.length && <Lever n={n} lever={lever} />}
        <Vurder id={`dag/${dd}/kveld`} />
      </Seksjon>

      {!bareKveld && (
        <Seksjon
          id="status"
          tittel="Status"
          farge={lost ? "border-(--gold)" : "border-(--cold-blue)"}
        >
          <p className="text-2xl">
            {lost ? (
              <span className="text-(--gold)">
                ✓ Løst{nar && ` ${klokka(nar)}`}
              </span>
            ) : (
              <span>Ikke løst ennå</span>
            )}
          </p>
          <p>
            Feil forsøk: {feil}
            {feil >= 3 && " (terminalen viser nå tipset fra Julius)"}
          </p>
          {symbol && (
            <p>
              Symbolkort ({symbol.description}):{" "}
              {funnet ? "funnet ✓" : "ikke skannet ennå"}
            </p>
          )}
          {bonus && (
            <p>
              Bonus ({bonus.tittel}): {bonusOk ? "godkjent ✓" : "ikke godkjent"}{" "}
              <a href="#bonus" className={lenke}>
                til bonus
              </a>
            </p>
          )}
        </Seksjon>
      )}
      {bonus && !bareKveld && (
        <Seksjon id="bonus" tittel={`Bonus: ${bonus.tittel}`}>
          <p>{bonus.fysisk_oppgave}</p>
          <p>
            Godkjenn når dere har sett det barna har laget. Bonusen gir ingen
            merke, bare −20 % frost og en ekstra setning i Julius&apos; PS.
          </p>
          {!lost && <p>Barna må løse dagens kode før bonusen teller.</p>}
          {bonusOk ? (
            <>
              <p className="text-(--gold)">✓ {bonus.belønning_tekst}</p>
              <button
                type="button"
                className={knapp}
                onClick={() => {
                  GameEngine.revokeBonusOppdrag(n);
                  setTikk((x) => x + 1);
                }}
              >
                Angre godkjenning
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={!lost}
              className={`${knapp} disabled:opacity-60`}
              onClick={() => {
                GameEngine.completeBonusOppdrag(n);
                setTikk((x) => x + 1);
              }}
            >
              Godkjenn bonusen
            </button>
          )}
        </Seksjon>
      )}
    </>
  );
}

/** Tonight's prank, first on the page. */
export function Rampestrek({
  n,
  d,
  t,
  gjennomgang,
}: {
  n: number;
  d: ReturnType<typeof kveldDag>;
  t: (s: string) => string;
  /** Review view: title, scene and checklist, and no sketch here when the comparison shows it. */
  gjennomgang?: { medVersjoner: boolean };
}) {
  const handlet = useHandlet();
  if (!d) return null;
  return (
    <Seksjon
      id="rampestrek"
      tittel={`Rampestrek (${d.strek.minutter} min, ${d.strek.type})`}
    >
      {/* Sketch floats right of the text on desktop; on a phone it sits small under it */}
      <div className="flex flex-col gap-4 md:flow-root">
        {!gjennomgang?.medVersjoner && (
          <Skisse key={n} n={n} mangler={!!gjennomgang} />
        )}
        <div className="space-y-2">
          {gjennomgang && (
            <>
              <p className="text-(--gold)">{d.strek.tittel}</p>
              <p>
                <b>Tegnbar:</b> {d.strek.tegnbar}
              </p>
              <p>
                <b>Sjekkliste:</b> {d.strek.sjekk}
              </p>
            </>
          )}
          <p>{t(d.strek.tekst)}</p>
          <p>
            <b>Materialer:</b> {medVarer(d.varer, handlet)(d.strek.materialer)}
          </p>
          <p>
            {d.strek.brikke.startsWith("ja") ? (
              <>
                <b>Gåten ligger i rampestreken:</b>{" "}
                {d.strek.brikke.match(/\((.+)\)/)?.[1]}
              </>
            ) : (
              <b>Gåten ligger et annet sted: se Gåtekart</b>
            )}
          </p>
          <p>
            <Link
              href="/nissemor-guide/printout/rampestreker"
              className="underline min-h-11 inline-flex items-center"
            >
              Alle skissene på ett ark (til deling)
            </Link>
          </p>
        </div>
      </div>
      <Vurder id={`dag/${String(n).padStart(2, "0")}/rampestrek`} />
    </Seksjon>
  );
}

/** strek/dagNN.png from MEDIA_DIR (assets/medier.json); nothing while it doesn't exist. */
function Skisse({ n, mangler }: { n: number; mangler?: boolean }) {
  const [finnes, setFinnes] = useState(true);
  const dd = String(n).padStart(2, "0");
  const src = `/media/strek/dag${dd}.png`;
  if (!finnes)
    return mangler ? (
      <div className="order-last md:float-right md:ml-4 md:w-72 border-2 border-(--christmas-red) p-2 text-base">
        <p className="text-(--christmas-red)">Skisse mangler</p>
        <p className="break-all">strek/dag{dd}</p>
        <code className="break-all text-(--cold-blue)">
          python3 assets/bin/generer.py kjør --bare strek/dag{dd} --force
        </code>
      </div>
    ) : null;
  return (
    <div className="order-last w-40 md:float-right md:mb-2 md:ml-4 md:w-60">
      <LysbordBilde
        gruppe="skisser"
        src={src}
        alt="Skisse av rampestreken"
        className="aspect-square w-full border border-(--neon-green) bg-white"
        onError={() => setFinnes(false)}
      />
    </div>
  );
}
