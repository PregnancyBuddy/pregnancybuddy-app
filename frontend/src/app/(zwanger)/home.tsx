/** Scherm V02 Home van de zwangere vrouw: groet, paarse kaart met de fruit-ring, volgende taak, afspraak en alarmsignalen. */
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChatbotKnop } from '@/components/ChatbotKnop';
import { HomeHeader } from '@/components/home/HomeHeader';
import { AfspraakKaart, AlarmKaart, SectieKop, TaakKaart } from '@/components/home/HomeKaarten';
import { RustigeHome } from '@/components/home/RustigeHome';
import { RingKaart } from '@/components/home/RingKaart';
import { AppText, Button, Card, Laadfout } from '@/components/ui';
import { homeVerloop } from '@/constants/theme';
import type { HomeData } from '@/data/home';
import { useAuth } from '@/hooks/useAuth';
import { useTijdlijn } from '@/hooks/useTijdlijn';
import { haalHome } from '@/services/home';
import { naarIso, vandaag } from '@/utils/datum';
import { volgendeTaak } from '@/utils/tijdlijn';
import { berekenVoortgang } from '@/utils/zwangerschapsweek';

/** Na afsluiten (V21) toont Home niets meer over de zwangerschap. */
export default function HomeScherm() {
  const { fase } = useAuth();
  return fase?.soort === 'afgesloten' ? <RustigeHome /> : <HomeZwanger />;
}

function HomeZwanger() {
  const { t } = useTranslation();
  const { gebruiker, voornaam, uitgerekend } = useAuth();
  const [data, setData] = useState<HomeData | null>(null);
  // Taken en afspraken komen uit de gedeelde state: wat je in V04 afvinkt, verandert hier meteen.
  const { taken, afspraken, fout, herlaad } = useTijdlijn();
  const week = uitgerekend ? berekenVoortgang(uitgerekend).week : 1;
  const taak = volgendeTaak(taken, week);
  const vandaagIso = naarIso(vandaag());
  const afspraak = afspraken.find((a) => a.datum >= vandaagIso);

  // Meldingen ophalen (nu nep, later de API).
  useEffect(() => {
    if (!gebruiker) return;
    haalHome(gebruiker.id).then((r) => {
      if (r.ok) setData(r.data);
    });
  }, [gebruiker]);

  return (
    <View style={styles.scherm}>
      <LinearGradient colors={homeVerloop.kleuren} locations={homeVerloop.posities} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.scherm} edges={['top', 'left', 'right']}>
        <HomeHeader voornaam={voornaam} nieuweMeldingen={data?.nieuweMeldingen ?? false} />

        <ScrollView contentContainerStyle={styles.inhoud}>
          {/* TODO V22: banner "Je bent offline" (later met expo-network). */}

          {uitgerekend ? (
            <RingKaart uitgerekend={uitgerekend} />
          ) : (
            // Geen datum (bv. onboarding overgeslagen via het dev-scherm): eerst invullen.
            <Card style={styles.geenDatum}>
              <AppText>{t('home.geenDatum')}</AppText>
              <Button title={t('home.datumKnop')} onPress={() => router.push('/onboarding')} />
            </Card>
          )}

          {fout ? <Laadfout fout={fout} onOpnieuw={herlaad} /> : null}

          {taak ? (
            <>
              <SectieKop titel={t('home.dezeWeek')} link={t('home.alles')} onLink={() => router.navigate('/tijdlijn')} />
              <TaakKaart taak={taak} />
            </>
          ) : null}

          {/* "+ Toevoegen" staat er altijd, ook zonder afspraak. */}
          <SectieKop titel={t('home.volgendeAfspraak')} link={t('home.toevoegen')} onLink={() => router.push('/afspraken')} />
          {afspraak ? <AfspraakKaart afspraak={afspraak} /> : null}

          <AlarmKaart />
        </ScrollView>
      </SafeAreaView>
      <ChatbotKnop />
    </View>
  );
}

const styles = StyleSheet.create({
  scherm: {
    flex: 1,
  },
  inhoud: {
    paddingTop: 4,
    paddingHorizontal: 20,
    // Ruimte onderaan, zodat de chatbotknop de laatste kaart niet bedekt.
    paddingBottom: 96,
    gap: 14,
  },
  geenDatum: {
    gap: 12,
  },
});
