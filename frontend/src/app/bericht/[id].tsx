/** Berichten met een buddy (V25) of met een vroedvrouw als buddy (V31). De id is die van de aanvraag, of "vroedvrouw-<id>". */
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams } from 'expo-router';
import { ChevronLeft, Lock, Send, TriangleAlert } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/hulp/Avatar';
import { Laadfout, Melding, NietVerbonden, Tekst, useTekstFactor } from '@/components/ui';
import { homeVerloop, kleuren, lettertypen } from '@/constants/theme';
import { useAanvragen } from '@/hooks/useAanvragen';
import { useAuth } from '@/hooks/useAuth';
import { useLokaal } from '@/hooks/useLokaal';
import { useTerug } from '@/hooks/useTerug';
import type { Taal } from '@/i18n';
import { GEBRUIK_NEP } from '@/services/api';
import { begroet, ruimGesprekkenOp, stuurBericht } from '@/services/berichten';
import { langeDatum, momentTekst, naarIso, vandaag } from '@/utils/datum';
import { eersteNaam } from '@/utils/naam';

export default function BerichtScherm() {
  const { t, i18n } = useTranslation();
  const taal = i18n.language as Taal;
  const insets = useSafeAreaInsets();
  const factor = useTekstFactor();
  const { id, naam: naamParam } = useLocalSearchParams<{ id: string; naam?: string }>();
  const vroedvrouw = id.startsWith('vroedvrouw-');
  const terug = useTerug(vroedvrouw ? '/hulp-vragen' : '/hulp');
  const { voornaam } = useAuth();
  const { aanvragen, fout, herlaad } = useAanvragen();
  const [gesprekken] = useLokaal('gesprekken');
  const [tekst, setTekst] = useState('');
  const [bewaarFout, setBewaarFout] = useState(false);
  const lijst = useRef<ScrollViewInstance>(null);

  const aanvraag = aanvragen?.find((a) => a.id === id);
  const naam = vroedvrouw ? naamParam : aanvraag?.detail?.buddyNaam;
  const berichten = gesprekken[id] ?? [];
  const klaar = vroedvrouw || !!aanvraag;

  useEffect(() => {
    if (!klaar) return;
    ruimGesprekkenOp();
    // Enkel in de mock stuurt de buddy of vroedvrouw een eerste bericht.
    if (naam && voornaam) begroet(id, { naam, vroedvrouw }, eersteNaam(voornaam));
  }, [klaar, id, naam, vroedvrouw, voornaam]);

  const ondertitel = vroedvrouw
    ? t('bericht.vroedvrouw')
    : [
        aanvraag ? t(`hulp.soort.${aanvraag.soort}`) : null,
        aanvraag?.detail ? momentTekst(aanvraag.detail.start, aanvraag.detail.einde, taal) : null,
      ]
        .filter(Boolean)
        .join(' · ');

  async function verstuur() {
    const schoon = tekst.trim();
    if (!schoon) return;
    setTekst('');
    setBewaarFout(!(await stuurBericht(id, schoon)));
  }

  const vandaagIso = naarIso(vandaag());

  return (
    <View style={styles.scherm}>
      <LinearGradient colors={homeVerloop.kleuren} locations={homeVerloop.posities} style={StyleSheet.absoluteFill} />
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable onPress={terug} accessibilityRole="button" accessibilityLabel={t('algemeen.terug')} style={styles.terug}>
          <ChevronLeft color={kleuren.aubergine} size={24} />
        </Pressable>
        <Avatar naam={naam} grootte={42} />
        <View style={styles.wie}>
          <Tekst style={styles.naam} accessibilityRole="header">
            {naam || t(vroedvrouw ? 'bericht.vroedvrouwNaam' : 'hulp.erkend')}
          </Tekst>
          <Tekst style={styles.ondertitel}>{ondertitel}</Tekst>
        </View>
      </View>

      <KeyboardAvoidingView style={styles.vul} behavior="padding">
        <ScrollView
          ref={lijst}
          style={styles.vul}
          contentContainerStyle={styles.lijst}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => lijst.current?.scrollToEnd({ animated: false })}>
          <Melding soort="lila" icoon={Lock}>
            {`${t('bericht.nummer')} ${t(vroedvrouw ? 'bericht.bewaarLaatste' : 'bericht.bewaarHulp')}`}
          </Melding>
          {vroedvrouw ? (
            <Melding soort="alarm" icoon={TriangleAlert}>
              {t('hulpVragen.alarm')}
            </Melding>
          ) : null}
          {fout && !vroedvrouw ? <Laadfout fout={fout} onOpnieuw={herlaad} /> : null}
          {berichten.length === 0 ? <Tekst style={styles.dag}>{t('bericht.leeg')}</Tekst> : null}

          {berichten.map((b, i) => {
            const dag = naarIso(new Date(b.tijd));
            const nieuweDag = i === 0 || naarIso(new Date(berichten[i - 1].tijd)) !== dag;
            const vanMij = b.van === 'ik';
            return (
              <View key={b.id} style={styles.groep}>
                {nieuweDag ? <Tekst style={styles.dag}>{dag === vandaagIso ? t('bericht.vandaag') : langeDatum(dag, taal)}</Tekst> : null}
                <View style={[styles.ballon, vanMij ? styles.ik : styles.ander]}>
                  <Tekst style={[styles.tekst, vanMij && styles.tekstWit]}>{b.tekst[taal]}</Tekst>
                </View>
                {vanMij && !GEBRUIK_NEP ? <Tekst style={styles.nietVerstuurd}>{t('algemeen.nietVerbondenKort')}</Tekst> : null}
              </View>
            );
          })}
          {!GEBRUIK_NEP && berichten.length > 0 ? <NietVerbonden /> : null}
          {bewaarFout ? (
            <Tekst style={styles.nietVerstuurd} accessibilityRole="alert">
              {t('authFout.nietBewaard')}
            </Tekst>
          ) : null}
        </ScrollView>

        <View style={[styles.onderaan, { paddingBottom: Math.max(14, insets.bottom) }]}>
          <TextInput
            value={tekst}
            onChangeText={setTekst}
            multiline
            maxLength={1000}
            accessibilityLabel={t('bericht.label')}
            placeholder={t('bericht.schrijf')}
            placeholderTextColor={kleuren.tekstGrijs}
            maxFontSizeMultiplier={2 / factor}
            style={[styles.invoer, { fontSize: 15 * factor }]}
          />
          <Pressable
            onPress={verstuur}
            disabled={!tekst.trim()}
            accessibilityRole="button"
            accessibilityLabel={t('bericht.versturen')}
            accessibilityState={{ disabled: !tekst.trim() }}
            style={[styles.stuur, !tekst.trim() && styles.stuurUit]}>
            <Send color={kleuren.kaart} size={20} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  scherm: {
    flex: 1,
    backgroundColor: kleuren.kaart,
  },
  vul: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingBottom: 12,
    paddingLeft: 8,
    paddingRight: 20,
    backgroundColor: kleuren.kaart,
  },
  terug: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wie: {
    flex: 1,
  },
  naam: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 17,
    color: kleuren.aubergine,
  },
  ondertitel: {
    fontFamily: lettertypen.tekst,
    fontSize: 12,
    lineHeight: 17,
    color: kleuren.tekstGrijs,
  },
  lijst: {
    flexGrow: 1,
    padding: 20,
    gap: 12,
  },
  groep: {
    gap: 6,
  },
  dag: {
    textAlign: 'center',
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 12,
    color: kleuren.tekstGrijs,
  },
  ballon: {
    maxWidth: '84%',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  ander: {
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 6,
    backgroundColor: kleuren.kaart,
  },
  ik: {
    alignSelf: 'flex-end',
    borderBottomRightRadius: 6,
    backgroundColor: kleuren.paarsDonker,
  },
  tekst: {
    fontFamily: lettertypen.tekst,
    fontSize: 15,
    lineHeight: 21,
    color: kleuren.aubergine,
  },
  tekstWit: {
    color: kleuren.kaart,
  },
  nietVerstuurd: {
    alignSelf: 'flex-end',
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 12,
    color: '#6B4500',
  },
  onderaan: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingTop: 12,
    paddingHorizontal: 16,
    backgroundColor: kleuren.kaart,
  },
  invoer: {
    flex: 1,
    minHeight: 50,
    maxHeight: 140,
    paddingTop: 14,
    paddingBottom: 14,
    paddingHorizontal: 18,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#F1D6E2',
    backgroundColor: '#FFF7FA',
    fontFamily: lettertypen.tekst,
    color: kleuren.aubergine,
  },
  stuur: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kleuren.paarsDonker,
  },
  stuurUit: {
    opacity: 0.4,
  },
});
