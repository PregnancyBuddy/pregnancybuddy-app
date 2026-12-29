/**
 * Buddy-06: gedragscode, volledig scherm zonder tabbalk.
 * Verschijnt de eerste keer dat de buddy op "Aanvraag aanvaarden" tikt. Na akkoord gaat ze terug
 * naar de aanvraag; dat scherm aanvaardt ze dan (zie aanvraag/[id].tsx).
 * Met ?lezen=1 (vanuit Profiel) enkel om te herlezen: geen vinkje en geen knop.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { Clock3, Gift, Heart, Lock, ShieldCheck, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText, BottomBar, FormulierScherm, GradientHeader, Vinkvak } from '@/components/ui';
import { kleuren, zwangerKleuren } from '@/constants/theme';
import { aanvaardGedragscode } from '@/services/buddy';

const REGELS = [
  { sleutel: 'medisch', icoon: ShieldCheck },
  { sleutel: 'privacy', icoon: Lock },
  { sleutel: 'afspraak', icoon: Clock3 },
  { sleutel: 'grenzen', icoon: Heart },
  { sleutel: 'geld', icoon: Gift },
] as const satisfies readonly { sleutel: string; icoon: LucideIcon }[];

export default function BuddyGedragscode() {
  const { t } = useTranslation();
  // Gezet als we hier komen vanuit een aanvraag; dan aanvaardt dat scherm ze na het akkoord.
  const { aanvraag, lezen } = useLocalSearchParams<{ aanvraag?: string; lezen?: string }>();
  const alleenLezen = lezen === '1';
  const [akkoord, setAkkoord] = useState(false);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState(false);

  function terug() {
    if (router.canGoBack()) router.back();
    else router.replace(alleenLezen ? '/buddy/profiel' : '/buddy/aanvragen');
  }

  async function bevestigAkkoord() {
    if (!akkoord || bezig) return;
    setBezig(true);
    setFout(false);
    try {
      const resultaat = await aanvaardGedragscode();
      if (!resultaat.ok) throw new Error('gedragscode');
      terug();
    } catch {
      setFout(true);
      setBezig(false);
    }
  }

  return (
    <FormulierScherm
      header={
        <GradientHeader
          title={t('buddyGedragscode.titel')}
          subtitle={t('buddyGedragscode.ondertitel')}
          onBack={terug}
          backLabel={t(alleenLezen ? 'algemeen.terug' : 'buddyGedragscode.terug')}
        />
      }
      bottomBar={
        alleenLezen ? null : (
        <BottomBar
          knopTitel={
            !akkoord
              ? t('buddyGedragscode.eerstAanvinken')
              : t(aanvraag ? 'buddyGedragscode.akkoord' : 'buddyGedragscode.akkoordZonderAanvraag')
          }
          onKnop={bevestigAkkoord}
          knopUit={!akkoord}
          bezig={bezig}
          fout={fout ? t('buddyGedragscode.fout') : undefined}
        />
        )
      }>
      <View>
        {REGELS.map(({ sleutel, icoon: Icoon }) => (
          <View key={sleutel} style={styles.regel} accessible>
            <View style={styles.icoonVak}>
              <Icoon size={20} color={kleuren.paarsAccent} />
            </View>
            <View style={styles.regelTekst}>
              <AppText variant="subtitle">{t(`buddyGedragscode.${sleutel}Titel`)}</AppText>
              <AppText variant="body">{t(`buddyGedragscode.${sleutel}Tekst`)}</AppText>
            </View>
          </View>
        ))}
      </View>
      {alleenLezen ? null : (
        <Vinkvak checked={akkoord} onChange={setAkkoord} label={t('buddyGedragscode.vinkje')} />
      )}
    </FormulierScherm>
  );
}

const styles = StyleSheet.create({
  regel: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: zwangerKleuren.randLicht,
  },
  icoonVak: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kleuren.lilaLicht,
  },
  regelTekst: {
    flex: 1,
    gap: 2,
  },
});
