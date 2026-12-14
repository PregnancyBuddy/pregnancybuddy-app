/** Pilvormige knop in drie varianten (primary, secondary, ghost), minstens 44 px hoog. */
import { Pressable, StyleSheet } from 'react-native';

import { afronding, afstanden, kleuren, knopHoogte, lettertypen } from '@/constants/theme';

import { AppText } from './AppText';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
};

export function Button({ title, onPress, variant = 'primary', disabled = false }: ButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.knop,
        styles[variant],
        pressed && styles.ingedrukt,
        disabled && styles.uitgeschakeld,
      ]}>
      <AppText style={[styles.tekst, { color: tekstKleur[variant] }]}>{title}</AppText>
    </Pressable>
  );
}

const tekstKleur: Record<ButtonVariant, string> = {
  primary: kleuren.kaart,
  secondary: kleuren.paarsAccent,
  ghost: kleuren.paarsAccent,
};

const styles = StyleSheet.create({
  knop: {
    minHeight: knopHoogte,
    borderRadius: afronding.pil,
    paddingHorizontal: afstanden.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: kleuren.paarsAccent,
  },
  secondary: {
    backgroundColor: kleuren.lilaLicht,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  ingedrukt: {
    opacity: 0.8,
  },
  uitgeschakeld: {
    opacity: 0.4,
  },
  tekst: {
    fontFamily: lettertypen.tekstHalfvet,
  },
});
