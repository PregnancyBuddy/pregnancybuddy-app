/** Scherm V28 Privacy en je gegevens. Ook de link vanuit A04; de rechten zie je enkel als je aangemeld bent. */
import { router } from 'expo-router';
import { Check, CircleHelp, Clock, Eye, Globe, Smartphone, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { SchermMetBalk } from '@/components/SchermMetBalk';
import { Bevestiging, Button, Card, Kop, Tekst } from '@/components/ui';
import { kleuren, lettertypen, tijdlijnKleuren } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { downloadGegevens } from '@/services/gegevens';
import { bevestig } from '@/utils/bevestig';

const UITLEG: { sleutel: 'wat' | 'opGsm' | 'waarom' | 'wie' | 'hoeLang' | 'waar'; icoon: LucideIcon }[] = [
  { sleutel: 'wat', icoon: Check },
  { sleutel: 'opGsm', icoon: Smartphone },
  { sleutel: 'waarom', icoon: CircleHelp },
  { sleutel: 'wie', icoon: Eye },
  { sleutel: 'hoeLang', icoon: Clock },
  { sleutel: 'waar', icoon: Globe },
];

export default function PrivacyScherm() {
  const { t } = useTranslation();
  const { gebruiker, zwangerschap, fase, trekToestemmingIn, verwijderAccount } = useAuth();
  const [bezig, setBezig] = useState<'download' | 'verwijderen' | null>(null);
  const [klaar, setKlaar] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const metBalk = gebruiker?.rol === 'zwanger' && gebruiker.toestemming && !!zwangerschap && fase?.soort !== 'afgesloten';

  async function download() {
    if (!(await bevestig(t('privacy.downloadTitel'), t('privacy.downloadUitleg'), t('privacy.downloadKnop')))) return;
    setBezig('download');
    setFout(null);
    const r = await downloadGegevens();
    setBezig(null);
    setKlaar(r.ok);
    if (!r.ok) setFout(r.fout === 'onbekend' ? t('privacy.downloadFout') : t(`authFout.${r.fout}`));
  }

  /** Daarna brengt de Bewaker haar vanzelf naar A04 zodra ze een ander scherm opent. */
  async function trekIn() {
    if (!(await bevestig(t('privacy.intrekkenTitel'), t('privacy.intrekkenUitleg'), t('privacy.intrekken')))) return;
    if (!(await trekToestemmingIn())) setFout(t('authFout.nietBewaard'));
  }

  async function verwijder() {
    if (!(await bevestig(t('privacy.verwijderenTitel'), t('privacy.verwijderenUitleg'), t('privacy.verwijderen')))) return;
    setBezig('verwijderen');
    setFout(null);
    const r = await verwijderAccount();
    setBezig(null);
    // Dit scherm mag je ook zonder account zien: de Bewaker stuurt haar dus niet vanzelf weg.
    if (r.ok) router.replace('/welkom');
    else setFout(t(`authFout.${r.fout}`));
  }

  return (
    <SchermMetBalk
      titel={t('privacy.titel')}
      ondertitel={t('privacy.ondertitel')}
      terugNaar={gebruiker ? (gebruiker.toestemming ? '/instellingen' : '/toestemming') : '/welkom'}
      rechts={metBalk ? undefined : <View />}
      zonderBalk={!metBalk}>
      <Card style={styles.lijst}>
        {UITLEG.map(({ sleutel, icoon: Icoon }, i) => (
          <View key={sleutel} style={[styles.rij, i < UITLEG.length - 1 && styles.lijn]} accessible>
            <View style={styles.vak}>
              <Icoon color={kleuren.paarsAccent} size={18} />
            </View>
            <View style={styles.tekst}>
              <Tekst style={styles.titel}>{t(`privacy.${sleutel}`)}</Tekst>
              <Tekst style={styles.uitleg}>{t(`privacy.${sleutel}Uitleg`)}</Tekst>
            </View>
          </View>
        ))}
      </Card>

      {gebruiker ? (
        <>
          <Kop>{t('privacy.rechten')}</Kop>
          <Button title={t('privacy.download')} variant="light" size="large" onPress={download} bezig={bezig === 'download'} disabled={bezig === 'verwijderen'} />
          {klaar ? <Bevestiging tekst={t('privacy.downloadKlaar')} /> : null}
          {zwangerschap && fase?.soort !== 'afgesloten' ? (
            gebruiker.toestemming ? (
              <Button title={t('privacy.intrekken')} variant="light" size="large" onPress={trekIn} disabled={bezig !== null} />
            ) : (
              <Bevestiging tekst={t('privacy.ingetrokken')} />
            )
          ) : null}
          <Button title={t('privacy.verwijderen')} variant="gevaar" size="large" onPress={verwijder} bezig={bezig === 'verwijderen'} disabled={bezig === 'download'} />
          {fout ? (
            <Tekst style={styles.fout} accessibilityRole="alert" accessibilityLiveRegion="polite">
              {fout}
            </Tekst>
          ) : null}
        </>
      ) : null}
    </SchermMetBalk>
  );
}

const styles = StyleSheet.create({
  lijst: {
    paddingVertical: 4,
    borderRadius: 22,
  },
  rij: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  lijn: {
    borderBottomWidth: 1,
    borderBottomColor: tijdlijnKleuren.lijn,
  },
  vak: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kleuren.lilaLicht,
  },
  tekst: {
    flex: 1,
    gap: 2,
  },
  titel: {
    fontFamily: lettertypen.tekstMedium,
    fontSize: 15,
    color: kleuren.aubergine,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 12,
    lineHeight: 17,
    color: kleuren.tekstGrijs,
  },
  fout: {
    textAlign: 'center',
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 13,
    color: kleuren.rozeDonker,
  },
});
