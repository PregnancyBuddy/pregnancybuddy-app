/** Tabel "Recente activiteit": wanneer, wie, wat en waarover. */
import { Text, StyleSheet } from 'react-native';

import { kleuren, lettertypen } from '@/constants/theme';
import type { Activiteit } from '@/services/beheerder';
import { dagEnMaand } from '@/utils/datum';

import { BeheerKaart } from '../BeheerKaart';
import { DataTable, type Kolom } from '../DataTable';
import { KaartTitel } from './KaartTitel';

const KOLOMMEN: Kolom<Activiteit>[] = [
  { titel: 'Wanneer', toon: (a) => dagEnMaand(a.datum) },
  { titel: 'Wie', toon: (a) => <Text style={styles.wie}>{a.wie}</Text> },
  { titel: 'Actie', flex: 2.2, toon: (a) => a.actie },
  { titel: 'Over', flex: 1.6, toon: (a) => a.over },
];

export function RecenteActiviteit({ activiteit }: { activiteit: Activiteit[] }) {
  return (
    <BeheerKaart style={styles.kaart}>
      <KaartTitel titel="Recente activiteit" />
      <DataTable
        kader={false}
        kolommen={KOLOMMEN}
        rijen={activiteit}
        sleutel={(a) => a.id}
        leegTekst="Nog geen activiteit."
        minBreedte={600}
      />
    </BeheerKaart>
  );
}

const styles = StyleSheet.create({
  kaart: {
    gap: 4,
  },
  wie: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.aubergine,
  },
});
