/** Boven de taken op Home en Tijdlijn (V22): offline, een laadfout of afgevinkte taken die nog verstuurd moeten worden. */
import { router } from 'expo-router';
import { ChevronRight, Clock, WifiOff } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { Laadfout, Melding, Tekst } from '@/components/ui';
import { lettertypen, zwangerKleuren } from '@/constants/theme';
import { useOnline } from '@/hooks/useOnline';
import { useTijdlijn } from '@/hooks/useTijdlijn';
import { tijdstipTekst } from '@/utils/datum';

export function VerbindingBanner() {
  const { t, i18n } = useTranslation();
  const online = useOnline();
  const { fout, herlaad, bewaardOp, aantalWachtend } = useTijdlijn();

  return (
    <>
      {online ? null : (
        <Pressable
          onPress={() => router.push('/offline')}
          accessibilityRole="button"
          style={({ pressed }) => [styles.banner, pressed && styles.ingedrukt]}>
          <WifiOff color={zwangerKleuren.geelTekst} size={18} />
          <Tekst style={styles.tekst}>{t('offline.banner')}</Tekst>
          <ChevronRight color={zwangerKleuren.geelTekst} size={18} />
        </Pressable>
      )}
      {/* Een fout van de server tonen we altijd, ook als we nog bewaarde taken hebben. */}
      {online && fout ? <Laadfout fout={fout} onOpnieuw={herlaad} /> : null}
      {online && bewaardOp ? (
        <Melding soort="geel" icoon={Clock}>
          {t('offline.bewaard', { moment: tijdstipTekst(bewaardOp, i18n.language) })}
        </Melding>
      ) : null}
      {aantalWachtend > 0 ? (
        <Melding soort="geel" icoon={Clock} voorlezen>
          {t('offline.wachtend', { count: aantalWachtend })}
        </Melding>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  banner: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: zwangerKleuren.geelAchtergrond,
  },
  ingedrukt: {
    opacity: 0.8,
  },
  tekst: {
    flex: 1,
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 13,
    lineHeight: 19,
    color: zwangerKleuren.geelTekst,
  },
});
