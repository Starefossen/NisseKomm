import { Utskrift } from "../Utskrift";

// Short nordlandsk signs for the pranks on day 8–24; the last three are spares.
const SKILT: [string, string][] = [
  ["IKKJE DYTT!", "8"],
  ["IKKJE SKRU PÅ OVNEN! INGEN!", "11"],
  ["LYDBØLGE START HER", "12"],
  ["RYDDESJEF", "16"],
  ["DET VA RUDOLF. IKKJE MÆ.", "18"],
  ["ÅSTED · IKKJE TRÅKK", "19"],
  ["DRA I BEINA! ↓↓", "22"],
  ["UNNSKYLD", "23 (reserve)"],
  ["PRIVAT. Æ SOVE.", "14 (reserve)"],
  ["IKKJE RØR. ÆKSPERIMENT.", "9 (reserve)"],
];

/** Nisse shoe 40 × 16 mm: drop shape with an upturned toe. */
const Sko = ({ speil }: { speil?: boolean }) => (
  <svg
    viewBox="0 0 40 16"
    style={{ width: "40mm", height: "16mm" }}
    className={speil ? "-scale-x-100" : ""}
  >
    <path
      d="M2 9 C2 4 8 3 14 4 L28 6 C32 6 34 4 36 1 C39 3 39 8 36 11 C32 15 20 15 10 14 C5 14 2 12 2 9 Z"
      fill="#ddd"
      stroke="black"
      strokeWidth="0.4"
      strokeDasharray="1 0.6"
    />
  </svg>
);

export default function RampestrekRekvisitter() {
  return (
    <Utskrift
      navn="rampestrek-rekvisitter"
      papir="vanlig"
      deler={[
        {
          str: { b: 97, h: 50 },
          antall: SKILT.length,
          forside: (i) => (
            <div className="relative h-full flex items-center justify-center p-[4mm] text-center font-retro text-[11mm] leading-none">
              {SKILT[i][0]}
              <span className="absolute right-[2mm] bottom-[1mm] text-[3mm]">
                dag {SKILT[i][1]}
              </span>
            </div>
          ),
        },
        {
          str: { b: 48.5, h: 30 },
          antall: 4,
          forside: (i) => (
            <div className="h-full flex flex-col items-center justify-center gap-[1mm] font-retro text-[3mm]">
              <Sko speil={i % 2 === 1} />
              {i % 2 ? "høyre" : "venstre"} · dag 24
            </div>
          ),
        },
      ]}
      instruks={{
        klipp:
          "langs de stiplede linjene, og klipp bort «dag …»-merket nede til høyre før skiltet legges fram (det er bare for dere). Fotsporene klippes ut langs omrisset (lim på en kornpakkebit for en stiv sjablong).",
        hvor: "IKKJE DYTT! dag 8 (flagg på øseskaftet) · IKKJE SKRU PÅ OVNEN! dag 11 (ovnsdøra) · LYDBØLGE START HER dag 12 (der dorullen begynner) · RYDDESJEF dag 16 (på brystet) · DET VA RUDOLF dag 18 (utenpå jakken) · ÅSTED dag 19 (eller skriv det på teipen) · DRA I BEINA! dag 22 (på sokk 3) · fotspor dag 24 (sikt melis gjennom en tesil på gråpapir, skritt 6 cm). Reserve: UNNSKYLD dag 23 (på gaven), PRIVAT. Æ SOVE. dag 14 (på båten), IKKJE RØR. ÆKSPERIMENT. dag 9 (på skuffekanten, ikke på døra).",
      }}
    />
  );
}
