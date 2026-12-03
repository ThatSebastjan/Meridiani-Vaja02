import type { LngLat } from '@/api/types';

export const gameText = {
  metadata: {
    title: 'Meridiani | Razišči svet',
    description: 'Geografija za gimnazijce z interaktivnimi kvizi na zemljevidu.',
  },
  modes: {
    guessCountry: {
      name: 'Ugotovi državo',
      description: 'Na zemljevidu je označena država. Čim hitreje vpiši njeno ime.',
      icon: '⏱️',
    },
    startAction: 'Začni igrati',
    loadingAction: 'Nalaganje vprašanj…',
    actionArrow: '→',
  },
  topics: {
    loading: 'Nalaganje sklopov…',
    questionCount: (count: number) => `${count} ${count === 1 ? 'vprašanje' : count === 2 ? 'vprašanji' : count < 5 ? 'vprašanja' : 'vprašanj'}`,
    chooseAction: 'Izberi',
    allCategories: 'Vse kategorije',
    allCategoriesDescription: 'Mešana vprašanja iz celotnega sklopa.',
    allCategoriesIcon: '🧭',
    challengesTheme: 'Izzivi',
    categoryTitle: (topic: string) => topic,
    categoryDescription: 'Izberi, kaj želiš vaditi, ali igraj vse kategorije skupaj.',
  },
  media: {
    months: ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'],
    maleLabel: 'Moški',
    femaleLabel: 'Ženske',
    mapHighlightNote: 'Območje, o katerem sprašujemo, je na zemljevidu označeno z oranžno.',
  },
  study: {
    label: 'Način',
    learn: 'Učenje',
    learnDescription: 'Z namigi, brez časovne omejitve.',
    exam: 'Preverjanje znanja',
    examDescription: 'Brez namigov, 5 minut za vse odgovore.',
    examShort: 'preverjanje',
    timeLeftLabel: 'Preostali čas',
  },
  review: {
    name: 'Ponovi napake',
    description: (count: number) =>
      `${count} ${count === 1 ? 'vprašanje čaka' : count === 2 ? 'vprašanji čakata' : count < 5 ? 'vprašanja čakajo' : 'vprašanj čaka'} na ponovitev.`,
    icon: '🔁',
    theme: 'Tvoje napake',
  },
  dashboard: {
    openLabel: 'Napredek',
    eyebrow: 'TVOJ NAPREDEK',
    title: 'Kako ti gre?',
    close: 'Zapri',
    loading: 'Nalaganje napredka…',
    error: 'Napredka trenutno ni mogoče naložiti. Poskusi znova.',
    readinessTitle: 'Pripravljenost na maturo',
    readinessLabel: 'Obvladana snov',
    readinessHint: 'Delež vseh vprašanj v aplikaciji, na katera si nazadnje odgovoril pravilno.',
    answered: 'odgovorjenih vprašanj',
    correct: 'pravilnih',
    weakTitle: 'Šibke točke',
    weakEmpty: 'Zaenkrat brez šibkih točk. Odigraj še nekaj sklopov.',
    accuracy: (value: number) => `${value} % pravilnih odgovorov`,
    practice: 'Vadi zdaj',
    topicsTitle: 'Obvladanost po sklopih',
    topicsEmpty: 'Ko odigraš prvi sklop, se tu pokaže tvoj napredek.',
    topicDetail: (answered: number, total: number) => `Odgovorjenih ${answered} od ${total} vprašanj`,
    historyTitle: 'Zadnje igre',
    historyEmpty: 'Še nimaš odigranih iger.',
    historyScore: (correct: number, total: number) => `${correct}/${total} pravilnih`,
    modeNames: { practice: 'Vaja', review: 'Ponovi napake', exam: 'Preverjanje' },
  },
  categories: {
    capitals: { name: 'Glavna mesta', icon: '🏛️' },
    countries: { name: 'Države', icon: '🗺️' },
    cities: { name: 'Mesta', icon: '🏙️' },
    landforms: { name: 'Relief', icon: '⛰️' },
    seas: { name: 'Morja in ožine', icon: '🌊' },
    islands: { name: 'Otoki', icon: '🏝️' },
    lakes: { name: 'Jezera', icon: '💧' },
    rivers: { name: 'Reke', icon: '〰️' },
    basins: { name: 'Povodja', icon: '🧩' },
    climate: { name: 'Podnebje', icon: '🌦️' },
    soils: { name: 'Prsti', icon: '🪨' },
    population: { name: 'Prebivalstvo', icon: '👥' },
    concepts: { name: 'Pojmi', icon: '📘' },
  },
  map: {
    loadingState: 'Nalaganje zemljevida…',
  },
  results: {
    heading: 'Konec igre',
    pointsLabel: (maximumPoints: number) => `od ${maximumPoints} točk`,
    resultMessage: (correctAnswers: number, totalQuestions: number, percentage: number) =>
      percentage === 100
        ? 'Odlično — pravilno si odgovoril na vsa vprašanja.'
        : `Pravilno si odgovoril na ${correctAnswers} od ${totalQuestions} vprašanj.`,
    correctLabel: 'Pravilno',
    partiallyCorrectLabel: 'Deloma',
    incorrectLabel: 'Napačno',
    reviewLabel: 'Pregled',
    answersHeading: 'Tvoji odgovori',
    questionLabel: (questionNumber: number) => `Vprašanje ${questionNumber}`,
    correctAnswerLabel: (answer: string) => `Odgovor: ${answer}`,
    pointsUnit: 'točk',
    replayLabel: 'Igraj znova',
  },
  playerName: 'Raziskovalec',
  playerPointsLabel: 'Točke',
  question: {
    label: (questionNumber: number, totalQuestions: number) => `Vprašanje ${questionNumber} od ${totalQuestions}`,
    selectedAnswerLabel: 'Izbrano:',
    checkingAnswerLabel: 'Preverjanje odgovora…',
    submitLabel: 'Oddaj odgovor',
    nextLabel: 'Naslednje vprašanje',
  },
  countryGuess: {
    label: (questionNumber: number, totalQuestions: number) => `Država ${questionNumber} od ${totalQuestions}`,
    prompt: 'Katera država je označena?',
    inputLabel: 'Ime označene države',
    placeholder: 'Vpiši ime države',
    skipLabel: 'Naprej',
    wrongAnswer: 'To ni prava država. Poskusi znova ali pojdi naprej.',
    previousCorrect: (country: string) => `Pravilno: ${country}`,
    previousSkipped: (country: string) => `Prejšnji odgovor: ${country}`,
    skippedAnswer: 'Brez odgovora',
    submittedAnswer: (answer: string) => `Tvoj odgovor: ${answer}`,
    hitsLabel: 'Zadetki',
    timeLabel: 'Čas',
    results: {
      pointsLabel: (totalQuestions: number) => `od ${totalQuestions} zadetkov`,
      resultMessage: (correctAnswers: number, totalQuestions: number, percentage: number) =>
        percentage === 100
          ? 'Odlično — prepoznal si vse države.'
          : `Prepoznal si ${correctAnswers} od ${totalQuestions} držav.`,
      pointsUnit: 'od 1',
    },
  },
  errors: {
    unknown: 'Prišlo je do napake. Poskusi znova.',
    mapUnavailable: (error: string) =>
      `Obrisov držav ni bilo mogoče naložiti, zato igre še ne moreš začeti. Osveži stran. ${error}`,
    noQuestions: 'Za ta način igre še ni na voljo vprašanj.',
    loadQuestions: (error: string) => `Vprašanj ni bilo mogoče naložiti. ${error}`,
    loadTopics: (error: string) => `Sklopov ni bilo mogoče naložiti. ${error}`,
    checkAnswer: (error: string) => `Odgovora ni bilo mogoče preveriti. ${error}`,
    updateGame: (error: string) => `Igre ni bilo mogoče posodobiti. ${error}`,
  },
  feedback: {
    correct: 'Pravilno!',
    insideArea: 'V območju',
    correctChoice: 'Pravilno',
    incorrectChoice: 'Napačno',
    onRiver: 'Ob reki',
    partiallyCorrect: 'Skoraj — odgovor je delno pravilen.',
    correctLocation: (coordinates: string) => `Pravilna lokacija je ${coordinates}.`,
  },
  instructions: {
    backLabel: 'Nazaj',
    eyebrow: 'KAKO IGRATI',
    title: 'Razišči svet, vprašanje za vprašanjem.',
    description: 'Izberi izziv, poišči odgovor na zemljevidu in ga oddaj za točke.',
    steps: [
      {
        title: 'Izberi izziv.',
        description: 'Za začetek izberi sklop iz učnega načrta ali izziv.',
      },
      {
        title: 'Poišči odgovor.',
        description: 'Preberi vprašanje in namig, nato na zemljevidu izberi kraj.',
      },
      {
        title: 'Oddaj odgovor in zbiraj točke.',
        description: 'Za pravilne odgovore na vprašanja v izbranem načinu igre osvoji točke.',
      },
    ],
  },
  controls: {
    pause: 'Začasno ustavi igro',
    stop: 'Končaj igro',
    back: 'Nazaj',
    pausedEyebrow: 'IGRA JE ZAČASNO USTAVLJENA',
    readyEyebrow: 'SI PRIPRAVLJEN NA RAZISKOVANJE?',
    pausedTitle: 'Igra je začasno ustavljena',
    chooseModeTitle: 'Izberi sklop',
    pausedDescription: 'Nadaljuj trenutno igro ali začni novo.',
    chooseModeDescription: 'Sklopi sledijo učnemu načrtu za geografijo v gimnaziji.',
    resume: 'Nadaljuj igro',
    newGame: 'Začni novo igro',
  },
  auth: {
    eyebrow: 'MERIDIANI',
    openLabel: 'Prijava',
    logoutLabel: 'Odjava',
    closeLabel: 'Zapri',
    emailLabel: 'E-pošta',
    usernameLabel: 'Uporabniško ime',
    passwordLabel: 'Geslo',
    passwordHint: 'Vsaj 8 znakov',
    showPassword: 'Pokaži geslo',
    hidePassword: 'Skrij geslo',
    login: {
      title: 'Prijava',
      description: 'Vpiši e-pošto in geslo.',
      submit: 'Prijavi se',
      switchQuestion: 'Še nimaš računa?',
      switchAction: 'Ustvari ga',
    },
    register: {
      title: 'Nov račun',
      description: 'Igraj pod svojim uporabniškim imenom.',
      submit: 'Ustvari račun',
      switchQuestion: 'Že imaš račun?',
      switchAction: 'Prijavi se',
    },
    errors: {
      email: 'Vpiši veljaven e-poštni naslov.',
      username: 'Uporabniško ime ima od 3 do 50 znakov: črke, številke, pike, vezaje in podčrtaje.',
      passwordRequired: 'Vpiši geslo.',
      passwordLength: 'Geslo mora imeti od 8 do 128 znakov.',
      unavailable: 'Strežnik trenutno ni dosegljiv. Poskusi znova.',
    },
  },
  footer: {
    name: 'Meridiani',
    description: 'Šolski projekt',
  },
} as const;

export const formatTime = (milliseconds: number) => {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${Math.floor(totalSeconds / 60)}:${seconds}`;
};

export const formatCoordinates = ({ lng, lat }: LngLat) => `${lat.toFixed(2)}, ${lng.toFixed(2)}`;

export const formatPlaceName = (city: string | undefined, country: string | undefined, coordinates: LngLat) =>
  city && country ? `${city}, ${country}` : (country ?? formatCoordinates(coordinates));
