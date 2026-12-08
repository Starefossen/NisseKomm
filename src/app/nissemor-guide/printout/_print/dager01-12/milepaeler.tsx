import type { ReactNode } from "react";
import eventyr from "@/data/eventyr.json";
import { Utskrift } from "../Utskrift";

// The board's milestone circles are 22 mm (operasjonsbrett.tsx); a 26 mm disc
// covers the circle's line so the badge sits in it like a seal.
const D = 26;
const MESSING = "#a8822e";
const NATT = "#0d1b2a";
const IS = "#cfe8f5";

const MILEPAELER = eventyr.eventyr[0].milepaeler;

// Emblems on a 0–24 grid, drawn in ice on the night field.
const EMBLEM: ReactNode[] = [
  // M1 Linjen: the antenna opening the line.
  <g key="1">
    <path d="M12 18V9M9 18h6" />
    <circle cx="12" cy="8" r="1" fill={IS} />
    <path d="M9 5.5a4 4 0 0 0 0 5M15 5.5a4 4 0 0 1 0 5M7 3.5a7 7 0 0 0 0 9M17 3.5a7 7 0 0 1 0 9" />
  </g>,
  // M2 Navnet: the signature the oracle caught, a waveform with a peak.
  <g key="2">
    <path d="M4 12h3l1.5-3 2 7 2-11 2 9 1.5-2H20" />
  </g>,
  // M3 Sukket i isen: cracked ice and one breath rising from it.
  <g key="3">
    <path d="M4 17h16M12 17l-2-3 3-2-1-2M12 17l3-2" />
    <path d="M9 8c1-1 1-2 0-3M13 7c1-1 1-2 0-3" />
  </g>,
  // M4 Vintervokteren: the notebook that told who Kulde was.
  <g key="4">
    <path d="M12 7c-2-1.5-5-1.5-7 0v10c2-1.5 5-1.5 7 0 2-1.5 5-1.5 7 0V7c-2-1.5-5-1.5-7 0zM12 7v10" />
  </g>,
  // M5 Muren og porten: the wall with one open gate.
  <g key="5">
    <path d="M4 18V9h16v9M4 12h5M15 12h5M4 15h5M15 15h5M7 9v3M17 9v3" />
    <path d="M9.5 18v-4a2.5 2.5 0 0 1 5 0v4" />
  </g>,
  // M6 Tøvær: a sun over the cave, one drop melting off.
  <g key="6">
    <circle cx="12" cy="9" r="2.5" />
    <path d="M12 4v1.5M7 9h1.5M15.5 9H17M8.5 5.5l1 1M15.5 5.5l-1 1" />
    <path d="M5 19l4-5 3 3 3-3 4 5" />
    <path d="M12 13.5c-.6 1-.6 1.6 0 2 .6-.4.6-1 0-2z" fill={IS} />
  </g>,
];

function Merke({ i }: { i: number }) {
  const m = MILEPAELER[i];
  const id = `bue-${i}`;
  return (
    <svg
      className="font-retro"
      width={`${D}mm`}
      height={`${D}mm`}
      viewBox="0 0 26 26"
      style={{ display: "block", margin: "3mm auto" }}
    >
      <circle cx="13" cy="13" r="12.8" fill={MESSING} />
      <circle
        cx="13"
        cy="13"
        r="12.2"
        fill="none"
        stroke={NATT}
        strokeWidth=".2"
      />
      <circle cx="13" cy="13" r="8.6" fill={NATT} />
      <defs>
        <path id={id} d="M3.6 13a9.4 9.4 0 0 1 18.8 0" />
      </defs>
      <text fontSize="2.6" fill={NATT} textAnchor="middle" letterSpacing=".1">
        <textPath href={`#${id}`} startOffset="50%">
          {m.navn.toUpperCase()}
        </textPath>
      </text>
      <text
        x="13"
        y="24.4"
        fontSize="2.4"
        fill={NATT}
        textAnchor="middle"
      >{`M${i + 1} · ${m.dag}. DES`}</text>
      <g
        transform="translate(5.6 5.6) scale(.6167)"
        fill="none"
        stroke={IS}
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {EMBLEM[i]}
      </g>
    </svg>
  );
}

export default function Milepaeler() {
  return (
    <Utskrift
      navn="milepaeler"
      papir="tykt"
      deler={[
        {
          str: { b: 32, h: 32 },
          antall: 12,
          forside: (i) => <Merke i={i % MILEPAELER.length} />,
        },
      ]}
      instruks={{
        klipp: "langs messingkanten. Rad to er reserve i tilfelle saksa sklir.",
        hvor: "Utklippet dekker sirkelen med samme dato på operasjonsbrettet. Fest med limstift eller teiprull bak når milepælen er nådd (2, 7, 12, 15, 21, 24); M1 og M2 erstatter gullklistremerkene.",
      }}
    />
  );
}
