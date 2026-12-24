/** Pil met NL / FR / EN die de taal van de hele app wisselt; herbruikbaar (welkom, later instellingen). */
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { afronding, kleuren, lettertypen } from '@/constants/theme';
import { talen, type Taal } from '@/i18n';
import { kiesTaal } from '@/i18n/kiesTaal';

// Elke taal in haar eigen taal, zodat iedereen haar eigen taal herkent.
const taalNamen: Record<Taal, string> = {
  nl: 'Nederlands',
  fr: 'Français',
  en: 'English',
};

export function TaalKiezer() {
  const { i18n } = useTranslation();

  return (
    <View style={styles.pil}>
      {talen.map((taal) => {
        const actief = i18n.language === taal;
        return (
          <Pressable
            key={taal}
            onPress={() => kiesTaal(taal)}
            accessibilityRole="button"
            accessibilityLabel={taalNamen[taal]}
            accessibilityState={{ selected: actief }}
            style={[styles.knop, actief && styles.knopActief]}>
            <Text style={[styles.tekst, actief && styles.tekstActief]}>{taal.toUpperCase()}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  pil: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: afronding.pil,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  knop: {
    minWidth: 44,
    minHeight: 34,
    borderRadius: afronding.pil,
    alignItems: 'center',
    justifyContent: 'center',
  },
  knopActief: {
    backgroundColor: kleuren.kaart,
  },
  tekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 13,
    color: '#D9CFF0',
  },
  tekstActief: {
    color: kleuren.paarsDonker,
  },
});
