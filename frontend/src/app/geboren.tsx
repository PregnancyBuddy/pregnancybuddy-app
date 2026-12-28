/** Scherm V29 Je baby is geboren: geboortedatum invullen, dan stopt alles van de zwangerschap. */
import { router } from 'expo-router';
import { BellOff, Calendar, HeartHandshake, ListChecks } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { NaGeboorteLijst } from '@/components/home/NaGeboorteLijst';
import { ProficiatKaart } from '@/components/home/ProficiatKaart';
import { Bevestiging, BottomBar, Card, FormulierScherm, GradientHeader, Kop, Tekst, TekstKnop, TextField } from '@/components/ui';
import { kleuren, lettertypen } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { useTerug } from '@/hooks/useTerug';
import { stopFeed } from '@/services/agenda';
import { zet } from '@/services/opslag';
import { bevestig } from '@/utils/bevestig';
import { dagenTussen, korteDatum, leesDatum, maskeerDatum, naarIso, vandaag, vanIso, ZWANGERSCHAP_DAGEN } from '@/utils/datum';

const STAPPEN = [
  { id: 'stap1', icoon: BellOff },
  { id: 'stap2', icoon: ListChecks },
  { id: 'stap3', icoon: HeartHandshake },
] as const;

export default function GeborenScherm() {
  const { t, i18n } = useTranslation();
  const terug = useTerug('/instellingen');
  const { gebruiker, zwangerschap, fase } = useAuth();
  const [datum, setDatum] = useState('');
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [veldFout, setVeldFout] = useState(false);
  const klaar = fase?.soort === 'geboren';

  /** Niet in de toekomst, en niet voor de zwangerschap begon. */
  function geldig(d: Date | null): d is Date {
    if (!d || d > vandaag()) return false;
    return !zwangerschap || dagenTussen(d, vanIso(zwangerschap.uitgerekend)) < ZWANGERSCHAP_DAGEN;
  }

  async function bevestigGeboorte() {
    const gelezen = leesDatum(datum);
    if (!geldig(gelezen)) return setVeldFout(true);
    if (!gebruiker) return;
    setBezig(true);
    setFout(null);
    // Eerst de agenda stoppen: lukt dat niet, dan zouden er toch nog zwangerschapstaken in verschijnen.
    const r = await stopFeed(gebruiker.id);
    if (r.ok) {
      await zet('agenda', null);
      const bewaard = await zet('fase', (oud) => ({ ...oud, [gebruiker.id]: { soort: 'geboren', datum: naarIso(gelezen) } }));
      if (!bewaard) setFout(t('authFout.nietBewaard'));
    } else {
      setFout(t(`authFout.${r.fout}`));
    }
    setBezig(false);
  }

  async function maakOngedaan() {
    if (!gebruiker) return;
    if (!(await bevestig(t('geboren.ongedaanTitel'), t('geboren.ongedaanUitleg'), t('geboren.ongedaanKnop')))) return;
    await zet('fase', ({ [gebruiker.id]: _weg, ...rest }) => rest);
    router.dismissTo('/home');
  }

  return (
    <FormulierScherm
      header={<GradientHeader compact title={t('geboren.titel')} onBack={terug} />}
      bottomBar={
        klaar ? (
          <BottomBar
            knopTitel={t('afsluiten.verder')}
            onKnop={() => router.dismissTo('/home')}
            boven={<Bevestiging tekst={t('geboren.klaar')} />}
          />
        ) : (
          <BottomBar knopTitel={t('geboren.knop')} onKnop={bevestigGeboorte} bezig={bezig} fout={fout ?? undefined} />
        )
      }>
      <ProficiatKaart uitleg={klaar ? `${t('geboren.datum')}: ${korteDatum(fase.datum, i18n.language)}` : t('geboren.uitleg')} />
      {klaar ? null : (
        <TextField
          label={t('geboren.datum')}
          icon={Calendar}
          value={datum}
          onChangeText={(tekst) => {
            setDatum(maskeerDatum(tekst));
            setVeldFout(false);
          }}
          placeholder={t('onboarding.datumVoorbeeld')}
          keyboardType="number-pad"
          maxLength={14}
          error={veldFout ? t('geboren.datumFout') : undefined}
        />
      )}

      <Kop>{t('geboren.verandert')}</Kop>
      <Card style={styles.kaart}>
        {STAPPEN.map(({ id, icoon: Icoon }) => (
          <View key={id} style={styles.stap}>
            <Icoon color={kleuren.paarsAccent} size={18} />
            <Tekst style={styles.tekst}>{t(`geboren.${id}`)}</Tekst>
          </View>
        ))}
      </Card>

      <NaGeboorteLijst vast={!klaar} />
      {klaar ? <TekstKnop titel={t('geboren.ongedaan')} onPress={maakOngedaan} grootte={14} /> : null}
    </FormulierScherm>
  );
}

const styles = StyleSheet.create({
  kaart: {
    gap: 14,
    borderRadius: 22,
  },
  stap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tekst: {
    flex: 1,
    fontFamily: lettertypen.tekstMedium,
    fontSize: 15,
    lineHeight: 21,
    color: kleuren.aubergine,
  },
});
