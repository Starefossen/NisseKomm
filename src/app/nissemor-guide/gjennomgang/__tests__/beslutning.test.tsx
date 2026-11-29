import {
  afterEach,
  beforeEach,
  describe,
  it,
  expect,
  jest,
} from "@jest/globals";
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { Beslutning } from "@/lib/beslutninger";
import type { Sesong } from "../../_kveld/felles";
import type { Data } from "../celle";
import type { KoServer } from "../ko";

const push = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, ...p }: { children: ReactNode; href: string }) => (
    <a {...p}>{children}</a>
  ),
}));
jest.mock("../celle", () => ({
  useKo: () => ({
    liste: [],
    ko: {
      venter: [
        { id: "beslutning/a", tittel: "", hva: "", type: "beslutning" },
        { id: "beslutning/b", tittel: "", hva: "", type: "beslutning" },
      ],
    },
  }),
}));

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const NESTE = "/nissemor-guide/gjennomgang?id=beslutning%2Fb&k=venter";
const b: Beslutning = {
  slug: "a",
  spørsmål: "Hva?",
  kontekst: "Fordi.",
  lenker: [],
  valg: ["Ja", "Nei"],
  av: "agent:test",
  opprettet: "2026-11-29T00:00:00.000Z",
};

let server: KoServer;
let el: HTMLElement;
let rot: ReturnType<typeof createRoot>;
const tegn = async () => {
  // After the mocks: @jest/globals' jest.mock is not hoisted above imports.
  const { BeslutningVisning } = await import("../beslutning");
  await act(async () =>
    rot.render(
      <BeslutningVisning
        id="beslutning/a"
        sesong={{} as Sesong}
        d={
          {
            server,
            settServer: (f: (s: KoServer) => KoServer) => {
              server = f(server);
            },
          } as unknown as Data
        }
      />,
    ),
  );
};
const klikk = (x: Element) =>
  act(async () => {
    x.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true }),
    );
  });
const sendt = () =>
  (global.fetch as jest.Mock).mock.calls.map(([, i]) =>
    JSON.parse((i as RequestInit).body as string),
  );
const svar = (ok: boolean) =>
  jest.fn(async (_u: string, i: RequestInit) => {
    const { valg } = JSON.parse(i.body as string);
    return {
      ok,
      text: async () => "Serverfeil",
      json: async () => ({
        beslutning: { ...b, svar: { valg, av: "hans", dato: "2026-11-29" } },
      }),
    };
  });

beforeEach(async () => {
  push.mockClear();
  server = { beslutninger: [b] } as KoServer;
  global.fetch = svar(true) as unknown as typeof fetch;
  el = document.body.appendChild(document.createElement("div"));
  rot = createRoot(el);
  await tegn();
});
// The view listens on window: an old one left mounted would answer the next test's keys.
afterEach(() => act(async () => rot.unmount()));

// Hans: «Beslutninger are not saved when clicking next?»
describe("a picked option is never lost on the way out", () => {
  it("«Neste» saves the pick, then opens the next line", async () => {
    await klikk(el.querySelectorAll("ol button")[1]);
    await klikk(el.querySelector('[data-testid="neste"]')!);
    expect(sendt()).toEqual([{ id: "beslutning/a", valg: 1, hvorfor: "" }]);
    expect(server.beslutninger![0].svar?.valg).toBe(1);
    expect(push).toHaveBeenCalledWith(NESTE);
  });

  it("N saves the pick too, and twice N is one save", async () => {
    await klikk(el.querySelectorAll("ol button")[0]);
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "n" }));
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "n" }));
    });
    expect(sendt()).toEqual([{ id: "beslutning/a", valg: 0, hvorfor: "" }]);
    expect(push).toHaveBeenCalledWith(NESTE);
  });

  it("«Tilbake til køen» saves the pick", async () => {
    await klikk(el.querySelectorAll("ol button")[1]);
    await klikk(el.querySelector("a")!);
    expect(sendt()).toHaveLength(1);
    expect(push).toHaveBeenCalledWith("/nissemor-guide/gjennomgang");
  });

  it("a failed save stays on the page and says so", async () => {
    global.fetch = svar(false) as unknown as typeof fetch;
    await klikk(el.querySelectorAll("ol button")[1]);
    await klikk(el.querySelector('[data-testid="neste"]')!);
    expect(push).not.toHaveBeenCalled();
    expect(el.textContent).toContain("Serverfeil");
  });

  it("nothing picked: «Neste» is a plain link and saves nothing", async () => {
    const ev = new MouseEvent("click", { bubbles: true, cancelable: true });
    await act(async () => {
      el.querySelector('[data-testid="neste"]')!.dispatchEvent(ev);
    });
    expect(ev.defaultPrevented).toBe(false);
    expect(sendt()).toEqual([]);
  });
});
