/** Meldingen over buddy's en taken: links de lijst, rechts het detail van de gekozen melding. */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BeheerPagina } from '@/components/beheer';
import { MeldingDetail } from '@/components/beheer/meldingen/MeldingDetail';
import { MeldingLijst } from '@/components/beheer/meldingen/MeldingLijst';
import { useBeheer } from '@/hooks/useBeheer';

export default function MeldingenScherm() {
  const { data, blokkeerBuddy, stuurWaarschuwing, sluitMelding } = useBeheer();
  const [gekozenId, setGekozenId] = useState<string | null>(null);

  const meldingen = data?.meldingen ?? [];
  // Zonder keuze tonen we de eerste open melding, anders de eerste uit de lijst.
  const gekozen =
    meldingen.find((m) => m.id === gekozenId) ?? meldingen.find((m) => m.status === 'open') ?? meldingen[0];

  /** Houdt de melding gekozen na een actie, zodat je het resultaat ziet in plaats van meteen de volgende open melding. */
  function doe(actie: (id: string) => void) {
    if (!gekozen) return;
    setGekozenId(gekozen.id);
    actie(gekozen.id);
  }

  return (
    <BeheerPagina titel="Meldingen" ondertitel="Meldingen over buddy's en over taken in de app.">
      <View style={styles.rij}>
        <View style={styles.lijst}>
          <MeldingLijst meldingen={meldingen} gekozenId={gekozen?.id ?? null} onKies={setGekozenId} />
        </View>
        {gekozen && data ? (
          <View style={styles.detail}>
            <MeldingDetail
              // Een andere melding kiezen begint opnieuw, zonder open bevestiging.
              key={gekozen.id}
              melding={gekozen}
              taken={data.taken}
              onBlokkeer={() => doe(blokkeerBuddy)}
              onWaarschuw={() => doe(stuurWaarschuwing)}
              onSluit={() => doe(sluitMelding)}
            />
          </View>
        ) : null}
      </View>
    </BeheerPagina>
  );
}

const styles = StyleSheet.create({
  // Naast elkaar op een breed scherm, onder elkaar op een smal scherm.
  rij: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: 20,
  },
  lijst: {
    flexGrow: 1,
    flexBasis: 280,
    maxWidth: '100%',
  },
  detail: {
    flexGrow: 2,
    flexBasis: 420,
    maxWidth: '100%',
  },
});
