import type { ComponentType } from "react";
import Alfabetstrimmel from "./dager01-12/alfabetstrimmel";
import Dag02Ferdskriver from "./dager01-12/dag02-ferdskriver";
import Dag02Flylogg from "./dager01-12/dag02-flylogg";
import Dag02Frakt from "./dager01-12/dag02-frakt";
import Dag02Linjekort from "./dager01-12/dag02-linjekort";
import Dag02Tradkort from "./dager01-12/dag02-tradkort";
import Dag03Frostlapp from "./dager01-12/dag03-frostlapp";
import Dag04Skokort from "./dager01-12/dag04-skokort";
import Dag05Brevfugl from "./dager01-12/dag05-brevfugl";
import Dag06Silhuetter from "./dager01-12/dag06-silhuetter";
import Dag07Frostlapp from "./dager01-12/dag07-frostlapp";
import Dag08Lampekort from "./dager01-12/dag08-lamper";
import Dag09Krystallark from "./dager01-12/dag09-krystallark";
import Dag10Fargekort from "./dager01-12/dag10-fargekort";
import Dag10Testark from "./dager01-12/dag10-testark";
import Dag11Tallkort from "./dager01-12/dag11-tallkort";
import Dag12FrostlappTredelt from "./dager01-12/dag12-frostlapp-tredelt";
import RunerFasit from "./dager01-12/runer-fasit";
import Runetavle from "./dager01-12/runetavle";
import Operasjonsbrett from "./dager01-12/operasjonsbrett";
import Milepaeler from "./dager01-12/milepaeler";
import RodfilterRamme from "./dager01-12/rodfilter-ramme";
import Dag13Krydderkort from "./dager13-16/dag13-krydderkort";
import Dag13Gravskilt from "./dager13-16/dag13-gravskilt";
import Dag14Brettark from "./dager13-16/dag14-brettark";
import Dag14Serviettfugl from "./dager13-16/dag14-serviettfugl";
import Dag15Redskapskort from "./dager13-16/dag15-redskapskort";
import Dag16Hyllelapper from "./dager13-16/dag16-hyllelapper";

/** Printables in the <Utskrift> frame (days 1–16), per docs/gaater-2026.md; served by [fil]/page.tsx. */
export const SIDER_01_12: Record<string, ComponentType> = {
  alfabetstrimmel: Alfabetstrimmel,
  "dag02-ferdskriver": Dag02Ferdskriver,
  "dag02-flylogg": Dag02Flylogg,
  "dag02-frakt": Dag02Frakt,
  "dag02-linjekort": Dag02Linjekort,
  "dag02-tradkort": Dag02Tradkort,
  "dag03-frostlapp": Dag03Frostlapp,
  "dag04-skokort": Dag04Skokort,
  "dag05-brevfugl": Dag05Brevfugl,
  "dag06-silhuetter": Dag06Silhuetter,
  "dag07-frostlapp": Dag07Frostlapp,
  "dag08-lamper": Dag08Lampekort,
  "dag09-krystallark": Dag09Krystallark,
  "dag10-fargekort": Dag10Fargekort,
  "dag10-testark": Dag10Testark,
  "dag11-tallkort": Dag11Tallkort,
  "dag12-frostlapp-tredelt": Dag12FrostlappTredelt,
  "dag13-krydderkort": Dag13Krydderkort,
  "dag13-gravskilt": Dag13Gravskilt,
  "dag14-brettark": Dag14Brettark,
  "dag14-serviettfugl": Dag14Serviettfugl,
  "dag15-redskapskort": Dag15Redskapskort,
  "dag16-hyllelapper": Dag16Hyllelapper,
  operasjonsbrett: Operasjonsbrett,
  milepaeler: Milepaeler,
  "rodfilter-ramme": RodfilterRamme,
  runetavle: Runetavle,
  "runer-fasit": RunerFasit,
};
