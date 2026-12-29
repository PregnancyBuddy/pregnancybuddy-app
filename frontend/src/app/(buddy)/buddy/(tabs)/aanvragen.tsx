/** Buddy-03: open aanvragen tonen als lijst of als schematische kaart. */
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import { ChevronRight, Clock3, MapPin } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppText, Badge, Card } from '@/components/ui';
import { kleuren, lettertypen, homeVerloop } from '@/constants/theme';
import type { Aanvraag, BuddyProfiel, HulpSoort } from '@/services/buddy';
import { haalOpenAanvragen, haalProfiel } from '@/services/buddy';
import { dagMaand } from '@/utils/buddyDatum';
import { korteWeekdag } from '@/utils/datum';

type Weergave = 'lijst' | 'kaart';

const SOORT_TITELS = {
  boodschappen: 'buddyAanvragen.soort.boodschappen',
  poetsen: 'buddyAanvragen.soort.poetsen',
  begeleiding: 'buddyAanvragen.soort.begeleiding',
} as const satisfies Record<HulpSoort, string>;

const TRIMESTER_TITELS = {
  1: 'buddyAanvragen.trimester.een',
  2: 'buddyAanvragen.trimester.twee',
  3: 'buddyAanvragen.trimester.drie',
} as const satisfies Record<1 | 2 | 3, string>;

const PIN_POSITIES = [
  { left: '32%', top: '33%' },
  { left: '72%', top: '24%' },
  { left: '66%', top: '66%' },
];

export default function BuddyAanvragenScherm() {
  const { t, i18n } = useTranslation();
  const [weergave, setWeergave] = useState<Weergave>('lijst');
  const [aanvragen, setAanvragen] = useState<Aanvraag[]>([]);
  const [profiel, setProfiel] = useState<BuddyProfiel | null>(null);
  const [gekozenId, setGekozenId] = useState<string>();
  const [laden, setLaden] = useState(true);

  // Opnieuw laden telkens het scherm in beeld komt: een aanvaarde aanvraag is dan niet meer open.
  useFocusEffect(
    useCallback(() => {
      let gemonteerd = true;
      Promise.all([haalOpenAanvragen(), haalProfiel()])
        .then(([open, buddyProfiel]) => {
          if (!gemonteerd) return;
          setAanvragen(open);
          setProfiel(buddyProfiel);
          setGekozenId((huidig) => (open.some((aanvraag) => aanvraag.id === huidig) ? huidig : open[0]?.id));
        })
        .finally(() => {
          if (gemonteerd) setLaden(false);
        });
      return () => {
        gemonteerd = false;
      };
    }, []),
  );

  function openDetail(aanvraag: Aanvraag) {
    router.push({ pathname: '/buddy/aanvraag/[id]', params: { id: aanvraag.id } });
  }

  const gemeente = profiel?.gemeente ?? '';
  const voornaam = profiel?.voornaam ?? '';
  const geselecteerdeIndex = aanvragen.findIndex((aanvraag) => aanvraag.id === gekozenId);
  const geselecteerdeAanvraag = aanvragen[geselecteerdeIndex];

  return (
    <View style={styles.scherm}>
      <LinearGradient colors={homeVerloop.kleuren} locations={homeVerloop.posities} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.veiligeZone} edges={['top', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.inhoud}>
          <View style={styles.kopRij}>
            <AppText variant="body" color={kleuren.tekstGrijs}>
              {t('buddyAanvragen.groet', { naam: voornaam })}
            </AppText>
            <Badge label={t('buddyAanvragen.erkend')} kleur="mint" />
          </View>
          <AppText variant="title" style={styles.hoofdtitel}>
            {t('buddyAanvragen.titel')}
          </AppText>
          <View style={styles.locatieRij}>
            <MapPin size={18} color={kleuren.tekstGrijs} />
            <AppText variant="body" color={kleuren.tekstGrijs}>
              {t('buddyAanvragen.aantal', { gemeente, count: aanvragen.length })}
            </AppText>
          </View>

          <View style={styles.segment} accessibilityRole="tablist">
            {(['lijst', 'kaart'] as const).map((keuze) => {
              const actief = weergave === keuze;
              return (
                <Pressable
                  key={keuze}
                  onPress={() => setWeergave(keuze)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: actief }}
                  style={[styles.segmentKeuze, actief && styles.segmentActief]}>
                  <Text style={[styles.segmentTekst, actief && styles.segmentTekstActief]}>{t(`buddyAanvragen.${keuze}`)}</Text>
                </Pressable>
              );
            })}
          </View>

          {laden ? (
            <ActivityIndicator style={styles.laadIndicator} color={kleuren.paarsAccent} />
          ) : aanvragen.length === 0 ? (
            <Card>
              <AppText>{t('buddyAanvragen.geenAanvragen')}</AppText>
            </Card>
          ) : weergave === 'lijst' ? (
            <View style={styles.lijst}>
              {aanvragen.map((aanvraag) => (
                <AanvraagKaart
                  key={aanvraag.id}
                  aanvraag={aanvraag}
                  taal={i18n.language}
                  onBekijk={() => openDetail(aanvraag)}
                />
              ))}
            </View>
          ) : (
            <>
              <AanvragenKaart
                aanvragen={aanvragen}
                gemeente={gemeente}
                gekozenId={gekozenId}
                onKies={setGekozenId}
              />
              {geselecteerdeAanvraag ? (
                <KaartAanvraagRij
                  aanvraag={geselecteerdeAanvraag}
                  taal={i18n.language}
                  nummer={geselecteerdeIndex + 1}
                  onBekijk={() => openDetail(geselecteerdeAanvraag)}
                />
              ) : null}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function AanvraagKaart({ aanvraag, taal, onBekijk }: { aanvraag: Aanvraag; taal: string; onBekijk: () => void }) {
  const { t } = useTranslation();
  return (
    <Card style={styles.aanvraagKaart}>
      <View style={styles.kaartKop}>
        <AppText variant="subtitle" style={styles.aanvraagTitel}>
          {t(SOORT_TITELS[aanvraag.soort])}
        </AppText>
        <Badge label={t(TRIMESTER_TITELS[aanvraag.trimester])} kleur="lila" />
      </View>
      <View style={styles.tijdRij}>
        <Clock3 size={20} color={kleuren.tekstGrijs} />
        <AppText variant="body" style={styles.tijdTekst}>
          {t('buddyAanvragen.datumTijd', {
            dag: korteWeekdag(aanvraag.datum, taal),
            datum: dagMaand(aanvraag.datum, taal),
            van: aanvraag.van,
            tot: aanvraag.tot,
          })}
        </AppText>
      </View>
      <AppText variant="body" color={kleuren.tekstGrijs}>
        {aanvraag.omschrijving}
      </AppText>
      <Pressable onPress={onBekijk} accessibilityRole="button" style={styles.bekijkKnop}>
        <Text style={styles.bekijkTekst}>{t('buddyAanvragen.bekijken')}</Text>
        <ChevronRight size={20} color={kleuren.paarsAccent} />
      </Pressable>
    </Card>
  );
}

function AanvragenKaart({
  aanvragen,
  gemeente,
  gekozenId,
  onKies,
}: {
  aanvragen: Aanvraag[];
  gemeente: string;
  gekozenId?: string;
  onKies: (id: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.kaartGebied}>
      <View style={styles.kaartZoneMint} />
      <View style={styles.kaartZoneMintRechts} />
      <View style={styles.rivier} />
      <View style={[styles.weg, styles.wegHorizontaal]} />
      <View style={[styles.weg, styles.wegVerticaal]} />
      <View style={[styles.weg, styles.wegDiagonaal]} />
      <View style={styles.gemeenteLabel}>
        <Text style={styles.gemeenteTekst}>{gemeente.toLocaleUpperCase()}</Text>
      </View>
      <View style={styles.huidigeLocatieRing}>
        <View style={styles.huidigeLocatie} />
      </View>
      {aanvragen.map((aanvraag, index) => {
        const gekozen = aanvraag.id === gekozenId;
        const positie = PIN_POSITIES[index % PIN_POSITIES.length];
        return (
          <Pressable
            key={aanvraag.id}
            onPress={() => onKies(aanvraag.id)}
            accessibilityRole="button"
            accessibilityLabel={t('buddyAanvragen.markering', { nummer: index + 1, soort: t(SOORT_TITELS[aanvraag.soort]) })}
            style={[styles.pinHalo, gekozen ? styles.pinHaloGekozen : styles.pinHaloAnder, positie]}>
            <View style={[styles.pin, gekozen && styles.pinGekozen]}>
              <Text style={styles.pinNummer}>{index + 1}</Text>
            </View>
          </Pressable>
        );
      })}
      <View style={styles.kaartBijschrift}>
        <Text style={styles.kaartBijschriftTekst}>{t('buddyAanvragen.zones')}</Text>
      </View>
    </View>
  );
}

function KaartAanvraagRij({
  aanvraag,
  taal,
  nummer,
  onBekijk,
}: {
  aanvraag: Aanvraag;
  taal: string;
  nummer: number;
  onBekijk: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Pressable onPress={onBekijk} accessibilityRole="button">
      <Card style={styles.kaartRij}>
        <View style={styles.kaartNummer}>
            <Text style={styles.pinNummer}>{nummer}</Text>
        </View>
        <View style={styles.kaartRijTekst}>
          <AppText variant="subtitle">{t(SOORT_TITELS[aanvraag.soort])}</AppText>
          <AppText variant="body" color={kleuren.tekstGrijs}>
            {t('buddyAanvragen.kaartDatum', {
              dag: korteWeekdag(aanvraag.datum, taal),
              datum: dagMaand(aanvraag.datum, taal),
              van: aanvraag.van,
              afstand: '400 m',
            })}
          </AppText>
        </View>
        <ChevronRight size={22} color={kleuren.paarsAccent} />
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scherm: {
    flex: 1,
  },
  veiligeZone: {
    flex: 1,
  },
  inhoud: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    gap: 12,
  },
  kopRij: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  hoofdtitel: {
    fontSize: 30,
    lineHeight: 36,
  },
  locatieRij: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  segment: {
    minHeight: 62,
    flexDirection: 'row',
    padding: 5,
    borderRadius: 22,
    backgroundColor: '#F6E2EC',
  },
  segmentKeuze: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
  },
  segmentActief: {
    backgroundColor: kleuren.kaart,
    shadowColor: kleuren.aubergine,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 2,
  },
  segmentTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 16,
    color: kleuren.tekstGrijs,
  },
  segmentTekstActief: {
    color: kleuren.aubergine,
  },
  laadIndicator: {
    marginTop: 36,
  },
  lijst: {
    gap: 12,
  },
  aanvraagKaart: {
    gap: 10,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#E8DDF5',
    borderRadius: 24,
  },
  kaartKop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  aanvraagTitel: {
    flex: 1,
  },
  tijdRij: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tijdTekst: {
    flex: 1,
    color: '#453B60',
  },
  bekijkKnop: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
  },
  bekijkTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
    color: kleuren.paarsAccent,
  },
  kaartGebied: {
    height: 310,
    aspectRatio: 0.92,
    maxWidth: '100%',
    alignSelf: 'center',
    width: '100%',
    overflow: 'hidden',
    borderRadius: 26,
    backgroundColor: '#F0EBF8',
    borderWidth: 1,
    borderColor: '#E4D9F0',
  },
  kaartZoneMint: {
    position: 'absolute',
    left: '-12%',
    top: '37%',
    width: '34%',
    height: '22%',
    borderRadius: 24,
    backgroundColor: '#D5F0E9',
  },
  kaartZoneMintRechts: {
    position: 'absolute',
    right: '7%',
    top: '9%',
    width: '32%',
    height: '26%',
    borderRadius: 26,
    backgroundColor: '#D5F0E9',
  },
  rivier: {
    position: 'absolute',
    left: '-5%',
    bottom: '17%',
    width: '112%',
    height: '25%',
    borderRadius: 100,
    backgroundColor: '#CDE4F5',
    transform: [{ rotate: '-7deg' }],
  },
  weg: {
    position: 'absolute',
    backgroundColor: kleuren.kaart,
  },
  wegHorizontaal: {
    left: '-5%',
    top: '48%',
    width: '112%',
    height: 12,
  },
  wegVerticaal: {
    left: '31%',
    top: '-8%',
    width: 12,
    height: '116%',
  },
  wegDiagonaal: {
    right: '28%',
    top: '-10%',
    width: 12,
    height: '125%',
    transform: [{ rotate: '12deg' }],
  },
  gemeenteLabel: {
    position: 'absolute',
    left: '37%',
    top: '42%',
  },
  gemeenteTekst: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 12,
    color: '#8D84A2',
  },
  huidigeLocatieRing: {
    position: 'absolute',
    left: '50%',
    top: '57%',
    width: 48,
    height: 48,
    marginLeft: -24,
    marginTop: -24,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.82)',
    shadowColor: kleuren.aubergine,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 4,
  },
  huidigeLocatie: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#2D63B1',
    borderWidth: 2,
    borderColor: kleuren.kaart,
  },
  pinHalo: {
    position: 'absolute',
    width: 72,
    height: 72,
    marginLeft: -36,
    marginTop: -36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 36,
  },
  // Elke halo in de kleur van zijn speld, zoals in buddy-03b: paars voor de gekozen, groenblauw voor de andere.
  pinHaloGekozen: {
    backgroundColor: 'rgba(91,63,160,0.16)',
  },
  pinHaloAnder: {
    backgroundColor: 'rgba(39,159,155,0.18)',
  },
  pin: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#279F9B',
    borderWidth: 3,
    borderColor: kleuren.kaart,
  },
  pinGekozen: {
    backgroundColor: kleuren.paarsAccent,
  },
  pinNummer: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 16,
    color: kleuren.kaart,
  },
  kaartBijschrift: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.94)',
  },
  kaartBijschriftTekst: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 12,
    color: kleuren.tekstGrijs,
  },
  kaartRij: {
    minHeight: 86,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#E8DDF5',
    borderRadius: 24,
  },
  kaartNummer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kleuren.paarsAccent,
  },
  kaartRijTekst: {
    flex: 1,
    gap: 2,
  },
});