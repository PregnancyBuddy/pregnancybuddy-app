/** Detail van één melding rechts op het scherm, met de acties van de beheerder. */
import { router } from 'expo-router';
import { useState } from 'react';
import { ArrowRight, Ban, Flag, TriangleAlert } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { BeheerKaart } from '@/components/beheer/BeheerKaart';
import { BeheerKnop } from '@/components/beheer/BeheerKnop';
import { badgeKleuren, kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';
import type { BeheerTaak, Melding } from '@/services/beheerder';

import { meldingOndertitel, taakVanMelding } from './tekst';

type MeldingDetailProps = {
  melding: Melding;
  taken: BeheerTaak[];
  onBlokkeer: () => void;
  onWaarschuw: () => void;
  onSluit: () => void;
};

export function MeldingDetail({ melding, taken, onBlokkeer, onWaarschuw, onSluit }: MeldingDetailProps) {
  const taak = taakVanMelding(melding, taken);
  const open = melding.status === 'open';
  // Blokkeren is zwaar: eerst vragen of het echt de bedoeling is.
  const [bevestig, setBevestig] = useState(false);

  return (
    <BeheerKaart>
      <View style={styles.kop}>
        <View style={styles.icoon}>
          <Flag size={20} color={badgeKleuren.rood.tekst} />
        </View>
        <View style={styles.kopTekst}>
          <Text style={styles.titel} role="heading">
            {melding.titel}
          </Text>
          <Text style={styles.ondertitel}>{meldingOndertitel(melding)}</Text>
        </View>
      </View>

      <View style={styles.rijen}>
        {melding.onderwerp === 'buddy' ? (
          <Rij label="Buddy" waarde={melding.buddy} />
        ) : (
          <Rij label="Taak" waarde={taak?.titel ?? 'Onbekende taak'} />
        )}
        <Rij label="Toelichting" waarde={melding.toelichting} />
        <Rij label="Gemeld door" waarde={melding.gemeldDoor ?? 'Anoniem'} />
      </View>

      {open && bevestig && melding.onderwerp === 'buddy' ? (
        <View style={styles.bevestig}>
          <Text style={styles.bevestigTekst}>
            {melding.buddy} blokkeren? De buddy kan dan geen hulp meer aanbieden.
          </Text>
          <View style={styles.acties}>
            <BeheerKnop titel="Ja, blokkeren" variant="gevaar" onPress={onBlokkeer} />
            <BeheerKnop titel="Annuleren" variant="rand" onPress={() => setBevestig(false)} />
          </View>
        </View>
      ) : open ? (
        <View style={styles.acties}>
          {melding.onderwerp === 'buddy' ? (
            <>
              <BeheerKnop titel="Buddy blokkeren" variant="gevaar" icoon={Ban} onPress={() => setBevestig(true)} />
              <BeheerKnop
                titel={melding.gewaarschuwd ? 'Waarschuwing gestuurd' : 'Waarschuwing sturen'}
                variant="rand"
                icoon={TriangleAlert}
                disabled={melding.gewaarschuwd}
                onPress={onWaarschuw}
              />
            </>
          ) : (
            <BeheerKnop
              titel="Naar de taak"
              variant="rand"
              icoon={ArrowRight}
              onPress={() => router.navigate('/beheer/taken')}
            />
          )}
          <BeheerKnop titel="Afsluiten" variant="rand" onPress={onSluit} />
        </View>
      ) : (
        <Text style={styles.afgesloten}>
          {melding.uitkomst === 'buddy_geblokkeerd' ? 'Afgesloten: de buddy is geblokkeerd.' : 'Deze melding is afgesloten.'}
        </Text>
      )}
    </BeheerKaart>
  );
}

function Rij({ label, waarde }: { label: string; waarde: string }) {
  return (
    <View style={styles.rij}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.waarde}>{waarde}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  kop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  icoon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: badgeKleuren.rood.achtergrond,
  },
  kopTekst: {
    flexShrink: 1,
    gap: 2,
  },
  titel: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 20,
    color: kleuren.aubergine,
  },
  ondertitel: {
    fontFamily: lettertypen.tekstMedium,
    fontSize: 13,
    color: kleuren.tekstGrijs,
  },
  rijen: {
    borderTopWidth: 1,
    borderColor: zwangerKleuren.randLicht,
  },
  rij: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: zwangerKleuren.randLicht,
  },
  label: {
    width: 120,
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 14,
    color: kleuren.tekstGrijs,
  },
  waarde: {
    flex: 1,
    minWidth: 180,
    fontFamily: lettertypen.tekstMedium,
    fontSize: 14,
    color: kleuren.aubergine,
  },
  acties: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  bevestig: {
    gap: 12,
    padding: 14,
    borderRadius: 12,
    backgroundColor: badgeKleuren.rood.achtergrond,
  },
  bevestigTekst: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 14,
    color: badgeKleuren.rood.tekst,
  },
  afgesloten: {
    fontFamily: lettertypen.tekstMedium,
    fontSize: 14,
    color: kleuren.tekstGrijs,
  },
});
