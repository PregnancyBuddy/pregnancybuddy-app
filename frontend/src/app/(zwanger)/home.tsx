/** Scherm V02 Home van de zwangere vrouw: groet, paarse kaart met de fruit-ring, volgende taak, afspraak en alarmsignalen. */
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Contact } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChatbotKnop } from '@/components/ChatbotKnop';
import { HomeHeader } from '@/components/home/HomeHeader';
import { AfspraakKaart, AlarmKaart, SectieKop, TaakKaart } from '@/components/home/HomeKaarten';
import { HulpKaart } from '@/components/home/HulpKaart';
import { NaGeboorteLijst } from '@/components/home/NaGeboorteLijst';
import { ProficiatKaart } from '@/components/home/ProficiatKaart';
import { RustigeHome } from '@/components/home/RustigeHome';
import { RingKaart } from '@/components/home/RingKaart';
import { SnelKnoppen } from '@/components/home/SnelKnoppen';
import { VerbindingBanner } from '@/components/home/VerbindingBanner';
import { AppText, Button, Card, LijstRij } from '@/components/ui';
import { homeVerloop } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { useMeldingen } from '@/hooks/useMeldingen';
import { useTijdlijn } from '@/hooks/useTijdlijn';
import { naarIso, vandaag } from '@/utils/datum';
import { volgendeTaak } from '@/utils/tijdlijn';
import { berekenVoortgang } from '@/utils/zwangerschapsweek';

/** Na afsluiten (V21) toont Home niets meer over de zwangerschap; na de geboorte (V29) wel hulp en wat nog te regelen is. */
export default function HomeScherm() {
  const { fase } = useAuth();
  return fase?.soort === 'afgesloten' ? <RustigeHome /> : <HomeZwanger geboren={fase?.soort === 'geboren'} />;
}

function HomeZwanger({ geboren }: { geboren: boolean }) {
  const { t } = useTranslation();
  const { voornaam, uitgerekend } = useAuth();
  const { ongelezen } = useMeldingen();
  // Taken en afspraken komen uit de gedeelde state: wat je in V04 afvinkt, verandert hier meteen.
  const { taken, afspraken } = useTijdlijn();
  const week = uitgerekend ? berekenVoortgang(uitgerekend).week : 1;
  const taak = geboren ? null : volgendeTaak(taken, week);
  const vandaagIso = naarIso(vandaag());
  const afspraak = afspraken.find((a) => a.datum >= vandaagIso);

  return (
    <View style={styles.scherm}>
      <LinearGradient colors={homeVerloop.kleuren} locations={homeVerloop.posities} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.scherm} edges={['top', 'left', 'right']}>
        <HomeHeader voornaam={voornaam} nieuweMeldingen={ongelezen} />

        <ScrollView contentContainerStyle={styles.inhoud}>
          <VerbindingBanner />

          {geboren ? (
            <ProficiatKaart uitleg={t('geboren.homeUitleg')} />
          ) : uitgerekend ? (
            <RingKaart uitgerekend={uitgerekend} />
          ) : (
            // Geen datum (bv. onboarding overgeslagen via het dev-scherm): eerst invullen.
            <Card style={styles.geenDatum}>
              <AppText>{t('home.geenDatum')}</AppText>
              <Button title={t('home.datumKnop')} onPress={() => router.push('/onboarding')} />
            </Card>
          )}

          <HulpKaart />
          {geboren ? <NaGeboorteLijst /> : null}

          {taak ? (
            <>
              <SectieKop titel={t('home.dezeWeek')} link={t('home.alles')} onLink={() => router.navigate('/tijdlijn')} />
              <TaakKaart taak={taak} />
            </>
          ) : null}

          {/* "+ Toevoegen" staat er altijd, ook zonder afspraak. */}
          <SectieKop titel={t('home.volgendeAfspraak')} link={t('home.toevoegen')} onLink={() => router.push('/afspraken')} />
          {afspraak ? <AfspraakKaart afspraak={afspraak} /> : null}

          <SnelKnoppen geboren={geboren} />
          {/* De alarmsignalen (V07) gaan over de zwangerschap: na de geboorte tonen we haar contacten. */}
          {geboren ? (
            <Card style={styles.contacten}>
              <LijstRij icoon={Contact} titel={t('contacten.titel')} onPress={() => router.push('/contacten')} laatste />
            </Card>
          ) : (
            <AlarmKaart />
          )}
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
  contacten: {
    paddingVertical: 4,
    borderRadius: 20,
  },
  geenDatum: {
    gap: 12,
  },
});
