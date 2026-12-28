/** Schakelaar bovenaan de tijdlijn: "Per week" (V03) of "Als checklist" (V05). */
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Tekst } from '@/components/ui';
import { kleuren, lettertypen, schaduwen } from '@/constants/theme';

export type Weergave = 'perWeek' | 'alsChecklist';

type WeergaveKeuzeProps = {
  weergave: Weergave;
  onKies: (weergave: Weergave) => void;
};

export function WeergaveKeuze({ weergave, onKies }: WeergaveKeuzeProps) {
  const { t } = useTranslation();

  return (
    <View style={styles.balk} accessibilityRole="tablist" accessibilityLabel={t('tijdlijn.weergave')}>
      {(['perWeek', 'alsChecklist'] as const).map((w) => {
        const gekozen = weergave === w;
        return (
          <Pressable
            key={w}
            onPress={() => onKies(w)}
            accessibilityRole="tab"
            accessibilityState={{ selected: gekozen }}
            style={[styles.knop, gekozen && styles.knopGekozen]}>
            <Tekst style={[styles.tekst, gekozen && styles.tekstGekozen]}>{t(`tijdlijn.${w}`)}</Tekst>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  balk: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 999,
    backgroundColor: kleuren.lilaLicht,
  },
  knop: {
    flex: 1,
    minHeight: 44,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  knopGekozen: {
    backgroundColor: kleuren.kaart,
    ...schaduwen.kaart,
  },
  tekst: {
    textAlign: 'center',
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.tekstGrijs,
  },
  tekstGekozen: {
    color: kleuren.paarsDonker,
  },
});
