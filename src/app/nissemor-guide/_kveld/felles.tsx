"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import { utskriftHref, utskriftTittel } from "../printout/filer";
import { GuideAuth } from "@/components/nissemor/GuideAuth";
import { GuideNavigation } from "@/components/nissemor/GuideNavigation";
import { effektivDag, getCurrentDate, sesongFase } from "@/lib/date-utils";
import { StorageManager } from "@/lib/storage";
import type {
  dagListe,
  forSesongen,
  historien,
  sesongKart,
} from "@/lib/guide-sesong";

export interface Sesong {
  dager: ReturnType<typeof dagListe>;
  for: ReturnType<typeof forSesongen>;
  historien: ReturnType<typeof historien>;
  kart: ReturnType<typeof sesongKart>;
  figurer: { id: string; navn: string; om: string }[];
  promo: { id: string; tekst: string }[];
}

/** Day list, pre-season and Historien, baked from the docs (parent-only API). */
export function useSesong(): Sesong | null {
  const [s, setS] = useState<Sesong | null>(null);
  useEffect(() => {
    fetch("/api/guide/sesong")
      .then((r) => (r.ok ? r.json() : null))
      .then(setS)
      .catch(() => setS(null));
  }, []);
  return s;
}

/** The day the parents prepare tonight: the advent day of tomorrow, if it has one. */
export function morgendagen(): number | null {
  const d = getCurrentDate();
  d.setDate(d.getDate() + 1);
  return sesongFase(d) === "advent" ? effektivDag(d) : null;
}

/**
 * Re-renders when the shared state changes: pulls /api/state on mount and every
 * 30 s, so the guide shows the kids' progress and the other parent's ticks.
 */
export function useSynk() {
  const [tikk, setTikk] = useState(0);
  useEffect(() => {
    let aktiv = true;
    const hent = () =>
      StorageManager.sync().then(() => aktiv && setTikk((t) => t + 1));
    void hent();
    const id = setInterval(hent, 30_000);
    return () => {
      aktiv = false;
      clearInterval(id);
    };
  }, []);
  return tikk;
}

/** A parent checklist, synced between both parents' phones. */
export function useAvkrysning(nokkel: string) {
  const synk = useSynk();
  const [tikk, setTikk] = useState(0);
  // A bare storage read is cached by the React Compiler, so a tick only showed
  // after a reload; the memo's deps make it read again on every change.
  const krysset = useMemo(
    () =>
      // Ticks made before sync lived in this browser only; keep them.
      StorageManager.getForeldreAvkrysning()[nokkel] ??
      (JSON.parse(
        localStorage.getItem(`nissekomm-foreldre-${nokkel}`) ?? "[]",
      ) as string[]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [nokkel, synk, tikk],
  );
  const veksle = (id: string) => {
    StorageManager.setForeldreAvkrysning(
      nokkel,
      krysset.includes(id) ? krysset.filter((x) => x !== id) : [...krysset, id],
    );
    setTikk((t) => t + 1);
  };
  return { krysset, veksle };
}

/** `dag03-frostlapp.pdf` in a checklist line shows as the print's title, linked. */
export const medUtskrifter =
  (f: (s: string) => ReactNode = (s) => s) =>
  (p: string) =>
    p.split(/([\w-]+\.pdf)/).map((x, i) =>
      i % 2 ? (
        <Link key={i} href={utskriftHref(x.slice(0, -4))} className="underline">
          {f(utskriftTittel(x.slice(0, -4)).replace(/ \(dag \d+\)$/, ""))}
        </Link>
      ) : (
        f(x)
      ),
    );

export function Avkrysning({
  punkter,
  krysset,
  veksle,
  vis = (p) => p,
}: {
  punkter: readonly string[];
  krysset: string[];
  veksle: (id: string) => void;
  /** How a line is drawn; the tick is keyed on the string itself. */
  vis?: (p: string) => ReactNode;
}) {
  return (
    <ul className="space-y-1">
      {punkter.map((p) => (
        <li key={p}>
          <label className="flex gap-3 items-start min-h-11 cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5 w-8 h-8 shrink-0 accent-(--gold)"
              checked={krysset.includes(p)}
              onChange={() => veksle(p)}
            />
            <span
              className={krysset.includes(p) ? "line-through opacity-60" : ""}
            >
              {vis(p)}
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}

export function Kort({
  tittel,
  farge = "border-(--neon-green)",
  id,
  children,
}: {
  tittel: string;
  farge?: string;
  id?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={`border-4 p-4 space-y-2 scroll-mt-4 ${farge}`}>
      <h2 className="text-2xl font-bold text-(--gold)">{tittel}</h2>
      {children}
    </section>
  );
}

export function GuideSide({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <GuideAuth>
        <div className="min-h-screen bg-(--dark-crt) text-(--neon-green) text-xl p-4 md:p-8">
          <div className="max-w-4xl mx-auto space-y-6">
            <GuideNavigation />
            {children}
          </div>
        </div>
      </GuideAuth>
    </Suspense>
  );
}
