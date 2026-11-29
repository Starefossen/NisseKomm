"use client";

import { useState, useEffect } from "react";
import { Icons } from "@/lib/icons";
import { Varsel } from "@/types/innhold";
import { GameEngine } from "@/lib/game-engine";
import { FØRSTE_DAG } from "@/lib/date-utils";

interface VarselKonsollProps {
  alerts: Varsel[]; // Base alerts (fallback)
  currentDay?: number;
  max?: number;
  className?: string;
}

const COLOR = {
  kritisk: ["red", "text-(--christmas-red)", "border-(--christmas-red)/80"],
  advarsel: ["gold", "text-(--gold)", "border-(--gold)/40"],
  info: ["blue", "text-(--cold-blue)", "border-(--neon-green)/30"],
} as const;

/** The three latest alerts under the thermometer; still, no box (design-revisjon P2 #9, #11). */
export function VarselKonsoll({
  alerts,
  currentDay,
  max = 3,
  className = "",
}: VarselKonsollProps) {
  const [dynamicAlerts, setDynamicAlerts] = useState<Varsel[]>(() =>
    typeof window !== "undefined"
      ? GameEngine.getDailyAlerts(currentDay || FØRSTE_DAG)
      : alerts,
  );

  useEffect(() => {
    requestAnimationFrame(() => {
      setDynamicAlerts(GameEngine.getDailyAlerts(currentDay || FØRSTE_DAG));
    });
  }, [currentDay]);

  return (
    <ul className={`space-y-2 text-base ${className}`} aria-label="Varsler">
      {dynamicAlerts.slice(0, max).map((alert, index) => {
        const [icon, text, border] = COLOR[alert.type] ?? COLOR.info;
        return (
          <li
            key={`alert-${index}`}
            // iPad landscape: the third alert pushed the sidebar into a scroll
            className={`min-h-11 flex items-start gap-2 px-2 py-1 border-l-2 ${border} ${index === 2 ? "[@media(max-height:800px)]:hidden" : ""}`}
          >
            <Icons.Alert size={16} color={icon} className="mt-1 shrink-0" />
            <div className="min-w-0">
              <div className={text}>{alert.tekst}</div>
              <div className="opacity-60">{alert.tidspunkt}</div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
