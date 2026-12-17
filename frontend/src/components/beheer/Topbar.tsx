/** Bovenbalk van het beheer: zoeken, badge "Demodata" en de bel met het aantal open meldingen. */
import { router } from 'expo-router';
import { Bell, Menu, Search } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { IcoonKnop } from '@/components/ui';
import { afronding, afstanden, beheerMaten, kleuren, knopHoogte, lettertypen, schaduwen, zwangerKleuren } from '@/constants/theme';
import { useBeheer } from '@/hooks/useBeheer';
import { zoekInBeheer, type Zoekresultaat } from '@/utils/beheerZoeken';

import { StatusBadge } from './StatusBadge';

type TopbarProps = {
  /** Enkel op een klein scherm: toont de menuknop voor de zijbalk. */
  onMenu?: () => void;
};

export function Topbar({ onMenu }: TopbarProps) {
  const { data, aantalOpenMeldingen } = useBeheer();
  const [zoekterm, setZoekterm] = useState('');
  const [focus, setFocus] = useState(false);
  const resultaten = data ? zoekInBeheer(data, zoekterm) : [];
  const toonResultaten = data !== null && zoekterm.trim().length >= 2;

  function open(resultaat: Zoekresultaat) {
    setZoekterm('');
    router.navigate(resultaat.href);
  }

  return (
    <View style={styles.balk}>
      {onMenu ? <IcoonKnop icoon={Menu} label="Menu openen" onPress={onMenu} /> : null}

      <View style={styles.zoek}>
        <View style={[styles.zoekVeld, focus && styles.zoekFocus]}>
          <Search size={18} color={kleuren.tekstGrijs} />
          <TextInput
            value={zoekterm}
            onChangeText={setZoekterm}
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
            placeholder="Zoek buddy, aanvraag of taak"
            placeholderTextColor={kleuren.tekstGrijs}
            accessibilityLabel="Zoek buddy, aanvraag of taak"
            autoCorrect={false}
            style={styles.invoer}
          />
        </View>
        {toonResultaten ? (
          <View style={styles.resultaten}>
            {resultaten.length === 0 ? <Text style={styles.leeg}>Niets gevonden.</Text> : null}
            {resultaten.map((r) => (
              <Pressable
                key={r.sleutel}
                role="link"
                accessibilityLabel={`${r.soort}: ${r.tekst}`}
                onPress={() => open(r)}
                style={({ pressed }) => [styles.resultaat, pressed && styles.ingedrukt]}>
                <Text style={styles.soort}>{r.soort}</Text>
                <Text style={styles.resultaatTekst} numberOfLines={1}>
                  {r.tekst}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      <View style={styles.rechts}>
        <View>
          <StatusBadge tekst="Demodata" kleur="geel" />
        </View>
        <View>
          <Pressable
            role="button"
            accessibilityLabel={`Meldingen, ${aantalOpenMeldingen} open`}
            onPress={() => router.navigate('/beheer/meldingen')}
            style={({ pressed }) => [styles.bel, pressed && styles.ingedrukt]}>
            <Bell size={20} color={kleuren.aubergine} />
          </Pressable>
          {aantalOpenMeldingen > 0 ? (
            <View style={styles.teller}>
              <Text style={styles.tellerTekst} testID="open-meldingen">
                {aantalOpenMeldingen}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  balk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: afstanden.md,
    paddingHorizontal: afstanden.xl,
    paddingTop: afstanden.xl,
    paddingBottom: 20,
    // De zoekresultaten vallen over de pagina eronder.
    zIndex: 10,
  },
  zoek: {
    flex: 1,
    maxWidth: 390,
  },
  zoekVeld: {
    minHeight: knopHoogte,
    flexDirection: 'row',
    alignItems: 'center',
    gap: afstanden.sm,
    paddingHorizontal: afstanden.lg,
    borderRadius: beheerMaten.veldHoek,
    borderWidth: 1,
    borderColor: zwangerKleuren.randLicht,
    backgroundColor: kleuren.kaart,
  },
  // De rand van het hele veld kleurt bij focus, in plaats van het kader van de browser rond de tekst.
  zoekFocus: {
    borderColor: kleuren.paarsAccent,
    boxShadow: `0px 0px 0px 2px ${kleuren.paarsAccent}`,
  },
  invoer: {
    flex: 1,
    outlineStyle: 'solid',
    outlineWidth: 0,
    minWidth: 0,
    paddingVertical: afstanden.sm,
    fontFamily: lettertypen.tekst,
    fontSize: 15,
    color: kleuren.aubergine,
  },
  resultaten: {
    position: 'absolute',
    top: knopHoogte + afstanden.sm,
    left: 0,
    right: 0,
    padding: afstanden.sm,
    borderRadius: afronding.veld,
    backgroundColor: kleuren.kaart,
    ...schaduwen.kaart,
  },
  resultaat: {
    minHeight: knopHoogte,
    flexDirection: 'row',
    alignItems: 'center',
    gap: afstanden.md,
    paddingHorizontal: afstanden.sm,
  },
  ingedrukt: {
    opacity: 0.7,
  },
  soort: {
    width: 68,
    fontFamily: lettertypen.tekstMedium,
    fontSize: 13,
    color: kleuren.tekstGrijs,
  },
  resultaatTekst: {
    flex: 1,
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 14,
    color: kleuren.aubergine,
  },
  leeg: {
    padding: afstanden.sm,
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    color: kleuren.tekstGrijs,
  },
  rechts: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: afstanden.md,
  },
  bel: {
    width: knopHoogte,
    height: knopHoogte,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: beheerMaten.veldHoek,
    borderWidth: 1,
    borderColor: zwangerKleuren.randLicht,
    backgroundColor: kleuren.kaart,
  },
  teller: {
    position: 'absolute',
    top: 5,
    right: 5,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kleuren.rozeDonker,
    pointerEvents: 'none',
  },
  tellerTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 11,
    color: kleuren.kaart,
  },
});
