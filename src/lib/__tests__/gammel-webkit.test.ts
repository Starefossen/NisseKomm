import { describe, it, expect } from "@jest/globals";
import { gammelWebKit } from "../gammel-webkit";

const IPAD15 =
  "Mozilla/5.0 (iPad; CPU OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1";
const IPAD15_DESKTOP =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Safari/605.1.15";
const IPHONE17 =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";
const MAC_SAFARI18 =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";
const CHROME =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

describe("gammelWebKit", () => {
  it("iOS 15 Safari gets the plain video", () => {
    expect(gammelWebKit(IPAD15)).toBe(true);
    expect(gammelWebKit(IPAD15_DESKTOP)).toBe(true);
  });
  it("iOS 17, Safari 18 and Chrome keep the canvas", () => {
    expect(gammelWebKit(IPHONE17)).toBe(false);
    expect(gammelWebKit(MAC_SAFARI18)).toBe(false);
    expect(gammelWebKit(CHROME)).toBe(false);
  });
});
