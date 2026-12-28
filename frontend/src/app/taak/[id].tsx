/** Scherm V04 Taak: wat je moet doen (stappen + tijd), waarom, vragen om mee te nemen, bron en afvinken. */
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams } from 'expo-router';
import { BookOpen, Calendar, CircleHelp, Clock, Plus } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { MeldFout } from '@/components/taak/MeldFout';
import { TaakActies } from '@/components/taak/TaakActies';
import { AppText, Bevestiging, Card, GradientHeader, Tekst } from '@/components/ui';
import { homeVerloop, kleuren, lettertypen, tijdlijnKleuren, zwangerKleuren } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { useLokaal } from '@/hooks/useLokaal';
import { useTerug } from '@/hooks/useTerug';
import { useTijdlijn } from '@/hooks/useTijdlijn';
import type { Taal } from '@/i18n';
import { langeDatum } from '@/utils/datum';
import { herinneringVoor } from '@/utils/tijdlijn';

export default function TaakScherm() {
  const { t, i18n } = useTranslation();
  const taal = i18n.language as Taal;
  const { id } = useLocalSearchParams<{ id: string }>();
  const { uitgerekend } = useAuth();
  const { taken, laden, voegVragenToe, agenda } = useTijdlijn();
  const [wijzigingen] = useLokaal('taakWijzigingen');
  const terug = useTerug('/tijdlijn');
  const [vragenToegevoegd, setVragenToegevoegd] = useState(false);

  const taak = taken.find((x) => x.id === id);

  if (!taak) {
    return (
      <View style={styles.scherm}>
        <GradientHeader compact title="" onBack={terug} />
        <View style={styles.leeg}>
          {laden ? <ActivityIndicator color={kleuren.paarsAccent} /> : <AppText>{t('taak.nietGevonden')}</AppText>}
        </View>
      </View>
    );
  }

  const herinnering = herinneringVoor(taak, uitgerekend);
  // De agenda kent enkel de datums van de server: geen eigen taken en geen zelf gekozen datum.
  const inAgenda = agenda !== null && taak.categorie !== 'eigen' && !wijzigingen[taak.id]?.deadline;
  const week = taak.weekTot
    ? t('tijdlijn.weekVanTot', { van: taak.weekVan, tot: taak.weekTot })
    : t('tijdlijn.week', { week: taak.weekVan });

  function voegVragenToeAanLijst() {
    voegVragenToe(taak?.vragen ?? []);
    setVragenToegevoegd(true);
  }

  return (
    <View style={styles.scherm}>
      <LinearGradient colors={homeVerloop.kleuren} locations={homeVerloop.posities} style={StyleSheet.absoluteFill} />
      <GradientHeader compact title={taak.titel[taal]} onBack={terug} />

      <ScrollView contentContainerStyle={styles.inhoud}>
        <View style={styles.chips}>
          <Chip achtergrond={kleuren.lilaLicht} kleur={kleuren.paarsAccent}>
            {t(`tijdlijn.categorie.${taak.categorie}`)}
          </Chip>
          <Chip achtergrond={zwangerKleuren.groenblauwHalo} kleur={zwangerKleuren.groenblauwTekst}>
            {week}
          </Chip>
          {taak.minuten ? (
            <Chip
              achtergrond={tijdlijnKleuren.tijdAchtergrond}
              kleur={tijdlijnKleuren.tijdTekst}
              icoon={<Clock color={tijdlijnKleuren.tijdTekst} size={13} />}
              label={t('taak.minutenLabel', { aantal: taak.minuten })}>
              {t('taak.minuten', { aantal: taak.minuten })}
            </Chip>
          ) : null}
        </View>

        {taak.stappen.length > 0 ? (
          <Card style={styles.kaart}>
            <Tekst style={styles.kaartTitel} accessibilityRole="header">
              {t('taak.watDoen')}
            </Tekst>
            {taak.stappen.map((stap, i) => (
              <View key={i} style={styles.stap}>
                <View style={styles.stapNummer} accessible={false}>
                  <Tekst style={styles.stapNummerTekst}>{i + 1}</Tekst>
                </View>
                <Tekst style={styles.stapTekst}>{stap[taal]}</Tekst>
              </View>
            ))}
          </Card>
        ) : null}

        {taak.waarom ? (
          <Card style={styles.kaart}>
            <Tekst style={styles.kaartTitel} accessibilityRole="header">
              {t('taak.waarom')}
            </Tekst>
            <Tekst style={styles.uitleg}>{taak.waarom[taal]}</Tekst>
          </Card>
        ) : null}

        {taak.vragen.length > 0 ? (
          <Card style={styles.kaart}>
            <View style={styles.kaartKop}>
              <Tekst style={styles.kaartTitel} accessibilityRole="header">
                {t('taak.vragen')}
              </Tekst>
              <CircleHelp color={kleuren.paarsAccent} size={20} />
            </View>
            {taak.vragen.map((vraag, i) => (
              <Tekst key={i} style={styles.uitleg}>
                {`•  ${vraag[taal]}`}
              </Tekst>
            ))}
            {vragenToegevoegd ? (
              <Bevestiging tekst={t('taak.vragenToegevoegd')} />
            ) : (
              <Pressable onPress={voegVragenToeAanLijst} accessibilityRole="button" style={styles.link}>
                <Plus color={kleuren.paarsAccent} size={16} />
                <Tekst style={styles.linkTekst}>{t('taak.vragenToevoegen')}</Tekst>
              </Pressable>
            )}
          </Card>
        ) : null}

        {herinnering ? (
          <View style={styles.herinnering}>
            <Calendar color={kleuren.paarsAccent} size={18} />
            <Tekst style={styles.herinneringTekst}>
              {[t('taak.herinnering', { datum: langeDatum(herinnering, taal) }), inAgenda ? t('taak.inAgenda') : null].filter(Boolean).join(' ')}
            </Tekst>
          </View>
        ) : null}

        {taak.bron ? (
          <View style={styles.bronKaart}>
            <BookOpen color={zwangerKleuren.groenblauwDonker} size={20} />
            <View style={styles.bronTekst}>
              <Tekst style={styles.bronTitel}>{t('taak.bronTitel')}</Tekst>
              <Tekst style={styles.bron}>
                {`${t('taak.bron')} `}
                <Tekst
                  style={styles.bronLink}
                  accessibilityRole="link"
                  onPress={() => taak.bron && Linking.openURL(taak.bron.url)}>
                  {taak.bron.naam}
                </Tekst>
              </Tekst>
            </View>
          </View>
        ) : null}

        <MeldFout over={taak.id} />
      </ScrollView>

      <TaakActies taak={taak} herinnering={herinnering} />
    </View>
  );
}

type ChipProps = {
  achtergrond: string;
  kleur: string;
  icoon?: ReactNode;
  /** Voorleestekst als die anders is dan de tekst, bv. "Duurt ongeveer 10 minuten" voor "± 10 min". */
  label?: string;
  children: ReactNode;
};

/** Klein gekleurd label onder de titel: soort, week of tijd. */
function Chip({ achtergrond, kleur, icoon, label, children }: ChipProps) {
  return (
    <View style={[styles.chip, { backgroundColor: achtergrond }]} accessible accessibilityLabel={label}>
      {icoon}
      <Tekst style={[styles.chipTekst, { color: kleur }]}>{children}</Tekst>
    </View>
  );
}

const styles = StyleSheet.create({
  scherm: {
    flex: 1,
    backgroundColor: kleuren.kaart,
  },
  leeg: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  inhoud: {
    paddingTop: 4,
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 14,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  chipTekst: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 12,
  },
  kaart: {
    gap: 10,
    padding: 18,
    borderRadius: 24,
  },
  kaartKop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  kaartTitel: {
    flexShrink: 1,
    fontFamily: lettertypen.tekstVet,
    fontSize: 16,
    color: kleuren.aubergine,
  },
  stap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stapNummer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kleuren.lilaLicht,
  },
  stapNummerTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.paarsAccent,
  },
  stapTekst: {
    flex: 1,
    fontFamily: lettertypen.tekst,
    fontSize: 15,
    lineHeight: 21,
    color: kleuren.aubergine,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    lineHeight: 21,
    color: tijdlijnKleuren.tekstDonker,
  },
  link: {
    minHeight: 44,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  linkTekst: {
    flexShrink: 1,
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 14,
    color: kleuren.paarsAccent,
  },
  herinnering: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: kleuren.lilaLicht,
  },
  herinneringTekst: {
    flex: 1,
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 19,
    color: kleuren.paarsDonker,
  },
  bronKaart: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: zwangerKleuren.groenblauwLicht,
  },
  bronTekst: {
    flex: 1,
    gap: 2,
  },
  bronTitel: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 14,
    color: zwangerKleuren.groenblauwDonker,
  },
  bron: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 19,
    color: zwangerKleuren.groenblauwDonker,
  },
  bronLink: {
    fontFamily: lettertypen.tekstVet,
    textDecorationLine: 'underline',
  },
});
