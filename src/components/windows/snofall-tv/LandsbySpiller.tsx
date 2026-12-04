"use client";

import { useEffect, useRef, useState } from "react";
import { getCurrentDate } from "@/lib/date-utils";
import { mediaUrl } from "@/lib/media";
import { LiveCam, type LiveCamEffects } from "./LiveCam";
import {
  FREQ_HOME,
  activeLandsbyEvent,
  aktivtFolkKlipp,
  channelFallback,
  channelSource,
  FOLK_KLIPP,
  folkFil,
  loopVær,
} from "./channels";
import { ROLIG, forTregt, velgVariant, type Vær } from "./vaer";

interface Props {
  day: number;
  solved: boolean;
  hour: number;
  label: string;
  fx: LiveCamEffects;
  vær?: Vær | null;
  onTid?: (t: number, klipp: boolean) => void;
  /** Old WebKit (kiosk): a plain <video>, no clips, overlays or effects. */
  enkel?: boolean;
}

const finnes = async (navn: string) =>
  (await fetch(mediaUrl(`video/tv/${navn}`), { method: "HEAD" })).ok;

/**
 * Snøfall TV K1 and the living-room screen (/tv/landsby): the day's village
 * loop with folk clips and canvas overlays on the calm loop. A weather
 * variant of the calm loop swaps in at a loop wrap with a 1 s crossfade.
 */
export function LandsbySpiller({
  day,
  solved,
  hour,
  label,
  fx,
  vær,
  onTid,
  enkel,
}: Props) {
  const src = channelSource(1, day, hour, FREQ_HOME, solved);
  const fallback = channelFallback(1, FREQ_HOME, day);
  const rolig = !!src?.endsWith(ROLIG);

  const [aktiv, setAktiv] = useState(ROLIG);
  const [neste, setNeste] = useState<string | null>(null);
  const [klar, setKlar] = useState(false);
  const ønsket = useRef(ROLIG);
  const [variant, setVariant] = useState<string | null>(null);
  const [feil, setFeil] = useState(false);
  const sist = useRef(0);
  const perf = useRef({ t: 0, d: [] as number[], treg: 0, av: false });

  useEffect(() => {
    if (!rolig) return;
    let død = false;
    velgVariant(vær, finnes).then((n) => {
      if (død) return;
      ønsket.current = n;
      setVariant(n);
    });
    return () => {
      død = true;
    };
  }, [rolig, vær]);

  // Clip files for the loop on screen; the weather and Rampenissen ones may be missing.
  const [filer, setFiler] = useState<Set<string> | null>(null);
  const aktivVær = loopVær(aktiv);
  useEffect(() => {
    if (!rolig) return;
    let død = false;
    const navn = FOLK_KLIPP.map((k) => folkFil(k.id, aktivVær));
    Promise.all(navn.map((n) => finnes(n).catch(() => false))).then((ok) => {
      if (!død) setFiler(new Set(navn.filter((_, i) => ok[i])));
    });
    return () => {
      død = true;
    };
  }, [rolig, aktivVær]);

  useEffect(() => {
    if (!klar || !neste) return;
    const id = setTimeout(() => {
      setAktiv(neste);
      setNeste(null);
      setKlar(false);
    }, 1000);
    return () => clearTimeout(id);
  }, [klar, neste]);

  if (enkel) {
    const fyll = { width: "100%", height: "100%", objectFit: "cover" } as const;
    // Wait for the weather pick so the loop does not start twice.
    const kilde = rolig ? variant && mediaUrl(`video/tv/${variant}`) : src;
    if (feil || !src)
      return fallback ? <img src={fallback} alt="" style={fyll} /> : null;
    if (!kilde) return null;
    return (
      <video
        key={kilde}
        src={kilde}
        muted
        playsInline
        autoPlay
        loop
        style={{ ...fyll, display: "block" }}
        onError={() => setFeil(true)}
        onTimeUpdate={(e) => onTid?.(e.currentTarget.currentTime, false)}
      />
    );
  }

  if (!rolig) {
    return (
      <LiveCam
        src={src}
        fallback={fallback}
        label={label}
        {...fx}
        onTid={onTid}
      />
    );
  }

  const eventAt = () => {
    // Slow device: drop the overlays for good (median frame > 40 ms).
    const p = perf.current;
    const nå = performance.now();
    const d = nå - p.t;
    p.t = nå;
    if (d < 500) {
      p.d.push(d);
      // Keep about 6 s of frames.
      while (p.d.reduce((a, b) => a + b, 0) > 6000) p.d.shift();
      // Only a slowness that lasts 10 s turns them off.
      if (!forTregt(p.d)) p.treg = 0;
      else if (!p.treg) p.treg = nå;
      else if (nå - p.treg > 10_000) p.av = true;
    }
    return p.av ? null : activeLandsbyEvent(getCurrentDate(), day, solved);
  };
  const klippAt = () =>
    filer
      ? aktivtFolkKlipp(getCurrentDate(), day, solved, {
          vær: aktivVær,
          finnes: (f) => filer.has(f),
        })
      : null;
  const påAktiv = (t: number, klipp: boolean) => {
    onTid?.(t, klipp);
    // A folk clip starting is no rolig wrap: swap only between rolig loops.
    if (klipp) return;
    const wrapped = t < sist.current;
    sist.current = t;
    // A clip cuts in at this same wrap: wait for the next one.
    if (!wrapped || neste || ønsket.current === aktiv || klippAt()) return;
    setNeste(ønsket.current);
  };

  const felles = { fallback, label, ...fx };

  return (
    // Inline layout too: the living-room iPad (iOS 15.0) ignores Tailwind v4's @layer rules.
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <div
        key={aktiv}
        style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
      >
        <LiveCam
          src={mediaUrl(`video/tv/${aktiv}`)}
          {...felles}
          eventAt={eventAt}
          klippAt={klippAt}
          onTid={påAktiv}
        />
      </div>
      {neste && (
        <div
          key={neste}
          style={{
            ...{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
            transition: "opacity 1s",
            opacity: klar ? 1 : 0,
          }}
        >
          <LiveCam
            src={mediaUrl(`video/tv/${neste}`)}
            {...felles}
            onTid={(t) => {
              if (t > 0 && !klar) setKlar(true);
            }}
          />
        </div>
      )}
    </div>
  );
}
