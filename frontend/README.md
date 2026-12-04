# Meridiani – frontend

Aplikacija (`ui`, Next.js) in knjižnica komponent (`components`, React z Vite). Aplikacija uporablja komponente prek paketa `@meridiani/components`.

## Zagon po kloniranju

Potrebuješ [Node.js](https://nodejs.org) 20.9 ali novejši. Najprej zgradi knjižnico komponent, nato zaženi aplikacijo:

```bash
cd frontend
npm install
npm run build
npm run ui
```

V `ui/.env.local` nastavi naslov API-ja:

```bash
NEXT_PUBLIC_USE_MOCK_QUESTIONS=false
NEXT_PUBLIC_API_URL=http://localhost:8080/api
```

Vprašanja, sklopi in obrisi držav pridejo iz API-ja, zato mora teči backend (navodila so v [backend/README.md](../backend/README.md)). Brez backenda nastavi `NEXT_PUBLIC_USE_MOCK_QUESTIONS=true`; takrat je na voljo samo en testni sklop, zemljevid pa je brez obrisov držav.

Nato odpri [http://localhost:3000](http://localhost:3000).

Po spremembi knjižnice komponent jo zgradi znova (`npm run build`) in znova zaženi razvojni strežnik, sicer aplikacija uporablja staro različico.

## Zgradba aplikacije

| Datoteka | Kaj vsebuje |
| --- | --- |
| `ui/app/Game.tsx` | Potek igre: izbira sklopa, vprašanja, odgovori, časovnik |
| `ui/app/useGame.ts` | Stanje igre in načini (sklop, ponavljanje napak, dnevni izziv, Ugotovi državo) |
| `ui/app/TopicPicker.tsx` | Izbira sklopa in kategorije ter preklop med učenjem in preverjanjem |
| `ui/app/QuestionMedia.tsx` | Gradivo ob vprašanju (klimogram, piramida, profil prsti) |
| `ui/app/Dashboard.tsx` | Pregled napredka |
| `ui/app/AchievementsDialog.tsx` | Niz dni in značke |
| `ui/app/gameText.ts` | Vsa besedila v slovenščini na enem mestu |
| `ui/api/` | Klici API-ja in preverjanje odgovorov strežnika |

## Komponente

Knjižnica v `components` ima predstavitveno stran, ki jo zaženeš z `npm run demo` v mapi `components`.

| Komponenta | Namen |
| --- | --- |
| `WorldMap` | Zemljevid sveta (MapLibre): pogledi celin, označevanje držav, območij in rek |
| `QuestionPanel`, `ChoicePanel` | Vprašanje na zemljevidu in vprašanje z izbiro odgovora |
| `ClimateChart`, `PopulationPyramid`, `SoilProfile` | Gradivo ob vprašanjih |
| `ProgressBar` | Prikaz obvladanosti in napredka |
| `CardsModal`, `Card`, `Modal`, `FloatingPanel` | Okvirji in plošče nad zemljevidom |
| `ResultSummary`, `PlayerScore`, `CountryGuessPanel` | Rezultati, točke in igra Ugotovi državo |

Če si repozitorij samo posodobil (`git pull`), zaženi `npm install` v mapi `frontend` še enkrat, ker so lahko vmes prišle nove odvisnosti.
