/** "Nog te regelen na de geboorte" (V29): drie taken om af te vinken, op Home en Tijdlijn. */
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Kop, Tekst, Vinkje } from '@/components/ui';
import { kleuren, lettertypen } from '@/constants/theme';
import { NA_GEBOORTE } from '@/data/naGeboorte';
import { useLokaal } from '@/hooks/useLokaal';

/** `vast`: enkel tonen, nog niet afvinken (voor ze de geboorte bevestigt). */
export function NaGeboorteLijst({ vast = false }: { vast?: boolean }) {
  const { t } = useTranslation();
  const [klaar, zetKlaar] = useLokaal('naGeboorte');

  return (
    <>
      <Kop>{t('geboren.teRegelen')}</Kop>
      {NA_GEBOORTE.map((taak) => {
        const gedaan = klaar.includes(taak);
        return (
          <Pressable
            key={taak}
            disabled={vast}
            onPress={() => zetKlaar((oud) => (oud.includes(taak) ? oud.filter((x) => x !== taak) : [...oud, taak]))}
            accessibilityRole={vast ? 'text' : 'checkbox'}
            accessibilityState={vast ? undefined : { checked: gedaan }}
            style={styles.rij}>
            {vast ? null : <Vinkje klaar={gedaan} grootte={26} />}
            <View style={styles.tekst}>
              <Tekst style={[styles.titel, gedaan && styles.gedaan]}>{t(`geboren.taak.${taak}`)}</Tekst>
              <Tekst style={styles.uitleg}>{t(`geboren.taakUitleg.${taak}`)}</Tekst>
            </View>
          </Pressable>
        );
      })}
      <Tekst style={styles.uitleg}>{t('geboren.opvolging')}</Tekst>
    </>
  );
}

const styles = StyleSheet.create({
  rij: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: kleuren.kaart,
  },
  tekst: {
    flex: 1,
    gap: 3,
  },
  titel: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
    color: kleuren.aubergine,
  },
  gedaan: {
    color: kleuren.tekstGrijs,
    textDecorationLine: 'line-through',
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 18,
    color: kleuren.tekstGrijs,
  },
});
