/** Wit paneel onderaan V04: afvinken (of ongedaan maken) en de knoppen "Andere datum", "Later" en "Niet voor mij". */
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bevestiging, DatumKiezer, NietVerbonden, Tekst } from '@/components/ui';
import { kleuren, lettertypen, schaduwen, zwangerKleuren } from '@/constants/theme';
import type { Taak } from '@/data/taken';
import { useTijdlijn } from '@/hooks/useTijdlijn';
import { GEBRUIK_NEP } from '@/services/api';
import { langeDatum, naarIso, plusDagen, vandaag } from '@/utils/datum';

type Actie = 'datum' | 'later' | 'verborgen';

type TaakActiesProps = {
  taak: Taak;
  /** Wanneer de taak nu gepland is ("2026-12-21"): daar opent de kalender. */
  herinnering: string | null;
};

export function TaakActies({ taak, herinnering }: TaakActiesProps) {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { zetKlaar, wijzigTaak } = useTijdlijn();
  // Welke knoppen al gebruikt zijn: die tonen hun bevestiging in plaats van de knop.
  const [gedaan, setGedaan] = useState<Actie[]>([]);
  const [kiest, setKiest] = useState(false);

  function doe(actie: Actie) {
    if (actie === 'datum') return setKiest(true);
    if (actie === 'later') wijzigTaak(taak.id, { uitgesteldTot: naarIso(plusDagen(vandaag(), 3)) });
    if (actie === 'verborgen') wijzigTaak(taak.id, { verborgen: true });
    setGedaan((oud) => [...oud, actie]);
  }

  function kiesDatum(deadline: string) {
    wijzigTaak(taak.id, { deadline });
    setKiest(false);
    setGedaan((oud) => [...oud, 'datum']);
  }

  const bevestiging: Record<Actie, string> = {
    datum: t('taak.nieuweDeadline', { datum: taak.deadline ? langeDatum(taak.deadline, i18n.language) : '' }),
    later: t('taak.laterBevestiging'),
    verborgen: t('taak.verborgenBevestiging'),
  };
  const knoppen: { actie: Actie; label: string }[] = [
    { actie: 'datum', label: t('taak.andereDatum') },
    { actie: 'later', label: t('taak.later') },
    { actie: 'verborgen', label: t('taak.nietVoorMij') },
  ];
  const open = knoppen.filter((k) => !gedaan.includes(k.actie));

  return (
    <View style={[styles.paneel, { paddingBottom: Math.max(20, insets.bottom + 8) }]}>
      {taak.klaar ? (
        <Pressable
          onPress={() => zetKlaar(taak.id, false)}
          accessibilityRole="button"
          accessibilityState={{ checked: true }}
          style={styles.afgevinkt}>
          <Tekst style={styles.afgevinktTekst}>{t('taak.afgevinkt')}</Tekst>
        </Pressable>
      ) : (
        <Pressable
          onPress={() => zetKlaar(taak.id, true)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.afvinken, pressed && styles.ingedrukt]}>
          <Check color={kleuren.kaart} size={20} strokeWidth={2.6} />
          <Tekst style={styles.afvinkenTekst}>{t('taak.afvinken')}</Tekst>
        </Pressable>
      )}

      {gedaan.map((actie) => (
        <Bevestiging key={actie} tekst={bevestiging[actie]} />
      ))}

      {/* De server kent deze keuzes nog niet: ze staan enkel op de gsm. */}
      {gedaan.length > 0 && !GEBRUIK_NEP ? <NietVerbonden /> : null}
      {kiest ? <DatumKiezer waarde={herinnering ?? naarIso(vandaag())} onKies={kiesDatum} onSluit={() => setKiest(false)} /> : null}

      {open.length > 0 && !kiest ? (
        <View style={styles.rij}>
          {open.map((k) => (
            <Pressable
              key={k.actie}
              onPress={() => doe(k.actie)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.kleineKnop, pressed && styles.ingedrukt]}>
              <Tekst style={styles.kleineKnopTekst}>{k.label}</Tekst>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  paneel: {
    paddingTop: 14,
    paddingHorizontal: 20,
    gap: 10,
    backgroundColor: kleuren.kaart,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    shadowColor: kleuren.aubergine,
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 12,
  },
  afvinken: {
    minHeight: 54,
    paddingVertical: 12,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 999,
    backgroundColor: kleuren.paarsDonker,
    ...schaduwen.kaart,
  },
  afvinkenTekst: {
    flexShrink: 1,
    textAlign: 'center',
    fontFamily: lettertypen.tekstVet,
    fontSize: 16,
    color: kleuren.kaart,
  },
  afgevinkt: {
    minHeight: 54,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: zwangerKleuren.groenblauw,
    backgroundColor: zwangerKleuren.groenblauwHalo,
  },
  afgevinktTekst: {
    textAlign: 'center',
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
    color: zwangerKleuren.groenblauwDonker,
  },
  // Naast elkaar; past een tekst niet, dan gaat de knop naar de volgende regel.
  rij: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  kleineKnop: {
    flexGrow: 1,
    minWidth: '30%',
    maxWidth: '100%',
    minHeight: 44,
    paddingVertical: 8,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: zwangerKleuren.randLicht,
  },
  kleineKnopTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 13,
    color: kleuren.paarsAccent,
    textAlign: 'center',
  },
  ingedrukt: {
    opacity: 0.8,
  },
});
