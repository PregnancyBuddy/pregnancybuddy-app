/** Registratie voor buddy's: vijf stappen van rolkeuze tot accountaanvraag. */
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { BottomBar, Chip, FormulierScherm, GradientHeader, KeuzeKaart, TextField } from '@/components/ui';
import { kleuren, lettertypen } from '@/constants/theme';
import { vraagBuddyAccountAan, type HulpSoort, type RegistratieRol } from '@/services/buddy';

const HULPSOORTEN: HulpSoort[] = ['boodschappen', 'poetsen', 'begeleiding'];
const DAGEN = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'] as const;
const STAP_VERTALINGEN = {
  1: { titel: 'buddyRegistreren.stap1.titel', uitleg: 'buddyRegistreren.stap1.uitleg' },
  2: { titel: 'buddyRegistreren.stap2.titel', uitleg: 'buddyRegistreren.stap2.uitleg' },
  3: { titel: 'buddyRegistreren.stap3.titel', uitleg: 'buddyRegistreren.stap3.uitleg' },
  4: { titel: 'buddyRegistreren.stap4.titel', uitleg: 'buddyRegistreren.stap4.uitleg' },
  5: { titel: 'buddyRegistreren.stap5.titel', uitleg: 'buddyRegistreren.stap5.uitleg' },
} as const;

type FoutSleutel =
  | 'buddyRegistreren.fout.naamVzw'
  | 'buddyRegistreren.fout.gemeente'
  | 'buddyRegistreren.fout.hulp'
  | 'buddyRegistreren.fout.beschikbaarheid'
  | 'buddyRegistreren.fout.onbekend';

export default function BuddyScherm() {
  const { t } = useTranslation();
  const [stap, setStap] = useState(1);
  const [rol, setRol] = useState<RegistratieRol>('vrijwilliger');
  const [voornaam, setVoornaam] = useState('');
  const [vzw, setVzw] = useState('');
  const [gemeente, setGemeente] = useState('');
  const [hulp, setHulp] = useState<HulpSoort[]>(['boodschappen']);
  const [vrijeDagen, setVrijeDagen] = useState<number[]>([0, 3]);
  const [fout, setFout] = useState<FoutSleutel>();
  const [bezig, setBezig] = useState(false);
  const [aangevraagd, setAangevraagd] = useState(false);

  function terug() {
    setFout(undefined);
    if (stap > 1) setStap(stap - 1);
    else router.replace('/welkom');
  }

  function wisselHulp(soort: HulpSoort) {
    setHulp((huidig) => (huidig.includes(soort) ? huidig.filter((item) => item !== soort) : [...huidig, soort]));
    setFout(undefined);
  }

  function wisselDag(dag: number) {
    setVrijeDagen((huidig) => (huidig.includes(dag) ? huidig.filter((item) => item !== dag) : [...huidig, dag]));
    setFout(undefined);
  }

  async function verder() {
    setFout(undefined);
    if (stap === 2 && (!voornaam.trim() || !vzw.trim())) {
      setFout('buddyRegistreren.fout.naamVzw');
      return;
    }
    if (stap === 3 && !gemeente.trim()) {
      setFout('buddyRegistreren.fout.gemeente');
      return;
    }
    if (stap === 4 && hulp.length === 0) {
      setFout('buddyRegistreren.fout.hulp');
      return;
    }
    if (stap < 5) {
      setStap(stap + 1);
      return;
    }
    if (vrijeDagen.length === 0) {
      setFout('buddyRegistreren.fout.beschikbaarheid');
      return;
    }

    setBezig(true);
    try {
      const resultaat = await vraagBuddyAccountAan({
        rol,
        voornaam: voornaam.trim(),
        vzw: vzw.trim(),
        gemeente: gemeente.trim(),
        hulp,
        vrijeDagen,
      });
      if (resultaat.ok) setAangevraagd(true);
    } catch {
      setFout('buddyRegistreren.fout.onbekend');
    } finally {
      setBezig(false);
    }
  }

  if (aangevraagd) {
    return (
      <FormulierScherm
        header={<GradientHeader title={t('buddyRegistreren.verzondenTitel')} onBack={() => router.replace('/welkom')} />}
        bottomBar={<BottomBar knopTitel={t('buddyRegistreren.naarWelkom')} onKnop={() => router.replace('/welkom')} />}>
        <Text style={styles.uitleg}>{t('buddyRegistreren.verzondenTekst')}</Text>
      </FormulierScherm>
    );
  }

  const foutTekst = fout ? t(fout) : undefined;
  const stapVertaling = STAP_VERTALINGEN[stap as keyof typeof STAP_VERTALINGEN];

  return (
    <FormulierScherm
      header={
        <GradientHeader
          title={t(stapVertaling.titel)}
          subtitle={t(stapVertaling.uitleg)}
          onBack={terug}
          stap={stap}
          totaal={5}
          label={stap === 1 ? t('buddyRegistreren.tijd') : undefined}
        />
      }
      bottomBar={
        <BottomBar
          knopTitel={t(stap === 5 ? 'buddyRegistreren.aanvragen' : 'buddyRegistreren.volgende')}
          onKnop={verder}
          bezig={bezig}
          fout={foutTekst}
        />
      }>
      {stap === 1 ? (
        <View style={styles.keuzes} accessibilityRole="radiogroup" accessibilityLabel={t('buddyRegistreren.stap1.titel')}>
          <KeuzeKaart
            titel={t('buddyRegistreren.rol.vrijwilliger')}
            uitleg={t('buddyRegistreren.rol.vrijwilligerUitleg')}
            gekozen={rol === 'vrijwilliger'}
            onPress={() => setRol('vrijwilliger')}
          />
          <KeuzeKaart
            titel={t('buddyRegistreren.rol.vroedvrouw')}
            uitleg={t('buddyRegistreren.rol.vroedvrouwUitleg')}
            gekozen={rol === 'vroedvrouw'}
            onPress={() => setRol('vroedvrouw')}
          />
        </View>
      ) : null}

      {stap === 2 ? (
        <>
          <TextField
            label={t('buddyRegistreren.voornaam')}
            value={voornaam}
            onChangeText={(waarde) => {
              setVoornaam(waarde);
              setFout(undefined);
            }}
            autoComplete="given-name"
            textContentType="givenName"
            returnKeyType="next"
          />
          <TextField
            label={t('buddyRegistreren.vzw')}
            value={vzw}
            onChangeText={(waarde) => {
              setVzw(waarde);
              setFout(undefined);
            }}
            placeholder={t('buddyRegistreren.vzwVoorbeeld')}
            autoCapitalize="words"
            returnKeyType="done"
          />
          <Text style={styles.uitleg}>{t('buddyRegistreren.vzwHulp')}</Text>
        </>
      ) : null}

      {stap === 3 ? (
        <>
          <TextField
            label={t('buddyRegistreren.gemeente')}
            value={gemeente}
            onChangeText={(waarde) => {
              setGemeente(waarde);
              setFout(undefined);
            }}
            placeholder={t('buddyRegistreren.gemeenteVoorbeeld')}
            autoCapitalize="words"
            returnKeyType="done"
          />
          <Text style={styles.uitleg}>{t('buddyRegistreren.gemeenteHulp')}</Text>
        </>
      ) : null}

      {stap === 4 ? (
        <>
          <View style={styles.chips}>
            {HULPSOORTEN.map((soort) => (
              <Chip
                key={soort}
                label={t(`buddyRegistreren.hulp.${soort}`)}
                gekozen={hulp.includes(soort)}
                onPress={() => wisselHulp(soort)}
              />
            ))}
          </View>
          <Text style={styles.uitleg}>{t('buddyRegistreren.hulpHulp')}</Text>
        </>
      ) : null}

      {stap === 5 ? (
        <>
          <View style={styles.chips}>
            {DAGEN.map((dag, index) => (
              <Chip
                key={dag}
                label={t(`buddyRegistreren.dagen.${dag}`)}
                gekozen={vrijeDagen.includes(index)}
                onPress={() => wisselDag(index)}
              />
            ))}
          </View>
          <Text style={styles.uitleg}>{t('buddyRegistreren.dagenHulp')}</Text>
        </>
      ) : null}
    </FormulierScherm>
  );
}

const styles = StyleSheet.create({
  keuzes: {
    gap: 12,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    lineHeight: 21,
    color: kleuren.tekstGrijs,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
});
