/** Scherm A03 Aanmelden: e-mail en wachtwoord, met "wachtwoord vergeten" en uitleg over blokkering. */
import { router } from 'expo-router';
import { CircleCheck, Lock, Send, ShieldCheck } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Pressable, StyleSheet, Text, View, type TextInputInstance } from 'react-native';

import { BottomBar, FormulierScherm, GradientHeader, InfoKaart, TextField } from '@/components/ui';
import { kleuren, lettertypen } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { useScrollNaarVeld } from '@/hooks/useScrollNaarVeld';
import { wachtwoordVergeten, type AuthFout } from '@/services/auth';
import {
  eersteFout,
  isGeldigEmail,
  normaliseerEmail,
  valideerAanmelden,
  type AanmeldVeld,
  type Fouten,
} from '@/utils/validatie';

const VELDEN: AanmeldVeld[] = ['email', 'wachtwoord'];

/** Sleutel van de foutzin boven de knop. */
type AlgemeneFout = 'validatie.controleerVelden' | `authFout.${AuthFout}`;

export default function AanmeldenScherm() {
  const { t } = useTranslation();
  const { meldAan: meldAanBijServer } = useAuth();
  const [waarden, setWaarden] = useState<Record<AanmeldVeld, string>>({ email: '', wachtwoord: '' });
  // We bewaren sleutels, geen zinnen: zo veranderen de foutmeldingen mee als je van taal wisselt.
  const [fouten, setFouten] = useState<Fouten<AanmeldVeld>>({});
  const [algemeneFout, setAlgemeneFout] = useState<AlgemeneFout>();
  const [bezig, setBezig] = useState(false);
  const [resetVerstuurd, setResetVerstuurd] = useState(false);
  const wachtwoordRef = useRef<TextInputInstance>(null);
  const { scrollRef, bijLayout, scrollNaar } = useScrollNaarVeld<AanmeldVeld>();

  /** Een veld aanpassen wist meteen de fout van dat veld. */
  function wijzig(veld: AanmeldVeld, waarde: string) {
    setWaarden((oud) => ({ ...oud, [veld]: waarde }));
    setFouten((oud) => ({ ...oud, [veld]: undefined }));
    setAlgemeneFout(undefined);
  }

  async function meldAan() {
    Keyboard.dismiss();
    if (bezig) return;

    const nieuweFouten = valideerAanmelden(waarden.email, waarden.wachtwoord);
    setFouten(nieuweFouten);
    const eerste = eersteFout(VELDEN, nieuweFouten);
    if (eerste) {
      setAlgemeneFout('validatie.controleerVelden');
      scrollNaar(eerste);
      return;
    }

    setAlgemeneFout(undefined);
    setBezig(true);
    try {
      const resultaat = await meldAanBijServer(normaliseerEmail(waarden.email), waarden.wachtwoord);
      if (!resultaat.ok) {
        // 401: één zin voor beide velden, we zeggen niet wat er fout is (security).
        setAlgemeneFout(`authFout.${resultaat.fout}`);
        return;
      }
      // replace naar het startpunt: dat kiest toestemming, onboarding, home of buddy (startScherm in useAuth).
      router.replace('/');
    } catch {
      // GDPR: de fout niet loggen, er kunnen persoonsgegevens in zitten.
      setAlgemeneFout('authFout.onbekend');
    } finally {
      setBezig(false);
    }
  }

  async function vergeten() {
    Keyboard.dismiss();
    if (!isGeldigEmail(waarden.email)) {
      setFouten({ email: 'emailOngeldig' });
      scrollNaar('email');
      return;
    }
    try {
      const resultaat = await wachtwoordVergeten(normaliseerEmail(waarden.email));
      if (resultaat.ok) setResetVerstuurd(true);
      else setAlgemeneFout(`authFout.${resultaat.fout}`);
    } catch {
      setAlgemeneFout('authFout.onbekend');
    }
  }

  const fout = (veld: AanmeldVeld) => (fouten[veld] ? t(`validatie.${fouten[veld]}`) : undefined);

  return (
    <FormulierScherm
      scrollRef={scrollRef}
      header={
        <GradientHeader
          title={t('aanmelden.titel')}
          subtitle={t('aanmelden.ondertitel')}
          onBack={() => router.dismissTo('/welkom')}
        />
      }
      bottomBar={
        <BottomBar
          knopTitel={t('aanmelden.knop')}
          onKnop={meldAan}
          bezig={bezig}
          fout={algemeneFout ? t(algemeneFout) : undefined}
          link={{
            tekst: t('aanmelden.geenAccount'),
            vet: t('aanmelden.accountMaken'),
            onPress: () => router.push('/registreren'),
          }}
        />
      }>
      <View onLayout={bijLayout('email')}>
        <TextField
          label={t('aanmelden.email')}
          icon={Send}
          value={waarden.email}
          onChangeText={(waarde) => wijzig('email', waarde)}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => wachtwoordRef.current?.focus()}
          error={fout('email')}
        />
      </View>
      <View onLayout={bijLayout('wachtwoord')}>
        <TextField
          label={t('aanmelden.wachtwoord')}
          icon={Lock}
          ref={wachtwoordRef}
          value={waarden.wachtwoord}
          onChangeText={(waarde) => wijzig('wachtwoord', waarde)}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="done"
          onSubmitEditing={meldAan}
          error={fout('wachtwoord')}
        />
      </View>

      {resetVerstuurd ? (
        <View accessibilityLiveRegion="polite">
          <InfoKaart icon={CircleCheck}>{t('aanmelden.vergetenVerstuurd')}</InfoKaart>
        </View>
      ) : (
        <Pressable onPress={vergeten} accessibilityRole="button" style={styles.vergeten}>
          <Text style={styles.vergetenTekst}>{t('aanmelden.vergeten')}</Text>
        </Pressable>
      )}

      {/* TODO backend: er is nog geen limiet op foute pogingen (geen 429). Tekst blijft staan tot die er is. */}
      <InfoKaart icon={ShieldCheck}>{t('aanmelden.blokkering')}</InfoKaart>
    </FormulierScherm>
  );
}

const styles = StyleSheet.create({
  vergeten: {
    alignSelf: 'flex-end',
    minHeight: 44,
    justifyContent: 'center',
  },
  vergetenTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.paarsAccent,
  },
});
