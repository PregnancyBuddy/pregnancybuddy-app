/** Scherm V14 Luisteren: een voorbeeldspeler zonder geluid en de titels van komende afleveringen. */
import { LinearGradient } from 'expo-linear-gradient';
import { Headphones, Info, Pause, Play } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { SchermMetBalk } from '@/components/SchermMetBalk';
import { Kop, Melding, Tekst, useGroteTekst } from '@/components/ui';
import { kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';
import { AFLEVERINGEN, VOORBEELD } from '@/data/afleveringen';
import type { Taal } from '@/i18n';

export default function LuisterenScherm() {
  const { t, i18n } = useTranslation();
  const taal = i18n.language as Taal;
  const groot = useGroteTekst();
  const [speelt, setSpeelt] = useState(false);
  const Icoon = speelt ? Pause : Play;

  return (
    <SchermMetBalk titel={t('luisteren.titel')} ondertitel={t('luisteren.ondertitel')}>
      <Melding soort="geel" icoon={Info}>
        {t('luisteren.uitleg')}
      </Melding>
      <LinearGradient colors={[kleuren.paarsDonker, kleuren.paarsAccent]} style={styles.speler}>
        <Tekst style={styles.label}>{`${t('luisteren.voorbeeld')} · ${t('luisteren.pastBij', { week: VOORBEELD.week })}`}</Tekst>
        <Tekst style={styles.spelerTitel}>{VOORBEELD.titel[taal]}</Tekst>
        <Tekst style={styles.spelerUitleg}>{t('luisteren.aflevering', { nr: VOORBEELD.nr, count: VOORBEELD.minuten })}</Tekst>
        <Pressable onPress={() => setSpeelt(!speelt)} accessibilityRole="button" accessibilityHint={t('luisteren.voorbeeld')} style={styles.knop}>
          <Icoon color={kleuren.paarsDonker} size={18} fill={kleuren.paarsDonker} />
          <Tekst style={styles.knopTekst}>{t(speelt ? 'luisteren.pauzeren' : 'luisteren.afspelen')}</Tekst>
        </Pressable>
      </LinearGradient>

      <Kop>{t('luisteren.alle')}</Kop>
      {AFLEVERINGEN.map((a) => (
        <View key={a.nr} style={styles.rij} accessible>
          {groot ? null : (
            <View style={styles.vak}>
              <Headphones color={kleuren.paarsAccent} size={22} />
            </View>
          )}
          <View style={styles.tekst}>
            <Tekst style={styles.titel}>{a.titel[taal]}</Tekst>
            <Tekst style={styles.uitleg}>{t('luisteren.aflevering', { nr: a.nr, count: a.minuten })}</Tekst>
            <Tekst style={styles.pil}>{t('info.binnenkort')}</Tekst>
          </View>
        </View>
      ))}
    </SchermMetBalk>
  );
}

const styles = StyleSheet.create({
  speler: {
    gap: 8,
    padding: 20,
    borderRadius: 24,
  },
  label: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 12,
    color: '#D9CFF0',
  },
  spelerTitel: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 21,
    lineHeight: 27,
    color: kleuren.kaart,
  },
  spelerUitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    color: '#D9CFF0',
  },
  knop: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    minHeight: 48,
    marginTop: 6,
    paddingVertical: 8,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    backgroundColor: kleuren.kaart,
  },
  knopTekst: {
    flexShrink: 1,
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
    color: kleuren.paarsDonker,
  },
  rij: {
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: zwangerKleuren.randLicht,
    backgroundColor: kleuren.kaart,
  },
  vak: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kleuren.lilaLicht,
  },
  tekst: {
    flex: 1,
    gap: 4,
  },
  titel: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
    lineHeight: 20,
    color: kleuren.aubergine,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    color: kleuren.tekstGrijs,
  },
  pil: {
    alignSelf: 'flex-start',
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: 12,
    overflow: 'hidden',
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 12,
    color: kleuren.paarsDonker,
    backgroundColor: kleuren.lilaLicht,
  },
});
