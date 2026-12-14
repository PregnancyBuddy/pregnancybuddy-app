/** Wit paneel onderaan met de hoofdknop en een tekstlink eronder (bv. "Heb je al een account? Aanmelden"). */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { kleuren, lettertypen } from '@/constants/theme';

import { Button } from './Button';

type BottomBarProps = {
  knopTitel: string;
  onKnop: () => void;
  knopUit?: boolean;
  /** Link onder de knop: gewone tekst + vet stuk, bv. "Nog geen account?" + "Account maken". */
  link?: { tekst: string; vet: string; onPress: () => void };
};

export function BottomBar({ knopTitel, onKnop, knopUit = false, link }: BottomBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.paneel, { paddingBottom: Math.max(24, insets.bottom + 8) }]}>
      <Button title={knopTitel} onPress={onKnop} variant="dark" size="large" disabled={knopUit} />
      {link ? (
        <Pressable
          onPress={link.onPress}
          accessibilityRole="link"
          accessibilityLabel={`${link.tekst} ${link.vet}`}
          style={styles.link}>
          <Text style={styles.linkTekst}>
            {link.tekst} <Text style={styles.linkVet}>{link.vet}</Text>
          </Text>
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
  link: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkTekst: {
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    color: kleuren.tekstGrijs,
  },
  linkVet: {
    fontFamily: lettertypen.tekstVet,
    color: kleuren.paarsAccent,
  },
});
