# Backend

Zaledje igre Meridiani v Node.js in TypeScriptu. Podatki so v bazi PostgreSQL, do katere dostopamo z [Drizzle ORM](https://orm.drizzle.team). Vsebuje bazo s tabelama uporabnikov in vprašanj ter API na vratih 8080.

## Zagon baze

Potrebuješ Docker Desktop in Node.js 20.9 ali novejši.

V korenu repozitorija zaženi bazo:

```bash
docker compose up -d db
```

Baza teče na vratih **5434**, ker so privzeta vrata 5432 pogosto zasedena z lokalno namestitvijo PostgreSQL. Če želiš druga vrata, jih nastavi z `DB_PORT` (npr. `DB_PORT=5440 docker compose up -d db`) in popravi `DATABASE_URL` v `.env`.

Nato v mapi `backend`:

```bash
npm install
cp .env.example .env
npm run db:migrate
npm run db:seed
npm run db:check
```

V ukazni vrstici Windows (cmd) namesto `cp` uporabi `copy .env.example .env`.

Če je vse v redu, `db:check` izpiše:

```text
Povezava deluje: PostgreSQL 17.9
Tabela users obstaja, uporabnikov: 0
```

## Zagon API-ja

Ko baza teče in so migracije ter seed izvedeni, v mapi `backend` zaženi:

```bash
npm run dev
```

API je na voljo na `http://localhost:8080/api`.

Teste (Vitest) zaženeš z `npm test`. Enotski testi (točkovanje, geometrija, ponavljanje, napredek, značke, preverjanje vsebin) baze ne potrebujejo. Integracijski testi v `src/__tests__/api.integration.test.ts` zaženejo API na naključnih vratih in preverijo celoten potek igre; tečejo samo z nastavljenim `TEST_DATABASE_URL`:

```bash
TEST_DATABASE_URL=postgres://meridiani:meridiani@localhost:5434/meridiani npm test
```

Aplikacija je v `src/app.ts`, `src/server.ts` jo samo zažene.

Obrisi držav v `src/data/world.geo.json` so iz [Natural Earth](https://www.naturalearthdata.com/) (1:50m, javna domena). Datoteko ponovno zgradiš s `npx tsx scripts/buildWorldGeo.ts <pot-do-ne_50m_admin_0_countries.geojson>`.

| Endpoint | Kaj naredi |
| --- | --- |
| `POST /api/auth/register` | Ustvari račun in vrne žeton ter uporabnika |
| `POST /api/auth/login` | Preveri e-pošto in geslo ter vrne žeton in uporabnika |
| `GET /api/auth/me` | Vrne prijavljenega uporabnika, potreben je žeton |
| `GET /api/topics` | Vrne teme in sklope učnega načrta, ki imajo vprašanja, s številom vprašanj po kategorijah |
| `GET /api/questions?topic=evropa-okvir&category=rivers` | Vrne 10 naključnih vprašanj iz sklopa (kategorija ni obvezna) brez pravilnega odgovora; z `mode=exam` brez namigov |
| `GET /api/questions?type=cities\|countries` | Stari način: 10 vprašanj glede na način igre |
| `POST /api/questions/check` | Preveri odgovor ter vrne pravilni odgovor, točke, `answerKind` in pri območjih ter rekah še obliko `answerGeometry`. Pri vprašanjih z izbiro pošlji `choice` namesto `answer`, odgovor vrne `correctChoice` |
| `POST /api/sessions` | Začne igro prijavljenega uporabnika (`topicId`, `category`, `mode`: `practice`, `exam`, `review` ali `daily`); potreben je žeton |
| `POST /api/sessions/:id/finish` | Konča igro in vrne točke ter število pravilnih odgovorov |
| `GET /api/me/history` | Zadnjih 20 iger prijavljenega uporabnika z imenom sklopa |
| `GET /api/me/progress` | Obvladanost po sklopih, šibke točke in pripravljenost na maturo |
| `GET /api/daily` | Današnji dnevni izziv: 5 vprašanj, ki so isti dan enaka za vse |
| `GET /api/me/achievements` | Niz dni, značke z napredkom in ali je današnji izziv že opravljen |
| `GET /api/review` | Do 10 vprašanj, ki jih mora prijavljeni uporabnik ponoviti (»Ponovi napake«) |
| `GET /api/review/count` | Število vprašanj, ki čakajo na ponovitev |
| `GET /api/geojson?continent=Europe` | Vrne obrise držav (GeoJSON), brez parametra za cel svet |
| `POST /api/country-guess/games` | Ustvari igro Ugotovi državo z 10 naključnimi državami |
| `POST /api/country-guess/games/:id/guess` | Preveri odgovor za trenutno državo, ime razkrije šele pri pravilnem odgovoru |
| `POST /api/country-guess/games/:id/skip` | Preskoči trenutno državo in razkrije njeno ime |
| `POST /api/country-guess/games/:id/pause`, `/resume` | Ustavi in nadaljuje merjenje časa |
| `POST /api/country-guess/games/:id/finish` | Konča igro, tudi predčasno, in vrne zadetke, čas in odigrane države |

Primeri zahtev so v `frontend/ui/api-examples.http`. Frontend lahko API kliče z naslova v `CORS_ORIGIN`, privzeto `http://localhost:3000`.

## Prijava in registracija

Registracija sprejme e-pošto, uporabniško ime in geslo:

```http
POST /api/auth/register
Content-Type: application/json

{ "email": "ucenec@primer.si", "username": "ucenec", "password": "dolgogeslo" }
```

Prijava sprejme samo `email` in `password`. Oba endpointa vrneta enak odgovor:

```json
{
  "token": "eyJhbGciOi...",
  "user": {
    "id": "6f1c1f0e-...",
    "email": "ucenec@primer.si",
    "username": "ucenec",
    "createdAt": "2026-11-05T10:00:00.000Z"
  }
}
```

Žeton velja 7 dni. Pri zaščitenih endpointih ga pošlješ v glavi, na frontendu za to skrbi `addAuthorization`:

```http
Authorization: Bearer eyJhbGciOi...
```

Zahteve za vnos:

- e-pošta mora biti veljavna, shrani se z malimi črkami,
- uporabniško ime ima od 3 do 50 znakov: črke, številke, pike, vezaji in podčrtaji,
- geslo ima od 8 do 128 znakov, v bazi je shranjen samo njegov hash (argon2).

| Status | Kdaj |
| --- | --- |
| `400` | Neveljaven vnos, opis je v polju `error` |
| `401` | Napačna e-pošta ali geslo, manjkajoč ali neveljaven žeton |
| `409` | E-pošta ali uporabniško ime že obstaja |

Nov endpoint zaščitiš z middlewarom `requireAuth` iz `src/auth.ts`, id uporabnika je nato v `res.locals.userId`.

Za podpisovanje žetonov je potrebna nastavitev `JWT_SECRET` z vsaj 32 znaki, brez nje se strežnik ne zažene. Vrednost za razvoj je v `.env.example`.

## Ukazi

| Ukaz | Kaj naredi |
| --- | --- |
| `npm run dev` | Zažene API in ga ob spremembi kode znova naloži |
| `npm start` | Zažene API brez samodejnega nalaganja |
| `npm run db:seed` | V bazo vnese vprašanja in obstoječa posodobi, zato ga lahko poženeš večkrat |
| `npm run db:migrate` | Izvede migracije, ki v bazi še niso izvedene |
| `npm run db:generate -- --name=opis` | Iz sprememb v `src/db/schema.ts` ustvari novo migracijo v mapi `drizzle` |
| `npm run db:studio` | Odpre Drizzle Studio, pregledovalnik baze v brskalniku |
| `npm run db:check` | Preveri povezavo z bazo in tabelo `users` |
| `npm run typecheck` | Preveri tipe v TypeScriptu |

## Sprememba sheme

1. Uredi `src/db/schema.ts`.
2. Ustvari migracijo, npr. `npm run db:generate -- --name=dodaj-vloge`.
3. Preglej nastali SQL v mapi `drizzle`.
4. Izvedi jo z `npm run db:migrate`.
5. Spremembo sheme in nove datoteke v `drizzle` commitaj skupaj, da imajo vsi enako bazo.

Že izvedenih migracij ne spreminjaj, vedno dodaj novo.

`drizzle-kit migrate` ob napaki v SQL včasih ne izpiše sporočila, le ne napiše »migrations applied successfully«. Takrat preveri SQL zadnje migracije (npr. dvoumna imena stolpcev) in ga poženi v `npm run db:studio` ali `psql`, da vidiš napako.

## Tabela `users`

| Stolpec | Tip | Opomba |
| --- | --- | --- |
| `id` | uuid | Ustvari ga baza |
| `email` | varchar(255) | Unikaten, ne glede na velike in male črke |
| `username` | varchar(50) | Unikaten, ne glede na velike in male črke |
| `password_hash` | text | Samo hash gesla, ki ga naredi API, nikoli geslo |
| `created_at` | timestamptz | Čas registracije |
| `updated_at` | timestamptz | Čas zadnje spremembe |

## Tabela `questions`

| Stolpec | Tip | Opomba |
| --- | --- | --- |
| `id` | integer | Stalna številka, ki jo določi seed |
| `category` | enum | Razdelek iz dokumenta z vprašanji, glej spodaj |
| `prompt` | text | Besedilo vprašanja |
| `hint` | text | Namig, lahko je prazen |
| `fact` | text | Zanimivost, prikazana po odgovoru, pri `guess_country` je prazna |
| `answer` | text | Besedilni odgovor, samo pri `guess_country` |
| `lng`, `lat` | double precision | Pravilni odgovor, API ga razkrije šele po oddaji |
| `country` | text | Ime v `src/data/world.geo.json`, ko je odgovor država |
| `answer_kind` | enum | `point` (razdalja do točke), `country` (klik v državo), `area` (klik v območje), `line` (razdalja do reke), `choice` (izbira med možnostmi) |
| `answer_geometry` | jsonb | GeoJSON oblika pri `area` in `line`, API jo razkrije šele po oddaji |
| `options` | text[] | Ponujeni odgovori pri `choice`, pravilni je v `answer` |
| `media` | jsonb | Gradivo pri `choice`: klimogram, starostna piramida, profil prsti ali označeno območje (`src/questionMedia.ts`) |
| `topic_id` | text | Sklop učnega načrta (`topics.id`), prazen pri `guess_country` |
| `matura_only` | boolean | Snov samo za maturitetni standard |

Vprašanja so v `src/db/seedQuestions.ts`. Kategorije so `capitals`, `countries`, `cities`, `landforms`, `seas`, `islands`, `lakes`, `rivers`, `basins`, `guess_country` ter `climate`, `soils`, `population` in `concepts` za vprašanja z izbiro.

Nove vsebine so v mapi `src/db/content`, po ena datoteka za skupino sklopov. Pomočniki v `content/helpers.ts` (`pointQuestion`, `countryQuestion`, `shapeQuestion`, `choiceQuestion`) poskrbijo, da ima vsako vprašanje vsa polja. Pri `choiceQuestion` je pravilni odgovor `answer`, napačni pa `wrongOptions`; API možnosti premeša. Vse razen `guess_country` se igrajo na zemljevidu prek sklopov učnega načrta. Gorovja, nižine, polotoki, otoki in reke imajo prave oblike iz [Natural Earth](https://www.naturalearthdata.com/) v `src/data/answerShapes.geo.json`; katero vprašanje uporablja katero obliko, določa `SHAPE_BY_QUESTION` v `seedQuestions.ts`. Datoteko ponovno zgradiš s `npx tsx scripts/buildAnswerShapes.ts <mapa-z-datotekami-natural-earth>`. Pri morjih, jezerih in povodjih so koordinate še vedno približna točka.

Pri območjih je klik znotraj vreden vse točke, zunaj pa šteje razdalja do roba. Pri rekah šteje razdalja do toka, do 25 km dobiš vse točke.

Pri mestih je odgovor pravilen do 30 km od mesta in delno pravilen do 150 km. Pri državah je pravilen klik znotraj meja ali do 30 km od točke, delno pravilen pa do 50 km od meje.

## Teme in sklopi učnega načrta

Vprašanja so razvrščena po [učnem načrtu za geografijo v gimnaziji (2026)](https://eportal.mss.edus.si/msswww/datoteke/ucni_nacrti/2026/un-geografija_gim-si-kl-ek-ek_si.pdf). Teme (`themes`, npr. *Geografija Evrope*) imajo sklope (`topics`, npr. *Južna Evropa*). Seznam je v `src/db/seedTopics.ts`. Vsak sklop ima `map_view`, pogled zemljevida, ki ga frontend nastavi ob izbiri (`World`, `Europe`, `Asia`, `Slovenia` …).

`GET /api/topics` vrne samo sklope, ki že imajo vprašanja, zato lahko v seed dodaš nov sklop brez vsebine.

## Zgodovina iger

Prijavljen uporabnik ob začetku igre dobi `sessionId` (`POST /api/sessions`) in ga pošilja ob vsakem `POST /api/questions/check`. Strežnik odgovor shrani v tabelo `answers`, v `game_sessions` pa sproti posodablja točke ter število pravilnih in vseh odgovorov. Na isto vprašanje se v eni igri šteje samo prvi odgovor. Brez prijave ali brez `sessionId` igra deluje enako, le da se nič ne shrani.

| Tabela | Kaj hrani |
| --- | --- |
| `game_sessions` | Ena igra uporabnika: sklop, kategorija, začetek, konec in seštevki |
| `answers` | Posamezen odgovor: vprašanje, pravilnost (`yes`, `partially`, `no`), točke in razdalja |

## Ponavljanje napak

Vsak shranjen odgovor premakne vprašanje v enega od petih predalčkov (Leitnerjev sistem, `src/review.ts`). Napačen odgovor ga vrne v prvi predalček in je takoj na voljo za ponovitev, pravilen pa ga premakne višje, kjer čaka 1, 3, 7 ali 16 dni. Stanje je v tabeli `review_items`, igra s `mode: "review"` pa nima sklopa, ker meša vprašanja iz vseh sklopov.

## Preverjanje znanja in napredek

Igra z `mode: "exam"` ima 5 minut (`src/exam.ts`). Strežnik pri `mode=exam` ne pošlje namigov, odgovori po izteku časa (z 10 sekundami rezerve) pa se ne shranijo; `check` takrat vrne `recorded: false`.

`GET /api/me/progress` za vsak sklop upošteva zadnji odgovor na vsako vprašanje (pravilen 1, delno pravilen ½, napačen 0). Obvladanost je delež vseh vprašanj sklopa, uspešnost delež med že odgovorjenimi, pripravljenost na maturo pa obvladanost vse snovi v aplikaciji. Šibke točke so do trije sklopi z vsaj dvema odgovoroma in uspešnostjo pod 70 %. Izračun je v `src/progress.ts`.

## Niz dni, dnevni izziv in značke

Vse je izračunano iz shranjenih iger v `src/achievements.ts`, zato ni posebnih tabel. Dan se šteje po slovenskem času.

- **Niz dni**: zaporedni dnevi z vsaj eno igro z odgovorom. Niz velja, dokler je dijak igral danes ali včeraj.
- **Dnevni izziv**: 5 vprašanj, izbranih s ponovljivim naključjem iz datuma, zato so vsem enaka. Igra se z `mode: "daily"`.
- **Značke**: prva igra, 10 iger, niz 3 in 7 dni, igra brez napake (vsaj 5 odgovorov), 5 različnih sklopov, obvladan sklop (vsaj 80 %), 3 dnevni izzivi in opravljeno preverjanje znanja (vsaj 80 % pravilnih). Vsaka značka vrne tudi napredek do cilja.

## Igra Ugotovi državo

Strežnik vodi celotno igro: izbere države, preverja odgovore, šteje zadetke in meri čas brez pavz. Štoparica na frontendu je samo prikaz, končni čas pride iz `finish`.

| Tabela | Kaj hrani |
| --- | --- |
| `guess_countries` | Države za ugibanje: `name`, sprejeta druga imena `aliases` in imena v zemljevidu `map_countries`. Seznam je v `src/db/seedGuessCountries.ts` |
| `country_guess_games` | Ena igra: začetek, konec in čas pavz |
| `country_guess_rounds` | Države posamezne igre po vrsti, njihov status (`pending`, `correct`, `skipped`) in zadnji odgovor |

Pri preverjanju se ne upoštevajo velike črke, strešice in odvečni presledki. Igralec lahko odgovarja samo na trenutno državo, drugače API vrne 409.

## Ponastavitev baze

Ta ukaz v korenu repozitorija ustavi bazo in **izbriše vse podatke**:

```bash
docker compose down -v
```

Po tem bazo znova zaženeš in izvedeš migracije, kot je opisano zgoraj.
