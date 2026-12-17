/** Kleuren, lettertypes, afstanden, afrondingen en schaduwen van PregnancyBuddy. */
import { Platform, type ViewStyle } from 'react-native';

export const kleuren = {
  aubergine: '#241A47',
  paarsDonker: '#2E2160',
  paarsAccent: '#5B3FA0',
  lilaLicht: '#EEE6FA',
  rozeLicht: '#FBE4EF',
  rozeAccent: '#D9487F',
  // Donkerder roze voor kleine tekst en knoppen: genoeg contrast (WCAG AA) op wit en lichtroze.
  rozeDonker: '#B32D64',
  tekstGrijs: '#625A7A',
  grijsLicht: '#A59BBF',
  kaart: '#FFFFFF',
  // Schermachtergrond, iets anders dan een witte kaart zodat de kaart loskomt.
  achtergrond: '#F7F5FB',
} as const;

export const lettertypen = {
  tekst: 'PlusJakartaSans_400Regular',
  tekstMedium: 'PlusJakartaSans_500Medium',
  tekstHalfvet: 'PlusJakartaSans_600SemiBold',
  tekstVet: 'PlusJakartaSans_700Bold',
  tekstExtraVet: 'PlusJakartaSans_800ExtraBold',
  handschrift: 'Caveat_400Regular',
  handschriftVet: 'Caveat_700Bold',
} as const;

export const afstanden = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const afronding = {
  kaart: 20,
  pil: 999,
  veld: 16,
} as const;

/** Minimale hoogte van een knop, zodat die goed te tikken is. */
export const knopHoogte = 44;

/** Verticaal verloop van de header: aubergine bovenaan naar zacht roze onderaan. */
export const headerVerloop = {
  kleuren: [kleuren.aubergine, kleuren.paarsDonker, kleuren.paarsAccent, '#C79BD2', '#F9DCE8'],
  posities: [0, 0.55, 0.74, 0.88, 1],
} as const;

/** Lichtroze schermachtergrond onder een header (formulieren zoals registreren en aanmelden). */
export const formulierVerloop = {
  kleuren: ['#F9DCE8', '#FCEEF4', '#FEF8FA', '#FFFFFF'],
  posities: [0, 0.4, 0.75, 1],
} as const;

const schaduwNative: ViewStyle = {
  shadowColor: kleuren.aubergine,
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.08,
  shadowRadius: 16,
  elevation: 3,
};

const schaduwWeb: ViewStyle = {
  boxShadow: '0px 8px 24px rgba(36, 26, 71, 0.08)',
};

export const schaduwen = {
  kaart: Platform.OS === 'web' ? schaduwWeb : schaduwNative,
};

// --- Home en navigatie van de zwangere vrouw (V02) ---

/** Extra kleuren uit V02: groenblauw, de oranje alarmkaart en zachte lila tinten. */
export const zwangerKleuren = {
  groenblauw: '#2A9D9A',
  lilaZacht: '#F3EDFB',
  randLicht: '#E6DDF3',
  alarmAchtergrond: '#FFF1EA',
  alarmRand: '#F6CDB5',
  alarmTekst: '#B4410C',
  alarmUitleg: '#8A3208',
} as const;

/** Achtergrond van Home: lichtroze bovenaan naar wit onderaan. */
export const homeVerloop = {
  kleuren: ['#F9DCE8', '#FCEEF4', '#FEF8FA', '#FFFFFF'],
  posities: [0, 0.28, 0.6, 1],
} as const;

/** Paarse kaart met de fruit-ring: diagonaal van donkerpaars naar roze. */
export const ringKaartVerloop = {
  kleuren: [kleuren.paarsDonker, kleuren.paarsAccent, kleuren.rozeAccent],
  posities: [0, 0.48, 1],
} as const;

/** Ronde knoppen (Home in de tabbalk, chatbot): roze naar paars. */
export const knopVerloop = {
  kleuren: [kleuren.rozeAccent, '#7254C8'],
} as const;

// --- Beheer (desktop) ---

/** Kleuren van de status-badges: donkere tekst op een zachte achtergrond (contrast minstens 4,5). */
export const badgeKleuren = {
  groen: { achtergrond: '#DFF1EF', tekst: '#1F6B66' },
  geel: { achtergrond: '#FFF4DC', tekst: '#7A4F00' },
  oranje: { achtergrond: '#FDEEE4', tekst: '#A03A10' },
  roze: { achtergrond: '#FAE3EB', tekst: kleuren.rozeDonker },
  paars: { achtergrond: kleuren.lilaLicht, tekst: kleuren.paarsAccent },
  rood: { achtergrond: '#FDE9E6', tekst: '#A32A1C' },
} as const;

/** Kleuren van de soorten hulp in de donut, zoals in het prototype. Toon er altijd de naam en het percentage bij. */
export const soortHulpKleuren = {
  Boodschappen: kleuren.paarsAccent,
  Begeleiding: kleuren.rozeAccent,
  Poetsen: zwangerKleuren.groenblauw,
} as const;

/** Vaste breedte van de zijbalk, en vanaf welke schermbreedte die altijd zichtbaar is. */
export const beheerMaten = {
  zijbalk: 248,
  desktop: 960,
  /** Afronding van kaarten, en van velden en knoppen. */
  kaartHoek: 16,
  veldHoek: 12,
} as const;
