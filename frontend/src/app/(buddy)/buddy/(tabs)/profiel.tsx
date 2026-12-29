/** Buddy-08: Mijn profiel. Hoe ik help, info, afmelden en account verwijderen. */
// GDPR: log nooit profielgegevens.
import { router, useFocusEffect } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Card, FormulierScherm, GradientHeader } from '@/components/ui';
import { kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { haalProfiel, wisBuddyGegevens, type BuddyProfiel } from '@/services/buddy';
import { bevestig } from '@/utils/bevestig';
import { dagMaand } from '@/utils/buddyDatum';
import { korteWeekdag, naarIso, plusDagen, vanIso } from '@/utils/datum';

/** Rode tekst voor "Account verwijderen", zoals in het prototype. */
const ROOD = '#B3261E';
/** Een maandag: index 0 in vrijeDagen is maandag, 6 is zondag. */
const EEN_MAANDAG = '2026-11-30';

export default function BuddyProfielTab() {
  const { t, i18n } = useTranslation();
  const { gebruiker, meldAf, verwijderAccount: verwijderLogin } = useAuth();
  const [profiel, setProfiel] = useState<BuddyProfiel | null>(null);
  const [verwijderen, setVerwijderen] = useState(false);

  // Opnieuw laden als de tab in beeld komt, zodat latere wijzigingen meteen zichtbaar zijn.
  useFocusEffect(
    useCallback(() => {
      let gemonteerd = true;
      haalProfiel().then((gevonden) => {
        if (gemonteerd) setProfiel(gevonden);
      });
      return () => {
        gemonteerd = false;
      };
    }, []),
  );

  function naarWelkom() {
    // Eerst alle schermen sluiten, zodat de terugknop niet terug naar het buddygedeelte gaat.
    if (router.canDismiss()) router.dismissAll();
    router.replace('/welkom');
  }

  async function afmelden() {
    await meldAf();
    naarWelkom();
  }

  async function verwijderAccount() {
    const zeker = await bevestig(
      t('buddyProfiel.verwijderTitel'),
      t('buddyProfiel.verwijderUitleg'),
      t('buddyProfiel.verwijderKnop'),
    );
    if (!zeker) return;
    setVerwijderen(true);
    try {
      // Eerst het login-account (dat meldt ook af), dan wat we van deze buddy bewaarden. Zonder login enkel dat laatste.
      if (gebruiker && !(await verwijderLogin()).ok) throw new Error('verwijderen');
      if (!(await wisBuddyGegevens(gebruiker?.id)).ok) throw new Error('verwijderen');
      naarWelkom();
    } catch {
      setVerwijderen(false);
      Alert.alert(t('buddyProfiel.verwijderen'), t('buddyProfiel.verwijderFout'));
    }
  }

  function aanpassenVolgt(titel: string) {
    Alert.alert(titel, t('buddyProfiel.aanpassenVolgt'));
  }

  const hulpTekst = profiel?.hulp.map((soort) => t(`hulp.soort.${soort}`)).join(', ');
  const dagenTekst = [...(profiel?.vrijeDagen ?? [])]
    .sort((a, b) => a - b)
    .map((dag) => korteWeekdag(naarIso(plusDagen(vanIso(EEN_MAANDAG), dag)), i18n.language))
    .join(', ');

  return (
    <FormulierScherm header={<GradientHeader title={t('buddyProfiel.titel')} />} bottomBar={null}>
      {!profiel || verwijderen ? (
        <ActivityIndicator style={styles.laadIndicator} color={kleuren.paarsAccent} />
      ) : (
        <>
          <View style={styles.kop}>
            <View style={styles.avatar} accessible={false} importantForAccessibility="no-hide-descendants">
              <AppText style={styles.avatarLetter}>{profiel.voornaam.charAt(0).toLocaleUpperCase()}</AppText>
            </View>
            <View style={styles.kopTekst}>
              <AppText variant="subtitle" style={styles.naam} accessibilityRole="header">
                {profiel.voornaam}
              </AppText>
              <View style={styles.erkend}>
                <AppText style={styles.erkendTekst}>
                  {t('buddyProfiel.erkend', { datum: dagMaand(profiel.erkendOp, i18n.language) })}
                </AppText>
              </View>
            </View>
          </View>

          <AppText variant="subtitle" style={styles.sectieTitel} accessibilityRole="header">
            {t('buddyProfiel.hoeIkHelp')}
          </AppText>
          <Card style={styles.groep}>
            <Rij label={t('buddyProfiel.gemeente')} waarde={profiel.gemeente} onPress={() => aanpassenVolgt(t('buddyProfiel.gemeente'))} />
            <Rij
              label={t('buddyProfiel.waarmee')}
              waarde={hulpTekst || t('buddyProfiel.nogNiets')}
              onPress={() => aanpassenVolgt(t('buddyProfiel.waarmee'))}
            />
            <Rij
              label={t('buddyProfiel.wanneer')}
              waarde={dagenTekst || t('buddyProfiel.nogNiets')}
              onPress={() => aanpassenVolgt(t('buddyProfiel.wanneer'))}
              laatste
            />
          </Card>

          <AppText variant="subtitle" style={styles.sectieTitel} accessibilityRole="header">
            {t('buddyProfiel.info')}
          </AppText>
          <Card style={styles.groep}>
            <Rij
              titel={t('buddyProfiel.gedragscode')}
              onPress={() => router.push({ pathname: '/buddy/gedragscode', params: { lezen: '1' } })}
            />
            <Rij
              titel={t('buddyProfiel.nieuws')}
              onPress={() => Alert.alert(t('buddyHulp.nieuwsTitel'), t('buddyHulp.nieuwsVolgt'))}
              laatste
            />
          </Card>

          <Card style={[styles.groep, styles.laatsteGroep]}>
            <Rij titel={t('buddyProfiel.afmelden')} onPress={afmelden} />
            <Rij titel={t('buddyProfiel.verwijderen')} onPress={verwijderAccount} kleur={ROOD} laatste />
          </Card>
        </>
      )}
    </FormulierScherm>
  );
}

type RijProps = { onPress: () => void; laatste?: boolean } & (
  | { label: string; waarde: string; titel?: never; kleur?: never }
  | { titel: string; kleur?: string; label?: never; waarde?: never }
);

/** Rij in een witte kaart: klein label met vette waarde, of enkel een titel. Met een pijltje rechts. */
function Rij({ label, waarde, titel, kleur, onPress, laatste = false }: RijProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label ? `${label} ${waarde}` : titel}
      style={({ pressed }) => [styles.rij, !laatste && styles.rijLijn, pressed && styles.ingedrukt]}>
      <View style={styles.rijTekst}>
        {label ? (
          <>
            <AppText variant="caption" color={kleuren.tekstGrijs}>
              {label}
            </AppText>
            <AppText style={styles.waarde}>{waarde}</AppText>
          </>
        ) : (
          <AppText style={[styles.titel, kleur ? { color: kleur } : null]}>{titel}</AppText>
        )}
      </View>
      <ChevronRight size={20} color={kleuren.grijsLicht} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  laadIndicator: {
    marginTop: 36,
  },
  kop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kleuren.lilaLicht,
  },
  avatarLetter: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 28,
    lineHeight: 34,
    color: kleuren.paarsAccent,
  },
  kopTekst: {
    flex: 1,
    alignItems: 'flex-start',
    gap: 6,
  },
  naam: {
    fontSize: 22,
    lineHeight: 28,
  },
  erkend: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: zwangerKleuren.groenblauwLicht,
  },
  erkendTekst: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 13,
    lineHeight: 18,
    color: zwangerKleuren.groenblauwTekst,
  },
  sectieTitel: {
    marginTop: 8,
    color: kleuren.tekstGrijs,
  },
  groep: {
    paddingVertical: 0,
    paddingHorizontal: 20,
    borderRadius: 24,
  },
  laatsteGroep: {
    marginTop: 4,
  },
  rij: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  rijLijn: {
    borderBottomWidth: 1,
    borderBottomColor: zwangerKleuren.randLicht,
  },
  ingedrukt: {
    opacity: 0.6,
  },
  rijTekst: {
    flex: 1,
    gap: 2,
  },
  waarde: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 16,
    lineHeight: 22,
    color: kleuren.aubergine,
  },
  titel: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 16,
    lineHeight: 22,
    color: kleuren.aubergine,
  },
});
