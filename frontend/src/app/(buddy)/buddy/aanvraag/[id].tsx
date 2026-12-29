/**
 * Buddy-04: detail van één aanvraag, met aanvaarden. Volledig scherm zonder tabbalk. Naam en adres pas na aanvaarden (privacy).
 * De eerste keer toont "Aanvraag aanvaarden" eerst de gedragscode (buddy-06); na akkoord aanvaarden we hier meteen.
 */
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { CircleCheck, Clock3, Lock, MapPin, TriangleAlert } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText, BottomBar, Card, FormulierScherm, GradientHeader, Melding } from '@/components/ui';
import { kleuren } from '@/constants/theme';
import { aanvaardAanvraag, haalAanvraag, heeftGedragscodeAanvaard, type Aanvraag } from '@/services/buddy';
import { bevestig } from '@/utils/bevestig';
import { buddyLangeDatum } from '@/utils/datum';

const TRIMESTER_TITELS = {
  1: 'buddyAanvragen.trimester.een',
  2: 'buddyAanvragen.trimester.twee',
  3: 'buddyAanvragen.trimester.drie',
} as const satisfies Record<Aanvraag['trimester'], string>;

type Fout = 'nietBeschikbaar' | 'fout';

export default function BuddyAanvraagDetail() {
  const { t, i18n } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  // Onthoudt voor welke id we geladen hebben: zo zie je nooit even de vorige aanvraag als je een andere opent.
  const [geladen, setGeladen] = useState<{ id: string; aanvraag: Aanvraag | null } | null>(null);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<Fout>();
  // Id van de aanvraag waarvoor we naar de gedragscode gingen; bij terugkomen aanvaarden we die als ze akkoord ging.
  const wachtOpGedragscode = useRef<string | null>(null);

  const laden = geladen?.id !== id;
  const aanvraag = laden ? null : geladen.aanvraag;

  useEffect(() => {
    let gemonteerd = true;
    haalAanvraag(id)
      .catch(() => undefined)
      .then((gevonden) => {
        if (!gemonteerd) return;
        setGeladen({ id, aanvraag: gevonden ?? null });
        setFout(undefined);
      });
    return () => {
      gemonteerd = false;
    };
  }, [id]);

  function terug() {
    if (router.canGoBack()) router.back();
    else router.replace('/buddy/aanvragen');
  }

  const voerAanvaardenUit = useCallback(async (aanvraagId: string) => {
    setBezig(true);
    setFout(undefined);
    try {
      const resultaat = await aanvaardAanvraag(aanvraagId);
      if (resultaat.ok) setGeladen({ id: resultaat.data.id, aanvraag: resultaat.data });
      else setFout('nietBeschikbaar');
    } catch {
      setFout('fout');
    } finally {
      setBezig(false);
    }
  }, []);

  // Terug van de gedragscode: akkoord gegeven? Dan is dat de bevestiging en aanvaarden we meteen.
  useFocusEffect(
    useCallback(() => {
      const aanvraagId = wachtOpGedragscode.current;
      if (!aanvraagId) return;
      wachtOpGedragscode.current = null;
      if (heeftGedragscodeAanvaard()) voerAanvaardenUit(aanvraagId);
    }, [voerAanvaardenUit]),
  );

  async function aanvaard() {
    if (!aanvraag) return;
    if (!heeftGedragscodeAanvaard()) {
      wachtOpGedragscode.current = aanvraag.id;
      router.push({ pathname: '/buddy/gedragscode', params: { aanvraag: aanvraag.id } });
      return;
    }
    const zeker = await bevestig(t('buddyAanvraag.bevestigTitel'), t('buddyAanvraag.bevestigUitleg'), t('buddyAanvraag.bevestigKnop'));
    if (!zeker) return;
    await voerAanvaardenUit(aanvraag.id);
  }

  const datum = aanvraag ? buddyLangeDatum(aanvraag.datum, i18n.language) : '';
  const isAanvaard = aanvraag?.status === 'aanvaard';
  // Na "niet meer beschikbaar" heeft opnieuw proberen geen zin: dan enkel terug naar de lijst.
  const kanAanvaarden = aanvraag?.status === 'open' && fout !== 'nietBeschikbaar';

  return (
    <FormulierScherm
      header={
        <GradientHeader
          title={aanvraag ? t(`hulp.soort.${aanvraag.soort}`) : t('buddySchermen.tabs.aanvragen')}
          subtitle={
            aanvraag ? t('buddyAanvraag.ondertitel', { trimester: t(TRIMESTER_TITELS[aanvraag.trimester]) }) : undefined
          }
          onBack={terug}
          backLabel={t('buddyAanvraag.terugNaarAanvragen')}
        />
      }
      bottomBar={
        laden ? null : (
          <BottomBar
            knopTitel={t(kanAanvaarden ? 'buddyAanvraag.aanvaarden' : 'buddyAanvraag.terugNaarAanvragen')}
            onKnop={kanAanvaarden ? aanvaard : terug}
            bezig={bezig}
          />
        )
      }>
      {laden ? (
        <ActivityIndicator style={styles.laadIndicator} color={kleuren.paarsAccent} />
      ) : !aanvraag ? (
        <Card style={styles.kaart}>
          <AppText>{t('buddyAanvraag.nietGevonden')}</AppText>
        </Card>
      ) : (
        <>
          <Card style={styles.kaart}>
            <View style={styles.rij}>
              <Clock3 size={20} color={kleuren.paarsAccent} />
              <AppText variant="subtitle" style={styles.rijTekst}>
                {t('buddyAanvraag.moment', {
                  datum: datum.charAt(0).toLocaleUpperCase() + datum.slice(1),
                  van: aanvraag.van,
                  tot: aanvraag.tot,
                })}
              </AppText>
            </View>
            <View style={styles.rij}>
              <MapPin size={20} color={kleuren.paarsAccent} />
              <AppText variant="subtitle" style={styles.rijTekst}>
                {aanvraag.gemeente}
              </AppText>
            </View>
            <AppText variant="body">{aanvraag.omschrijving}</AppText>
          </Card>

          {isAanvaard ? (
            <Melding soort="groen" icoon={CircleCheck} voorlezen>
              {aanvraag.voornaam
                ? t('buddyAanvraag.aanvaard', { naam: aanvraag.voornaam })
                : t('buddyAanvraag.aanvaardZonderNaam')}
            </Melding>
          ) : (
            <Melding soort="lila" icoon={Lock}>
              {t('buddyAanvraag.privacy')}
            </Melding>
          )}

          {fout ? (
            <Melding soort="alarm" icoon={TriangleAlert} voorlezen>
              {t(`buddyAanvraag.${fout}`)}
            </Melding>
          ) : null}
        </>
      )}
    </FormulierScherm>
  );
}

const styles = StyleSheet.create({
  laadIndicator: {
    marginTop: 36,
  },
  kaart: {
    gap: 12,
    padding: 20,
    borderRadius: 24,
  },
  rij: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  rijTekst: {
    flex: 1,
  },
});
