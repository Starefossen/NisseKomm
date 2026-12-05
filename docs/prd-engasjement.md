# PRD: Engasjement og framdrift

Status: utkast 5.12.2026. Beslutningen står i `docs/beslutninger.md:269` («hendelseslogg»). Dette dokumentet beskriver hva som skal bygges, ikke kode.

## 1. Mål og ikke-mål

**Mål.** Foreldrene og agentene skal se hva barna gjør i NisseKomm, uten å spørre dem:

- hvilke deler som treffer, og hvilke som blir liggende
- hvor vanskelige gåtene er
- hva barna utforsker: NisseNet, Ugleposten, Sledeflukt og fri flyging, Snøfall TV, sideoppdrag
- framdrift i Ugleposten og minispillene
- at agentene (Varden, guide-agenter) vet hvordan dagen gikk før de svarer

Hver kveld skal guiden svare på fire spørsmål:

1. Hva åpnet de i dag?
2. Hva hoppet de over (låst opp i dag, men ikke rørt)?
3. Hvor står de fast (feil koder, hint, uløste gåter i Ugleposten)?
4. Hvem spilte?

**Ikke-mål.**

- Ingen klikklogg. Vi logger steder og utfall, ikke hvert trykk.
- Aldri koder eller kodeforsøk i klartekst, verken riktige eller feil.
- Ingen nytt grensesnitt for barna (ingen «hvem er du?»-spørsmål).
- Ingen migrering av eksisterende synkede nøkler midt i sesongen. Full hendelsesbasert lagring er notert for 2027 i `docs/ideer-2027.md`.
- Ingen analyse på tvers av familier; det finnes bare én familie.

## 2. Brukere

| Bruker                                | Hva de trenger                                                                | Tilgang                                                     |
| ------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Hans og Nissemor                      | Kveldsbilde i dagvisningen, sesongbilde i Sesongkart, én linje i kveldspushen | Guide-økt (forelder, lan)                                   |
| Agenter (guide, generering)           | Rå hendelser og ferdig lesemodell                                             | MCP med foreldre-Bearer: `get_framdrift`, `list_hendelser`  |
| Varden                                | Kort sammendrag av dagen                                                      | Bare sammendrag i eksisterende kontekst, aldri rå hendelser |
| Barna (Kristian 12, Håkon 9, Hanna 5) | Ingenting nytt. De skriver hendelser uten å vite det                          | Barneøkt skriver, leser aldri                               |

## 3. Hendelseskatalog

Regel: logg bare det synket tilstand ikke alt har. Løste dager, symboler, brev, sledeforsøk og Ugleposten-lagring finnes alt i synkede nøkler (`src/lib/state-merge.ts:7-30`) og leses derfra.

Felles felt på alle hendelser: `id` (server), `t` (servertid), `dag` (spilldag fra `effektivDag()` på serveren), `type`, `skjerm` (`GameEngine.getSkjermId()`), `spiller` (navn eller tomt). Kolonnen «Spiller kjent?» sier om appen alt vet hvem som spiller der.

| Hendelse (`type`) | Utløses i                                      | Ekstra felt                                                    | Spiller kjent?                |
| ----------------- | ---------------------------------------------- | -------------------------------------------------------------- | ----------------------------- |
| `innlogging`      | barnas innlogging (auth-ruten, serverside)     | ingen                                                          | Nei                           |
| `vindu`           | når et vindu lukkes eller siden skjules        | `vindu` (id fra `opplasinger.ts`), `sek` (avrundet, maks 3600) | Bare SLEDEFLUKT og Ugleposten |
| `video_ferdig`    | `GameEngine.markJuliusVideoWatched`            | `video` (`dag-NN`)                                             | Nei                           |
| `epost_lest`      | første gang en e-post åpnes                    | `epost` (dag)                                                  | Nei                           |
| `nissenet_fil`    | NisseNet, når en fil åpnes                     | `fil` (sti fra data, ikke fritekst)                            | Nei                           |
| `ugle_scene`      | `motor.ts`, scenebytte                         | `kap`, `scene`                                                 | Ja (`EventyrSave.skjerm`)     |
| `ugle_gaate`      | `motor.ts`, gåte løst eller feil               | `kap`, `gaate`, `utfall` (`løst`/`feil`)                       | Ja                            |
| `slede_tur`       | `GameEngine.recordSledeResultat`               | `etappe`, `poeng`, `fullført`                                  | Ja (`getSledeSpiller`)        |
| `fri_sted`        | fri flyging, «oppdaget»                        | `sted` (id fra `STEDER`)                                       | Ja                            |
| `tv_kanal`        | Snøfall TV, kanalbytte                         | `kanal` (K1–K4)                                                | Nei                           |
| `kode`            | serveren i `POST /api/kode` (`lib/kode.ts`)    | `utfall` (`løst`/`feil`/`bonus`)                               | Nei                           |
| `hint`            | guidens Hint-fold («gitt») og 19:00-hintpushen | `kilde` (`forelder`/`push`)                                    | Nei                           |

`kode` og `innlogging` skrives av serveren selv, så de er til å stole på. Resten kommer fra barnas nettleser og er bare et hint om hva som skjedde (se 4.4).

Der spiller ikke er kjent, viser alle visninger «familien».

## 4. Lagring og lesemodell

### 4.1 Hendelseslager

Én ny lagringsplass på serveren, ved siden av de synkede nøklene:

- **Postgres:** tabell `hendelser (id bigserial, t timestamptz, sesong int, dag smallint, type text, skjerm text, spiller text, data jsonb)`, indeks på `(sesong, dag)`. Opprettes som `kv_arkiv` i `src/lib/db.ts:399`.
- **Dev og test:** samme grensesnitt i minnelageret og i `DEV_STORE_FILE`, slik `sesonglogg` gjør (`src/lib/sesonglogg.ts:94-97` skriver under `store.låst`).
- `Store` (`src/lib/db.ts:69`) får to metoder: `leggTilHendelser(liste)` og `lesHendelser({sesong, fraDag, tilDag, type?, grense})`. Ingen andre filer snakker med tabellen.
- Ikke en synket nøkkel. Ingen merge-regel, ingen 409, ingen rebase.

### 4.2 Tak og grenser

- Maks 20 000 hendelser per sesong. Over taket slettes de eldste `vindu`-hendelsene først; `kode`, `innlogging` og `slede_tur` slettes aldri før arkiv.
- Klienten samler hendelser og sender dem i bunter (maks 50 per kall, maks 16 KB som andre JSON-kropper).
- `POST /api/hendelser`: maks 30 kall per minutt per økt via `store.hit`, som `klientfeil` gjør (`src/app/api/klientfeil/route.ts:25`).
- Samme `vindu` fra samme skjerm innen 5 sekunder slås sammen.

### 4.3 Én lesemodell: `src/lib/framdrift.ts`

Den eneste kilden for guiden, Sesongkart, push og agenter. Den leser synket tilstand og hendelser, og gir:

- `dagBilde(dag)`: åpnet, hoppet over, står fast, hvem spilte (de fire kveldsspørsmålene)
- `sesongBilde()`: dagens `sesongFramdrift` pluss Engasjement-sporet
- `kveldLinje(dag)`: én linje til pushen
- `sammendrag(dag)`: kort tekst til Varden

`sesongFramdrift` (`src/lib/guide-sesong.ts:1087`) flyttes inn bak `framdrift.ts`. I dag har den én bruker, `src/app/api/guide/sesongkart/route.ts:12`, som bytter til `sesongBilde()`. Typen `SesongFramdrift` (`src/lib/guide-sesong.ts:1183`) følger med.

«Hoppet over» = alt `getOpplasinger` sier ble låst opp i dag, minus vinduer med en `vindu`-hendelse i dag.

### 4.4 Tillitsgrense

Barneøkten skriver hendelser. Alt den sender er utrygt:

| Inndata                                            | Hvem styrer den            | Regel                                                                                                                      |
| -------------------------------------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `type`                                             | barnas nettleser           | Bare typene i katalogen. Ukjent type: avvis hele bunten (400)                                                              |
| `dag`                                              | ingen; serveren setter den | Klientens `dag` ignoreres                                                                                                  |
| `t`                                                | ingen; serveren setter den | Klientens tid ignoreres                                                                                                    |
| `vindu`, `fil`, `scene`, `sted`, `etappe`, `kanal` | nettleseren                | Må finnes i listen fra data (`opplasinger.ts`, kapitler, `STEDER`, `ETAPPER`, kanaler). Ellers avvis                       |
| `sek`, `poeng`                                     | nettleseren                | Heltall i fast område, ellers avvis                                                                                        |
| `spiller`                                          | nettleseren                | Bare navn fra `SPILLERE`, ellers tomt                                                                                      |
| fritekst                                           | ingen                      | Finnes ikke. Ingen felt tar fri tekst                                                                                      |
| koder                                              | ingen                      | `kode`-hendelsen skrives bare av `/api/kode` på serveren og har aldri kodetekst. Klientens `kode`- og `hint`-typer avvises |

Feiler lageret (Postgres nede), svarer ruten 204 og logger en advarsel. Spillet stopper aldri for en hendelse.

## 5. Visninger (alle i v1)

1. **Sesongkart: Engasjement-spor.** Ny rad under de andre sporene. Per dag: antall vinduer åpnet, minutter, ✗-tall for feil koder, ◇ for hint. Ingen hendelser for en dag før loggen kom: «–» (ukjent), aldri 0.
2. **«I dag»-kort i dagvisningen** (`/nissemor-guide/dag/[n]`). Fire linjer, én per kveldsspørsmål. Vises under sjekklisten. Ikke bak «Vis vurdering».
3. **Kveldspushen 20:00.** Én ekstra linje fra `kveldLinje(dag)`, for eksempel «Åpnet fem vinduer, to feil». Linjen går gjennom `trygg` (`src/lib/notify/push.ts:190-192`): ingen navn, koder, tall eller anførselstegn. Merk at `trygg` stopper sifre, så linjen må skrive tall med ord eller utelate dem. Feiler `trygg`, sløyfes linjen.

## 6. MCP

To nye verktøy i `src/lib/mcp/tools.ts`, foreldre-Bearer, lan, som `list_sesonglogg` (`src/lib/mcp/tools.ts:1085`):

- `get_framdrift {dag?}`: `dagBilde` og `sesongBilde` fra `framdrift.ts`.
- `list_hendelser {dag?, type?, siden?, grense?}`: rå hendelser, maks 500 per kall.

Varden (`get_kid_context`) får bare `sammendrag(dag)`, maks 300 tegn, og aldri for en uløst dag noe som kan avsløre løsningen.

## 7. Personvern

- Navnene på barna lagres bare i `spiller`, og bare der appen alt vet det. De går aldri til nettleserbunter (navneloaderen gjelder fortsatt) eller til push.
- Ingen IP, ingen user agent i hendelser.
- Barna leser aldri egne hendelser. Ingen kid-rute gir dem ut.
- `PARENT_KEYS` (`src/lib/storage-adapter.ts:130`) er ikke berørt, fordi hendelser ikke er synket.

## 8. Arkiv

- Hendelser lever sesongen ut.
- Etter romjul (31.1, `sesongFase()` = stengt) legger sesongarkivet (`arkiverOgNullstill`, brukt i `src/lib/mcp/tools.ts:1283`) ved et sammendrag fra `sesongBilde()` og alle hendelser i snapshotet. Deretter tømmes tabellen for den sesongen.
- Nullstilling midt i sesongen arkiverer hendelsene som resten av tilstanden.

## 9. Akseptansekriterier

| Kveldsspørsmål      | Godkjent når                                                                                                                      |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Hva åpnet de i dag? | Etter at et barn har åpnet NisseMail og Ugleposten på dag N, viser «I dag»-kortet og `get_framdrift {dag: N}` begge, med minutter |
| Hva hoppet de over? | Et vindu låst opp på dag N uten `vindu`-hendelse står under «hoppet over»; åpnes det, forsvinner det ved neste henting            |
| Hvor står de fast?  | Tre feil koder, ett hint gitt og en uløst Ugleposten-gåte med to feil vises alle, uten kodetekst                                  |
| Hvem spilte?        | En sledetur valgt av Kristian vises som «Kristian»; en NisseNet-fil vises som «familien»                                          |

## 10. Testplan

Enhetstester i `src/lib/__tests__/framdrift.test.ts` og `hendelser.test.ts`:

- lesemodellen mot en kjent tilstand pluss kjente hendelser gir de fire svarene
- `sesongBilde()` gir det samme som dagens `sesongFramdrift` for tilstand uten hendelser
- `kodelekkasje`: ingen kodetekst i noen hendelse, i `list_hendelser` eller i `kveldLinje`
- `push.test.ts` utvides: `kveldLinje` går gjennom `trygg`
- `uke1-laast.test.ts` er grønn uten `UKE1_LAAS=oppdater`

Én mutasjonstest per vakt. Hver test skal feile når vakten fjernes:

| Vakt                            | Test som skal feile                                   |
| ------------------------------- | ----------------------------------------------------- |
| ukjent `type` avvises           | POST med `type: "x"` gir 400                          |
| klientens `kode`-type avvises   | POST med `type: "kode"` gir 400                       |
| `dag` og `t` settes av serveren | POST med `dag: 24` på dag 5 lagres som dag 5          |
| id-er sjekkes mot data          | `vindu: "finnesikke"` gir 400                         |
| `spiller` mot `SPILLERE`        | `spiller: "Ola"` lagres tomt                          |
| størrelsestak                   | 51 hendelser eller 17 KB gir 413                      |
| hastighetsgrense                | kall nummer 31 i samme minutt gir 429                 |
| tak per sesong                  | 20 001 hendelser: eldste `vindu` borte, `kode` intakt |
| skriving under `store.låst`     | to samtidige bunter: alle hendelser lagres            |
| bare foreldre leser             | `list_hendelser` og `GET` med barneøkt gir 401/403    |
| ukjent ≠ 0                      | dag uten hendelser før loggstart gir «–», ikke 0      |
| `trygg` på pushlinjen           | linje med navn sløyfes                                |

Ende-til-ende: gjennomspillingen (`gjennomspilling`) får et steg som åpner et vindu og sjekker at «I dag»-kortet viser det.

## 11. Kjente feilklasser

- **Kappløp.** To skjermer sender samtidig: skriv under `store.låst` eller med én `INSERT` per bunt. Taket håndheves i samme transaksjon.
- **Gamle svar.** Guiden henter igjen ved fokus. Et svar eldre enn forrige skal forkastes, slik `useData` gjør i Gjennomgang.
- **Alle brukere av `sesongFramdrift`.** I dag bare `src/app/api/guide/sesongkart/route.ts:12`. Søk etter `sesongFramdrift` og `SesongFramdrift` før flyttingen; ingen skal importere fra `guide-sesong.ts` etterpå.
- **Ukjent er ikke 0.** Dager 2–5 har ingen hendelser fordi loggen ikke fantes. Vis «–» og teksten «logget fra dag N».
- **Gamle data uten hendelser.** Løste dager, sledeforsøk og Ugleposten leses fortsatt fra synket tilstand. Hendelser legger bare til.
- **Uke 1 er låst.** Instrumentering legges i komponenter og motor, aldri i hashet innhold (quest-data, varsler, NisseNet-filer, manus).
- **Frakoblet skjerm.** Hendelser som ikke kan sendes, holdes i minnet og sendes ved neste kall. Ingen localStorage-kø; et tap er akseptabelt.
- **Begge OS-er.** `vindu`-tid måles med `visibilitychange` og `pagehide`, og sendes med `sendBeacon`. iOS 15 på stuekiosken sender ikke hendelser (kiosken har ikke barneøkt).

## 12. Utrulling

1. Lager og rute bak tom katalog (ingen klient sender). Deploy.
2. Serverhendelser (`kode`, `innlogging`, `hint`). Deploy, sjekk tabellen.
3. Klienthendelser, ett vindu om gangen. Deploy.
4. `framdrift.ts` og flytting av `sesongFramdrift`. Sesongkart skal se likt ut.
5. Visninger og MCP. Pushlinjen sist.

Bygges etter at skjerm-iframen er verifisert (`docs/beslutninger.md:269`). Hvert steg kan rulles tilbake uten datatap, fordi ingen synket nøkkel endres.

## 13. Åpne spørsmål

1. Hvor lenge skal et vindu være åpent før det teller som «åpnet»? Forslag: 10 sekunder.
2. Tak på 20 000 per sesong: nok, eller for mye for Postgres-oppsettet på Varden?
3. Skal Hanna (5) med i «hvem spilte»? I dag finnes hun bare som brevskriver, ikke i `SPILLERE`.
4. Skal hint gitt muntlig (uten guiden) kunne registreres med ett trykk i Hint-folden?
