/** Scherm V10 Hulp vragen: praktische hulp van een buddy (met een vrij moment) of een vraag aan een vroedvrouw. */
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { PraktischeHulp } from '@/components/hulp/PraktischeHulp';
import { VroedvrouwKeuze } from '@/components/hulp/VroedvrouwKeuze';
import { SchermMetBalk } from '@/components/SchermMetBalk';
import { Tekst, useGroteTekst } from '@/components/ui';
import { kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { useLokaal } from '@/hooks/useLokaal';
import { HULPSOORTEN } from '@/services/hulp';
import { berekenVoortgang } from '@/utils/zwangerschapsweek';

const KEUZES = ['praktisch', 'vraag'] as const;

export default function HulpVragenScherm() {
  const { t } = useTranslation();
  const { uitgerekend } = useAuth();
  const groot = useGroteTekst();
  // Vanuit V20: dezelfde soort hulp, en bij "Andere buurt" een leeg postcodeveld.
  const params = useLocalSearchParams<{ soort?: string; buurt?: string }>();
  const [bewaard, bewaarPostcode] = useLokaal('postcode');
  const [postcode, setPostcode] = useState(params.buurt === 'andere' ? '' : bewaard);
  const [keuze, setKeuze] = useState<(typeof KEUZES)[number]>('praktisch');
  const week = uitgerekend ? berekenVoortgang(uitgerekend).week : 1;

  function wijzigPostcode(nieuw: string) {
    setPostcode(nieuw);
    if (nieuw.length === 4) bewaarPostcode(nieuw);
  }

  return (
    <SchermMetBalk titel={t('hulpVragen.titel')} ondertitel={t('hulpVragen.ondertitel')} terugNaar="/hulp">
      <View style={[styles.keuzes, groot && styles.onderElkaar]} accessibilityLabel={t('hulpVragen.soortHulp')}>
        {KEUZES.map((k) => {
          const gekozen = k === keuze;
          return (
            <Pressable
              key={k}
              onPress={() => setKeuze(k)}
              accessibilityRole="button"
              accessibilityState={{ selected: gekozen }}
              style={[styles.keuze, groot && styles.volleBreedte, gekozen && styles.gekozen]}>
              <Tekst style={[styles.titel, gekozen && styles.wit]}>{t(`hulpVragen.${k}`)}</Tekst>
              <Tekst style={[styles.uitleg, gekozen && styles.wit]}>{t(`hulpVragen.${k}Uitleg`)}</Tekst>
            </Pressable>
          );
        })}
      </View>

      {keuze === 'praktisch' ? (
        <PraktischeHulp
          week={week}
          postcode={postcode}
          onPostcode={wijzigPostcode}
          beginSoort={HULPSOORTEN.find((s) => s === params.soort) ?? 'boodschappen'}
        />
      ) : (
        <VroedvrouwKeuze postcode={postcode} onPostcode={wijzigPostcode} />
      )}
    </SchermMetBalk>
  );
}

const styles = StyleSheet.create({
  keuzes: {
    flexDirection: 'row',
    gap: 10,
  },
  onderElkaar: {
    flexDirection: 'column',
  },
  keuze: {
    flex: 1,
    minHeight: 64,
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: zwangerKleuren.randLicht,
    backgroundColor: kleuren.kaart,
  },
  // In een kolom mag flex: 1 niet: dan klapt de hoogte dicht.
  volleBreedte: {
    flex: 0,
    flexBasis: 'auto',
  },
  gekozen: {
    borderColor: kleuren.paarsDonker,
    backgroundColor: kleuren.paarsDonker,
  },
  titel: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 15,
    color: kleuren.aubergine,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 12,
    color: kleuren.tekstGrijs,
  },
  wit: {
    color: kleuren.kaart,
  },
});
