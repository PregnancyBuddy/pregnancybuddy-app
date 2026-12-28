/** Roze-lila kaart "Proficiat!" (V29). */
import { LinearGradient } from 'expo-linear-gradient';
import { Baby } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { Tekst } from '@/components/ui';
import { kleuren, lettertypen, tijdlijnKleuren } from '@/constants/theme';

export function ProficiatKaart({ uitleg }: { uitleg: string }) {
  const { t } = useTranslation();
  return (
    <LinearGradient colors={[kleuren.rozeLicht, kleuren.lilaLicht]} style={styles.kaart}>
      <Baby color={kleuren.rozeDonker} size={44} />
      <Tekst style={styles.titel}>{t('geboren.proficiat')}</Tekst>
      <Tekst style={styles.uitleg}>{uitleg}</Tekst>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  kaart: {
    alignItems: 'center',
    gap: 6,
    padding: 22,
    borderRadius: 24,
  },
  titel: {
    fontFamily: lettertypen.handschriftVet,
    fontSize: 40,
    color: kleuren.paarsDonker,
  },
  uitleg: {
    textAlign: 'center',
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    lineHeight: 20,
    color: tijdlijnKleuren.tekstDonker,
  },
});
