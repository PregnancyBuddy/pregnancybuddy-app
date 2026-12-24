/** Wit paneel onderaan met de hoofdknop en een tekstlink eronder (bv. "Heb je al een account? Aanmelden"). */
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { kleuren, lettertypen } from '@/constants/theme';

import { Button } from './Button';
import { Tekst } from './Tekst';

type BottomBarProps = {
  knopTitel: string;
  onKnop: () => void;
  knopUit?: boolean;
  /** Aan het laden: knop uit met een draaiend wieltje. */
  bezig?: boolean;
  /** Korte foutzin boven de knop, bv. "Controleer de velden hierboven." */
  fout?: string;
  /** Iets boven de knop, bv. "Klaar!" in handschrift op de laatste vraag van de onboarding. */
  boven?: ReactNode;
  /** Link onder de knop: gewone tekst + vet stuk, bv. "Nog geen account?" + "Account maken". */
  link?: { tekst: string; vet: string; onPress: () => void };
};

export function BottomBar({ knopTitel, onKnop, knopUit = false, bezig = false, fout, boven, link }: BottomBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.paneel, { paddingBottom: Math.max(24, insets.bottom + 8) }]}>
      {boven}
      {fout ? (
        <Tekst style={styles.fout} accessibilityLiveRegion="polite" accessibilityRole="alert">
          {fout}
        </Tekst>
      ) : null}
      <Button title={knopTitel} onPress={onKnop} variant="dark" size="large" disabled={knopUit} bezig={bezig} />
      {link ? (
        <Pressable
          onPress={link.onPress}
          accessibilityRole="link"
          accessibilityLabel={`${link.tekst} ${link.vet}`}
          style={styles.link}>
          <Tekst style={styles.linkTekst}>
            {link.tekst} <Tekst style={styles.linkVet}>{link.vet}</Tekst>
          </Tekst>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  paneel: {
    paddingTop: 12,
    paddingHorizontal: 24,
    gap: 4,
    backgroundColor: kleuren.kaart,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    // Schaduw naar boven.
    shadowColor: kleuren.aubergine,
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 12,
  },
  fout: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 13,
    color: kleuren.rozeAccent,
    textAlign: 'center',
    marginBottom: 4,
  },
  link: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkTekst: {
    textAlign: 'center',
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    color: kleuren.tekstGrijs,
  },
  linkVet: {
    fontFamily: lettertypen.tekstVet,
    color: kleuren.paarsAccent,
  },
});
