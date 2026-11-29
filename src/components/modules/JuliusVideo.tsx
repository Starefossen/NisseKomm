"use client";

import { mediaUrl } from "@/lib/media";
import { useRef, useState } from "react";
import { GameEngine } from "@/lib/game-engine";
import {
  FØRSTE_DAG,
  getAdventDay,
  getCurrentDay,
  getCurrentMonth,
} from "@/lib/date-utils";
import transcripts from "@/data/julius_videoer.json";
import { fyllDyp, vedNavn } from "@/lib/navn";
vedNavn(() => fyllDyp(transcripts));
import { Day1Tail } from "../ui/Day1Opener";
import { mailPuffTekst } from "@/lib/opplasinger";

interface JuliusVideoProps {
  day: number;
  /** Called once the video has been played to the end */
  onWatched?: () => void;
  /** Past days in Dagbok pass "none" so a long list doesn't fetch every file */
  preload?: "none" | "metadata";
  /** Dagbok starts today's unwatched video; iPad Safari ignores it without a tap, controls stay */
  autoPlay?: boolean;
  /** Snøfall TV K3 shows the video only; transcript and PS live in Dagbok */
  videoOnly?: boolean;
  /** Opens NisseMail on today's mail; shows the nudge after the video */
  onOpenMail?: () => void;
}

export function JuliusVideo({
  day,
  onWatched,
  preload = "metadata",
  autoPlay = false,
  videoOnly = false,
  onOpenMail,
}: JuliusVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [watched, setWatched] = useState(() =>
    GameEngine.isJuliusVideoWatched(day),
  );
  const [missing, setMissing] = useState(false);
  const [tail, setTail] = useState(false);

  if (day > getAdventDay()) {
    return (
      <div className="p-4 border-2 border-(--gray) text-(--gray) text-center">
        Ikke sendt ennå.
      </div>
    );
  }

  // January rewatching: no day is "new" then.
  const isToday = getCurrentMonth() === 12 && day === getCurrentDay();
  const transcript = videoOnly
    ? undefined
    : transcripts.find((t) => t.dag === day)?.transkripsjon;
  const ps =
    !videoOnly && GameEngine.isQuestCompleted(day)
      ? GameEngine.getJuliusPs(day)
      : undefined;
  const src = mediaUrl(`video/julius/dag-${String(day).padStart(2, "0")}.mp4`);

  const markWatched = () => {
    if (!watched) {
      GameEngine.markJuliusVideoWatched(day);
      setWatched(true);
      onWatched?.();
    }
  };

  const replay = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    video.play().catch(() => {});
  };

  return (
    <div className="space-y-3">
      {isToday && !watched && (
        <div className="flex items-center gap-2 text-(--christmas-red) font-bold text-lg">
          <span
            className="w-3 h-3 rounded-full bg-(--christmas-red) animate-pulse"
            aria-hidden
          />
          NY MELDING FRA JULIUS
        </div>
      )}

      {missing ? (
        <div className="aspect-video w-full border-4 border-(--gold)/60 bg-black flex items-center justify-center text-(--gold) text-xl animate-pulse">
          FORBINDELSEN ER SVAK …
        </div>
      ) : (
        <div className="relative scanline-overlay vignette">
          <video
            ref={videoRef}
            key={src}
            src={src}
            // Kulde's effects (day 10's grey, freezes, frost) are baked into the file by julius-dag.py,
            // so Snøfall TV K3 shows the same; no CSS filter here
            // The clips open on black; a still from 3 s in sits next to each mp4
            poster={src.replace(/\.mp4$/, ".jpg")}
            controls
            aria-label={`Julius' video for ${day}. desember`}
            playsInline
            preload={preload}
            autoPlay={autoPlay && isToday && !watched}
            className="aspect-video w-full border-2 border-(--brass) bg-black"
            onEnded={() => {
              markWatched();
              if (day === FØRSTE_DAG && !GameEngine.isIntroSeen("tail"))
                setTail(true);
            }}
            onError={() => {
              // A failed load is not a viewing: the transcript stands in, the red dot stays
              setMissing(true);
            }}
          />
          {tail && <Day1Tail onDone={() => setTail(false)} />}
        </div>
      )}

      {isToday &&
        watched &&
        !tail &&
        onOpenMail &&
        !GameEngine.isEmailViewed(day) && (
          <div
            role="status"
            className="border-2 border-(--gold) bg-(--gold)/15 p-3 space-y-2"
          >
            <div className="text-(--gold) font-bold text-xl tracking-wider">
              Rampenissen har sendt dere en melding
            </div>
            <p className="text-(--gold)/90">{mailPuffTekst(day)}</p>
            <button
              onClick={onOpenMail}
              className="min-h-12 px-4 bg-(--gold) text-black font-bold motion-safe:animate-pulse"
            >
              Åpne NisseMail
            </button>
          </div>
        )}

      {watched && !missing && (
        <button
          onClick={replay}
          className="min-h-11 px-4 border-2 border-(--neon-green) text-(--neon-green) hover:bg-(--neon-green)/20"
        >
          SE IGJEN
        </button>
      )}

      {(watched || missing) && transcript && (
        <p className="text-(--neon-green)/90 leading-relaxed">«{transcript}»</p>
      )}

      {ps && (
        <div className="border-2 border-(--gold)/60 p-3">
          <div className="text-(--gold) font-bold">PS fra Julius</div>
          <p className="text-(--gold)/90">{ps}</p>
        </div>
      )}
    </div>
  );
}
