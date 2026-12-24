/** Scherm V01 Onboarding: 4 korte vragen, één per keer (uitgerekende datum, eerste kindje, werk, gemeente). */
import { router } from 'expo-router';
import { Calendar, Check, MapPin } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, Keyboard, StyleSheet, View } from 'react-native';

import { BottomBar, FormulierScherm, GradientHeader, InfoKaart, KeuzeKaart, Tekst, TekstKnop, TextField } from '@/components/ui';
import { kleuren, lettertypen } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { useTerug } from '@/hooks/useTerug';
import type nl from '@/i18n/nl.json';
import type { AuthFout } from '@/services/auth';
import { WERKSITUATIES, type Werksituatie } from '@/services/zwangerschap';
import {
  dagenTussen,
  leesDatum,
  maskeerDatum,
  naarIso,
  uitgerekendVanMenstruatie,
  vandaag,
  ZWANGERSCHAP_DAGEN,
} from '@/utils/datum';
import { ligtInBrussel } from '@/utils/gemeenten';

type Stap = 1 | 2 | 3 | 4;
const TOTAAL = 4;
type Fout = keyof typeof nl.onboarding.fout;

/** Een uitgerekende datum mag 2 weken voorbij zijn (nog niet bevallen) en hoogstens 42 weken vooruit liggen. */
const MARGE_DAGEN = 14;

export default function OnboardingScherm() {
  const { t } = useTranslation();
  const { rondOnboardingAf } = useAuth();
  // Vraag 1: terug naar het vorige scherm (A04) als dat er is.
  const terugNaarVorigScherm = useTerug();

  const [stap, setStap] = useState<Stap>(1);
  const [metMenstruatie, setMetMenstruatie] = useState(false);
  const [uitgerekend, setUitgerekend] = useState('');
  const [menstruatie, setMenstruatie] = useState('');
  // Geen antwoord vooraf gekozen: ze kiest zelf.
  const [eersteKind, setEersteKind] = useState<boolean>();
  const [werk, setWerk] = useState<Werksituatie>();
  const [gemeente, setGemeente] = useState('');
  const [fout, setFout] = useState<Fout>();
  const [serverFout, setServerFout] = useState<AuthFout>();
  const [bezig, setBezig] = useState(false);

  /** Naar de vorige vraag (vraag 2-4). */
  function vorige() {
    setFout(undefined);
    setStap((s) => Math.max(1, s - 1) as Stap);
  }

  // Android: de terugknop van de gsm gaat ook naar de vorige vraag.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stap === 1) return false;
      vorige();
      return true;
    });
    return () => sub.remove();
  }, [stap]);

  /** De uitgerekende datum: ingevuld, of berekend uit de laatste menstruatie (+280 dagen). */
  function berekendeDatum(): Date | null {
    if (!metMenstruatie) return leesDatum(uitgerekend);
    const lm = leesDatum(menstruatie);
    return lm ? uitgerekendVanMenstruatie(lm) : null;
  }

  /** Controleert de huidige vraag; geeft de sleutel van de fout terug, of undefined als alles klopt. */
  function controleer(): Fout | undefined {
    if (stap === 1) {
      const datum = berekendeDatum();
      if (!datum) return 'datumOngeldig';
      const dagenTotUitgerekend = dagenTussen(vandaag(), datum);
      if (dagenTotUitgerekend < -MARGE_DAGEN || dagenTotUitgerekend > ZWANGERSCHAP_DAGEN + MARGE_DAGEN) {
        return metMenstruatie ? 'menstruatieBereik' : 'uitgerekendBereik';
      }
    }
    if (stap === 2 && eersteKind === undefined) return 'kiesAntwoord';
    if (stap === 3 && werk === undefined) return 'kiesAntwoord';
    if (stap === 4 && !gemeente.trim()) return 'gemeenteVerplicht';
    return undefined;
  }

  async function volgende() {
    Keyboard.dismiss();
    if (bezig) return;
    const nieuweFout = controleer();
    setFout(nieuweFout);
    if (nieuweFout) return;
    if (stap < TOTAAL) {
      setStap((stap + 1) as Stap);
      return;
    }

    // Laatste vraag: alles bewaren en naar home.
    const datum = berekendeDatum();
    if (!datum || eersteKind === undefined || !werk) return;
    setBezig(true);
    setServerFout(undefined);
    try {
      const resultaat = await rondOnboardingAf({
        uitgerekend: naarIso(datum),
        eersteKind,
        werk,
        gemeente: gemeente.trim(),
        brussel: ligtInBrussel(gemeente),
      });
      if (!resultaat.ok) {
        setServerFout(resultaat.fout);
        return;
      }
      router.replace('/home');
    } catch {
      setServerFout('onbekend');
    } finally {
      setBezig(false);
    }
  }

  /** Een antwoord kiezen wist de foutmelding. */
  function kies(actie: () => void) {
    actie();
    setFout(undefined);
  }

  const veldFout = fout ? t(`onboarding.fout.${fout}`) : undefined;
  const isLaatste = stap === TOTAAL;

  return (
    <FormulierScherm
      header={
        <GradientHeader
          title={t(`onboarding.v${stap}Titel`)}
          subtitle={t(`onboarding.v${stap}Waarom`)}
          stap={stap}
          totaal={TOTAAL}
          stapTekst={t('onboarding.teller', { stap, totaal: TOTAAL })}
          label={stap === 1 ? t('onboarding.label') : undefined}
          onBack={stap === 1 ? terugNaarVorigScherm : vorige}
          backLabel={stap === 1 ? t('algemeen.terug') : t('onboarding.vorigeVraag')}
        />
      }
      bottomBar={
        <BottomBar
          knopTitel={isLaatste ? t('onboarding.maken') : t('onboarding.volgende')}
          onKnop={volgende}
          bezig={bezig}
          boven={isLaatste ? <Tekst style={styles.klaar}>{t('onboarding.klaar')}</Tekst> : null}
          fout={
            serverFout
              ? t(`authFout.${serverFout}`)
              : fout === 'kiesAntwoord'
                ? veldFout
                : undefined
          }
        />
      }>
      {stap === 1 && !metMenstruatie ? (
        <>
          <TextField
            label={t('onboarding.uitgerekend')}
            icon={Calendar}
            value={uitgerekend}
            onChangeText={(tekst) => kies(() => setUitgerekend(maskeerDatum(tekst)))}
            placeholder={t('onboarding.datumVoorbeeld')}
            keyboardType="number-pad"
            maxLength={14}
            hint={t('onboarding.uitgerekendHulp')}
            error={veldFout}
          />
          <TekstKnop titel={t('onboarding.weetNiet')} onPress={() => kies(() => setMetMenstruatie(true))} />
        </>
      ) : null}

      {stap === 1 && metMenstruatie ? (
        <>
          <TextField
            label={t('onboarding.menstruatie')}
            icon={Calendar}
            value={menstruatie}
            onChangeText={(tekst) => kies(() => setMenstruatie(maskeerDatum(tekst)))}
            placeholder={t('onboarding.datumVoorbeeld')}
            keyboardType="number-pad"
            maxLength={14}
            hint={t('onboarding.menstruatieHulp')}
            error={veldFout}
          />
          <TekstKnop titel={t('onboarding.weetWel')} onPress={() => kies(() => setMetMenstruatie(false))} />
        </>
      ) : null}

      {stap === 2 ? (
        <View accessibilityRole="radiogroup" accessibilityLabel={t('onboarding.v2Titel')} style={styles.keuzes}>
          <KeuzeKaart titel={t('onboarding.eersteJa')} gekozen={eersteKind === true} onPress={() => kies(() => setEersteKind(true))} />
          <KeuzeKaart titel={t('onboarding.eersteNee')} gekozen={eersteKind === false} onPress={() => kies(() => setEersteKind(false))} />
        </View>
      ) : null}

      {stap === 3 ? (
        <View accessibilityRole="radiogroup" accessibilityLabel={t('onboarding.v3Titel')} style={styles.keuzes}>
          {WERKSITUATIES.map((w) => (
            <KeuzeKaart key={w} titel={t(`onboarding.werk.${w}`)} gekozen={werk === w} onPress={() => kies(() => setWerk(w))} />
          ))}
        </View>
      ) : null}

      {stap === 4 ? (
        <>
          <TextField
            label={t('onboarding.gemeente')}
            icon={MapPin}
            value={gemeente}
            onChangeText={(tekst) => kies(() => setGemeente(tekst))}
            autoComplete="postal-address-locality"
            textContentType="addressCity"
            returnKeyType="done"
            onSubmitEditing={volgende}
            error={veldFout}
          />
          {ligtInBrussel(gemeente) ? (
            <View accessibilityLiveRegion="polite">
              <InfoKaart icon={Check}>
                {gemeente.trim()} {t('onboarding.brusselVoor')} <InfoKaart.Vet>{t('onboarding.brussel')}</InfoKaart.Vet>
                {t('onboarding.brusselNa')}
              </InfoKaart>
            </View>
          ) : null}
        </>
      ) : null}
    </FormulierScherm>
  );
}

const styles = StyleSheet.create({
  keuzes: {
    gap: 10,
  },
  klaar: {
    fontFamily: lettertypen.handschriftVet,
    fontSize: 24,
    lineHeight: 26,
    color: kleuren.rozeAccent,
    textAlign: 'center',
    marginBottom: 4,
  },
});
