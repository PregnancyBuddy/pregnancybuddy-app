/** Scherm V26 Artikel: tekst, taken die erbij passen en de bron. */
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { SchermMetBalk } from '@/components/SchermMetBalk';
import { MeldFout } from '@/components/taak/MeldFout';
import { Card, Kop, Tekst, Vinkje } from '@/components/ui';
import { kleuren, lettertypen, tijdlijnKleuren, zwangerKleuren } from '@/constants/theme';
import { ARTIKELS } from '@/data/artikels';
import { useTijdlijn } from '@/hooks/useTijdlijn';
import type { Taal } from '@/i18n';

export default function ArtikelScherm() {
  const { t, i18n } = useTranslation();
  const taal = i18n.language as Taal;
  const { id } = useLocalSearchParams<{ id: string }>();
  const { taken } = useTijdlijn();
  const artikel = ARTIKELS.find((a) => a.id === id);

  if (!artikel?.inhoud) {
    return (
      <SchermMetBalk titel={t('info.titel')} terugNaar="/info">
        <Tekst style={styles.tekst}>{t('info.nietGevonden')}</Tekst>
      </SchermMetBalk>
    );
  }
  const { slogan, delen, taken: passend, bronUrl, bronUitleg } = artikel.inhoud;

  return (
    <SchermMetBalk titel={artikel.titel[taal]} terugNaar="/info">
      {artikel.week ? <Tekst style={styles.pil}>{t('info.week', { week: artikel.week })}</Tekst> : null}
      <LinearGradient colors={[kleuren.rozeLicht, kleuren.lilaLicht]} style={styles.banner}>
        <Tekst style={styles.slogan}>{slogan[taal]}</Tekst>
      </LinearGradient>

      {delen.map((deel) => (
        <View key={deel.kop.nl} style={styles.deel}>
          <Kop>{deel.kop[taal]}</Kop>
          <Tekst style={styles.tekst}>{deel.tekst[taal]}</Tekst>
        </View>
      ))}

      <Kop>{t('info.regelen')}</Kop>
      {passend.map((p) => {
        // De taken van de backend hebben een ander id: dan openen we de tijdlijn.
        const taak = taken.find((x) => x.id === p.id);
        return (
          <Pressable
            key={p.id}
            onPress={() => (taak ? router.push({ pathname: '/taak/[id]', params: { id: taak.id } }) : router.dismissTo('/tijdlijn'))}
            accessibilityRole="button"
            style={({ pressed }) => [styles.taak, pressed && styles.ingedrukt]}>
            <Vinkje klaar={taak?.klaar ?? false} grootte={26} />
            <View style={styles.taakTekst}>
              <Tekst style={styles.taakTitel}>{p.titel[taal]}</Tekst>
              <Tekst style={styles.klein}>{p.uitleg[taal]}</Tekst>
            </View>
          </Pressable>
        );
      })}

      <Card style={styles.bron}>
        <Tekst style={styles.bronTitel}>{t('info.betrouwbaar')}</Tekst>
        <Tekst style={styles.klein}>
          {`${t('info.bron')} `}
          <Tekst style={styles.link} accessibilityRole="link" onPress={() => Linking.openURL(bronUrl)}>
            {artikel.bron}
          </Tekst>
          {`, ${bronUitleg[taal]}.`}
        </Tekst>
      </Card>
      <MeldFout over={artikel.id} />
    </SchermMetBalk>
  );
}

const styles = StyleSheet.create({
  pil: {
    alignSelf: 'flex-start',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 14,
    overflow: 'hidden',
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 12,
    color: kleuren.paarsAccent,
    backgroundColor: kleuren.lilaLicht,
  },
  banner: {
    minHeight: 150,
    padding: 16,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slogan: {
    textAlign: 'center',
    fontFamily: lettertypen.handschriftVet,
    fontSize: 40,
    color: kleuren.paarsDonker,
  },
  deel: {
    gap: 6,
  },
  tekst: {
    fontFamily: lettertypen.tekst,
    fontSize: 15,
    lineHeight: 23,
    color: tijdlijnKleuren.tekstDonker,
  },
  taak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: kleuren.kaart,
  },
  ingedrukt: {
    opacity: 0.85,
  },
  taakTekst: {
    flex: 1,
    gap: 3,
  },
  taakTitel: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
    color: kleuren.aubergine,
  },
  klein: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 19,
    color: kleuren.tekstGrijs,
  },
  bron: {
    gap: 6,
    borderRadius: 24,
  },
  bronTitel: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 14,
    color: zwangerKleuren.groenblauwTekst,
  },
  link: {
    fontFamily: lettertypen.tekstVet,
    color: kleuren.paarsAccent,
    textDecorationLine: 'underline',
  },
});
