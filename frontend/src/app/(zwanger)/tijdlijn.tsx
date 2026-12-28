/** Scherm V03 Tijdlijn (per week) en V05 Checklist: alles wat de zwangere vrouw moet regelen. Opent op de huidige week. */
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Download, Settings } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { ChatbotKnop } from '@/components/ChatbotKnop';
import { Checklist } from '@/components/tijdlijn/Checklist';
import { WeekKaart } from '@/components/tijdlijn/WeekKaart';
import { WeekLijst } from '@/components/tijdlijn/WeekLijst';
import { WeergaveKeuze, type Weergave } from '@/components/tijdlijn/WeergaveKeuze';
import { GradientHeader, IcoonKnop, Laadfout, Tekst } from '@/components/ui';
import { homeVerloop, kleuren, lettertypen, tijdlijnKleuren } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { useTijdlijn } from '@/hooks/useTijdlijn';
import { berekenVoortgang } from '@/utils/zwangerschapsweek';

export default function TijdlijnScherm() {
  const { t } = useTranslation();
  const { uitgerekend } = useAuth();
  const { taken, laden, fout, herlaad } = useTijdlijn();
  // De snelkoppeling op Home opent meteen de checklist (V05). De keuze staat in de link, want de tab blijft open.
  const { weergave = 'perWeek' } = useLocalSearchParams<{ weergave?: Weergave }>();
  const setWeergave = (keuze: Weergave) => router.setParams({ weergave: keuze });
  const [pdfKlaar, setPdfKlaar] = useState(false);

  // Zonder datum (onboarding overgeslagen via het dev-scherm) rekenen we met week 1.
  const voortgang = uitgerekend ? berekenVoortgang(uitgerekend) : null;
  const week = voortgang?.week ?? 1;

  // Eén keer naar de huidige week scrollen: positie van de lijst + positie van de groep "nu" erin.
  const scrollRef = useRef<ScrollViewInstance>(null);
  const lijstY = useRef(0);
  const alGescrold = useRef(false);
  function scrolNaarNu(groepY: number) {
    if (alGescrold.current) return;
    alGescrold.current = true;
    scrollRef.current?.scrollTo({ y: Math.max(0, lijstY.current + groepY - 12), animated: false });
  }

  // TODO: echte PDF met expo-print (eerst vragen om het te installeren). Nu tonen we enkel de bevestiging.
  function maakPdf() {
    setPdfKlaar(true);
  }

  const instellingenKnop = (
    <IcoonKnop icoon={Settings} label={t('home.instellingen')} onPress={() => router.push('/instellingen')} />
  );
  const pdfKnop = (
    <Pressable onPress={maakPdf} accessibilityRole="button" accessibilityLabel={t('tijdlijn.pdfLabel')} style={styles.pdfKnop}>
      <Download color={kleuren.kaart} size={16} />
      <Tekst style={styles.pdfTekst}>{t('tijdlijn.pdf')}</Tekst>
    </Pressable>
  );

  return (
    <View style={styles.scherm}>
      <LinearGradient colors={homeVerloop.kleuren} locations={homeVerloop.posities} style={StyleSheet.absoluteFill} />
      <GradientHeader
        compact
        title={t('tijdlijn.titel')}
        subtitle={t(weergave === 'perWeek' ? 'tijdlijn.ondertitel' : 'tijdlijn.ondertitelChecklist')}
        rechts={
          weergave === 'alsChecklist' ? (
            <View style={styles.knoppen}>
              {pdfKnop}
              {instellingenKnop}
            </View>
          ) : (
            instellingenKnop
          )
        }
      />

      <KeyboardAvoidingView style={styles.scherm} behavior="padding">
        <ScrollView ref={scrollRef} contentContainerStyle={styles.inhoud} keyboardShouldPersistTaps="handled">
          <WeergaveKeuze weergave={weergave} onKies={setWeergave} />

          {laden ? (
            <View style={styles.laden}>
              <ActivityIndicator color={kleuren.paarsAccent} />
              <Tekst style={styles.ladenTekst}>{t('tijdlijn.laden')}</Tekst>
            </View>
          ) : fout ? (
            <Laadfout fout={fout} onOpnieuw={herlaad} />
          ) : weergave === 'perWeek' ? (
            <>
              {voortgang ? <WeekKaart voortgang={voortgang} /> : null}
              <View onLayout={(e) => (lijstY.current = e.nativeEvent.layout.y)}>
                <WeekLijst
                  taken={taken}
                  huidigeWeek={week}
                  huidigTrimester={voortgang?.trimester ?? 1}
                  onNuPositie={scrolNaarNu}
                />
              </View>
            </>
          ) : (
            <Checklist huidigeWeek={week} pdfKlaar={pdfKlaar} />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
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
    // Ruimte onderaan, zodat de chatbotknop de laatste taak niet bedekt.
    paddingBottom: 96,
    gap: 14,
  },
  knoppen: {
    flexDirection: 'row',
    gap: 8,
  },
  pdfKnop: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: tijdlijnKleuren.headerKnop,
  },
  pdfTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 13,
    color: kleuren.kaart,
  },
  laden: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 24,
  },
  ladenTekst: {
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    color: kleuren.tekstGrijs,
  },
});
