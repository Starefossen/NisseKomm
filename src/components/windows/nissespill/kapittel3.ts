/**
 * Kapittel 3: «Gufset fra dypet» (dag 16). The children know what sits in
 * Krystallgrotten (M4, day 15: Kulde is «det», the Vintervokter IQ built) and
 * Rampenissen wants to leave it a light. The chapter stays a step behind the
 * main story: one small lantern lights one shelf, nobody speaks to it, nothing
 * answers. The gate (day 21), the light from above (day 23) and the thanks
 * (day 24) belong to Julius. Written for Håkon (9) and Kristian (12): nobody
 * tells them which crystals pass light on; the lantern held to the clear shelf
 * shows it and thaws the shard loose; the lantern may also stand on the
 * pedestal first (en_av), its light reaches the lowest crystal. Two
 * mini-puzzles: turn the clear crystals so the light runs along the lowest
 * shelf (route), and set the old radio to 85,0 MHz, the number scratched into
 * the pedestal, to hear the humming clearly (radio; listening only). Julius'
 * magnifier is a red herring. Hjerterud runs the café and is only visiting
 * with buns; Winter is the secretary. Side story only: no clues or codes for
 * the daily puzzles.
 * Rampenissen speaks nordlandsk, everyone else bokmål.
 *
 * Images: reuses feed/julius-kontor.jpg and feed/kulde-grotte.png. New:
 * - spill/portrett-radio.png: pixel portrait of the old brass radio on the
 *   pedestal, frost on the dial, tubes glowing faint blue (the dialog shows the
 *   letter R until it exists).
 */
import type { Kapittel } from "./motor";

const R = "Rampenissen: ";

export const KAPITTEL_3: Kapittel = {
  n: 3,
  tittel: "Gufset fra dypet",
  dag: 16,
  klar: true,
  teaser: "Det er mørkt der nede. Noen trenger et lys.",
  start: "kontor",
  slutt: "k3_ferdig",
  intro: [
    R +
      "«Dokker. Hør. Æ har tenkt. Det skjer ikkje ofte, så hør godt etter. Heilt sia æ hørte sukket i isen har æ tenkt. Og no veit vi ka det e, det der nede i grotta. IQ bygde det. Og så glømte alle det. Alle. I et heilt år.»",
    R +
      "«Æ vil ikkje skremme det. Æ vil gi det nåkka. Et lys. Grotta e det mørkaste stedet i heile Snøfall, mørkare enn under senga mi. Floke sitt hos Julius no. Julius e ute, men Hjerterud e der med bolla. Ho veit ting.»",
    R +
      "«Problemet: det trekk nåkka forferdelig der nede. Alt som brenn, blås ut. Vi treng et lys som trekken ikkje tar, og det må nå bort te hylla der det bor. Og så går vi igjen. Stille. Æ klare å vær stille. Trur æ.»",
  ],
  utro:
    R +
    "«Det merka oss ikkje. Trur æ. Men lyset står der no, nede i mørket, på ei hylle av hundre, og krystallan sende det bortover. Hjerterud sei det e det snillaste æ har gjort. Æ sa det va dokker. Ho sa ‘ja, det òg’. Resten e ikkje vår jobb. Neste gang ska nån reise. Æ sei ikkje meir. Over og ut!»",
  gjenstander: {
    stearinlys: {
      id: "stearinlys",
      navn: "Tent stearinlys",
      ikon: "fire",
      se: "Et hvitt stearinlys som brenner rolig. Flammen bøyer seg når Floke puster på den. Den liker ikke vind. Den har ikke møtt trekken i grotta ennå. Den kommer til å mislike den.",
    },
    tesil: {
      id: "tesil",
      navn: "Hjerteruds tesil",
      ikon: "tea",
      se: "En rund tesil av messing med fine, små hull. Lokk som smekker igjen. Lukter kamille. Hjerterud vil ha den tilbake. Hun sa det to ganger. Hun mente det tre.",
    },
    tesil_lanterne: {
      id: "tesil_lanterne",
      navn: "Tesil-lanterne",
      ikon: "lightbulb",
      se: "Stearinlyset står inni tesilen med lokket på. Flammen lyser gjennom hundre små hull. Du puster på den. Den bryr seg ikke. Du puster hardere. Den bryr seg fortsatt ikke. Messingen blir varm på utsiden.",
    },
    krystallskaar: {
      id: "krystallskaar",
      navn: "Klart krystallskår",
      ikon: "diamond-gem",
      se: "Et skår av klar krystall, stort som en fyrstikkeske og fortsatt kaldt etter rimet. Holder du det mot et lys, kommer lyset ut på den andre siden. Større. Det er ikke lupe-større. Det er noe annet. Dypt inne i skåret sitter ett tegn av rim, tynt som et hårstrå. Det er ikke risset. Det har vokst der: ᚱ:K",
      funnet: "Et klart skår fra hylla. Det er noe inni.",
    },
    lupe: {
      id: "lupe",
      navn: "Julius' lupe",
      ikon: "search",
      se: "Julius' lupe med messingkant. Han bruker den til å lese små bokstaver i brev fra små barn. Gjennom den ser Flokes fot ut som en drage. Hun ser på den ofte.",
    },
  },
  fjaerBelonning:
    R +
    "«Begge fjæran! Floke mista fjær når ho e redd òg. Ho e ikkje redd her nede. Ikkje lenger.»",
  puslespill: {
    lysveien: {
      type: "rute",
      tittel: "Lyset langs hylla",
      flagg: "krystall_satt",
      tekst:
        "Den siste krystallen vrir seg på plass, og lyset hopper. Krystall etter krystall, bortover den nederste hylla, helt til veggen. Lyset når helt bort til den store krystallen. Rundt foten ligger noe rødt. Én hylle av hundre lyser gull. Resten er mørkt. " +
        R +
        "«Ei hylle. Det e ikkje heile grotta. Men det e ei hylle meir enn i går. Resten må nån andre ta.»",
      rutenett: ["L.M", "L|L", "S.L"],
    },
    stemme: {
      type: "radio",
      tittel: "Skiva på radioen",
      flagg: "radio_stilt",
      tekst:
        "85,0. Susen glir bort, og summingen kommer gjennom høyttaleren. Dyp og rolig, som noen som nynner for seg selv og ikke vet at døra står på gløtt. " +
        R +
        "«Det nynne. Det har ikkje merka oss. Bra. Vi e ikkje her for å bli sett. Vi e her for å la nåkka stå igjen.»",
      min: 80,
      max: 100,
      maal: 85.0,
      toleranse: 0.3,
      steg: 0.1,
      enhet: "MHz",
    },
  },
  kombinasjoner: [
    {
      a: "stearinlys",
      b: "tesil",
      gir: "tesil_lanterne",
      tekst:
        "Du setter lyset inni tesilen og smekker lokket igjen. Flammen står rolig bak messingnettet og lyser gjennom alle hullene. " +
        R +
        "«Ei lanterne av ei tesil! Gruvefolk gjord sånt. Hjerterud veit alt. Det e ikkje alltid praktisk, men no va det det.»",
    },
  ],
  scener: [
    {
      id: "kontor",
      navn: "Julius' kontor",
      bilde: "spill/julius-kontor.jpg",
      utganger: [{ til: "grotten", navn: "Fly til grotta under Nordtoppen" }],
      // On the desk, right of the open diary
      fjaer: { x: 87, y: 86, w: 4, h: 6 },
      hotspots: [
        {
          id: "hjerterud",
          figur: "hjerterud",
          navn: "Hjerterud",
          rect: { x: 55, y: 46, w: 13, h: 32 },
          smart: "snakk",
          snakk: "hjerterud",
          se: "Hjerterud sitter i den myke stolen ved pulten med en kurv boller på fanget. Bollene er til Julius. Han er ikke her. Hun venter. Ved siden av står en kopp te som har sluttet å ryke for lenge siden. Hun har ikke merket det. Hun merker alt annet.",
          bruk: "Du prikker Hjerterud på armen. Hun ser opp fra bollene og smiler. «Ja, Floke? Har du spist?» Hun visste at du kom. Hun vet alltid.",
        },
        {
          id: "juletreet",
          navn: "Juletreet",
          rect: { x: 4, y: 0, w: 30, h: 84 },
          smart: "se",
          se: "Et juletre med levende lys, røde kuler og småkaker. Én av småkakene mangler en bit. Bitene er på størrelse med et nissegap. Det finnes bare ett nissegap på den størrelsen i Snøfall, og det sitter i Bergen.",
          prat: "Du uler lavt mot juletreet. Et lys blafrer. Hjerterud: «Ikke blås på lysene, Floke. De er Julius'. Han teller dem.»",
          bruk: "Du rister forsiktig i ei grein. En kule svinger. En småkake faller. Floke spiser den. Bevis fjernet. Floke lærer fort.",
        },
        {
          id: "lampa",
          navn: "Lampa",
          rect: { x: 36, y: 14, w: 7, h: 14 },
          smart: "se",
          se: "Ei lita vegglampe med skjerm. Den lyser varmt og gult, akkurat nok til å lese brev ved. Julius leser her om kveldene. Hjerterud sier han leser for lenge. Hun har rett, og han vet det.",
        },
        {
          id: "bokhylla",
          navn: "Bokhylla",
          rect: { x: 42, y: 0, w: 12, h: 30 },
          smart: "se",
          se: "Gamle bøker med gullskrift på ryggen: «Snøfall gjennom tidene», «Reinsdyrstell», «Alt om sirup». Den siste er mest slitt. Den har et bittemerke på ryggen. Noen har lest den med tennene.",
          prat: "Du spør bokhylla etter en bok om grotter. Den har én: «Hull i fjellet, og hva som bor der». Noen har satt den inn med ryggen innover. Dårlig gjemt. Som alt annet som gjemmes i Snøfall.",
        },
        {
          id: "bamsen",
          navn: "Bamsen",
          rect: { x: 43, y: 30, w: 8, h: 10 },
          smart: "se",
          prat:
            "Du sier hei til bamsen. Han sier det samme som han har sagt i hundre år. " +
            R +
            "«Han e den beste å snakke med i heile Snøfall. Han avbryt aldri.»",
          se: "En gammel bamse med ett øye og et nystrøket halstørkle. Han har sittet i hylla siden Julius var liten. Han har sett alt. Han sier ingenting. Det er derfor han fortsatt sitter der.",
          bruk: "Du klapper bamsen. Han ser like rolig ut. Han er proff. Han har vært proff i hundre år.",
        },
        {
          id: "vinduet",
          navn: "Vinduet",
          rect: { x: 56, y: 0, w: 40, h: 40 },
          smart: "se",
          se: "Et stort buevindu med rim på rutene. Utenfor ligger Snøfall blått og stille, og langt der ute lyser ei rød lampe på ei mast, jevnt og rolig. Noen har peilet den riktig. Det var dere.",
          prat:
            "Du puster på ruta og ser den røde lampa der ute gjennom duggen. " +
            R +
            "«Den blinke te oss. Nei. Den blinke te alle. Men æ tar det personlig, på den gode måten.»",
        },
        {
          // On the cross rail of the window; drawn by the figure, the still has no bird
          id: "blaafuglen",
          figur: "blaafugl",
          navn: "Den blå fuglen",
          rect: { x: 72, y: 16, w: 7, h: 9 },
          smart: "se",
          se: "En blå papirfugl sitter på sprossa i vinduet. Ingen har sendt den. Winter har lett etter avsenderen i tre protokoller. Julius lar den sitte. Den ser ikke på lysene og ikke på bollene. Den ser mot Nordtoppen.",
          prat:
            "Du uler lavt til den blå fuglen. Den snur hodet sakte mot deg, og sakte tilbake. " +
            R +
            "«Den der kom ikkje fra nån av oss. Æ har spurt alle. Æ har spurt den òg. Den e ikkje den som yappe.»",
          bruk: "Du dytter forsiktig borti vingen. Papiret er kaldt, som noe som har ligget ute lenge. Fuglen flytter seg en tomme nærmere lampa. Bare en tomme.",
        },
        {
          id: "lysene",
          navn: "Lysene i vinduskarmen",
          rect: { x: 65, y: 46, w: 11, h: 13 },
          smart: "bruk",
          se: [
            {
              hvis: "tok_stearinlys",
              tekst:
                "Ett lys igjen i vinduskarmen. Det lyser dobbelt så hardt for å ta igjen. Det klarer det nesten.",
            },
            {
              tekst:
                "To hvite stearinlys i vinduskarmen. Hjerterud tente dem da hun kom, slik hun gjør i kaféen hver kveld, så de som er ute, finner veien hjem. De har aldri brent for noen som ikke kom.",
            },
          ],
          ta: {
            item: "stearinlys",
            tekst:
              "Du tar det ene lyset. Floke holder det med begge føttene og flyr veldig forsiktig. Flammen holder seg. Så vidt. Floke holder pusten. Ugler kan det, viser det seg.",
          },
          bruk: "Det siste lyset får stå. Noen skal finne veien hjem i kveld også. Kanskje flere enn vanlig.",
        },
        {
          id: "taletrakten",
          navn: "Taletrakten",
          rect: { x: 84, y: 36, w: 16, h: 46 },
          smart: "snakk",
          snakk: "julius",
          se: "En messingtrakt med slange ned i et skap fullt av plugger og ledninger. Det er Snøfall-radioen. Ett rør går til tjernet, ett til verkstedet, og ett har en lapp: «LANDÅS (ikke etter leggetid)». Lappen er skrevet av Hjerterud. Regelen er for Julius.",
          bruk: "Du blåser i trakten. Langt borte sier noen «hva i all verden». Du slutter. Noen andre langt borte sier «var det deg?». Du slutter mer.",
        },
        {
          id: "brevbunken",
          navn: "Brevbunken",
          rect: { x: 22, y: 70, w: 20, h: 12 },
          smart: "se",
          se: "Brev til Julius, ordnet etter land, bundet med rød tråd. Det øverste er fra Bergen og lukter regn. Det nest øverste er også fra Bergen. Bergen skriver mye. Bergen har tid, det regner jo. {{brev}}",
          prat: "Du sier «hei» til brevbunken fra Bergen. Det lukter regn tilbake. Det er Bergens måte å si hei på.",
        },
        {
          id: "boka",
          navn: "Den tykke boka",
          rect: { x: 17, y: 78, w: 12, h: 12 },
          smart: "se",
          se: "Ei tykk, brun bok uten tittel. Du åpner den på måfå: «Snillhet, se: å se noen». Du lukker den igjen. Det var hele siden. Det var nok.",
          prat: "Du spør boka om et ord til. Den åpner seg på «Tålmodighet, se: å vente uten å se på klokka». Du lukker den. Du så på klokka.",
        },
        {
          id: "blekkhuset",
          navn: "Blekkhuset",
          rect: { x: 35, y: 81, w: 6, h: 9 },
          smart: "se",
          se: "Et blekkhus med en fjærpenn. Blekket er grønt. Julius sier rødt er for ordrer og grønt er for brev. Han har aldri kjøpt rødt blekk.",
        },
        {
          id: "tekoppen",
          navn: "Tekoppen",
          rect: { x: 41, y: 80, w: 10, h: 13 },
          smart: "bruk",
          se: [
            {
              hvis: "tok_tesil",
              tekst:
                "Hjerteruds tekopp. Kald te, og en krok på kanten uten tesil. Koppen ser naken ut. Den klarer seg.",
            },
            {
              tekst:
                "Hjerteruds tekopp, av tre, med en liten tesil av messing hengende på kanten. Teen er kald. Tesilen er fin. Den er full av små hull, som alle tesiler, og det er poenget med den.",
            },
          ],
          ta: {
            item: "tesil",
            hvis: "hjerterud_ja",
            tekst:
              "Du løfter tesilen av koppen. Hjerterud nikker uten å se opp. «Tilbake etterpå.» " +
              R +
              "«Ho sei det te mæ òg. Om alt. Om ting æ ikkje har tatt ennå.»",
          },
          bruk: [
            {
              hvis: "tok_tesil",
              tekst:
                "Kald kamillete. Floke smaker. Floke angrer. Floke smaker igjen, for å være sikker. Floke angrer igjen.",
            },
            {
              tekst:
                "Du tar ikke ting fra Hjerterud uten å spørre. Ikke engang Floke. Særlig ikke Floke. Hjerterud ser opp akkurat idet du tenker tanken.",
            },
          ],
        },
        {
          id: "lupa",
          navn: "Lupa",
          rect: { x: 46, y: 74, w: 16, h: 7 },
          smart: "bruk",
          se: [
            {
              hvis: "tok_lupe",
              tekst:
                "Et tomt sted på pulten der lupa lå. Julius kommer til å lete her først. Han leter alltid først der tingen lå sist.",
            },
            {
              tekst:
                "Julius' lupe. Han bruker den til å lese små bokstaver i brev. Gjennom den ser Flokes fot ut som en drage. Hun blir litt stolt. Den gjør alt større. Alt.",
            },
          ],
          ta: {
            item: "lupe",
            tekst:
              "Du tar lupa. Hjerterud ser opp. «Den også? Greit. Tilbake etterpå.» " +
              R +
              "«Ei lupe gjør ting større. Lys e en ting. Æ e ikkje sikker på matematikken, men æ like den.»",
          },
          bruk: "Pulten er pult. Du har lupa. Julius har ikke lupa. Det blir en samtale senere.",
        },
        {
          id: "brillene",
          navn: "Brillene",
          rect: { x: 57, y: 85, w: 7, h: 8 },
          smart: "se",
          se: "Julius' lesebriller, pent brettet sammen ved boka. Han glemmer dem hver gang han går ut. Hver gang. Hjerterud har sluttet å si fra. Hun legger dem her i stedet.",
          prat: "Du sier «han kommer snart» til brillene. De ligger der og venter. De er flinke til det. De har øvd.",
        },
        {
          id: "dagboka",
          navn: "Den åpne boka",
          prat: "Du hvisker «unnskyld» til dagboka for at du nesten leste. Den ligger åpen likevel. Den stoler på deg. Det er verre enn en lås.",
          rect: { x: 65, y: 76, w: 18, h: 18 },
          smart: "se",
          se:
            "Julius' dagbok, åpen. Du leser ikke andres dagbøker. Floke leser ikke andres dagbøker. " +
            R +
            "«Æ les ... Nei. Æ gjør ikkje det. Fly videre. Fly videre, sa æ. Okei, bare overskrifta. Nei!»",
        },
        {
          id: "bokstabelen",
          navn: "Bøkene på gulvet",
          rect: { x: 0, y: 60, w: 15, h: 16 },
          smart: "se",
          se: "Bøker i stabler på gulvet, der hylla tok slutt. Øverst: «Reinsdyr og andre meninger» og «Hundre år med snø, bind 3». Bind 1 og 2 står under juletreet. Som fot.",
          bruk: "Du dytter stabelen. Den vipper, tenker seg om og blir stående. Bøker i dette rommet har lært seg balanse. De har hatt tid.",
        },
        {
          id: "rattet",
          navn: "Rattet på veggen",
          rect: { x: 91, y: 27, w: 9, h: 9 },
          smart: "se",
          se: "Et trehjul med eiker, hengt på veggen som et bilde. Det er rattet fra IQs første slede, den eneste sleden i Snøfall som noen gang har hatt ratt. Den kjørte én gang, i sirkel, og IQ hengte rattet her som et minne. Julius kaller det et varsel.",
          prat: "Du uler mot rattet. Det svarer ikke, men det har snurret én gang siden, i søvne, sier Julius. Han så det. Han hadde ikke brillene på.",
        },
        {
          id: "pakken",
          navn: "Pakken i vinduskarmen",
          rect: { x: 76, y: 52, w: 7, h: 8 },
          smart: "se",
          se: "En liten pakke i rødt papir i vinduskarmen, ved lysene. Lapp: «ÅPNES JULAFTEN. IKKE LILLE JULAFTEN. – H.» Hjerterud legger en der hver desember. Julius åpner den alltid lille julaften. Hun vet det. Hun pakker inn to.",
          bruk: "Du rister pakken forsiktig. Noe mykt. Noe strikket. Noe som sannsynligvis er en vott uten make.",
        },
      ],
    },
    {
      id: "grotten",
      navn: "Krystallgrotten",
      bilde: "spill/kulde-grotte.jpg",
      utganger: [{ til: "kontor", navn: "Fly tilbake til kontoret" }],
      // On the cave floor between the big crystal and the pedestal
      fjaer: { x: 22, y: 88, w: 4, h: 6 },
      hotspots: [
        {
          id: "sprekken",
          navn: "Sprekken i taket",
          rect: { x: 42, y: 0, w: 16, h: 40 },
          smart: "se",
          se: "En lang sprekk i taket. Det drysser snø ned gjennom den hele tiden, og med snøen kommer trekken: en lang, kald pust som aldri stopper. Den har holdt på lenge. Den er ikke sliten.",
          prat:
            "Du uler opp i sprekken. Ekkoet kommer tilbake langsomt, som om det måtte tenke seg om først. " +
            R +
            "«Ikkje rop. Vi e på besøk. Hviske, vess dokker må.»",
          bruk: "Floke flyr opp mot sprekken. Trekken dytter henne ned igjen. Hun prøver en gang til. Samme svar. Trekken diskuterer ikke.",
        },
        {
          id: "istappene",
          navn: "Istappene",
          rect: { x: 14, y: 0, w: 26, h: 18 },
          smart: "se",
          se: "Istapper så lange som Floke er høy. En av dem drypper. Dråpen treffer en krystall og sier «pling». Samme tone hver gang. Den har holdt tonen i mange år. Ingen har klappet.",
          prat: "Du hvisker til istappen som drypper. Den drypper. Pling. Samme tone. Den har ikke tenkt å skifte for deg.",
        },
        {
          id: "blaakrystallene",
          navn: "De blå krystallene",
          rect: { x: 6, y: 22, w: 32, h: 58 },
          smart: "se",
          prat:
            "Du hvisker til de blå krystallene. Hviskingen kommer ikke tilbake. Den ble der inne. " +
            R +
            "«Ikkje gi dem fleire ord. Dem samle på sånt.»",
          se: "Hyller skåret rett inn i isen, fulle av krystaller med blå glød. Hver har en liten lapp med tall, skrevet med stø hånd for lenge siden. Noen bygde dette nøye. Noen hadde tid. Noen hadde kanskje for mye tid.",
          bruk: "Du tar i en blå krystall. Den er kald og tung, og lyset fra lanterna blir borte i den som i dypt vann. Du slipper. Foten er kald lenge etterpå.",
          feil: {
            tesil_lanterne:
              "Du holder lanterna mot en blå krystall. Lyset forsvinner inn i den og kommer ikke ut igjen. Krystallen gløder litt mer blått, som om den har spist. " +
              R +
              "«Ikkje dem blå. Dem blå ET lys. Prøv dem andre.»",
            stearinlys:
              "Du holder lyset mot en blå krystall. Flammen blir mindre. Du tar det vekk. Flammen blir større. Den tilgir deg.",
            lupe: "Du ser på en blå krystall gjennom lupa. Den er større, blåere, og ser sulten ut på nært hold. Du senker lupa.",
            krystallskaar:
              "Du holder det klare skåret mot en blå. Ingenting. Lys må inn i skåret først. Og ikke fra den siden.",
          },
        },
        {
          id: "klarekrystallene",
          navn: "De klare krystallene",
          rect: { x: 64, y: 20, w: 32, h: 58 },
          smart: "bruk",
          vis: { uten: "skaar_satt" },
          prat: "Du hvisker til de klare krystallene. Hviskingen kommer tilbake fra hundre kanter, litt lysere. De beholder ingenting. De sender videre.",
          se: [
            {
              hvis: "tok_krystallskaar",
              tekst:
                "Hyller med klare krystaller, som glass med frost i. Nederst på hylla: en liten, tom flekk i rimet der skåret satt. Resten står og venter på lys.",
            },
            {
              hvis: "lys_paa_sokkelen",
              tekst:
                "Hyller med klare krystaller. Lyset fra sokkelen når så vidt den nederste. Den lyser svakt, og rimet rundt et lite skår ved siden av har smeltet til en pytt.",
            },
            {
              hvis: "skaar_loes",
              tekst:
                "Hyller med klare krystaller, som glass med frost i. Nederst ligger et løst skår i en liten pytt av smeltet rim. Det er akkurat passe stort til en uglefot.",
            },
            {
              tekst:
                "Hyller med klare krystaller, som glass med frost i. Hundre av dem, og alle mørke. Nederst på hylla sitter et lite skår fast i rimet, som om noen mistet det for lenge siden og ikke så det. Det var mørkt da også.",
            },
          ],
          ta: {
            item: "krystallskaar",
            en_av: [{ hvis: "skaar_loes" }, { hvis: "lys_paa_sokkelen" }],
            tekst:
              "Du tar det løse skåret fra pytten på nederste hylle. Det er lett og klart. Når du holder det opp, ser du hele grotta gjennom det. Litt større. Og litt mindre mørk, selv om det ikke kan stemme.",
          },
          bruk: [
            {
              hvis: "tok_krystallskaar",
              tekst:
                "Resten får stå. De holder lyset sammen, krystall for krystall, når de får noe å holde.",
            },
            {
              en_av: [{ hvis: "skaar_loes" }, { hvis: "lys_paa_sokkelen" }],
              tekst:
                "Skåret ligger løst nå. Det er bare å ta det. Floke strekker foten og nøler, for det er fint, og fint er man forsiktig med.",
            },
            {
              tekst:
                "Floke hakker på rimet rundt skåret med nebbet. Rim: 1, nebb: 0. " +
                R +
                "«Rim e is. Is smelte av varme. Vi har nåkka varmt. Nåkka varmt med lokk på.»",
            },
          ],
          bruker: [
            {
              item: "tesil_lanterne",
              uten: "skaar_loes",
              flagg: "skaar_loes",
              tekst:
                "Du holder lanterna inntil den nederste klare krystallen. Den lyser opp. Og den ved siden av. Og den ved siden av der igjen, bortover hylla. Så drypper det: rimet smelter, og skåret løsner. " +
                R +
                "«SÅG dokker det? Dem klare SENDE lyset videre! Og skåret e løst! To fluer, ei tesil!»",
            },
            {
              item: "tesil_lanterne",
              tekst:
                "Du holder lanterna mot hylla igjen. Den lyser opp, krystall etter krystall, så lenge du står helt i ro. Lanterna må stå et sted. Et sted midt i grotta, der lyset treffer hylla uten at noen holder den.",
            },
          ],
          feil: {
            stearinlys:
              "Du holder det nakne lyset mot hylla. Krystallen lyser så vidt opp, og så bøyer trekken flammen flat. Du redder den akkurat. Dette lyset trenger noe rundt seg før det tør å stå her.",
            lupe:
              "Du ser på skåret gjennom lupa. Rimet er større. Skåret er større. Det sitter like fast, bare større. " +
              R +
              "«Ei lupe gjør ting større, ikkje løsare. Æ hadde håpa.»",
            tesil:
              "Du holder den tomme tesilen mot hylla. Krystallen ser på en liten messinghatt. Den er ikke imponert.",
          },
        },
        {
          id: "lyshylla",
          navn: "Den nederste hylla",
          rect: { x: 64, y: 20, w: 32, h: 58 },
          smart: "bruk",
          vis: { hvis: "skaar_satt" },
          puslespill: "lysveien",
          se: [
            {
              hvis: "krystall_satt",
              tekst:
                "Den nederste hylla med klare krystaller, alle tent. Lyset går i sikksakk fra den første til den siste, som en liten trapp av gull. Over den: hylle på hylle i mørket. De får vente. Noen bygde dette for akkurat dette. Det tok bare noen år.",
            },
            {
              tekst:
                "Den første krystallen på den nederste hylla lyser. Den neste er mørk. Krystallene sitter i små messingringer og kan vris. Hver har to slipte sider, og lyset går bare ut der siden peker. Noen må vri dem så lyset finner veien bortover hylla.",
            },
          ],
          bruk: "Lyset står. Du rører ikke en eneste krystall. Floke holder til og med pusten.",
        },
        {
          id: "radioen",
          navn: "Radioen på sokkelen",
          rect: { x: 37, y: 46, w: 26, h: 36 },
          smart: "snakk",
          snakk: "radioen",
          se: [
            {
              hvis: "krystall_satt",
              tekst:
                "I lyset fra lanterna og hylla ser du små bokstaver på knottene, slitt ned av fingre for lenge siden. Rørene gløder like svakt som før. Det er ikke noe som har merket noe. Det er bare en radio.",
            },
            {
              hvis: "lys_paa_sokkelen",
              tekst:
                "Et gammelt radioapparat av messing og tre, med frost på skiva. Lanterna lyser svakt på kanten av den. Den summer lavt, som noen som nynner for seg selv og ikke har bestemt seg for sangen.",
            },
            {
              tekst:
                "Et gammelt radioapparat av messing og tre på en steinsokkel. Rørene gløder svakt blått. Det summer lavt, som noen som nynner for seg selv og ikke venter at noen hører. Ingen har hørt på lenge.",
            },
          ],
          bruk:
            "Du rører ikke knottene. Ikke i mørket. " +
            R +
            "«Ikkje skru i blinde. Vi e på besøk. Æ har skrudd på andre sin radio før. Det blei ikkje jul av det.»",
          feil: {
            tesil_lanterne:
              "Du prøver å sette lanterna oppå radioen. Den sklir på frosten. Sokkelen under er flatere, og den har bedre utsikt til hyllene.",
            krystallskaar:
              "Du holder skåret mot radioen. Pent, men lyset må komme et sted fra først. Og stå i ro.",
            lupe: "Du ser på radioen gjennom lupa. Knottene har bokstaver. De er for slitte til å lese, også store. Du legger lupa ned igjen. Noen ting leser man ikke uansett.",
          },
        },
        {
          id: "knottene",
          navn: "Skiva på radioen",
          rect: { x: 40, y: 66, w: 20, h: 14 },
          smart: "bruk",
          vis: { hvis: "krystall_satt" },
          puslespill: "stemme",
          se: [
            {
              hvis: "radio_stilt",
              tekst:
                "Nåla står på 85,0. Summingen kommer rolig ut av høyttaleren. Frosten på skiva har begynt å smelte i en liten ring rundt tallet.",
            },
            {
              tekst:
                "I lyset ser du skiva: tall fra 80 til 100, og en nål som skjelver mellom dem. Summingen kommer fra rørene, ikke fra høyttaleren. Skiva står ikke der summingen sender fra. Noen risset et tall i sokkelen for å huske det.",
            },
          ],
          bruk: "Skiva står på 85,0, og du lar den stå. Dere har hørt det. Det er nok.",
        },
        {
          id: "sokkelen",
          navn: "Sokkelen",
          rect: { x: 33, y: 82, w: 34, h: 18 },
          smart: "bruk",
          prat: "Du sier «unnskyld at vi forstyrrer» til sokkelen. Steinen sier ingenting. Den har stått her lenge uten besøk. Den tar det pent.",
          se: [
            {
              hvis: "krystall_satt",
              tekst:
                "Lanterna står på sokkelen med skåret foran, og den nederste hylla lyser gull. I lyset ser du at noen har risset et tall i steinen ved lanterna, med samme hånd som lappene: «85,0». Det er fortsatt mørkt her. Men mindre.",
            },
            {
              hvis: "skaar_satt",
              tekst:
                "Lanterna står på sokkelen med krystallskåret foran. Lyset går gjennom skåret og treffer den nederste klare krystallen. Der stopper det. Resten av hylla venter på at noen vrir dem rett.",
            },
            {
              hvis: "lys_paa_sokkelen",
              tekst:
                "Tesil-lanterna står på sokkelen og lyser gjennom hundre små hull. Et lite, varmt lys i en veldig stor grotte. Trekken tar det ikke. Men lyset når ikke bort til hyllene. Det trenger hjelp på veien.",
            },
            {
              tekst:
                "En stor stein med snø på, som et bord, midt i grotta. Herfra ser man begge hyllene: de blå til venstre, de klare til høyre. Det er plass til noe her. Noe som lyser, og noe som sender lyset videre.",
            },
          ],
          bruk: [
            {
              hvis: "lys_paa_sokkelen",
              tekst:
                "Du retter litt på lanterna. Den sto bra. Nå står den bra igjen. Floke er fornøyd med seg selv.",
            },
            {
              tekst:
                "Du børster snø av sokkelen med vingen. Nå er det plass. Det var plass før også, men nå er det pent.",
            },
          ],
          bruker: [
            {
              item: "tesil_lanterne",
              hvis: "skaar_loes",
              uten: "lys_paa_sokkelen",
              flagg: "lys_paa_sokkelen",
              forbruker: true,
              tekst:
                "Du setter lanterna midt på sokkelen. Trekken kommer susende ... og flammen står rolig bak messingnettet. Men lyset når ikke bort til hyllene. " +
                R +
                "«Det STÅR! Men grotta e stor. Lyset treng nåkka som sende det videre. Vi har sett ka som gjør det.»",
            },
            {
              item: "tesil_lanterne",
              uten: "lys_paa_sokkelen",
              flagg: "lys_paa_sokkelen",
              forbruker: true,
              tekst:
                "Du setter lanterna midt på sokkelen. Trekken kommer, og flammen står rolig. Nederst på den klare hylla fanger én krystall lyset, og rimet ved siden av begynner å dryppe. " +
                R +
                "«Det STÅR! Og såg dokker det? Den nederste klare TOK lyset. Og nåkka ved sia av tine.»",
            },
            {
              item: "krystallskaar",
              hvis: "lys_paa_sokkelen",
              uten: "skaar_satt",
              flagg: "skaar_satt",
              forbruker: true,
              tekst:
                "Du setter skåret foran lanterna, vendt mot den klare hylla. Lyset går gjennom det, større, og treffer den første klare krystallen. Den neste er mørk: lyset går ut på skrå, mot veggen. I kanten av strålen ligger et skjær, verken gull eller blått. Det er borte før du rekker å kalle det noe. Krystallen har ikke alltid vært klar. " +
                R +
                "«Dem må SNUS! Hylle for hylle, så lyset finn neste. Dem e bygd te å vris. Og såg dokker kanten på lyset? Den fargen har æ ikkje sett på lenge. Æ sei ikkje ka den heite. Æ e ikkje sikker på at æ får lov.»",
            },
            {
              item: "krystallskaar",
              tekst:
                "Du setter skåret på sokkelen. Det er klart og fint og helt mørkt. Lyset må komme først, og stå bak det.",
            },
            {
              item: "stearinlys",
              tekst:
                "Du setter lyset på sokkelen. Trekken tar det med ett pust. Floke flyr hele veien tilbake til kontoret og tenner det igjen på lyset i vinduskarmen, og later som ingenting. " +
                R +
                "«Trekken tar alt som står bart. Lyset treng nåkka rundt sæ. Nåkka med hull i, så det får puste.»",
            },
          ],
          feil: {
            tesil:
              "Du setter tesilen på sokkelen. Tom. Den ser ut som en liten messinghatt som venter på et hode. Et varmt hode.",
            lupe:
              "Du setter lupa foran lanterna. Lyset samles til én liten, skarp prikk på veggen. Prikken er veldig lys. Grotta er veldig stor. Prikken taper. " +
              R +
              "«Større lys, ikkje mindre! Lupa gjør det feil vei.»",
          },
        },
        {
          id: "storekrystallen",
          navn: "Den store krystallen",
          rect: { x: 0, y: 56, w: 14, h: 44 },
          smart: "se",
          se: "En krystall høyere enn Floke, med en lapp nederst: «NR. 1». Den første. Noen begynte her, en gang, med stor tro på det. Lappen er skrevet med samme skrift som lappen på IQs dør. Yngre skrift. Samme hånd. Rundt foten er det viklet en rød tråd, mange ganger og veldig pent. Noen har hatt god tid.",
          prat:
            "Du hvisker «nummer én» til den store krystallen. Lyset inni den flytter seg litt, som om den hørte navnet sitt. Det gjorde den sikkert ikke. Du går likevel litt lenger unna. " +
            R +
            "«Garnet mitt. Det har pynta sæ med det. La det ligg. Æ har meir.»",
        },
        {
          id: "hoyrekrystallen",
          navn: "Krystallene ved veggen",
          rect: { x: 84, y: 72, w: 16, h: 28 },
          smart: "se",
          se: "Et knippe klare krystaller som vokser rett opp av gulvet. Speilbildet av Floke står i hver av dem. Sju ugler. Alle like forbauset. Den åttende er ekte, og hun er mest forbauset.",
          prat: "Du sier «hei» til de sju speilbildene. Sju ugler sier «hei» tilbake, lydløst. Den åttende sier det høyt. Det var deg.",
        },
        {
          id: "istappene_h",
          navn: "Istappene til høyre",
          rect: { x: 60, y: 0, w: 24, h: 16 },
          smart: "se",
          se: "Flere istapper, tettere, over de klare hyllene. Disse er blanke som glass og har små bobler inni, frosset fast midt i en bevegelse. Bobler som var på vei opp for lenge siden og aldri kom fram. I isen bak dem er det hugget en setning med gammel, sirlig skrift: «Farger må ses. Ellers forsvinner de.» Fargesamlerens regel. Rimet har lagt seg over de to første ordene.",
        },
        {
          id: "steinene",
          navn: "Steinene ved sokkelen",
          rect: { x: 68, y: 84, w: 16, h: 16 },
          smart: "se",
          se: "Løse steiner og is i små hauger ved foten av sokkelen. Mellom dem ligger en liten skrutrekker med trehåndtak, rusten. Noen glemte den her. Noen som alltid glemmer verktøy. Den har ligget her like lenge som lappene. På den største steinen er det risset inn ett ord i frostruner, dypt og langsomt: ᚱ:ALENE",
          bruk: "Du drar i skrutrekkeren. Den sitter fast i isen. Den får bli. Den hører til her nå, på sin måte.",
        },
      ],
    },
  ],
  dialoger: {
    hjerterud: {
      taler: "Hjerterud",
      portrett: "hjerterud",
      start: "start",
      noder: {
        start: {
          tekst: [
            {
              hvis: "k3_ferdig",
              tekst:
                "«Så du gjorde det, Floke. Og Rampenissen tenkte det ut selv. Jeg skal bake ham en bolle med navnet på. Han kommer til å ramme den inn. Han har ikke ramme. Han kommer til å lage en.»",
            },
            {
              hvis: "hjerterud_snakket",
              tekst:
                "«Fortsatt her? Lysene står i vinduskarmen. Tesilen er på koppen. Og jeg vil ha den tilbake, hører du. Og lupa, hvis den også blir med.»",
            },
            {
              tekst:
                "«Å, Floke! Kom inn, kom inn. Julius er ute ved tjernet med IQ, de ser på antenna igjen. Jeg kom opp fra kaféen med boller. De blir kalde, og han kommer ikke. Hva kan jeg hjelpe med? Si det fort, teen også.»",
            },
          ],
          valg: [
            {
              tekst: "Rampenissen vil gi et lys til det som er i grotta.",
              neste: "lys",
              flagg: "hjerterud_snakket",
            },
            {
              tekst: "Hva kan skjerme et lys mot trekk?",
              hvis: "hjerterud_snakket",
              neste: "skjerm",
            },
            {
              tekst: "Hvor får vi tak i et lys?",
              hvis: "hjerterud_snakket",
              neste: "lyset",
            },
            {
              tekst: "Er det farlig, det der nede?",
              hvis: "hjerterud_snakket",
              neste: "farlig",
            },
            { tekst: "Hvorfor sitter du her?", neste: "kort" },
            { tekst: "Har IQ spist noe ennå?", neste: "iq" },
            { tekst: "Ha det, Hjerterud." },
          ],
        },
        lys: {
          tekst:
            "Hjerterud setter fra seg koppen. «Et lys. Til det. Det er det snilleste Rampenissen har funnet på siden han var liten. Men det trekker fra sprekken i taket der nede. Et vanlig lys blåser ut før du er halvveis. Og ett lys er lite i en så stor grotte. Få det bort til hylla, i det minste. Det er der det bor.»",
          rampenissen:
            "«Æ va aldri liten. Æ va kompakt. Æ e fortsatt kompakt.»",
          valg: [
            { tekst: "Hva kan skjerme et lys mot trekk?", neste: "skjerm" },
            { tekst: "Hvor får vi tak i et lys?", neste: "lyset" },
            { tekst: "Takk, Hjerterud." },
          ],
        },
        skjerm: {
          tekst:
            "«Gruvefolk hadde lanterner med netting rundt flammen. Luft kommer inn, vind kommer ikke. Jeg har ikke netting.» Hun ser på tekoppen sin. Så på deg. «Jeg har messing med hull i. Sett lyset inni og lukk lokket. Og jeg vil ha den tilbake.»",
          rampenissen:
            "«Ho meine tesila! Ho sa det ikkje, men ho meine det. Æ ska ikkje glaze, men ho har svar på alt. Det e litt irriteranes.»",
          valg: [{ tekst: "Vi skal passe på den.", flagg: "hjerterud_ja" }],
        },
        lyset: {
          tekst:
            "«Ta ett av lysene i vinduskarmen. Jeg tenner dem for at de som er ute, skal finne hjem. Ett mindre gjør ingen forskjell. Og kanskje er det der nede også noe som skal finne hjem. Da er det jo riktig bruk.»",
          valg: [{ tekst: "Takk." }],
        },
        farlig: {
          tekst:
            "«Nei. Det er alene. Det er ikke det samme som farlig, selv om det kan høres likt ut gjennom en radio. Alt høres farlig ut gjennom en radio. Også Rampenissen.»",
          rampenissen:
            "«Ho sei det bedre enn mæ. Ho sei alt bedre enn mæ. Æ sei det høgare, det e min ting.»",
          valg: [{ tekst: "Skjønner." }],
        },
        iq: {
          tekst:
            "«Én bolle. Han tok den med inn i verkstedet og lukket døra. Jeg hørte at han tygget. Det er det første han har spist siden han fant notatboka. Han bygde det som sitter der nede, vet du. Og så glemte vi det, alle sammen. Det er ikke bare hans.»",
          rampenissen:
            "«IQ har aldri sagt nei te nåkka søtt før. Da e det alvor. Æ lar han vær i fred. Æ kan det, i korte perioda.»",
          valg: [{ tekst: "Hils ham fra oss." }],
        },
        kort: {
          tekst:
            "«Boller. Julius glemmer å spise når IQ måler noe, og IQ måler alltid noe. Så jeg går opp fra kaféen med en kurv og venter. Winter sier det ikke står i noen instruks. Nei. Det er derfor det virker.» Hun løfter på kluten. Det lukter kardemomme. Det er sant.",
          rampenissen:
            "«Ho telle bollan no. Elleve lussekatta på Lucia, og æ angre på ingen. Begravelsen va verdig. Kosedyran gråt.»",
          valg: [{ tekst: "Lykke til med ventingen." }],
        },
      },
    },
    julius: {
      taler: "Julius (i taletrakten)",
      portrett: "julius",
      start: "start",
      noder: {
        start: {
          tekst: [
            {
              hvis: "k3_ferdig",
              tekst:
                "«Floke. Et lys der nede, sier Hjerterud. Ett lite. IQ sa ingenting på fem minutter da jeg fortalte det, og det har aldri skjedd før. Jeg tok tiden.»",
            },
            {
              hvis: "julius_snakket",
              tekst:
                "«Floke igjen! Vi står fortsatt her ute. IQ måler noe. Han sier det er viktig. Det sier han om alt. En gang sa han det om en vaffel.»",
            },
            {
              tekst:
                "«Hallo? Er det deg, Hjerterud? Nei ... det er Floke! Jeg ser deg i det lille kameraet til IQ. Vi står ute ved tjernet. Antenna peker på Landås nå, takket være noen jeg tror jeg kjenner. Jeg kjenner alle, så det er ikke et stort hint.»",
            },
          ],
          valg: [
            {
              tekst: "Rampenissen vil gi et lys til det som er i grotta.",
              neste: "lys",
              flagg: "julius_snakket",
            },
            {
              tekst: "Hvordan får vi lyset til å nå lenger?",
              hvis: "julius_snakket",
              neste: "krystall",
            },
            { tekst: "Hva gjør dere ute ved tjernet?", neste: "tjernet" },
            { tekst: "Sa du unnskyld til Rampenissen?", neste: "unnskyld" },
            { tekst: "Ha det, Julius." },
          ],
        },
        lys: {
          tekst:
            "Det blir stille i trakten. Så: «Da er han klokere enn jeg var da isen sukket. Ja. Gjør det. Men ett lys blir lite i en så stor grotte. Få det bort til hylla, der krystallene står. Lite er ikke ingenting. Lite er der det begynner.»",
          rampenissen:
            "«Klokere enn Julius! Chat, hørt dokker det? Skriv det ned, nån. Hjerterud, du har penn!»",
          valg: [
            {
              tekst: "Hvordan får vi lyset til å nå lenger?",
              neste: "krystall",
            },
            { tekst: "Takk, Julius." },
          ],
        },
        krystall: {
          tekst:
            "«Krystallene. Noen av dem drikker lys, og noen sender det videre fra hylle til hylle. Hvilke som gjør hva, får dere se selv, med et lys i hånda. Finner dere et løst stykke av de riktige, hører det hjemme foran flammen.»",
          rampenissen:
            "«Prøv dokker fram med lyset. Det e sånn æ gjør alt. Det e sjelden det går så bra, men no e det lov.»",
          valg: [{ tekst: "Vi prøver oss fram." }],
        },
        unnskyld: {
          tekst:
            "«Det gjorde jeg. Han hørte sukket i isen ved slusen før noen av oss, og jeg trodde ham ikke. Nå hører jeg etter, også når den som sier det er tretti centimeter høy og har dorull rundt livet.»",
          rampenissen:
            "«Han sa unnskyld. Æ har det på opptak. Æ spille det av når æ e lei mæ. Og når æ e glad.»",
          valg: [{ tekst: "Bra, Julius." }],
        },
        tjernet: {
          tekst:
            "«IQ måler hvor mye antenna rister i vinden. Jeg holder stigen. Jeg har holdt stigen i to timer. Jeg tror jeg er stigen nå. Stigen og jeg har snakket om det.»",
          valg: [{ tekst: "Hold ut, Julius." }],
        },
      },
    },
    radioen: {
      taler: "Radioen på sokkelen",
      portrett: "radio",
      start: "start",
      noder: {
        start: {
          tekst: [
            {
              hvis: "hilst",
              tekst:
                "Radioen summer, dypt og rolig. Rørene gløder. Lyset står på sokkelen. Alt er som dere lot det være. Det er det fineste man kan si om et sted man har vært.",
            },
            {
              hvis: "radio_stilt",
              tekst:
                "Summingen kommer rolig ut av høyttaleren nå. Dyp og langsom, som noen som nynner for seg selv. Det har ikke merket dere. Det nynner bare. Lanterna lyser på hylla bak.",
            },
            {
              hvis: "krystall_satt",
              tekst:
                "Radioen summer. Den nederste hylla lyser bak den, og i lyset fra lanterna ser du skiva. Nåla står feil. Du hører bare sus.",
            },
            {
              hvis: "lys_paa_sokkelen",
              tekst:
                "Radioen summer. Lanterna lyser svakt på messingen. Resten av grotta er mørk. Det er ikke nok. Ikke ennå.",
            },
            {
              tekst:
                "Radioen summer lavt i mørket. Du hører trekken. Du hører ditt eget hjerte. Du hører ingenting annet.",
            },
          ],
          valg: [
            {
              tekst: "Skal vi si noe?",
              hvis: "radio_stilt",
              uten: "hilst",
              neste: "ikkje",
            },
            {
              tekst: "Vi lar lyset stå.",
              hvis: "radio_stilt",
              uten: "hilst",
              neste: "svar",
              flagg: "hilst",
            },
            {
              tekst: "Hallo?",
              uten: "radio_stilt",
              neste: "stille",
            },
            { tekst: "Vi går igjen." },
          ],
        },
        stille: {
          tekst: "Summingen fortsetter. Du hører den bare så vidt, bak suset.",
          rampenissen:
            "«Ikkje rop. Først lyset, så hylla, så skiva på radioen. Så hører vi. Bare hører. Vi e på besøk.»",
          valg: [{ tekst: "Greit." }],
        },
        ikkje: {
          tekst:
            "Summingen fortsetter, dyp og rolig. Den vet ikke at dere er her.",
          rampenissen:
            "«Nei. Ikkje i dag. Det har vært aleina lenge, og den første stemmen det hører igjen, ska ikkje vær mi. La det få lyset først. Ord kjem seinare, fra nån som e flinkare te det enn mæ.»",
          valg: [{ tekst: "Greit." }],
        },
        svar: {
          tekst:
            "Dere står stille. Summingen fortsetter, dyp og rolig. Lanterna lyser på den nederste hylla, og krystallene sender lyset bortover til veggen. Ingenting forandrer seg. Og likevel.",
          rampenissen:
            "«Det merka oss ikkje. Det e greit. Lyset e ikkje for at det ska se oss. Det e for at det ikkje ska vær heilt mørkt der nede. Vi går no. Æ sa det ikkje så høgt. Det e nytt.»",
          valg: [{ tekst: "Vi går. Lyset blir.", flagg: "k3_ferdig" }],
        },
      },
    },
  },
  gaater: [
    {
      id: "tesil",
      ferdig: "tok_tesil",
      maal: "Finn noe som skjermer et lys mot trekk. Spør Hjerterud.",
      tips: [
        R +
          "«Trekken der nede blås ut alt. Hjerterud veit sikkert ka gruvefolk gjord med lys i trekk. Spør ho. Ho sitt rett der med bollan.»",
        R +
          "«Hjerterud snakka om netting rundt flammen, og så såg ho på tekoppen sin. Ka heng det på en tekopp som e av messing og full av hull?»",
        R +
          "«SNAKK med Hjerterud, spør ka som kan skjerme et lys mot trekk, si at vi passe på den, og ta tesilen fra tekoppen hennes.»",
      ],
    },
    {
      id: "skaar",
      ferdig: "tok_krystallskaar",
      maal: "Løsne skåret som sitter fast i rim på den klare hylla i grotta.",
      kjent: { hvis: "tok_tesil" },
      tips: [
        R +
          "«Lys i vinduskarmen på kontoret, tesil i lomma. Sett lyset INNI tesilen, så har vi ei lanterne. Og nede i grotta: nån av krystallan gjør nåkka med lys. Prøv dokker fram, men ikkje på dem blå.»",
        R +
          "«Nederst på den klare hylla sitt et skår fast i rim. Rim e is, og vi har ei varm lanterne. Hold ho inntil hylla, eller la ho lyse på hylla fra sokkelen.»",
        R +
          "«Kombiner lyset og tesilen. Fly ned i grotta og BRUK lanterna på de klare krystallan til høyre. Da løsne skåret. Ta det.»",
      ],
    },
    {
      id: "sokkel",
      ferdig: "lys_paa_sokkelen",
      maal: "Sett lanterna et sted midt i grotta der trekken ikke tar den.",
      kjent: { hvis: "tok_tesil" },
      tips: [
        R +
          "«Lanterna må stå i ro et sted midt i grotta, der trekken ikkje tar ho og ho ser begge hyllan.»",
        R + "«Steinen med snø på, foran radioen. Den e som et bord.»",
        R + "«Sett tesil-lanterna på sokkelen foran radioen.»",
      ],
    },
    {
      id: "skaar_satt",
      ferdig: "skaar_satt",
      maal: "Få lyset fra lanterna til å nå hyllene.",
      tips: [
        R +
          "«Lanterna står, men lyset når ikkje hylla. Dokker såg sjøl ka dem klare krystallan gjør med lys. Vi har et stykke av en.»",
        R + "«Skåret ska stå rett foran flammen, vendt mot den klare hylla.»",
        R + "«Bruk krystallskåret på sokkelen, der lanterna står.»",
      ],
    },
    {
      id: "krystall",
      ferdig: "krystall_satt",
      maal: "Vri krystallene så lyset går langs hylla fra S til M.",
      tips: [
        R +
          "«Den første krystallen lyse, men lyset går ut te veggen. Krystallan sitt i ringa og kan vris. BRUK den klare hylla.»",
        R +
          "«Lyset går bare ut der den slipte sida peke. Start nederst ved S og vri hver krystall te lyset treff neste. Hjørnekrystallan snur lyset, den rette sende det videre.»",
        R +
          "«Fra S: opp te hjørnet, snu det mot høyre, gjennom den rette, og hjørnet te høyre snur det opp te M. Dem to andre hjørnan e bare pynt.»",
      ],
    },
    {
      id: "stemme",
      ferdig: "radio_stilt",
      maal: "Still radioen på sokkelen på riktig tall, og hør.",
      tips: [
        R +
          "«Hylla lyse, og no ser vi skiva på radioen. Nåla står feil. Vi hører ikkje nåkka før ho står der summingen kjem fra.»",
        R +
          "«Han som bygde alt her, skreiv tall på alt. SE på sokkelen no som det e lyst der. Der står tallet. Dokker har sett det tallet før, heime.»",
        R +
          "«BRUK skiva på radioen og dra nåla te 85,0. Summingen blir sterkare jo nærmare du kjem. Trykk LÅS FREKVENS.»",
      ],
    },
    {
      id: "hilsen",
      ferdig: "k3_ferdig",
      maal: "La lyset stå, og gå stille igjen.",
      tips: [
        R +
          "«Hylla lyse, og vi har hørt det nynne. Da mangle bare det vanskeligaste: å gå igjen uten å sei nåkka. Spør mæ.»",
        R + "«SNAKK med radioen på sokkelen.»",
        R +
          "«Trykk på radioen og velg «Vi lar lyset stå». Det held. Det held lenge.»",
      ],
    },
  ],
};
