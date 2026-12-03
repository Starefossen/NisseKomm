/** @jest-environment node */
import { beforeEach, expect, jest, test } from "@jest/globals";

jest.mock("server-only", () => ({}));
import { _nullstillVær, hentVær, tilVær } from "../vaer";

const data = (mm: number, vind = 2, sky = 0, temp = -15) => ({
  instant: {
    details: {
      wind_speed: vind,
      cloud_area_fraction: sky,
      air_temperature: temp,
    },
  },
  next_1_hours: { details: { precipitation_amount: mm } },
});
const svar = (body: unknown, status = 200, h: Record<string, string> = {}) =>
  new Response(status === 304 ? null : JSON.stringify(body), {
    status,
    headers: h,
  });
const met = (d: unknown) => ({ properties: { timeseries: [{ data: d }] } });

beforeEach(() => {
  _nullstillVær();
  process.env.VAER_LAT = "60.3456";
  process.env.VAER_LON = "5.3399";
});

test("mapping", () => {
  expect(tilVær(data(0)).nedbør).toBe("ingen");
  expect(tilVær(data(0.2)).nedbør).toBe("lett");
  expect(tilVær(data(1)).nedbør).toBe("tung");
  expect(tilVær(data(2.5)).nedbør).toBe("storm");
  expect(tilVær(data(0.2, 10)).nedbør).toBe("storm");
  expect(tilVær(data(0, 15)).nedbør).toBe("ingen");
  expect(tilVær(data(0, 2, 80)).skydekke).toBe(0.8);
  expect(tilVær(data(0)).temperatur).toBe(-15);
});

test("cache, If-Modified-Since, failures and missing env", async () => {
  const f = jest.fn<typeof fetch>();
  global.fetch = f;
  f.mockResolvedValueOnce(svar(met(data(1)), 200, { "last-modified": "LM" }));
  const t0 = 1_000_000;
  expect((await hentVær(t0))?.nedbør).toBe("tung");
  const url = String(f.mock.calls[0][0]);
  expect(url).toContain("lat=60.35&lon=5.34");
  const h = f.mock.calls[0][1]?.headers as Record<string, string>;
  expect(h["User-Agent"]).toBe("nissekomm/1.0");
  expect((await hentVær(t0 + 60_000))?.nedbør).toBe("tung");
  expect(f).toHaveBeenCalledTimes(1);
  f.mockResolvedValueOnce(svar(null, 304));
  expect((await hentVær(t0 + 31 * 60_000))?.nedbør).toBe("tung");
  expect(
    (f.mock.calls[1][1]?.headers as Record<string, string>)[
      "If-Modified-Since"
    ],
  ).toBe("LM");
  f.mockRejectedValueOnce(new Error("nett"));
  expect((await hentVær(t0 + 62 * 60_000))?.nedbør).toBe("tung");
  _nullstillVær();
  f.mockResolvedValueOnce(svar({}, 500));
  expect(await hentVær(t0)).toBeNull();
  delete process.env.VAER_LAT;
  expect(await hentVær(t0)).toBeNull();
});
