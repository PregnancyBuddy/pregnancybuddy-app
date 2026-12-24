/** Pilvormige knop in zes varianten en twee groottes, minstens 44 px hoog. */
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { afronding, afstanden, kleuren, knopHoogte, lettertypen, schaduwen } from '@/constants/theme';

import { AppText } from './AppText';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'dark' | 'light' | 'gevaar';
export type ButtonSize = 'normal' | 'large';

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  /** Aan het laden: knop uit en een draaiend wieltje in plaats van de tekst (geen dubbele verzending). */
  bezig?: boolean;
  /** Voorleestekst als die anders moet zijn dan de titel. */
  accessibilityLabel?: string;
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'normal',
  disabled = false,
  bezig = false,
  accessibilityLabel,
}: ButtonProps) {
  const uit = disabled || bezig;
  return (
    <Pressable
      onPress={onPress}
      disabled={uit}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: uit, busy: bezig }}
      style={({ pressed }) => [
        styles.knop,
        size === 'large' && styles.groot,
        styles[variant],
        pressed && styles.ingedrukt,
        // Een uitgeschakelde donkere knop krijgt eigen zachte kleuren; de andere worden doorzichtiger.
        disabled && (variant === 'dark' ? styles.darkUit : styles.uitgeschakeld),
      ]}>
      {bezig ? (
        <ActivityIndicator color={tekstKleur[variant]} />
      ) : (
        <AppText style={[styles.tekst, { color: disabled && variant === 'dark' ? '#6B6290' : tekstKleur[variant] }]}>
          {title}
        </AppText>
      )}
    </Pressable>
  );
}

const tekstKleur: Record<ButtonVariant, string> = {
  primary: kleuren.kaart,
  secondary: kleuren.paarsAccent,
  ghost: kleuren.paarsAccent,
  dark: kleuren.kaart,
  light: kleuren.paarsDonker,
  gevaar: '#B42318',
};

const styles = StyleSheet.create({
  knop: {
    minHeight: knopHoogte,
    borderRadius: afronding.pil,
    paddingVertical: afstanden.sm,
    paddingHorizontal: afstanden.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groot: {
    minHeight: 54,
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
  dark: {
    backgroundColor: kleuren.paarsDonker,
    ...schaduwen.kaart,
  },
  light: {
    backgroundColor: kleuren.kaart,
    borderWidth: 1,
    borderColor: '#E6DDF3',
  },
  // Iets dat je niet ongedaan kan maken, bv. account verwijderen.
  gevaar: {
    backgroundColor: kleuren.kaart,
    borderWidth: 1,
    borderColor: '#F3C7C1',
  },
  ingedrukt: {
    opacity: 0.8,
  },
  uitgeschakeld: {
    opacity: 0.4,
  },
  darkUit: {
    backgroundColor: '#E6DDF3',
    shadowOpacity: 0,
    elevation: 0,
  },
  tekst: {
    textAlign: 'center',
    fontFamily: lettertypen.tekstHalfvet,
  },
});
