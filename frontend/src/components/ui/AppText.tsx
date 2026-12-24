/** Tekst in de huisstijl: kies een variant en het juiste lettertype, de grootte en de kleur volgen vanzelf. */
import { StyleSheet, type TextProps } from 'react-native';

import { kleuren, lettertypen } from '@/constants/theme';

import { Tekst } from './Tekst';

export type AppTextVariant = 'title' | 'subtitle' | 'body' | 'caption' | 'handwritten';

type AppTextProps = TextProps & {
  variant?: AppTextVariant;
  color?: string;
};

export function AppText({ variant = 'body', color, style, ...rest }: AppTextProps) {
  return <Tekst style={[styles[variant], color ? { color } : null, style]} {...rest} />;
}

const styles = StyleSheet.create({
  title: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 26,
    lineHeight: 32,
    color: kleuren.aubergine,
  },
  subtitle: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 18,
    lineHeight: 24,
    color: kleuren.aubergine,
  },
  body: {
    fontFamily: lettertypen.tekst,
    fontSize: 16,
    lineHeight: 22,
    color: kleuren.aubergine,
  },
  caption: {
    fontFamily: lettertypen.tekstMedium,
    fontSize: 13,
    lineHeight: 18,
    color: kleuren.tekstGrijs,
  },
  handwritten: {
    fontFamily: lettertypen.handschrift,
    fontSize: 28,
    lineHeight: 34,
    color: kleuren.rozeAccent,
  },
});
