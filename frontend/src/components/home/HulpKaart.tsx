/** Groenblauwe kaart op Home (V02): "Hulp nodig?" naar het aanvragen van een buddy (V10). */
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { HeartHandshake } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Tekst, useGroteTekst } from '@/components/ui';
import { kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';

export function HulpKaart() {
  const { t } = useTranslation();
  const groot = useGroteTekst();
  return (
    <Pressable
      onPress={() => router.push('/hulp-vragen')}
      accessibilityRole="button"
      accessibilityLabel={`${t('home.hulp.titel')} ${t('home.hulp.uitleg')}`}
      style={({ pressed }) => pressed && styles.ingedrukt}>
      <LinearGradient colors={[zwangerKleuren.groenblauwTekst, zwangerKleuren.groenblauwDonker]} style={styles.kaart}>
        {groot ? null : (
          <View style={styles.vak}>
            <HeartHandshake color={kleuren.kaart} size={24} />
          </View>
        )}
        <View style={styles.tekst}>
          <Tekst style={styles.titel}>{t('home.hulp.titel')}</Tekst>
          <Tekst style={styles.uitleg}>{t('home.hulp.uitleg')}</Tekst>
          <View style={styles.knop}>
            <Tekst style={styles.knopTekst}>{t('home.hulp.knop')}</Tekst>
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ingedrukt: {
    opacity: 0.85,
  },
  kaart: {
    flexDirection: 'row',
    gap: 14,
    padding: 16,
    borderRadius: 20,
  },
  vak: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  tekst: {
    flex: 1,
    gap: 4,
  },
  titel: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 16,
    color: kleuren.kaart,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 18,
    color: kleuren.kaart,
  },
  knop: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    marginTop: 6,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: kleuren.kaart,
  },
  knopTekst: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 13,
    color: zwangerKleuren.groenblauwTekst,
  },
});
