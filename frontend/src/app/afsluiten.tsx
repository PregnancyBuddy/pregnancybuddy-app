/** Scherm V21 Zwangerschap afsluiten: legt uit wat er stopt, vraagt wat er met de gegevens gebeurt en sluit dan af. */
import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SchermMetBalk } from '@/components/SchermMetBalk';
import { Bevestiging, Button, Card, Keuzechip, Tekst } from '@/components/ui';
import { kleuren, lettertypen, tijdlijnKleuren, zwangerKleuren } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { stopAlles } from '@/services/afsluiten';
import type { AuthFout } from '@/services/auth';
import { wisPersoonlijk, zet } from '@/services/opslag';
import { naarIso, vandaag } from '@/utils/datum';

const STAPPEN = ['stap1', 'stap2', 'stap3', 'stap4'] as const;
const KEUZES = ['bewaren', 'verwijderen'] as const;

export default function AfsluitenScherm() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { gebruiker, zwangerschap, fase } = useAuth();
  const [keuze, setKeuze] = useState<(typeof KEUZES)[number]>('bewaren');
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<AuthFout | null>(null);
  const klaar = fase?.soort === 'afgesloten';

  async function sluitAf() {
    if (!gebruiker) return;
    setBezig(true);
    setFout(null);
    const r = await stopAlles(gebruiker.id, zwangerschap?.id ?? null);
    // Pas "afgesloten" als alles echt gestopt is: anders krijgt ze later toch nog iets te zien.
    if (r.ok) {
      const bewaard = await zet('fase', (oud) => ({ ...oud, [gebruiker.id]: { soort: 'afgesloten', datum: naarIso(vandaag()) } }));
      if (keuze === 'verwijderen') await wisPersoonlijk(['token', 'eigenaar', 'sessie']);
      if (!bewaard) setFout('nietBewaard');
    } else {
      setFout(r.fout);
    }
    setBezig(false);
  }

  const onderaan = (
    <View style={[styles.paneel, { paddingBottom: Math.max(24, insets.bottom + 8) }]}>
      {fout ? (
        <Tekst style={styles.fout} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {t(`authFout.${fout}`)}
        </Tekst>
      ) : null}
      {klaar ? (
        <>
          <Bevestiging tekst={t('afsluiten.klaar')} />
          <Button title={t('afsluiten.verder')} variant="dark" size="large" onPress={() => router.dismissTo('/home')} />
        </>
      ) : (
        <>
          <Button title={t('afsluiten.titel')} variant="dark" size="large" onPress={sluitAf} bezig={bezig} />
          <Button title={t('algemeen.annuleren')} variant="light" size="large" onPress={() => router.dismissTo('/instellingen')} disabled={bezig} />
        </>
      )}
    </View>
  );

  return (
    <SchermMetBalk
      titel={t('afsluiten.titel')}
      ondertitel={t('afsluiten.ondertitel')}
      terugNaar="/instellingen"
      rechts={<View />}
      zonderBalk
      onderaan={onderaan}>
      <Tekst style={styles.spijt}>{t('afsluiten.spijt')}</Tekst>

      <Card style={styles.kaart}>
        <Tekst style={styles.kaartTitel} accessibilityRole="header">
          {t('afsluiten.watGebeurt')}
        </Tekst>
        {STAPPEN.map((stap) => (
          <View key={stap} style={styles.stap}>
            <Check color={zwangerKleuren.groenblauw} size={18} strokeWidth={2.6} />
            <Tekst style={styles.stapTekst}>{t(`afsluiten.${stap}`)}</Tekst>
          </View>
        ))}
      </Card>

      {klaar ? null : (
        <View style={styles.keuze}>
          <Tekst style={styles.label}>{t('afsluiten.gegevens')}</Tekst>
          <View style={styles.chips}>
            {KEUZES.map((k) => (
              <Keuzechip key={k} kleur="donker" label={t(`afsluiten.${k}`)} gekozen={k === keuze} onPress={() => setKeuze(k)} />
            ))}
          </View>
          <Tekst style={styles.uitleg}>{t(`afsluiten.${keuze}Uitleg`)}</Tekst>
        </View>
      )}

      <View style={styles.praten}>
        <Tekst style={styles.pratenTitel}>{t('afsluiten.praten')}</Tekst>
        <Tekst style={styles.pratenTekst}>{t('afsluiten.pratenTekst')}</Tekst>
      </View>
    </SchermMetBalk>
  );
}

const styles = StyleSheet.create({
  spijt: {
    fontFamily: lettertypen.tekst,
    fontSize: 16,
    lineHeight: 23,
    color: kleuren.aubergine,
  },
  kaart: {
    gap: 12,
    padding: 18,
    borderRadius: 24,
  },
  kaartTitel: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 15,
    color: kleuren.aubergine,
  },
  stap: {
    flexDirection: 'row',
    gap: 10,
  },
  stapTekst: {
    flex: 1,
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    lineHeight: 20,
    color: kleuren.aubergine,
  },
  keuze: {
    gap: 8,
  },
  label: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.aubergine,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 19,
    color: kleuren.tekstGrijs,
  },
  praten: {
    gap: 4,
    padding: 16,
    borderRadius: 20,
    backgroundColor: kleuren.lilaLicht,
  },
  pratenTitel: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 15,
    color: kleuren.paarsDonker,
  },
  pratenTekst: {
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    lineHeight: 20,
    color: tijdlijnKleuren.tekstDonker,
  },
  paneel: {
    gap: 10,
    paddingTop: 14,
    paddingHorizontal: 24,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    backgroundColor: kleuren.kaart,
  },
  fout: {
    textAlign: 'center',
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 13,
    color: kleuren.rozeDonker,
  },
});
