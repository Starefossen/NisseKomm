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
} from "./channels";
import { ROLIG, forTregt, velgVariant, type Vær } from "./vaer";

interface Props {
  day: number;
  solved: boolean;
  hour: number;
  label: string;
  fx: LiveCamEffects;
  vær?: Vær | null;
  onTid?: (t: number) => void;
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
}: Props) {
  const src = channelSource(1, day, hour, FREQ_HOME, solved);
  const fallback = channelFallback(1, FREQ_HOME, day);
  const rolig = !!src?.endsWith(ROLIG);

  const [aktiv, setAktiv] = useState(ROLIG);
  const [neste, setNeste] = useState<string | null>(null);
  const [klar, setKlar] = useState(false);
  const ønsket = useRef(ROLIG);
  const sist = useRef(0);
  const perf = useRef({ t: 0, d: [] as number[], av: false });

  useEffect(() => {
    if (!rolig) return;
    let død = false;
    velgVariant(vær, finnes).then((n) => {
      if (!død) ønsket.current = n;
    });
    return () => {
      død = true;
    };
  }, [rolig, vær]);

  useEffect(() => {
    if (!klar || !neste) return;
    const id = setTimeout(() => {
      setAktiv(neste);
      setNeste(null);
      setKlar(false);
    }, 1000);
    return () => clearTimeout(id);
  }, [klar, neste]);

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
      if (p.d.length > 90) p.d.shift();
      if (!p.av && forTregt(p.d)) p.av = true;
    }
    return p.av ? null : activeLandsbyEvent(getCurrentDate(), day, solved);
  };
  const klippAt = () => aktivtFolkKlipp(getCurrentDate(), day, solved);
  const påAktiv = (t: number) => {
    onTid?.(t);
    const wrapped = t < sist.current;
    sist.current = t;
    if (wrapped && !neste && ønsket.current !== aktiv) setNeste(ønsket.current);
  };

  const felles = { fallback, label, ...fx, eventAt, klippAt };

  return (
    <div className="relative w-full h-full">
      <div key={aktiv} className="absolute inset-0">
        <LiveCam
          src={mediaUrl(`video/tv/${aktiv}`)}
          {...felles}
          onTid={påAktiv}
        />
      </div>
      {neste && (
        <div
          key={neste}
          className={`absolute inset-0 transition-opacity duration-1000 ${klar ? "opacity-100" : "opacity-0"}`}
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
