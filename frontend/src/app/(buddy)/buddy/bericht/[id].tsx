/** Buddy-07: berichten met de zwangere vrouw over één geplande hulp. Volledig scherm zonder tabbalk. */
// GDPR: log nooit berichten of namen.
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChevronLeft, Lock, Send } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/hulp/Avatar';
import { AppText, Melding } from '@/components/ui';
import { homeVerloop, kleuren, lettertypen } from '@/constants/theme';
import { haalAanvraag, haalBerichten, stuurBericht, type Aanvraag, type Bericht } from '@/services/buddy';
import { buddyKorteDatum } from '@/utils/buddyDatum';

type Gesprek = { aanvraag: Aanvraag | null; berichten: Bericht[] };

export default function BuddyBerichtScherm() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const lijst = useRef<ScrollViewInstance>(null);
  // Onthoudt voor welke id we geladen hebben: zo zie je nooit even een ander gesprek.
  const [geladen, setGeladen] = useState<{ id: string; gesprek: Gesprek } | null>(null);
  const [tekst, setTekst] = useState('');
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState(false);

  const laden = geladen?.id !== id;
  const gesprek = laden ? null : geladen.gesprek;
  const aanvraag = gesprek?.aanvraag ?? null;
  const naam = aanvraag?.voornaam ?? '';
  const kanVersturen = tekst.trim().length > 0 && !bezig;

  useEffect(() => {
    let gemonteerd = true;
    Promise.all([haalAanvraag(id).catch(() => undefined), haalBerichten(id).catch(() => [])]).then(([gevonden, lijstBerichten]) => {
      if (!gemonteerd) return;
      setGeladen({ id, gesprek: { aanvraag: gevonden ?? null, berichten: lijstBerichten } });
    });
    return () => {
      gemonteerd = false;
    };
  }, [id]);

  function terug() {
    if (router.canGoBack()) router.back();
    else router.replace('/buddy/hulp');
  }

  async function verstuur() {
    const inhoud = tekst.trim();
    // Lege berichten (of enkel spaties) gaan nooit weg.
    if (!inhoud || bezig) return;
    setBezig(true);
    setFout(false);
    try {
      const nieuw = await stuurBericht(id, inhoud);
      setGeladen((huidig) =>
        huidig && huidig.id === id
          ? { id, gesprek: { ...huidig.gesprek, berichten: [...huidig.gesprek.berichten, nieuw] } }
          : huidig,
      );
      setTekst('');
    } catch {
      // De tekst blijft staan, zodat je opnieuw kan proberen.
      setFout(true);
    } finally {
      setBezig(false);
    }
  }

  return (
    <View style={styles.scherm}>
      <StatusBar style="dark" />
      <LinearGradient colors={homeVerloop.kleuren} locations={homeVerloop.posities} style={StyleSheet.absoluteFill} />

      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable
          onPress={terug}
          accessibilityRole="button"
          accessibilityLabel={t('buddyBericht.terug')}
          hitSlop={8}
          style={styles.terugKnop}>
          <ChevronLeft size={26} color={kleuren.aubergine} />
        </Pressable>
        {aanvraag ? (
          <>
            <Avatar naam={naam} kleur="groen" grootte={48} />
            <View style={styles.headerTekst}>
              <AppText variant="subtitle" accessibilityRole="header" numberOfLines={1}>
                {naam}
              </AppText>
              <AppText variant="caption" color={kleuren.tekstGrijs} numberOfLines={1}>
                {t('buddyBericht.ondertitel', {
                  soort: t(`hulp.soort.${aanvraag.soort}`),
                  datum: buddyKorteDatum(aanvraag.datum, i18n.language),
                  van: aanvraag.van,
                })}
              </AppText>
            </View>
          </>
        ) : null}
      </View>

      {/* "padding" op iOS én Android, zoals in de rest van de app: het invoerveld schuift mee met het toetsenbord. */}
      <KeyboardAvoidingView style={styles.scherm} behavior="padding">
        <ScrollView
          ref={lijst}
          contentContainerStyle={styles.inhoud}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          // Altijd het nieuwste bericht in beeld, ook na versturen.
          onContentSizeChange={() => lijst.current?.scrollToEnd({ animated: true })}>
          {laden ? (
            <ActivityIndicator style={styles.laadIndicator} color={kleuren.paarsAccent} />
          ) : !aanvraag ? (
            <AppText variant="body" color={kleuren.tekstGrijs} style={styles.midden}>
              {t('buddyBericht.nietGevonden')}
            </AppText>
          ) : (
            <>
              <Melding soort="lila" icoon={Lock}>
                {t('buddyBericht.privacy')}
              </Melding>
              <AppText variant="caption" color={kleuren.tekstGrijs} style={styles.midden}>
                {t('buddyBericht.vandaag')}
              </AppText>
              {gesprek?.berichten.length === 0 ? (
                <AppText variant="body" color={kleuren.tekstGrijs} style={styles.midden}>
                  {t('buddyBericht.geenBerichten')}
                </AppText>
              ) : null}
              {gesprek?.berichten.map((bericht) => (
                <View
                  key={bericht.id}
                  style={[styles.ballon, bericht.vanMij ? styles.ballonMij : styles.ballonZij]}
                  accessible
                  accessibilityLabel={
                    bericht.vanMij
                      ? t('buddyBericht.jij', { tekst: bericht.tekst })
                      : t('buddyBericht.zij', { naam, tekst: bericht.tekst })
                  }>
                  <AppText variant="body" color={bericht.vanMij ? kleuren.kaart : kleuren.aubergine}>
                    {bericht.tekst}
                  </AppText>
                </View>
              ))}
            </>
          )}
        </ScrollView>

        {aanvraag ? (
          <View style={[styles.onderaan, { paddingBottom: Math.max(14, insets.bottom) }]}>
            {fout ? (
              <AppText variant="caption" style={styles.fout} accessibilityRole="alert">
                {t('buddyBericht.fout')}
              </AppText>
            ) : null}
            <View style={styles.invoerRij}>
              <TextInput
                value={tekst}
                onChangeText={(waarde) => {
                  setTekst(waarde);
                  setFout(false);
                }}
                placeholder={t('buddyBericht.placeholder')}
                placeholderTextColor={kleuren.tekstGrijs}
                accessibilityLabel={t('buddyBericht.invoerLabel', { naam })}
                multiline
                maxLength={1000}
                style={styles.invoer}
              />
              <Pressable
                onPress={verstuur}
                disabled={!kanVersturen}
                accessibilityRole="button"
                accessibilityLabel={t('buddyBericht.versturen')}
                accessibilityState={{ disabled: !kanVersturen, busy: bezig }}
                style={({ pressed }) => [
                  styles.verstuurKnop,
                  !kanVersturen && styles.verstuurUit,
                  pressed && styles.ingedrukt,
                ]}>
                {bezig ? <ActivityIndicator color={kleuren.kaart} /> : <Send size={20} color={kleuren.kaart} />}
              </Pressable>
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  scherm: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: kleuren.kaart,
  },
  terugKnop: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTekst: {
    flex: 1,
  },
  inhoud: {
    padding: 16,
    gap: 14,
  },
  laadIndicator: {
    marginTop: 36,
  },
  midden: {
    textAlign: 'center',
  },
  ballon: {
    maxWidth: '82%',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 22,
  },
  ballonMij: {
    alignSelf: 'flex-end',
    backgroundColor: kleuren.paarsDonker,
    borderBottomRightRadius: 6,
  },
  ballonZij: {
    alignSelf: 'flex-start',
    backgroundColor: kleuren.kaart,
    borderBottomLeftRadius: 6,
    shadowColor: kleuren.aubergine,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  onderaan: {
    gap: 6,
    paddingTop: 12,
    paddingHorizontal: 16,
    backgroundColor: kleuren.kaart,
  },
  fout: {
    color: kleuren.rozeDonker,
  },
  invoerRij: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  invoer: {
    flex: 1,
    minHeight: 52,
    maxHeight: 140,
    paddingTop: 15,
    paddingBottom: 15,
    paddingHorizontal: 20,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: '#F2D3E0',
    backgroundColor: '#FFF6FA',
    fontFamily: lettertypen.tekst,
    fontSize: 16,
    color: kleuren.aubergine,
  },
  verstuurKnop: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kleuren.paarsDonker,
  },
  verstuurUit: {
    opacity: 0.45,
  },
  ingedrukt: {
    opacity: 0.8,
  },
});
