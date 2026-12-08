import { describe, it, expect, jest } from "@jest/globals";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { NisseMusikk, stoppNisseMusikk } from "../NisseMusikk";
import { setTimeOverride } from "@/lib/date-utils";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

describe("NisseMusikk i bakgrunnen", () => {
  it("spiller videre når vinduet lukkes, og MUSIKK av stopper den", () => {
    const proto = window.HTMLMediaElement.prototype;
    const pause = jest.fn();
    proto.pause = pause;
    proto.play = jest.fn(() => Promise.resolve());
    global.fetch = jest.fn(() =>
      Promise.resolve({ ok: false } as Response),
    ) as typeof fetch;
    setTimeOverride({ month: 12, day: 8, hour: 8, minute: 0 });
    const el = document.createElement("div");
    const root = createRoot(el);
    act(() => root.render(<NisseMusikk onClose={() => {}} autoPlay />));
    expect(proto.play).toHaveBeenCalled();
    pause.mockClear();
    act(() => root.unmount());
    expect(pause).not.toHaveBeenCalled();
    stoppNisseMusikk();
    expect(pause).toHaveBeenCalledTimes(1);
  });
});
