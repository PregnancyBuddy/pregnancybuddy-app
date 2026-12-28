/** Buddy-erkenning: voortgang tonen en een activatiecode van zes cijfers controleren. */
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Clock3 } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppText, Button, Card, FormulierScherm, GradientHeader } from '@/components/ui';
import { kleuren, lettertypen } from '@/constants/theme';
import {
  activeerBuddyAccount,
  haalBuddyActivatie,
  type ActivatieStap,
  type BuddyActivatie,
  type RegistratieRol,
} from '@/services/buddy';
import { vanIso } from '@/utils/datum';

/** Zelfde taalinstelling als de rest van de app voor datums (bv. "26 november", "26 novembre", "26 November"). */
const DATUM_LOCALE: Record<string, string> = { nl: 'nl-BE', fr: 'fr-BE', en: 'en-GB' };

function dagEnMaand(iso: string, taal: string): string {
  return vanIso(iso).toLocaleDateString(DATUM_LOCALE[taal] ?? 'nl-BE', { day: 'numeric', month: 'long' });
}

const STAP_TITELS = {
  account: 'buddyActivatie.tijdlijn.account',
  email: 'buddyActivatie.tijdlijn.email',
  controle: 'buddyActivatie.tijdlijn.controle',
  code: 'buddyActivatie.tijdlijn.code',
} as const;

const STATUS_TEKSTEN = {
  klaar: 'buddyActivatie.status.klaar',
  bezig: 'buddyActivatie.status.bezig',
  wacht: 'buddyActivatie.status.wacht',
} as const;

type FoutSleutel = 'buddyActivatie.fout.lengte' | 'buddyActivatie.fout.ongeldig' | 'buddyActivatie.fout.onbekend';

export default function BuddyControleScherm() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { voornaam } = useLocalSearchParams<{ voornaam?: string }>();
  const [activatie, setActivatie] = useState<BuddyActivatie | null>(null);
  const [code, setCode] = useState('');
  const [fout, setFout] = useState<FoutSleutel>();
  const [bezig, setBezig] = useState(false);
  const codeRef = useRef<TextInputInstance>(null);

  useEffect(() => {
    let gemonteerd = true;
    haalBuddyActivatie()
      .then((waarde) => {
        if (gemonteerd) setActivatie(waarde);
      })
      .catch(() => {
        if (gemonteerd) setFout('buddyActivatie.fout.onbekend');
      });
    return () => {
      gemonteerd = false;
    };
  }, []);

  async function activeer() {
    setFout(undefined);
    if (code.length !== 6) {
      setFout('buddyActivatie.fout.lengte');
      return;
    }
    setBezig(true);
    try {
      const resultaat = await activeerBuddyAccount(code);
      if (resultaat.ok) setActivatie(resultaat.data);
      else setFout('buddyActivatie.fout.ongeldig');
    } catch {
      setFout('buddyActivatie.fout.onbekend');
    } finally {
      setBezig(false);
    }
  }

  const actief = activatie?.status === 'actief';
  const naam = typeof voornaam === 'string' && voornaam ? voornaam : t('buddyActivatie.buddy');

  function gaVerder(volgendeRol: RegistratieRol) {
    if (!actief) return;
    if (volgendeRol === 'vroedvrouw') router.replace('/vroedvrouw');
    else router.replace('/buddy/aanvragen');
  }

  return (
    <FormulierScherm
      header={<GradientHeader title={t('buddyActivatie.titel')} subtitle={t('buddyActivatie.bedankt', { naam })} />}
      bottomBar={
        <View style={[styles.onderbalk, { paddingBottom: Math.max(24, insets.bottom + 8) }]}>
          <Button
            title={t('buddyActivatie.verderVrijwilliger')}
            variant="light"
            size="large"
            disabled={!actief}
            onPress={() => gaVerder('vrijwilliger')}
          />
          <Button
            title={t('buddyActivatie.verderProfessioneel')}
            variant="light"
            size="large"
            disabled={!actief}
            onPress={() => gaVerder('vroedvrouw')}
          />
        </View>
      }>
      <Card style={styles.tijdlijn}>
        {activatie ? (
          activatie.stappen.map((stap, index) => (
            <TijdlijnRij key={stap.id} stap={stap} laatste={index === activatie.stappen.length - 1} />
          ))
        ) : (
          <ActivityIndicator color={kleuren.paarsAccent} />
        )}
      </Card>

      <Card style={styles.codeKaart}>
        <AppText variant="subtitle">{t('buddyActivatie.codeTitel')}</AppText>
        <View style={styles.codeRij}>
          {Array.from({ length: 6 }, (_, index) => (
            <View
              key={index}
              pointerEvents="none"
              style={[styles.codeVak, index === code.length && !actief && styles.codeVakActief]}>
              <Text style={styles.codeCijfer}>{code[index] ?? ''}</Text>
            </View>
          ))}
          <TextInput
            ref={codeRef}
            value={code}
            onChangeText={(waarde) => {
              setCode(waarde.replace(/\D/g, '').slice(0, 6));
              setFout(undefined);
            }}
            style={styles.codeInvoer}
            keyboardType="number-pad"
            maxLength={6}
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            accessibilityLabel={t('buddyActivatie.codeLabel')}
            accessibilityHint={t('buddyActivatie.codeHint')}
            caretHidden
            editable={!actief}
          />
        </View>
        <Button
          title={t(actief ? 'buddyActivatie.geactiveerd' : 'buddyActivatie.activeer')}
          onPress={activeer}
          disabled={code.length !== 6 || actief}
          bezig={bezig}
          variant="dark"
          size="large"
        />
        <AppText variant="caption">{t('buddyActivatie.codeHint')}</AppText>
        {fout ? (
          <Text style={styles.fout} accessibilityRole="alert" accessibilityLiveRegion="polite">
            {t(fout)}
          </Text>
        ) : null}
        <AppText variant="caption">{t('buddyActivatie.geenMail')}</AppText>
      </Card>
    </FormulierScherm>
  );
}

function TijdlijnRij({ stap, laatste }: { stap: ActivatieStap; laatste: boolean }) {
  const { t, i18n } = useTranslation();
  // Voltooide stappen tonen de datum (zoals buddy-02), de andere hun status.
  const onderschrift =
    stap.status === 'klaar' && stap.datum ? dagEnMaand(stap.datum, i18n.language) : t(STATUS_TEKSTEN[stap.status]);
  return (
    <View style={styles.tijdlijnRij}>
      <View style={styles.tijdlijnRail}>
        <View style={[styles.statusCirkel, STATUS_STIJL[stap.status]]}>
          {stap.status === 'klaar' ? <Check size={18} color={kleuren.kaart} strokeWidth={3} /> : null}
          {stap.status === 'bezig' ? <Clock3 size={16} color={kleuren.kaart} strokeWidth={2.5} /> : null}
        </View>
        {!laatste ? <View style={styles.lijn} /> : null}
      </View>
      <View style={styles.tijdlijnTekst}>
        <AppText variant="subtitle">{t(STAP_TITELS[stap.id])}</AppText>
        <AppText variant="caption">{onderschrift}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tijdlijn: {
    paddingVertical: 18,
  },
  tijdlijnRij: {
    minHeight: 78,
    flexDirection: 'row',
    gap: 12,
  },
  tijdlijnRail: {
    width: 38,
    alignItems: 'center',
  },
  statusCirkel: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  status_klaar: {
    backgroundColor: '#279F9B',
  },
  status_bezig: {
    backgroundColor: kleuren.paarsAccent,
    borderWidth: 4,
    borderColor: kleuren.lilaLicht,
  },
  status_wacht: {
    backgroundColor: kleuren.kaart,
    borderWidth: 2,
    borderColor: '#D9CDE9',
  },
  lijn: {
    position: 'absolute',
    top: 30,
    bottom: 0,
    width: 2,
    backgroundColor: '#E6DDF3',
  },
  tijdlijnTekst: {
    flex: 1,
    paddingBottom: 16,
    gap: 2,
  },
  codeKaart: {
    gap: 14,
  },
  codeRij: {
    flexDirection: 'row',
    gap: 8,
    position: 'relative',
  },
  codeVak: {
    height: 64,
    minWidth: 0,
    flex: 1,
    maxWidth: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#E6DDF3',
    borderRadius: 16,
    backgroundColor: '#FEF8FA',
  },
  codeVakActief: {
    borderColor: kleuren.paarsAccent,
  },
  codeCijfer: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 24,
    color: kleuren.aubergine,
  },
  codeInvoer: {
    ...StyleSheet.absoluteFill,
    opacity: 0.02,
    color: 'transparent',
  },
  fout: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 13,
    color: kleuren.rozeAccent,
  },
  onderbalk: {
    paddingTop: 16,
    paddingHorizontal: 24,
    gap: 10,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    backgroundColor: kleuren.kaart,
    shadowColor: kleuren.aubergine,
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 12,
  },
});

const STATUS_STIJL = {
  klaar: styles.status_klaar,
  bezig: styles.status_bezig,
  wacht: styles.status_wacht,
};