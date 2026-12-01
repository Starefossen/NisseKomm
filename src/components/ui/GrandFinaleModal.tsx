"use client";

import { fyll } from "@/lib/navn";
import { useEffect, useRef, useState } from "react";
import { SoundManager } from "@/lib/sounds";
import { GameEngine } from "@/lib/game-engine";
import Image from "next/image";
import { Icons } from "@/lib/icons";
import { Festhode, RetroModal, Skille } from "./RetroModal";

interface GrandFinaleModalProps {
  onClose: () => void;
  /** Guide preview: show the badge whether or not it is earned. */
  forhandsvis?: boolean;
}

/** Hidden stages keep their place, so the window never jumps as they appear. */
const trinn = (synlig: boolean) =>
  synlig ? "animate-[slide-down_0.7s_ease-out]" : "invisible";

/**
 * Day 24 finale: thaw (tøvær), four stages. Text from app-tekster-2026.md A9.
 */
export function GrandFinaleModal({
  onClose,
  forhandsvis,
}: GrandFinaleModalProps) {
  const [stage, setStage] = useState(1);
  const stages = useRef<(HTMLDivElement | null)[]>([]);
  const godJul = useRef<HTMLButtonElement>(null);

  const playerNames = GameEngine.getPlayerNames();
  const tall = [
    [GameEngine.getCollectedSymbols().length, "symboler"],
    [GameEngine.getSolvedDecryptions().length, "dekrypteringer"],
    [GameEngine.getProgressionSummary().bonusOppdrag.completed, "bonus"],
  ] as const;
  // Day 24 can be solved with an earlier day open: then the badge is not theirs yet
  const badge =
    forhandsvis ||
    GameEngine.getEarnedBadges().some((b) => b.badgeId === "snofalls-venn")
      ? GameEngine.getBadge("snofalls-venn")
      : undefined;

  useEffect(() => {
    SoundManager.playSound("success");

    const timers = [2000, 4000, 6000].map((ms, i) =>
      setTimeout(() => setStage((s) => Math.max(s, i + 2)), ms),
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  // On a phone the later stages are below the fold: follow the story down
  useEffect(() => {
    stages.current[stage]?.scrollIntoView?.({
      block: "nearest",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
    if (stage === 4) godJul.current?.focus({ preventScroll: true });
  }, [stage]);

  // Skipped name entry still gets a named list
  const navn =
    playerNames.length > 0
      ? playerNames
      : ["Kristian", "Håkon", "Hanna"].map(fyll);

  return (
    <RetroModal title="24. DESEMBER · FROSTGRAD 0 %" onClose={onClose} gull>
      {/* A tap anywhere skips the wait */}
      <div className="space-y-3 text-center" onClick={() => setStage(4)}>
        {/* 1: Thaw */}
        <Festhode>
          <h1 className="text-6xl md:text-7xl leading-none text-(--gold) tracking-widest [text-shadow:0_0_24px_color-mix(in_oklab,var(--gold)_60%,transparent)] animate-[flicker-in_0.8s_ease-out]">
            TØVÆR
          </h1>
          {/* One lamp per stage, so the wait reads as a countdown */}
          <div aria-hidden className="mt-2 flex justify-center gap-2">
            {[1, 2, 3, 4].map((n) => (
              <span
                key={n}
                className={`h-2 w-8 border border-(--gold) transition-colors duration-500 ${
                  stage >= n
                    ? "bg-(--gold) shadow-[0_0_8px_var(--gold)]"
                    : "bg-transparent opacity-50"
                }`}
              />
            ))}
          </div>
        </Festhode>

        {/* 2: The nice list */}
        <div
          ref={(el) => {
            stages.current[2] = el;
          }}
          className={`space-y-2 ${trinn(stage >= 2)}`}
        >
          <Skille>JULIUS SKREV NAVNENE SELV</Skille>
          <ul className="flex flex-wrap justify-center gap-2">
            {navn.map((n, i) => (
              <li
                key={i}
                className={`flex min-w-0 items-center gap-2 border-2 border-(--gold) bg-(--gold)/10 px-4 py-1.5 text-3xl uppercase tracking-wider text-(--gold) shadow-[0_0_12px_color-mix(in_oklab,var(--gold)_25%,transparent)] ${
                  stage >= 2 ? "animate-[scale-in_0.4s_ease-out_both]" : ""
                }`}
                style={{ animationDelay: `${i * 200}ms` }}
              >
                <Icons.CheckCircle size={24} color="gold" />
                <span className="min-w-0 break-words">{n}</span>
              </li>
            ))}
          </ul>
          <div className="text-base opacity-80">
            22. desember, for hånd, én gang.
          </div>
        </div>

        {/* 3: What happened */}
        <div
          ref={(el) => {
            stages.current[3] = el;
          }}
          className={`border-2 border-(--brass) bg-(--crt-bg) shadow-[inset_0_0_24px_rgba(0,0,0,0.5)] ${trinn(stage >= 3)}`}
        >
          <div className="px-4 py-3 text-lg leading-snug">
            <p>Linjen holdt. 24 dager.</p>
            <p>Isen sukket, og dere hørte det.</p>
            <p>Muren holder. Porten står åpen.</p>
            <p>
              Sleden fløy over grotten med alle lysene på. Noe blått fløy opp og
              møtte den.
            </p>
          </div>
          <div className="grid grid-cols-3 border-t-2 border-(--brass)">
            {tall.map(([n, navn], i) => (
              <div
                key={navn}
                className={`py-1.5 ${i ? "border-l-2 border-(--brass)" : ""}`}
              >
                <div className="text-4xl leading-none text-(--cold-blue) [text-shadow:0_0_12px_color-mix(in_oklab,var(--cold-blue)_50%,transparent)]">
                  {n}
                </div>
                <div className="text-base uppercase sm:tracking-wider opacity-80">
                  {navn}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4: The badge and goodbye */}
        <div
          ref={(el) => {
            stages.current[4] = el;
          }}
          className={`space-y-3 pb-2 ${trinn(stage >= 4)}`}
        >
          {/* Side by side from md, so the whole finale fits an iPad on its side */}
          <div className="flex flex-col items-center justify-center gap-3 md:flex-row md:gap-6">
            {badge && (
              <div className="inline-flex max-w-full shrink-0 items-center gap-4 border-2 border-(--gold) bg-(--gold)/10 px-5 py-2 shadow-[0_0_16px_color-mix(in_oklab,var(--gold)_30%,transparent)]">
                <Image
                  src={`/badges/${badge.ikon}`}
                  alt=""
                  width={56}
                  height={56}
                  className="pixelated drop-shadow-[0_0_12px_color-mix(in_oklab,var(--gold)_60%,transparent)]"
                />
                <div className="text-3xl md:text-4xl text-(--gold) tracking-wider">
                  {badge.navn.toUpperCase()}
                </div>
              </div>
            )}
            <div className="min-w-0 text-balance text-lg leading-snug md:text-left">
              <p>Det er ikke kaldt der nede lenger.</p>
              <p>
                Under treet ligger noe fra Vintervokteren. Det smelter ikke.
              </p>
            </div>
          </div>
          <p className="text-base opacity-70">
            Diplom: Nissemor-guiden → Utskrifter
          </p>
          <button
            ref={godJul}
            onClick={onClose}
            className="w-full sm:w-auto min-h-12 px-14 py-2 bg-(--gold) border-2 border-(--gold) text-black font-bold text-2xl tracking-widest hover:bg-transparent hover:text-(--gold) active:scale-95 transition-[color,background-color,transform] animate-[gold-glow_2s_ease-in-out_3]"
          >
            GOD JUL
          </button>
        </div>
      </div>
    </RetroModal>
  );
}
