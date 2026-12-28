/** Scherm V20: nog geen buddy gevonden (niemand vrij, nog geen antwoord of geweigerd) en wat je dan kan doen. */
import { router, useLocalSearchParams } from 'expo-router';
import { Calendar, HeartHandshake, Info, MapPin, Phone } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Linking, StyleSheet, View } from 'react-native';

import { SchermMetBalk } from '@/components/SchermMetBalk';
import { Card, LijstRij, Melding, Tekst } from '@/components/ui';
import { kleuren, lettertypen } from '@/constants/theme';
import { KIND_EN_GEZIN_LIJN } from '@/data/contacten';
import { HULPSOORTEN } from '@/services/hulp';
import { momentTekst } from '@/utils/datum';

const REDENEN = ['geen', 'open', 'geweigerd'] as const;

export default function GeenBuddyScherm() {
  const { t, i18n } = useTranslation();
  const params = useLocalSearchParams<{ reden?: string; soort?: string; start?: string; einde?: string }>();
  const reden = REDENEN.find((r) => r === params.reden) ?? 'geen';
  const soort = HULPSOORTEN.find((s) => s === params.soort) ?? 'boodschappen';
  const moment = params.start && params.einde ? momentTekst(params.start, params.einde, i18n.language) : null;

  return (
    <SchermMetBalk
      titel={t('geenBuddy.titel')}
      ondertitel={[t(`hulp.soort.${soort}`), moment].filter(Boolean).join(' · ')}
      terugNaar="/hulp">
      <View style={styles.cirkel}>
        <HeartHandshake color={kleuren.paarsAccent} size={56} strokeWidth={1.6} />
      </View>
      <Tekst style={styles.uitleg}>{t(`geenBuddy.${reden}`)}</Tekst>

      <Tekst style={styles.kop} accessibilityRole="header">
        {t('hulp.watNu')}
      </Tekst>
      <Card style={styles.lijst}>
        <LijstRij
          icoon={Calendar}
          titel={t('geenBuddy.datum')}
          onPress={() => router.dismissTo({ pathname: '/hulp-vragen', params: { soort, buurt: '' } })}
        />
        <LijstRij
          icoon={MapPin}
          titel={t('geenBuddy.buurt')}
          uitleg={t('geenBuddy.buurtUitleg')}
          onPress={() => router.replace({ pathname: '/hulp-vragen', params: { soort, buurt: 'andere' } })}
        />
        <LijstRij
          icoon={Phone}
          titel={t('geenBuddy.lijn')}
          uitleg={t('geenBuddy.lijnUitleg')}
          link
          laatste
          onPress={() => Linking.openURL(`tel:${KIND_EN_GEZIN_LIJN}`)}
        />
      </Card>

      {reden === 'open' ? (
        <Melding soort="groen" icoon={Info}>
          {t('geenBuddy.melding')}
        </Melding>
      ) : null}
    </SchermMetBalk>
  );
}

const styles = StyleSheet.create({
  cirkel: {
    alignSelf: 'center',
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kleuren.lilaLicht,
  },
  uitleg: {
    textAlign: 'center',
    fontFamily: lettertypen.tekst,
    fontSize: 15,
    lineHeight: 22,
    color: kleuren.aubergine,
  },
  kop: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 17,
    color: kleuren.aubergine,
  },
  lijst: {
    paddingVertical: 4,
    borderRadius: 22,
  },
});
