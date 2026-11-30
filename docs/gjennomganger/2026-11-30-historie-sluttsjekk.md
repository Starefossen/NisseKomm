# Historie 2026: sluttsjekk før sesongstart

30. november 2026. Fem lesere gikk gjennom historien: helheten, dag 2–8, dag 9–15, dag 16–21 og dag 22–24 med finalen. De fant 44 feil og 27 smakssaker; flere av dem er samme sak sett fra to sider. Denne rapporten samler funnene og sier hva som er rettet.

Rettet på grenen `historie-retting`: alt som bare er tekst eller kode, og som ikke endrer hva som skjer i historien eller hvordan en gåte løses. Commitene er `eaefe87` (dagbok, frost, flylogg, K3, TV-etikett), `b741790` (entiteter) og `8f19ad6` (mail, PS, gåter, guide og baking).

Ikke rettet: alt som krever nytt opptak, som endrer veien til en kode, eller som endrer meningen i en låst mail. Det står som «til Hans», med lenke til beslutningen der det er et valg.

Ingen betalte kall er gjort. Ingen Julius-video eller radioklipp er rørt.

## Helheten

| #   | Feil                                                                                             | Status                                                                                         |
| --- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| F1  | Kulde er inne i huset dag 9 og 11, men «når huset» først dag 21                                  | til Hans: beslutning/sluttsjekk-kulde-i-huset-dag-9-og-11                                      |
| F2  | Rampenissens dagbok i NisseNet har «Dag 1» og den gamle dag 2                                    | rettet `eaefe87`                                                                               |
| F3  | Frostgraden stiger til 68 % dag 19, natten alle sier var stille                                  | rettet `eaefe87`: 50 → 42 (tabell, test, app-tekster, storyboard)                              |
| F4  | Ugleposten K3 sier «i mange år», hovedhistorien sier ett år                                      | rettet `eaefe87`: «I et heilt år.»                                                             |
| F5  | Julius synger «andre forsøk» dag 9, men første forsøk forsvant med den gamle dag 2               | til Hans: beslutning/sluttsjekk-morgensangen-forste-forsok                                     |
| F6  | Dagboka sier at Rampenissen sov natt til 21., radioen sier at han sto vakt                       | rettet `eaefe87`: «Jeg sto vakt med lua på. Vispen også.»                                      |
| F7  | Fargesamlerens ark sier at fjoråret ikke er kanon, og «mange hundre år siden» passer ikke med IQ | første del rettet `b741790`; årstallet til Hans: beslutning/sluttsjekk-fargesamleren-hundre-ar |

Dagboka: de tre leserne foreslo tre ulike tekster. Valgt: «Dag 2: Landet. Mykt. Gult. Sier ikke mer.» og «Dag 3: Det smalt i Snøfall i går kveld. Måtte roe meg ned. Pusset tennene. Det ble kunst. På speilet.» 2. desember vises bare det første avsnittet. «Tre sikringer» er ikke tatt med, fordi det hører til valget om dag 5.

## Dag 2–8

| #   | Feil                                                                                  | Status                                                              |
| --- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 1   | Dag 5: tallet «tre» står ikke på skjermen når barna trenger det, og hintet peker feil | til Hans: beslutning/sluttsjekk-dag-5-tallet-tre                    |
| 2   | Dag 2: flyloggen åpner linjen 30.11                                                   | rettet `eaefe87`: 01.12 23:52 og 23:58. Arket må skrives ut på nytt |
| 3   | Dagboka (samme som F2)                                                                | rettet `eaefe87`                                                    |
| 4   | Dag 2: PS sier «se-vitamin»                                                           | rettet `8f19ad6`: «C-vitamin»                                       |
| 5   | Dag 7: mailen sier at Brevfugler er åpen før koden                                    | rettet `8f19ad6`: «Når koden er inne, åpner Brevfugler også.»       |
| 6   | Dag 6: hint 3 peker på segment 3 og 4                                                 | rettet `8f19ad6`: segment 4 og 5                                    |
| 7   | Dag 3 og 6: «Rom» i guiden peker feil                                                 | rettet `8f19ad6`: badet (dag 3), gangen og kjøkkenbordet (dag 6)    |
| 8   | Dag 6: «mobillykt» i materiallista, «den lille lampen» hos barna                      | rettet `8f19ad6`: liten lommelykt som ligger i rullen over natta    |
| 9   | Dag 5: feil bokstavrekke i reserven for «feil vei»                                    | rettet `8f19ad6`                                                    |
| 10  | Dag 2: «mandag kveld» på linjekortet og «NEDSTIGNING 01.12» i gåtedokumentet          | rettet `8f19ad6`: tirsdag kveld 1. desember og 02.12                |
| 11  | Dag 3, 4, 6 og 7: guiden beskriver flere tegn på kortene enn utskriftene har          | rettet `8f19ad6`: teksten følger utskriftene                        |

Dag 3 bygger på at badet har vindu (symbolkortet ligger i vinduskarmen der). Har det ikke det, må kortet og sjekklista flyttes til stua.

## Dag 9–15

| #   | Feil                                                                              | Status                                                                              |
| --- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| 1   | Julius dag 13 har ingen video i bruk; dag 9, 10 og 12 har godkjente kandidater    | til Hans: «Ta i bruk» dag 9 v2, dag 10 v2, dag 12 v2 og dag 13 v5 i Gjennomgang     |
| 2   | Dag 11: «kanal 4 på 75,0», men hjulet går fra 80 til 100                          | rettet `8f19ad6`: løftet er tatt ut (se under)                                      |
| 3   | Dag 12: mailen sier bord, streken sier gulv                                       | til Hans: beslutning/sluttsjekk-dag-12-bord-eller-gulv                              |
| 4   | Dag 12: prikkene bak lappene røper rekkefølgen                                    | til Hans: beslutning/sluttsjekk-dag-12-prikkene                                     |
| 5   | Dagboka (samme som F2)                                                            | rettet `eaefe87`                                                                    |
| 6   | Radio dag 14 takker for krydderet, men ingen tekst dag 13 sier at det kom tilbake | rettet `8f19ad6`: PS dag 13 sier at krydderet er tilbake i skapet. Klippet er urørt |
| 7   | Dag 14: «Rom» sier stuebordet, arket ligger i kjøkkenvasken                       | rettet `8f19ad6`                                                                    |
| 8   | Dag 14: guiden sier at arket har tegn                                             | rettet `8f19ad6`: «uten tegn»                                                       |
| 9   | Dag 15: kalenderlinjen sier at IQ sa én setning, mailen at han ikke har sagt noe  | rettet `eaefe87`                                                                    |
| 10  | Snøfall TV sier «KRYSTALLGROTTEN» fra dag 14, grotta får navn dag 15              | rettet `eaefe87`                                                                    |
| 11  | Fargesamlerens ark (samme som F7)                                                 | rettet `b741790`                                                                    |

Dag 11 og 75,0: oppdraget var å velge en frekvens innenfor hjulet. Det er ikke gjort, fordi ingen kode gjør noe på noen frekvens den dagen: kanal 4 kommer tilbake når koden er inne. En ny frekvens ville vært et nytt løfte uten innhold. «Lek etterpå: kanal 4 på 75,0» er derfor strøket i guiden, og IQs replikk i NisseNet-fila er «Den som finner oss igjen, får kanal 4 tilbake.» HUD-linjene «BILDET KLARNER» (dag 11) og «SIGNAL MOTTATT FRA GROTTEN» (dag 17) er merket «ikke bygd» i app-tekstene.

## Dag 16–21

| #   | Feil                                                                         | Status                                                                       |
| --- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 1   | Julius dag 18 segment 2 har gammel tekst («over Nordtoppen», «lua hans»)     | til Hans: beslutning/sluttsjekk-julius-18-segment-2 (video/julius/dag-18#s2) |
| 2   | Dag 17: mailen ber barna klikke på himmelen, men det finnes ingen klikkflate | rettet `8f19ad6`: «Se på himmelen på kanal 1 etterpå.»                       |
| 3   | Julius dag 20 segment 2: «ikke» høres kanskje ikke                           | til Hans: lytt (se «Lytt før start»)                                         |
| 4   | Julius dag 18 segment 3: dagens brikke er uklar i opptaket                   | til Hans: lytt, tas med i beslutningen om 18-2                               |
| 5   | Dag 17: reserven viser til kortene fra «dag 4 og 1»                          | rettet `8f19ad6`: dag 4 og 2                                                 |
| 6   | Storyboardet har gammel PS dag 17 og gammel strek dag 20                     | rettet `8f19ad6`                                                             |

## Dag 22–24 og finalen

| #   | Feil                                                                         | Status                                                                               |
| --- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| 1   | Dag 23: «Tallene er skrevet slik IQ skriver dem» viser til en dag som er ute | til Hans: beslutning/sluttsjekk-dag-23-tallene-til-iq                                |
| 2   | Dagboka (samme som F2)                                                       | rettet `eaefe87`                                                                     |
| 3   | Julius dag 22 segment 4: regelen kan høres feil ut                           | til Hans: lytt (se «Lytt før start»)                                                 |
| 4   | Julius dag 24 er ikke laget; fotoet av krystallene mangler                   | til Hans: foto først (`assets/objects/krystall/foto.jpg`), så fem segmenter (betalt) |
| 5   | Dag 22: mailen takker Håkon for sokker han ikke har funnet ennå              | rettet `8f19ad6`: «Håkon: finn sokk 1 og 2.» (se under)                              |
| 6   | Dag 23: «i natt» om kvelden som kommer, i Orakelets varsel og i Winters fil  | rettet `8f19ad6`: «i kveld» begge steder                                             |
| 7   | Historiedokumentet har gamle radiolinjer for dag 23 og 24                    | rettet `8f19ad6` (på bokmål, som resten av tabellen)                                 |
| 8   | Fargesamlerens ark (samme som F7)                                            | rettet `b741790`                                                                     |
| 9   | Trixters ark sier at Rampenissen kom ned med sleden                          | rettet `b741790`: ned gjennom direktelinjen, hjem bakpå sleden                       |

Dag 22: leseren ville også bytte «Takk for at dere dro meg ut!» med en bønn om hjelp. Setningen står, fordi mailene dag 7 og 17 takker på samme måte for redningen om morgenen. Bare linjen til Håkon er endret.

Dag 22 og 23 ligger som kandidater (`-v4`) og er ikke tatt i bruk. Det samme gjelder alle Julius-videoene for dag 17–21. Julius dag 21 segment 1 og 2 og radio dag 20 har «Lag på nytt» fra før.

## Smak

Ingenting av dette er rørt.

- **Julenatt er natt til 24.** Trixters kart, PS dag 18 og radio dag 22 kaller flyturen julenatt. Kan stå.
- **Den blå fuglen er to steder.** Julius 14 har den i karmen, Brevfugler lar den kretse rundt Nordtoppen. Én setning i PS dag 14 kan binde det sammen.
- **«Krystallet sprakk i tre»** peker på en krystall bare Ugleposten K3 har vist. Mulig: en linje i arkivlapp 3 (dag 20), eller en setning i PS dag 24 («Det var rimet som tinte, ikke samlingen.»).
- **Tre forklaringer på hvem grotten svarte** (lyktene, lykten i vinduet, Flokes lys i K3). Går bra som det er.
- **Brevene gjennom porten (K4) får ingen slutt.** Winters varsel dag 24 kan si at de kom fram.
- **Kuldes linje dag 3** gir bort «alene» ni dager før M3. En kant som bør stå.
- **Kulde er «den», Vintervokteren «det».** Leses som kallenavn og egentlig navn.
- **Radio 2. desember svarer ikke på forsinkelsen** (manus/radio/dag-02). Forslag til nye vertslinjer i `intro_hint` og `reaksjon_hint` står i ukesrapporten; gratis, men krever baking av radio-hint.
- **Lappen 1. desember:** «Æ kjæm i mårra» mot skrivemåten «kjem» og «morra» ellers. K1 har «ei garnkurv», radioen «en garnkurv».
- **Dag 2: «SENDING _ AV 4»** på fraktetiketten, tre esker ellers. Ny utskrift hvis den tas.
- **Radio dag 7** (manus/radio/dag-07): «æ sitt fast i lua» mot streken, og «Julius fortelle dokker det sjøl» mot mailen. Krever ny lyd; la stå. Mailen dag 7 har ingen linje til Hanna.
- **Dag 11:** «40 år» i fila om antennen er også et av Kuldes falske tall (forslag: 45). Mailen sier «tre lapper», ellers «sendere». Følger valget om Kulde i huset.
- **Skjermteaserne dag 11 og 14** handler ikke om dagen.
- **Dag 16:** oppsettskissen har rotete piler. Sjekklisten er riktig; kan stå.
- **Radio dag 21:** «Gå på skolen» hvis 21. desember er fri: beslutning/sluttsjekk-radio-dag-21-skolen. Radioen er sikker på boka på gløtt, mailen usikker; villspor med vilje.
- **Julius 17-1:** teksten under videoen viser mer enn det som sies.
- **Radio dag 19:** «førti av dem» uten å si hva. Med vilje.
- **«sjøl» hos Rampenissen** er vanlig i Salten og står.
- **PS dag 23:** «Nå vet dere alt» kommer før de har lest hele historien.
- **Navnevinduet etter dag 22:** «GRATULERER!», «Dag 22 er løst!» og «den snille listen» bryter tonen, og daglinjen er feil når vinduet kommer igjen etter dag 23.
- **K4 er avgangskvelden, men åpner dag 22.** La stå.
- **Småting:** «Tre dager igjen» 22. desember, «det beste året» i avskjedsbrevet, og en kodekommentar i stjerneutskriften dag 23 som viser til den gamle dag 2.

## Lytt før start

Leserne har ikke hørt på opptakene. Alt under bygger på maskinavskriften, som kan ta feil. Det som bærer en gåte eller snur meningen, står først.

| Element                | Manus                                           | Maskinen hørte                           | Hvorfor det betyr noe                |
| ---------------------- | ----------------------------------------------- | ---------------------------------------- | ------------------------------------ |
| video/julius/dag-20#s2 | «Kulde vil ikke skade. Kulde vil dit lyset er.» | «Kulde vil gi skade.»                    | Uten «ikke» sier Julius det motsatte |
| video/julius/dag-22#s4 | «A er alltid først»                             | «Å er alltid først»                      | Regelen er nøkkelen til dagens kode  |
| video/julius/dag-18#s3 | «Når lufta får sleden til å hoppe og riste …»   | «Når lysten forleder til å hoppe …»      | Dagens brikke                        |
| video/julius/dag-11#s4 | «Ikke gang IQs sendere»                         | «Igang IQ-sendere»                       | Regneregelen                         |
| video/julius/dag-20#s5 | «Jeg har bedt om én port.»                      | «Jeg har bedt om én.»                    | Ordet bærer gåten dag 21             |
| video/julius/dag-20#s3 | brikken om det biler gjør                       | «IQ gjør sin ledemotor det samme …»      | Dagens brikke                        |
| video/julius/dag-23#s5 | «Ordet begynner …»                              | «Ole begynner …»                         | Gåten tåler begge                    |
| video/julius/dag-23#s4 | «Været har et ord …»                            | «Hva er et ord for en natt …»            | Gåten tåler begge                    |
| video/julius/dag-15#s3 | «sender på åttifem»                             | «tennes på åttifem»                      | Liten                                |
| video/julius/dag-14#s1 | «Mikrofonen er like sta som meg»                | «Like stas å meg»                        | Liten                                |
| video/julius/dag-13#s3 | «Det gule i bollene»                            | «De gule ballene»                        | Liten                                |
| video/julius/dag-17#s4 | «Nissene sier lyset …»                          | «Nissesjellyset er brev …»               | Åpen kuttsjekk fra før               |
| video/julius/dag-22#s3 | «Han har en regel.»                             | mangler                                  | Liten                                |
| video/julius/dag-22#s5 | –                                               | et glass dukker opp i hånden i ett bilde | Smak                                 |

Nytt opptak koster penger. Leserne anbefaler det bare der «ikke» (20-2) eller «A» (22-4) faktisk ikke høres, og for 18-2, som har feil tekst uansett.

## Til Hans, samlet

Beslutninger i Gjennomgang:

- beslutning/sluttsjekk-kulde-i-huset-dag-9-og-11
- beslutning/sluttsjekk-dag-5-tallet-tre
- beslutning/sluttsjekk-dag-12-bord-eller-gulv
- beslutning/sluttsjekk-dag-12-prikkene
- beslutning/sluttsjekk-dag-23-tallene-til-iq
- beslutning/sluttsjekk-julius-18-segment-2
- beslutning/sluttsjekk-morgensangen-forste-forsok
- beslutning/sluttsjekk-radio-dag-21-skolen
- beslutning/sluttsjekk-fargesamleren-hundre-ar

Uten valg, men må gjøres:

- «Ta i bruk» for Julius dag 9 v2, dag 10 v2, dag 12 v2 og dag 13 v5. Dag 13 har ingen video i bruk i dag.
- Skriv ut flyloggen dag 2 på nytt (`dag02-flylogg`).
- Foto av ametystene, så Julius dag 24.
- Lytt på de to øverste radene i tabellen over.

## Ikke sjekket

Ingen har hørt lyd eller sett video. Utskriftene er lest som kildekode, ikke som papir. Sidepanelets varsler dag 5 er ikke prøvd i appen; påstanden om at varselet fra dag 3 er borte, bygger på at panelet viser de tre nyeste.

## Besvart av Hans

30. november 2026, i Gjennomgang. Dette er gjort (bare tekst og én utskrift, ingen medier):

- **Kulde i huset, dag 9 og 11:** byttet. E-post dag 9: «IQ sendte ned krystallene fra Orakelets radar i natt, og jeg hengte dem på kjøleskapet deres … Kulde legger falske krystaller i radaren». E-post dag 11: «IQ sendte tre lapper ned linjen, og jeg la dem i tre rom. Kulde sendte med sine egne». Lappen på stekebrettet og hint 2 følger med. Lappen er håndskrevet: skriv den nye teksten.
- **Dag 5, tallet «tre»:** valg A. E-post dag 3 har fått «IQ sprengte tre sikringer i går kveld. Det var kaffetrakteren.», og e-post dag 5 sier «Tallet står i en e-post fra meg tidligere i uka.» Løsning, hint 3 og reserve i gåtedokumentet peker på e-posten dag 3.
- **Dag 12, bord eller gulv:** e-posten sier «Lydbølgen min endte ved fire ting.» Oppsettskissen står.
- **Dag 12, prikkene:** beholdt som reserve, men gjort små (1,5 mm, før 5 mm) og flyttet til hjørnet av baksiden. Skriv ut `dag12-frostlapp-tredelt` på nytt hvis arket alt er skrevet ut.
- **Dag 23:** e-posten sier «Tallene bak er skrevet på gamlemåten, som på en gammel klokke.» Hint 2 siterer den nye setningen.
- **Morgensangen:** PS dag 8 slutter med «Jeg prøvde meg på en morgensang i dag, før mikrofonen var på. Den skar seg ved koppen. Nytt forsøk i morgen.»
- **Radio dag 21:** det er skole og barnehage. Står.
- **Fargesamleren:** står. Nisser blir gamle, IQ også.
- **Julius dag 18 segment 2:** nytt opptak, tas i egen runde.
