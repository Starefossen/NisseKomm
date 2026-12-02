import { skjultRune } from "@/lib/runeorden";
import { Utskrift } from "../Utskrift";
import { Prikker, Ruter } from "./felles";

// Order comes only from the sound, so the cells carry no numbers. The mug piece is the decoy: rune only at A.
// ❄ cells carry their code rune only when it is new that day (none on day 12).
const BITER = [
  { hvor: "dypeste glass", celler: [null, "E"], runer: ["M", "E"], prikker: 1 },
  {
    hvor: "midterste glass",
    celler: [null, "O"],
    runer: ["L", "O"],
    prikker: 2,
  },
  {
    hvor: "lyseste glass",
    celler: [null, null],
    runer: ["D", "I"],
    prikker: 3,
  },
  { hvor: "kruset", celler: [null, "A"], runer: undefined, prikker: 0 },
];

export default function Dag12FrostlappTredelt() {
  return (
    <Utskrift
      navn="dag12-frostlapp-tredelt"
      papir="tykt"
      tosidig
      deler={[
        {
          str: "A7",
          antall: BITER.length,
          forside: (i) => (
            <div className="h-full flex items-center justify-center font-retro">
              <Ruter
                celler={BITER[i].celler}
                runer={BITER[i].runer?.map(
                  (l, j) => BITER[i].celler[j] ?? skjultRune(12, l),
                )}
                storrelse="w-[28mm] h-[40mm]"
              />
            </div>
          ),
          bakside: (i) =>
            BITER[i].prikker > 0 && (
              // Fallback only: small and in a corner, so the sound stays the way to the order.
              <div className="h-full flex items-end justify-end p-[3mm]">
                <Prikker n={BITER[i].prikker} liten />
              </div>
            ),
        },
      ]}
      instruks={{
        klipp:
          "fire biter. De tre ekte har små prikker 1–3 i hjørnet bak (reserve); kruset har ingen.",
        hvor: `Kvelden før dag 12: teip bitene nederst på utsiden med forsiden inn. Prikkene på biten viser hvor: ${BITER.map((b) => `${b.prikker || "ingen"} prikk${b.prikker === 1 ? "" : "er"} på ${b.hvor}`).join(", ")}.`,
      }}
    />
  );
}
