/** Scherm V11 Mijn aanvragen (Buddy-tab): lopende en afgelopen hulpaanvragen, met een knop voor een nieuwe. */
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Plus, Settings } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ChatbotKnop } from '@/components/ChatbotKnop';
import { AanvraagKaart } from '@/components/hulp/AanvraagKaart';
import { Button, Card, GradientHeader, IcoonKnop, Laadfout, Tekst, useGroteTekst } from '@/components/ui';
import { homeVerloop, kleuren, knopVerloop, lettertypen } from '@/constants/theme';
import { useAanvragen } from '@/hooks/useAanvragen';
import type { Aanvraag } from '@/services/hulp';

const TABS = ['lopend', 'afgelopen'] as const;

/** Een geweigerde aanvraag blijft bij Lopend tot het moment voorbij is: ze moet nog iemand anders vinden. */
function isLopend(a: Aanvraag): boolean {
  if (a.status === 'geweigerd') return !!a.detail && new Date(a.detail.einde) > new Date();
  return a.status === 'aangevraagd' || a.status === 'aanvaard';
}

export default function AanvragenScherm() {
  const { t } = useTranslation();
  const { aanvragen, fout, herlaad } = useAanvragen();
  const groot = useGroteTekst();
  const [tab, setTab] = useState<(typeof TABS)[number]>('lopend');
  const lijst = (aanvragen ?? []).filter((a) => isLopend(a) === (tab === 'lopend'));

  const knoppen = (
    <>
      <Pressable
        onPress={() => router.push('/hulp-vragen')}
        accessibilityRole="button"
        accessibilityLabel={t('hulp.nieuwLabel')}
        style={({ pressed }) => pressed && styles.ingedrukt}>
        <LinearGradient colors={knopVerloop.kleuren} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.nieuw}>
          <Plus color={kleuren.kaart} size={18} strokeWidth={2.6} />
          <Tekst style={styles.nieuwTekst} maxFontSizeMultiplier={1.5}>
            {t('hulp.nieuw')}
          </Tekst>
        </LinearGradient>
      </Pressable>
      <IcoonKnop icoon={Settings} label={t('home.instellingen')} onPress={() => router.push('/instellingen')} />
    </>
  );

  return (
    <View style={styles.scherm}>
      <LinearGradient colors={homeVerloop.kleuren} locations={homeVerloop.posities} style={StyleSheet.absoluteFill} />
      <ScrollView contentContainerStyle={styles.vul}>
        <GradientHeader compact title={t('hulp.titel')} subtitle={t('hulp.ondertitel')} rechts={knoppen} />
        <View style={styles.inhoud}>
          <View style={[styles.tabs, groot && styles.onderElkaar]}>
            {TABS.map((naam) => (
              <Pressable
                key={naam}
                onPress={() => setTab(naam)}
                accessibilityRole="button"
                accessibilityState={{ selected: naam === tab }}
                style={[styles.tab, groot && styles.volleBreedte, naam === tab && styles.tabGekozen]}>
                <Tekst style={[styles.tabTekst, naam === tab && styles.tabTekstGekozen]}>{t(`hulp.${naam}`)}</Tekst>
              </Pressable>
            ))}
          </View>

          {fout ? <Laadfout fout={fout} onOpnieuw={herlaad} /> : null}
          {!aanvragen && !fout ? <ActivityIndicator color={kleuren.paarsAccent} /> : null}
          {aanvragen && lijst.length === 0 ? (
            <Card style={styles.leeg}>
              <Tekst style={styles.leegTekst}>{t(tab === 'lopend' ? 'hulp.geenLopend' : 'hulp.geenAfgelopen')}</Tekst>
              {tab === 'lopend' ? <Button title={t('hulp.vraagHulp')} variant="dark" onPress={() => router.push('/hulp-vragen')} /> : null}
            </Card>
          ) : null}
          {lijst.map((a) => (
            <AanvraagKaart key={a.id} aanvraag={a} onGewijzigd={herlaad} />
          ))}
        </View>
      </ScrollView>
      <ChatbotKnop />
    </View>
  );
}

const styles = StyleSheet.create({
  scherm: {
    flex: 1,
    backgroundColor: kleuren.kaart,
  },
  vul: {
    flexGrow: 1,
  },
  inhoud: {
    paddingTop: 4,
    paddingHorizontal: 20,
    // Ruimte onderaan, zodat de chatbotknop de laatste kaart niet bedekt.
    paddingBottom: 96,
    gap: 14,
  },
  ingedrukt: {
    opacity: 0.85,
  },
  nieuw: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    borderRadius: 999,
  },
  nieuwTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
    color: kleuren.kaart,
  },
  tabs: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: 14,
    backgroundColor: '#F7E3EC',
  },
  tab: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  onderElkaar: {
    flexDirection: 'column',
  },
  volleBreedte: {
    flex: 0,
    flexBasis: 'auto',
  },
  tabGekozen: {
    backgroundColor: kleuren.kaart,
  },
  tabTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.tekstGrijs,
  },
  tabTekstGekozen: {
    color: kleuren.aubergine,
  },
  leeg: {
    gap: 14,
  },
  leegTekst: {
    fontFamily: lettertypen.tekst,
    fontSize: 15,
    lineHeight: 21,
    color: kleuren.aubergine,
  },
});
