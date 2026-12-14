/** Kleuren, lettertypes, afstanden, afrondingen en schaduwen van PregnancyBuddy. */
import { Platform, type ViewStyle } from 'react-native';

export const kleuren = {
  aubergine: '#241A47',
  paarsDonker: '#2E2160',
  paarsAccent: '#5B3FA0',
  lilaLicht: '#EEE6FA',
  rozeLicht: '#FBE4EF',
  rozeAccent: '#D9487F',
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

/** Verloop van aubergine naar paars naar zacht roze, voor de header. */
export const headerVerloop = [kleuren.aubergine, kleuren.paarsAccent, kleuren.rozeLicht] as const;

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
