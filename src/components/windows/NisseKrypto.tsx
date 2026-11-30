"use client";

import { mediaUrl } from "@/lib/media";
import { useState, useEffect, DragEvent, TouchEvent } from "react";
import { RetroWindow } from "../ui/RetroWindow";
import { Icons, Icon, symbolFarge, symbolNavn } from "@/lib/icons";
import { SoundManager } from "@/lib/sounds";
import { GameEngine } from "@/lib/game-engine";
import { DecryptionSymbol } from "@/types/innhold";
import { SymbolScanner } from "./SymbolScanner";
import { getCurrentDay } from "@/lib/date-utils";

/**
 * NisseKrypto - Symbol Decryption Challenge System
 *
 * GAME MECHANIC:
 * 1. Kids collect 9 physical symbol cards (printed with QR codes)
 * 2. Scan cards using SymbolScanner to add to digital collection
 * 3. Solve 3 progressive decryption challenges by arranging symbols:
 *    - Challenge 1 (Day 12): 3 hearts → "Frosne Koder"
 *    - Challenge 2 (Day 18): 6 symbols (hearts + suns) → "Stjernetegn"
 *    - Challenge 3 (Day 23): All 9 symbols → "Hjertets Hemmelighet"
 * 4. Each solved challenge unlocks secret files in NisseNet
 *
 * SYMBOLS:
 * - 3 Hearts (green, red, blue) - Represents love/connection
 * - 3 Suns (green, red, blue) - Represents hope/light
 * - 3 Moons (green, red, blue) - Represents calm/mystery
 *
 * MODULE UNLOCK:
 * - Desktop icon appears after completing Day 9 quest
 * - Challenges become available as symbols are collected
 *
 * DESIGN PHILOSOPHY:
 * - Physical-digital bridge (treasure hunt + puzzle solving)
 * - Progressive difficulty (3 → 6 → 9 symbols)
 * - Family collaboration (parents hide cards, kids solve puzzles)
 * - Narrative integration (challenges tied to Snøfall storyline)
 */

interface NisseKryptoProps {
  onClose: () => void;
}

type Challenge = ReturnType<typeof GameEngine.getDecryptionChallenges>[number];

export function NisseKrypto({ onClose }: NisseKryptoProps) {
  const [collectedSymbols, setCollectedSymbols] = useState<DecryptionSymbol[]>(
    [],
  );
  const [availableChallenges, setAvailableChallenges] = useState<Challenge[]>(
    [],
  );
  const [selectedChallenge, setSelectedChallenge] = useState<Challenge | null>(
    null,
  );
  const [challengeGrid, setChallengeGrid] = useState<
    (DecryptionSymbol | null)[]
  >(Array(9).fill(null));
  const [draggedSymbol, setDraggedSymbol] = useState<DecryptionSymbol | null>(
    null,
  );
  const [touchedSymbol, setTouchedSymbol] = useState<DecryptionSymbol | null>(
    null,
  );
  const [touchIdentifier, setTouchIdentifier] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string>("");
  const [attemptCount, setAttemptCount] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [positionFeedback, setPositionFeedback] = useState<
    Array<"correct" | "wrong" | "empty">
  >([]);
  const [showScanner, setShowScanner] = useState(false);

  // Define loadData function for reuse
  const loadData = () => {
    // Load collected symbols
    const symbols = GameEngine.getCollectedSymbols();
    setCollectedSymbols(symbols);

    const challenges = GameEngine.getDecryptionChallenges(getCurrentDay());
    setAvailableChallenges(challenges);
  };

  useEffect(() => {
    requestAnimationFrame(() => {
      loadData();
    });
  }, []);

  const handleChallengeSelect = (challenge: Challenge) => {
    SoundManager.playSound("click");
    setSelectedChallenge(challenge);
    setChallengeGrid(Array(9).fill(null));
    setFeedback("");
    setAttemptCount(0);
    setPositionFeedback([]);
  };

  // Drag and drop handlers
  const handleDragStart = (symbol: DecryptionSymbol) => {
    setDraggedSymbol(symbol);
    SoundManager.playSound("click");
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDrop = (position: number) => {
    if (!draggedSymbol || !selectedChallenge) return;

    const newGrid = [...challengeGrid];
    newGrid[position] = draggedSymbol;
    setChallengeGrid(newGrid);
    setDraggedSymbol(null);
    setPositionFeedback([]);
    SoundManager.playSound("click");
  };

  // Touch event handlers for mobile/tablet support
  const handleTouchStart = (
    e: TouchEvent<HTMLDivElement>,
    symbol: DecryptionSymbol,
  ) => {
    e.preventDefault();
    const touch = e.touches[0];
    if (touch) {
      setTouchedSymbol(symbol);
      setTouchIdentifier(touch.identifier);
      SoundManager.playSound("click");
    }
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    // Touch move is handled to prevent scrolling during drag
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (!touchedSymbol || !selectedChallenge || touchIdentifier === null)
      return;

    const touch = e.changedTouches[0];
    if (touch && touch.identifier === touchIdentifier) {
      // closest(): the finger usually lands on the icon inside the slot
      const element = document
        .elementFromPoint(touch.clientX, touch.clientY)
        ?.closest("[data-drop-zone]");
      if (!element) {
        handlePlace(touchedSymbol); // a tap, not a drag
      } else {
        const dropPosition = parseInt(
          element.getAttribute("data-drop-zone") || "-1",
          10,
        );
        if (
          dropPosition >= 0 &&
          dropPosition < selectedChallenge.requiredSymbols.length
        ) {
          const newGrid = [...challengeGrid];
          newGrid[dropPosition] = touchedSymbol;
          setChallengeGrid(newGrid);
          setPositionFeedback([]);
          SoundManager.playSound("click");
        }
      }
    }

    setTouchedSymbol(null);
    setTouchIdentifier(null);
  };

  const handleTouchCancel = () => {
    setTouchedSymbol(null);
    setTouchIdentifier(null);
  };

  const handlePlace = (symbol: DecryptionSymbol) => {
    if (!selectedChallenge) return;
    const free = challengeGrid.findIndex(
      (s, i) => s === null && i < selectedChallenge.requiredSymbols.length,
    );
    if (free === -1) return;
    const newGrid = [...challengeGrid];
    newGrid[free] = symbol;
    setChallengeGrid(newGrid);
    setPositionFeedback([]);
    SoundManager.playSound("click");
  };

  const handleClearGrid = () => {
    SoundManager.playSound("click");
    setChallengeGrid(Array(9).fill(null));
    setFeedback("");
    setPositionFeedback([]);
  };

  const handleCheckCode = async () => {
    if (!selectedChallenge) return;

    // Check if grid is complete
    const filledCount = challengeGrid.filter((s) => s !== null).length;
    if (filledCount < selectedChallenge.requiredSymbols.length) {
      setFeedback(
        `! Fyll ut ${selectedChallenge.requiredSymbols.length} posisjoner først!`,
      );
      SoundManager.playSound("error");
      return;
    }

    setIsProcessing(true);
    SoundManager.playSound("click");

    // Simulate processing delay
    await new Promise((resolve) => setTimeout(resolve, 1500));

    // Convert grid to sequence indices
    const userSequence = challengeGrid
      .slice(0, selectedChallenge.requiredSymbols.length)
      .map((symbol) => {
        if (!symbol) return -1;
        return selectedChallenge.requiredSymbols.findIndex(
          (s) => s.symbolId === symbol.symbolId,
        );
      });

    const result = GameEngine.validateDecryptionSequence(
      selectedChallenge.challengeId,
      userSequence,
    );

    setAttemptCount((prev) => prev + 1);

    if (result.correct) {
      SoundManager.playSound("success");
      setFeedback(`✓ ${result.message}`);
      setPositionFeedback(
        Array(selectedChallenge.requiredSymbols.length).fill("correct"),
      );

      // Reload data to update solved status
      setTimeout(() => {
        loadData();
        setSelectedChallenge(null);
        setChallengeGrid(Array(9).fill(null));
        setAttemptCount(0);
      }, 3000);
    } else {
      SoundManager.playSound("error");
      setFeedback(
        `✗ ${result.correctCount || 0}/${selectedChallenge.requiredSymbols.length} riktig plassert`,
      );
    }

    setIsProcessing(false);
  };

  // Show scanner overlay
  if (showScanner) {
    return (
      <SymbolScanner
        onClose={() => {
          setShowScanner(false);
          loadData(); // Reload symbols after scanning
        }}
      />
    );
  }

  return (
    <RetroWindow title="NISSEKRYPTO - SYMBOLDEKRYPTERING" onClose={onClose}>
      <div className="p-6 h-full overflow-y-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center gap-4 pb-4 border-b-4 border-(--neon-green)/30">
          <Icons.Key size={32} color="gold" />
          <div className="flex-1 min-w-48">
            <div className="text-2xl font-bold tracking-wider">
              DEKRYPTERINGSSENTER
            </div>
            <div className="text-base opacity-70">
              Har du samlet alle symbolene? Klarer du å løse koden?
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-1 border-2 border-(--gold) bg-(--gold)/20">
            <div className="w-2 h-2 bg-(--gold) rounded-full animate-pulse-led"></div>
            <span className="text-(--gold) text-base tracking-wider whitespace-nowrap">
              LÅST OPP DAG 9
            </span>
          </div>
        </div>

        {/* Challenge Selector */}
        {!selectedChallenge && (
          <div className="space-y-3">
            <div className="text-base tracking-wider text-(--neon-green) border-b-2 border-(--neon-green)/30 pb-2">
              VELG DEKRYPTERINGSUTFORDRING
            </div>

            {availableChallenges.length === 0 ? (
              <div className="text-center py-8 border-2 border-(--neon-green)/20 text-(--neon-green)/50 text-base">
                <Icons.Lock size={32} color="gray" className="mb-2" />
                <div className="font-bold mb-1">
                  Ingen utfordringer tilgjengelig
                </div>
                <div className="text-base mt-2 opacity-70">
                  Samle flere symboler for å låse opp utfordringer!
                </div>
                <div className="text-base mt-1">
                  Samlet: {collectedSymbols.length}/9 symboler
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {availableChallenges.map((challenge) => {
                  const feedSrc =
                    challenge.challengeId === "frosne-koder"
                      ? mediaUrl("feed/kulde-grotte.png")
                      : challenge.challengeId === "stjernetegn"
                        ? mediaUrl("feed/antenne-tarn.png")
                        : mediaUrl("feed/julius-kontor.jpg");
                  const camTag =
                    challenge.challengeId === "frosne-koder"
                      ? "KRYPTO-LÅS 01 // 85,0 MHz IS-KODE"
                      : challenge.challengeId === "stjernetegn"
                        ? "KRYPTO-LÅS 02 // STJERNE-NAVIGASJON"
                        : "KRYPTO-LÅS 03 // SNØFALLS HJERTE";

                  return (
                    <button
                      key={challenge.challengeId}
                      onClick={() => handleChallengeSelect(challenge)}
                      disabled={
                        challenge.isSolved || challenge.missingCount > 0
                      }
                      className={`
                        w-full overflow-hidden text-left border-2 transition-all
                        ${
                          challenge.isSolved
                            ? "border-(--gold) bg-(--gold)/10 text-(--gold) cursor-not-allowed"
                            : challenge.missingCount > 0
                              ? "border-(--gray)/40 text-(--gray) cursor-not-allowed"
                              : "border-(--neon-green)/30 hover:border-(--neon-green) hover:bg-(--neon-green)/10 text-(--neon-green)"
                        }
                      `}
                    >
                      <div className="relative h-20 w-full overflow-hidden border-b border-(--neon-green)/30 bg-black">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={feedSrc}
                          alt={challenge.title}
                          className="w-full h-full object-cover contrast-125 saturate-90 opacity-75 select-none pointer-events-none"
                          style={{ objectPosition: "center 45%" }}
                        />
                        <div
                          className="absolute inset-0 pointer-events-none opacity-45"
                          style={{
                            backgroundImage:
                              "repeating-linear-gradient(0deg, rgba(0,0,0,0.6) 0px, rgba(0,0,0,0.6) 1px, transparent 1px, transparent 3px)",
                          }}
                        />
                        <div className="absolute top-1.5 left-2 right-2 flex items-center justify-between text-base font-bold tracking-widest">
                          <span className="bg-black/80 px-1.5 py-0.5 border border-(--cold-blue)/50 text-(--cold-blue)">
                            {camTag}
                          </span>
                          <span
                            className={`bg-black/80 px-1.5 py-0.5 border ${
                              challenge.isSolved
                                ? "border-(--gold)/60 text-(--gold)"
                                : "border-(--christmas-red)/60 text-(--christmas-red)"
                            }`}
                          >
                            {challenge.isSolved ? "DEKRYPTERT" : "KRYPTERT"}
                          </span>
                        </div>
                      </div>
                      <div className="p-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {challenge.isSolved ? (
                            <Icons.CheckCircle size={24} color="gold" />
                          ) : (
                            <Icons.LockClosed size={24} color="green" />
                          )}
                          <div className="flex-1">
                            <div className="font-bold tracking-wider text-lg">
                              DAG {challenge.day}: {challenge.title}
                            </div>
                            <div className="text-base opacity-70 mt-1">
                              Krever {challenge.requiredSymbols.length} symboler
                              i riktig rekkefølge
                            </div>
                            {!challenge.isSolved &&
                              challenge.missingCount > 0 && (
                                <div className="text-base mt-1">
                                  Mangler {challenge.missingCount} symbol
                                  {challenge.missingCount > 1 ? "er" : ""}.
                                  Skann kortene først.
                                </div>
                              )}
                            {/* Show required symbol types */}
                            <div className="flex gap-1 mt-2">
                              {challenge.requiredSymbols
                                .slice(0, 6)
                                .map((symbol, idx) => (
                                  <Icon
                                    key={idx}
                                    name={symbol.symbolIcon}
                                    size={16}
                                    color={symbolFarge(symbol.symbolColor)}
                                  />
                                ))}
                              {challenge.requiredSymbols.length > 6 && (
                                <span className="text-base opacity-50">
                                  +{challenge.requiredSymbols.length - 6}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="text-base font-bold">
                          {challenge.isSolved ? "✓ LØST" : "→ START"}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Symbol Collection Status */}
            <div className="border-2 border-(--neon-green)/30 bg-(--neon-green)/5 p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-base text-(--neon-green)">
                  <Icons.Chart size={16} color="green" />
                  DIN SAMLING: {collectedSymbols.length}/9 SYMBOLER
                </div>
                <button
                  onClick={() => {
                    SoundManager.playSound("click");
                    setShowScanner(true);
                  }}
                  className="flex items-center gap-2 px-4 py-2 border-2 border-(--cold-blue) bg-(--cold-blue)/20 hover:bg-(--cold-blue)/30 text-(--cold-blue) font-bold text-base transition-all"
                >
                  <Icon name="camera-add" size={16} color="blue" />
                  SKANN SYMBOLER
                </button>
              </div>
              <div className="grid grid-cols-9 gap-1">
                {Array.from({ length: 9 }).map((_, i) => {
                  const symbol = collectedSymbols[i];
                  return (
                    <div
                      key={i}
                      className={`aspect-square border flex items-center justify-center ${
                        symbol
                          ? "border-(--neon-green) bg-(--neon-green)/10"
                          : "border-(--gray)/30 bg-(--gray)/5"
                      }`}
                    >
                      {symbol ? (
                        <Icon
                          name={symbol.symbolIcon}
                          size={24}
                          color={symbolFarge(symbol.symbolColor)}
                        />
                      ) : (
                        <Icons.Lock size={16} color="gray" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Dual Grid Interface */}
        {selectedChallenge && (
          <div className="space-y-4 animate-scale-in">
            {/* Challenge Header */}
            <div className="border-4 border-(--cold-blue) bg-(--cold-blue)/10 overflow-hidden">
              <div className="relative h-24 w-full overflow-hidden border-b-2 border-(--cold-blue)/40 bg-black">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    selectedChallenge.challengeId === "frosne-koder"
                      ? mediaUrl("feed/kulde-grotte.png")
                      : selectedChallenge.challengeId === "stjernetegn"
                        ? mediaUrl("feed/antenne-tarn.png")
                        : mediaUrl("feed/julius-kontor.jpg")
                  }
                  alt={selectedChallenge.title}
                  className="w-full h-full object-cover contrast-125 saturate-90 opacity-75 select-none pointer-events-none"
                  style={{ objectPosition: "center 45%" }}
                />
                <div
                  className="absolute inset-0 pointer-events-none opacity-45"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(0deg, rgba(0,0,0,0.6) 0px, rgba(0,0,0,0.6) 1px, transparent 1px, transparent 3px)",
                  }}
                />
                <div className="absolute top-2 left-2.5 right-2.5 flex items-center justify-between text-base font-bold tracking-widest">
                  <span className="bg-black/80 px-2 py-0.5 border border-(--cold-blue)/60 text-(--cold-blue)">
                    AKTIV DEKRYPTERING // DAG {selectedChallenge.day}
                  </span>
                  <span className="bg-black/80 px-2 py-0.5 border border-(--gold)/60 text-(--gold)">
                    SEKVENS: {selectedChallenge.requiredSymbols.length} SYMBOLER
                  </span>
                </div>
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <div className="font-bold text-lg text-(--cold-blue)">
                      {selectedChallenge.title}
                    </div>
                    <div className="text-base text-(--cold-blue)/60 mt-1">
                      DAG {selectedChallenge.day} •{" "}
                      {selectedChallenge.requiredSymbols.length} symboler
                      nødvendig
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedChallenge(null);
                      setChallengeGrid(Array(9).fill(null));
                      setAttemptCount(0);
                      setFeedback("");
                      setPositionFeedback([]);
                    }}
                    className="min-h-11 text-base border border-(--cold-blue) px-3 py-1 hover:bg-(--cold-blue)/20 transition-all tracking-wider"
                  >
                    ← AVBRYT
                  </button>
                </div>
                <div className="text-base text-(--cold-blue)/80 bg-(--cold-blue)/5 p-2 border-l-2 border-(--cold-blue)">
                  <Icon name="lightbulb" size={16} color="gold" />{" "}
                  <span className="font-bold">Hint:</span>{" "}
                  {selectedChallenge.hint}
                </div>
                {attemptCount > 0 && (
                  <div className="text-base text-(--cold-blue)/60 mt-2 flex items-center gap-2">
                    <span>Forsøk:</span>
                    <span className="font-bold">{attemptCount}</span>
                    {attemptCount > 2 && (
                      <span className="text-(--christmas-red)">
                        • Fortsett å prøve!
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Dual 3×3 Grids - responsive */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
              {/* Left: Inventory Grid */}
              <div className="border-4 border-(--neon-green) bg-black p-3 md:p-4">
                <div className="text-base tracking-wider text-(--neon-green) mb-3 text-center font-bold">
                  SYMBOLSAMLING
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {collectedSymbols.slice(0, 9).map((symbol, index) => (
                    <div
                      key={symbol?.symbolId || `empty-${index}`}
                      role="button"
                      tabIndex={0}
                      aria-label={symbol.description}
                      onClick={() => handlePlace(symbol)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handlePlace(symbol);
                        }
                      }}
                      draggable={!!symbol}
                      onDragStart={() => symbol && handleDragStart(symbol)}
                      onTouchStart={(e) =>
                        symbol && handleTouchStart(e, symbol)
                      }
                      onTouchMove={handleTouchMove}
                      onTouchEnd={(e) => symbol && handleTouchEnd(e)}
                      onTouchCancel={handleTouchCancel}
                      className={`
                        aspect-square min-w-12 min-h-12 md:min-w-16 md:min-h-16 border-2 flex flex-col items-center justify-center p-1 md:p-2
                        touch-none
                        ${
                          symbol
                            ? "border-(--neon-green) bg-(--neon-green)/10 cursor-grab active:cursor-grabbing hover:bg-(--neon-green)/20 active:scale-95"
                            : "border-(--gray)/20 bg-(--gray)/5"
                        }
                      `}
                      style={symbol ? {} : { opacity: 0.2 }}
                    >
                      {symbol ? (
                        <>
                          <Icon
                            name={symbol.symbolIcon}
                            size={32}
                            color={symbolFarge(symbol.symbolColor)}
                            className="md:w-10 md:h-10"
                          />
                          <div className="text-base text-(--neon-green) mt-1 text-center leading-none">
                            {symbolNavn[symbol.symbolColor]}
                          </div>
                        </>
                      ) : (
                        <Icons.Lock
                          size={20}
                          color="gray"
                          className="md:w-6 md:h-6"
                        />
                      )}
                    </div>
                  ))}
                </div>
                <div className="text-base text-(--neon-green)/60 mt-3 text-center">
                  {collectedSymbols.length}/9 funnet
                </div>
              </div>

              {/* Right: Challenge Grid */}
              <div className="border-4 border-(--cold-blue) bg-black p-3 md:p-4">
                <div className="text-base tracking-wider text-(--cold-blue) mb-3 text-center font-bold">
                  DEKRYPTERINGSGITTER
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {challengeGrid.map((symbol, position) => {
                    const isUsed =
                      position < selectedChallenge.requiredSymbols.length;
                    const positionFb = positionFeedback[position];

                    return (
                      <div
                        key={position}
                        data-drop-zone={isUsed ? position : undefined}
                        onDragOver={handleDragOver}
                        onDrop={() => isUsed && handleDrop(position)}
                        onClick={() => {
                          if (!symbol) return;
                          const newGrid = [...challengeGrid];
                          newGrid[position] = null;
                          setChallengeGrid(newGrid);
                          setPositionFeedback([]);
                        }}
                        onTouchMove={handleTouchMove}
                        className={`
                          aspect-square min-w-12 min-h-12 md:min-w-16 md:min-h-16 border-2 flex flex-col items-center justify-center p-1 md:p-2 relative
                          touch-none
                          ${
                            !isUsed
                              ? "border-(--gray)/20 bg-(--gray)/5"
                              : symbol
                                ? positionFb === "correct"
                                  ? "border-(--gold) bg-(--gold)/20 animate-[gold-flash_1s_ease-in-out]"
                                  : positionFb === "wrong"
                                    ? "border-(--christmas-red) bg-(--christmas-red)/20 animate-[red-shake_0.5s_ease-in-out]"
                                    : "border-(--cold-blue) bg-(--cold-blue)/10"
                                : "border-(--cold-blue) border-dashed bg-(--cold-blue)/5 hover:bg-(--cold-blue)/10"
                          }
                        `}
                      >
                        {/* Position Number */}
                        {isUsed && (
                          <div className="absolute top-1 left-1 text-base text-(--cold-blue)/40">
                            {position + 1}
                          </div>
                        )}

                        {/* Symbol or Placeholder */}
                        {symbol ? (
                          <>
                            <Icon
                              name={symbol.symbolIcon}
                              size={32}
                              color={symbolFarge(symbol.symbolColor)}
                              className="md:w-10 md:h-10"
                            />
                            <div className="text-base text-(--cold-blue) mt-1 leading-none">
                              {symbolNavn[symbol.symbolColor]}
                            </div>
                          </>
                        ) : isUsed ? (
                          <div className="text-(--cold-blue)/50 text-xl md:text-2xl">
                            ?
                          </div>
                        ) : (
                          <Icons.Lock
                            size={14}
                            color="gray"
                            className="md:w-4 md:h-4"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="text-base text-(--cold-blue)/60 mt-3 text-center">
                  Dra eller trykk på symbolene. Trykk her for å ta et ut.
                </div>
              </div>
            </div>

            {/* Feedback */}
            {feedback && (
              <div
                className={`
                p-4 border-2 text-center font-bold tracking-wider
                ${
                  feedback.startsWith("✓")
                    ? "border-(--gold) bg-(--gold)/20 text-(--gold) animate-[gold-flash_1s_ease-in-out]"
                    : feedback.startsWith("!")
                      ? "border-(--cold-blue) bg-(--cold-blue)/20 text-(--cold-blue)"
                      : "border-(--christmas-red) bg-(--christmas-red)/20 text-(--christmas-red) animate-[red-shake_0.5s_ease-in-out]"
                }
              `}
              >
                {feedback}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={handleClearGrid}
                disabled={isProcessing}
                className="flex-1 p-3 border-2 border-(--gray) text-(--gray) hover:bg-(--gray)/10 transition-all disabled:opacity-50 disabled:cursor-not-allowed tracking-wider"
              >
                NYTT FORSØK
              </button>
              <button
                onClick={handleCheckCode}
                disabled={
                  isProcessing ||
                  challengeGrid.filter((s) => s !== null).length <
                    selectedChallenge.requiredSymbols.length
                }
                className="flex-1 p-3 border-2 border-(--cold-blue) text-black bg-(--cold-blue) hover:shadow-[0_0_15px_rgba(0,221,255,0.6)] transition-all disabled:opacity-50 disabled:cursor-not-allowed font-bold tracking-wider"
              >
                {isProcessing ? "SJEKKER......" : "TEST KODE"}
              </button>
            </div>

            {/* Help Text */}
            <div className="p-3 border border-(--cold-blue)/30 bg-(--cold-blue)/5 text-(--cold-blue) text-base">
              <div className="font-bold mb-2 flex items-center gap-2">
                <Icon name="lightbulb" size={16} color="gold" />
                <span>HVORDAN LØSE UTFORDRINGEN:</span>
              </div>
              <div className="opacity-80 space-y-1">
                <div>
                  1. Dra eller trykk symboler fra{" "}
                  <span className="text-(--neon-green) font-bold">
                    SYMBOLSAMLING
                  </span>{" "}
                  (venstre)
                </div>
                <div>
                  2. Slipp dem i{" "}
                  <span className="text-(--cold-blue) font-bold">
                    DEKRYPTERINGSGITTER
                  </span>{" "}
                  (høyre)
                </div>
                <div>3. Bruk hintet til å finne riktig rekkefølge</div>
                <div>
                  4. Klikk <span className="font-bold">TEST KODE</span> for å
                  sjekke løsningen
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </RetroWindow>
  );
}
