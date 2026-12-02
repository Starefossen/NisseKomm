"use client";

import { useEffect, useState } from "react";
import { RetroWindow } from "../ui/RetroWindow";
import { JuliusVideo } from "../modules/JuliusVideo";
import { SoundManager } from "@/lib/sounds";
import { GameEngine } from "@/lib/game-engine";
import { FØRSTE_DAG, getCurrentDay, getCurrentDate } from "@/lib/date-utils";
import { LiveCam } from "./snofall-tv/LiveCam";
import { MiniGames, gamesFor } from "./snofall-tv/MiniGames";
import {
  CHANNELS,
  FREQ_HOME,
  FREQ_KULDE,
  FREQ_MAX,
  FREQ_MIN,
  activeLandsbyEvent,
  aktivtFolkKlipp,
  channelEffects,
  channelFallback,
  channelSource,
  interceptFor,
  type ChannelId,
} from "./snofall-tv/channels";
import { runeLineFor } from "./snofall-tv/runer";
import { RuneText } from "../ui/Frostrune";
import { mediaUrl } from "@/lib/media";
import { TIDBITS, visible } from "@/lib/tidbits";
import { PressureGauge } from "./snofall-tv/PressureGauge";

interface SnøfallTVProps {
  onClose: () => void;
  currentDay?: number;
}

const TICK_MS = 250;
// Day 1 tune-in: 10 ticks sweeping 85,0 → 90,0, then one channel per 5 ticks.
const SWEEP_TICKS = 10;
const TICKS_PER_CHANNEL = 5;
const TUNE_DONE = SWEEP_TICKS + TICKS_PER_CHANNEL * CHANNELS.length;
// Day 21 after the code: one channel thaws every 6 ticks.
const THAW_TICKS = 6;

// Restarts from 0 whenever `active` turns on, so a solve while open starts the thaw.
function useTicker(active: boolean, until: number): number {
  const [tick, setTick] = useState(until);
  const [wasActive, setWasActive] = useState(false);
  if (active !== wasActive) {
    setWasActive(active);
    if (active) setTick(0);
  }
  useEffect(() => {
    if (tick >= until) return;
    const id = setTimeout(() => setTick((t) => t + 1), TICK_MS);
    return () => clearTimeout(id);
  }, [tick, until]);
  return tick;
}

export function SnøfallTV({ onClose, currentDay }: SnøfallTVProps) {
  const day = Math.max(1, Math.min(24, currentDay ?? getCurrentDay()));
  // Read on every render: the parent re-renders after a code, and the clock
  // tick catches the 20:00 fail-safe and the parent's «Frost av».
  const [, setNow] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setNow((n) => n + 1), 30_000);
    return () => clearInterval(id);
  }, []);
  const solved = GameEngine.isQuestCompleted(day);
  const frost = GameEngine.getFrostLevel(day) ?? 0;
  const mode = GameEngine.getFrostMode().level;
  const hour = getCurrentDate().getHours();

  const tuneTick = useTicker(day === FØRSTE_DAG && !solved, TUNE_DONE);
  const tuning = tuneTick < TUNE_DONE;
  const tunedChannels = tuning
    ? Math.max(0, Math.floor((tuneTick - SWEEP_TICKS) / TICKS_PER_CHANNEL))
    : CHANNELS.length;
  const thawTick = useTicker(day === 21 && solved, THAW_TICKS * 4);
  const thawed = Math.floor(thawTick / THAW_TICKS);

  const [channel, setChannel] = useState<ChannelId>(day === FØRSTE_DAG ? 1 : 3);
  const [freq, setFreq] = useState(FREQ_HOME);
  const [playing, setPlaying] = useState(false);

  const sweepFreq = FREQ_KULDE + Math.min(tuneTick, SWEEP_TICKS) * 0.5;
  const sweeping = tuning && tuneTick < SWEEP_TICKS;
  const shownChannel: ChannelId = sweeping ? 4 : channel;
  const shownFreq = sweeping ? sweepFreq : freq;

  const fx = channelEffects(shownChannel, shownFreq, {
    day,
    solved,
    frost,
    mode,
    thawed,
  });
  const intercept =
    shownChannel === 4 && shownFreq === FREQ_KULDE && day >= 3
      ? interceptFor(day)
      : undefined;

  // Odd frequencies on K4 (tidbits.json tv): a still or static plus a line
  const odd =
    shownChannel === 4 && !sweeping
      ? visible(TIDBITS.tv, day).find((t) => t.frekvens === shownFreq)
      : undefined;
  useEffect(() => {
    if (!odd?.lyd) return;
    const a = new Audio(mediaUrl(odd.lyd));
    a.play().catch(() => {});
    return () => a.pause();
  }, [odd?.lyd]);

  const select = (id: ChannelId) => {
    if (id === channel || id > tunedChannels) return;
    SoundManager.playSound("click");
    setPlaying(false);
    setChannel(id);
  };

  const name = CHANNELS.find((c) => c.id === shownChannel)!.name;
  const label = sweeping
    ? `SØKER ${shownFreq.toFixed(1).replace(".", ",")} MHz`
    : `K${shownChannel} ${name}`;

  return (
    <RetroWindow title="SNØFALL TV" onClose={onClose}>
      <div className="p-3 lg:p-5 h-full overflow-y-auto space-y-3 select-none">
        {/* K3 is the bare player; a transcript inside the 16:9 screen scrolled out of sight */}
        {shownChannel === 3 ? (
          <div className="mx-auto landscape:max-w-[calc((100dvh-6.75rem)*16/9)]">
            <JuliusVideo day={day} videoOnly />
          </div>
        ) : (
          // A phone on its side: cap the width so the whole picture fits the window.
          // The HUD toys need room on a narrow phone, so the screen grows while they are open.
          <div
            className={`relative mx-auto w-full landscape:max-w-[calc((100dvh-6.75rem)*16/9)] aspect-video border-4 border-(--neon-green) bg-black overflow-hidden ${playing ? "min-h-80" : ""}`}
          >
            <LiveCam
              key={`${shownChannel}`}
              src={
                // First day: a channel shows snow until its carrier comes in.
                shownChannel > tunedChannels && !sweeping
                  ? null
                  : odd
                    ? odd.bilde
                      ? mediaUrl(odd.bilde)
                      : null
                    : channelSource(shownChannel, day, hour, shownFreq, solved)
              }
              fallback={channelFallback(shownChannel, shownFreq, day)}
              label={label}
              {...fx}
              eventAt={
                // Overlays are placed on the calm loop's framing only.
                shownChannel === 1 &&
                channelSource(1, day, hour, FREQ_HOME, solved)?.endsWith(
                  "landsby-rolig.mp4",
                )
                  ? () => activeLandsbyEvent(getCurrentDate(), day, solved)
                  : undefined
              }
              klippAt={
                shownChannel === 1 &&
                channelSource(1, day, hour, FREQ_HOME, solved)?.endsWith(
                  "landsby-rolig.mp4",
                )
                  ? () => aktivtFolkKlipp(getCurrentDate(), day, solved)
                  : undefined
              }
            />
            {shownChannel === 2 && day === 20 && <PressureGauge />}
            {day >= 7 && day < 24 && (
              <div className="absolute top-2 left-1/2 -translate-x-1/2 px-2 bg-black/70 border border-(--cold-blue) text-(--cold-blue) text-base pointer-events-none">
                FROST {frost} %
              </div>
            )}
            {odd && (
              <div
                aria-live="polite"
                className="absolute bottom-2 inset-x-2 px-2 bg-black/70 border border-(--neon-green) text-(--neon-green) text-base text-center pointer-events-none"
              >
                {odd.tekst}
              </div>
            )}
            {playing && (
              <MiniGames
                day={day}
                initialGame={channel === 2 ? "sentrifuge" : undefined}
                onClose={() => setPlaying(false)}
              />
            )}
          </div>
        )}

        {intercept && (
          <div className="border-2 border-(--cold-blue) bg-black/80 p-2 text-(--cold-blue)">
            <div className="text-base opacity-70">
              85,0 MHz // {day <= 14 ? "UNDER NORDTOPPEN" : "KRYSTALLGROTTEN"}
            </div>
            <div className="text-lg">«{intercept}»</div>
            {runeLineFor(day) && (
              <RuneText
                text={runeLineFor(day)!}
                learned={GameEngine.getLearnedRunes()}
                className="mt-1"
              />
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {CHANNELS.map((c) => {
            const locked = c.id > tunedChannels;
            return (
              <button
                key={c.id}
                onClick={() => select(c.id)}
                disabled={locked}
                className={`min-h-11 px-3 border-2 text-lg cursor-pointer disabled:cursor-not-allowed ${
                  locked
                    ? "border-(--gray) text-(--gray) animate-pulse"
                    : channel === c.id && !sweeping
                      ? "border-(--gold) bg-(--gold) text-black"
                      : "border-(--neon-green) text-(--neon-green) hover:bg-(--neon-green)/20"
                }`}
              >
                K{c.id} {locked ? "· · ·" : c.name}
              </button>
            );
          })}
          {(channel === 4 || (channel === 2 && day >= 19)) &&
            !playing &&
            gamesFor(day).length > 0 && (
              // Greyed before today's code so kids know the toys are there.
              <button
                disabled={!solved}
                onClick={() => {
                  SoundManager.playSound("click");
                  setPlaying(true);
                }}
                className={`min-h-11 px-3 border-2 text-lg ml-auto ${
                  solved
                    ? "border-(--gold) text-(--gold) cursor-pointer"
                    : "border-gray-600 text-gray-500 cursor-not-allowed"
                }`}
              >
                {channel === 2 ? "SENTRIFUGE" : "TEKNISK HUD"}
                {!solved && " · Løs dagens kode først"}
              </button>
            )}
        </div>

        {channel === 4 && !sweeping && (
          <label className="flex items-center gap-3 text-(--neon-green) text-lg">
            FREKVENS
            <input
              type="range"
              min={FREQ_MIN}
              max={FREQ_MAX}
              step={0.5}
              value={freq}
              onChange={(e) => setFreq(Number(e.target.value))}
              className="flex-1 min-h-11 accent-(--neon-green)"
              aria-label="Frekvenshjul"
            />
            <span className="w-24 tabular-nums text-right">
              {freq.toFixed(1).replace(".", ",")} MHz
            </span>
          </label>
        )}
      </div>
    </RetroWindow>
  );
}
