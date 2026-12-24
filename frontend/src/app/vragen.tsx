/** Scherm V06 Mijn vragen: vragen om mee te nemen naar de volgende afspraak. */
import { router } from 'expo-router';
import { CalendarDays, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { SchermMetBalk } from '@/components/SchermMetBalk';
import { Card, LijstRij, Tekst, useTekstFactor, Vinkje } from '@/components/ui';
import { kleuren, lettertypen, tijdlijnKleuren } from '@/constants/theme';
import { overal } from '@/data/vertaald';
import { useTijdlijn } from '@/hooks/useTijdlijn';
import type { Taal } from '@/i18n';
import { dagTekst, naarIso, vandaag } from '@/utils/datum';

export default function VragenScherm() {
  const { t, i18n } = useTranslation();
  const taal = i18n.language as Taal;
  const factor = useTekstFactor();
  const { vragen, afspraken, laden, wisselGesteld, voegVragenToe } = useTijdlijn();
  const [nieuw, setNieuw] = useState('');

  const vandaagIso = naarIso(vandaag());
  const afspraak = afspraken.find((a) => a.datum >= vandaagIso);

  function voegToe() {
    const tekst = nieuw.trim();
    if (!tekst) return;
    voegVragenToe([overal(tekst)]);
    setNieuw('');
  }

  return (
    <SchermMetBalk titel={t('vragen.titel')} ondertitel={t('vragen.ondertitel')}>
      <Card style={styles.afspraak}>
        <LijstRij
          icoon={CalendarDays}
          titel={afspraak ? (afspraak.titel?.[taal] ?? t(`afspraak.standaardTitel.${afspraak.soort}`)) : t('vragen.geenAfspraak')}
          uitleg={afspraak ? `${dagTekst(afspraak.datum, taal)} · ${afspraak.uur}` : t('vragen.afspraakToevoegen')}
          onPress={() => router.push('/afspraken')}
          laatste
        />
      </Card>

      <Card style={styles.lijst}>
        {laden ? <ActivityIndicator color={kleuren.paarsAccent} /> : null}
        {!laden && vragen.length === 0 ? <Tekst style={styles.leeg}>{t('vragen.leeg')}</Tekst> : null}
        {vragen.map((vraag) => (
          <Pressable
            key={vraag.id}
            onPress={() => wisselGesteld(vraag.id)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: vraag.gesteld }}
            accessibilityLabel={vraag.tekst[taal]}
            accessibilityHint={t('vragen.gesteld')}
            style={styles.vraag}>
            <Vinkje klaar={vraag.gesteld} grootte={24} />
            <Tekst style={[styles.vraagTekst, vraag.gesteld && styles.gesteld]}>{vraag.tekst[taal]}</Tekst>
          </Pressable>
        ))}
        <View style={styles.nieuw}>
          <TextInput
            value={nieuw}
            onChangeText={setNieuw}
            onSubmitEditing={voegToe}
            placeholder={t('vragen.nieuw')}
            placeholderTextColor={tijdlijnKleuren.tekstKlaar}
            accessibilityLabel={t('vragen.nieuwLabel')}
            maxLength={200}
            returnKeyType="done"
            maxFontSizeMultiplier={2 / factor}
            style={[styles.invoer, { fontSize: 15 * factor }]}
          />
          <Pressable
            onPress={voegToe}
            accessibilityRole="button"
            accessibilityLabel={t('vragen.toevoegen')}
            accessibilityState={{ disabled: !nieuw.trim() }}
            style={({ pressed }) => [styles.plus, pressed && styles.ingedrukt]}>
            <Plus color={kleuren.kaart} size={20} strokeWidth={2.6} />
          </Pressable>
        </View>
      </Card>

      <Tekst style={styles.slogan}>{t('vragen.slogan')}</Tekst>
    </SchermMetBalk>
  );
}

const styles = StyleSheet.create({
  afspraak: {
    paddingVertical: 4,
    borderRadius: 22,
  },
  lijst: {
    gap: 4,
    borderRadius: 24,
  },
  leeg: {
    paddingBottom: 8,
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    lineHeight: 20,
    color: kleuren.tekstGrijs,
  },
  vraag: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  vraagTekst: {
    flex: 1,
    fontFamily: lettertypen.tekst,
    fontSize: 15,
    lineHeight: 21,
    color: kleuren.aubergine,
  },
  gesteld: {
    color: tijdlijnKleuren.tekstKlaar,
    textDecorationLine: 'line-through',
  },
  nieuw: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
    paddingLeft: 16,
    paddingRight: 4,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#D6CCE6',
  },
  invoer: {
    flex: 1,
    // Op het web is een tekstveld anders breder dan zijn vak.
    minWidth: 0,
    minHeight: 48,
    fontFamily: lettertypen.tekst,
    color: kleuren.aubergine,
  },
  plus: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kleuren.paarsAccent,
  },
  ingedrukt: {
    opacity: 0.8,
  },
  slogan: {
    textAlign: 'center',
    fontFamily: lettertypen.handschriftVet,
    fontSize: 26,
    color: kleuren.rozeAccent,
  },
});
