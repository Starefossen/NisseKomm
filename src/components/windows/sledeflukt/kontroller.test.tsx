import { describe, expect, it, jest } from "@jest/globals";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { useKontroller } from "./kontroller";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

describe("useKontroller", () => {
  it("pauses when a touch screen is turned to portrait, and never resumes by itself", () => {
    const lyttere = new Set<(e: { matches: boolean }) => void>();
    const mql = {
      matches: false,
      addEventListener: (_: string, f: (e: { matches: boolean }) => void) =>
        lyttere.add(f),
      removeEventListener: (_: string, f: (e: { matches: boolean }) => void) =>
        lyttere.delete(f),
    };
    const matchMedia = jest.fn<(q: string) => typeof mql>(() => mql);
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: matchMedia,
    });
    const påPause = jest.fn();
    const Prøve = () => {
      useKontroller(
        () => true,
        () => {},
        påPause,
      );
      return null;
    };
    const root = createRoot(document.createElement("div"));
    act(() => root.render(<Prøve />));
    expect(matchMedia).toHaveBeenCalledWith(
      "(orientation: portrait) and (pointer: coarse)",
    );
    expect(lyttere.size).toBe(1);

    for (const f of lyttere) f({ matches: true });
    expect(påPause).toHaveBeenCalledTimes(1);
    for (const f of lyttere) f({ matches: false });
    expect(påPause).toHaveBeenCalledTimes(1);

    act(() => root.unmount());
    expect(lyttere.size).toBe(0);
  });
});
