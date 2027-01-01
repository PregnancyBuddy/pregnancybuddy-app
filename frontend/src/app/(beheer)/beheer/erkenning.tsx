/** Buddy's erkennen: de beheerder belt de vzw, en keurt de buddy dan goed (met activatiecode) of weigert. */
import { Check, Lock } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BeheerKnop, BeheerPagina, DataTable, InfoBalk, StatusBadge, type BadgeKleur, type Kolom } from '@/components/beheer';
import { badgeKleuren, kleuren, knopHoogte, lettertypen } from '@/constants/theme';
import { useBeheer } from '@/hooks/useBeheer';
import type { Erkenning } from '@/services/beheerder';
import { dagEnMaand } from '@/utils/datum';

const STATUS: Record<Erkenning['status'], { tekst: string; kleur: BadgeKleur }> = {
  in_afwachting: { tekst: 'In afwachting', kleur: 'geel' },
  erkend: { tekst: 'Erkend', kleur: 'groen' },
  geweigerd: { tekst: 'Geweigerd', kleur: 'rood' },
};

export default function ErkenningScherm() {
  const { data, zetGebeld, keurBuddyGoed, weigerBuddy } = useBeheer();

  const kolommen: Kolom<Erkenning>[] = [
    { titel: 'Naam', flex: 0.8, toon: (e) => <Text style={styles.naam}>{e.naam}</Text> },
    { titel: 'Vzw', flex: 1.1, toon: (e) => e.vzw },
    { titel: 'Aangemeld', flex: 0.9, toon: (e) => dagEnMaand(e.aangemeld) },
    {
      titel: 'Bij vzw',
      flex: 1.1,
      toon: (e) => (
        <Pressable
          role="checkbox"
          aria-checked={e.bijVzwBevestigd}
          accessibilityLabel={`${e.naam}: vzw gebeld`}
          disabled={e.status !== 'in_afwachting'}
          onPress={() => zetGebeld(e.id, !e.bijVzwBevestigd)}
          style={({ pressed }) => [styles.gebeld, pressed && styles.ingedrukt]}>
          <Check size={16} color={e.bijVzwBevestigd ? badgeKleuren.groen.tekst : kleuren.paarsAccent} />
          <Text style={[styles.gebeldTekst, e.bijVzwBevestigd && styles.gebeldKlaar]}>
            {e.bijVzwBevestigd ? 'Gebeld' : 'Nog bellen'}
          </Text>
        </Pressable>
      ),
    },
    {
      titel: 'Status',
      toon: (e) => <StatusBadge tekst={STATUS[e.status].tekst} kleur={STATUS[e.status].kleur} />,
    },
    {
      titel: 'Actie',
      flex: 3.4,
      toon: (e) =>
        e.status === 'in_afwachting' ? (
          <View style={styles.acties}>
            <BeheerKnop
              titel="Goedkeuren + code mailen"
              accessibilityLabel={`${e.naam} goedkeuren en code mailen`}
              onPress={() => keurBuddyGoed(e.id)}
            />
            <BeheerKnop
              titel="Weigeren"
              variant="randGevaar"
              accessibilityLabel={`${e.naam} weigeren`}
              onPress={() => weigerBuddy(e.id)}
            />
          </View>
        ) : (
          <Text style={styles.klaar}>{e.status === 'erkend' ? 'Activatiecode gemaild' : 'Geen code gestuurd'}</Text>
        ),
    },
  ];

  return (
    <BeheerPagina titel="Buddy's erkennen">
      <InfoBalk icoon={Lock} tekst="Bel de vzw. Klopt het? Dan mailen wij de buddy een activatiecode." />
      <DataTable
        kolommen={kolommen}
        rijen={data?.erkenningen ?? []}
        sleutel={(e) => e.id}
        leegTekst="Er wachten geen buddy's op erkenning."
        minBreedte={940}
      />
    </BeheerPagina>
  );
}

const styles = StyleSheet.create({
  naam: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.aubergine,
  },
  gebeld: {
    minHeight: knopHoogte,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  gebeldTekst: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 14,
    color: kleuren.paarsAccent,
  },
  gebeldKlaar: {
    color: badgeKleuren.groen.tekst,
  },
  ingedrukt: {
    opacity: 0.7,
  },
  acties: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  klaar: {
    fontFamily: lettertypen.tekstMedium,
    fontSize: 14,
    color: kleuren.tekstGrijs,
  },
});
