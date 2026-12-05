/** @jest-environment jsdom */
import { afterEach, beforeEach, expect, it, jest } from "@jest/globals";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { useVinduTid } from "@/lib/hendelser-hook";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;
const sendt: unknown[] = [];

beforeEach(() => {
  jest.useFakeTimers();
  sendt.length = 0;
  global.fetch = jest.fn(async (_u: unknown, o?: { body?: string }) => {
    sendt.push(...JSON.parse(String(o?.body)).hendelser);
    return new Response(null, { status: 204 });
  }) as unknown as typeof fetch;
});
afterEach(() => {
  // Fire the batch timer, so the module never keeps a handle from a dropped fake clock.
  jest.runOnlyPendingTimers();
  jest.useRealTimers();
  history.pushState(null, "", "/");
});

function Vindu() {
  useVinduTid("nissespill");
  return null;
}

it("books an open window's time every minute", async () => {
  const el = document.createElement("div");
  const root = createRoot(el);
  act(() => root.render(createElement(Vindu)));
  await act(async () => {
    jest.advanceTimersByTime(60_000); // the minute booking
    jest.advanceTimersByTime(10_000); // the batch goes out
  });
  expect(sendt).toEqual([
    expect.objectContaining({ type: "vindu", vindu: "nissespill", sek: 60 }),
  ]);
  await act(async () => {
    jest.advanceTimersByTime(70_000);
  });
  // Same session id each minute, so the server grows one row.
  const okt = (sendt as { okt?: string }[]).map((h) => h.okt);
  expect(okt[0]).toMatch(/^[a-z0-9]{16}$/);
  expect(okt[1]).toBe(okt[0]);
  act(() => root.unmount());
  await act(async () => {
    jest.advanceTimersByTime(10_000); // flush what unmount booked
  });
});
