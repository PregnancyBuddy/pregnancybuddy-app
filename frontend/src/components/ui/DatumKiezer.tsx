/** Kiest een datum met de kalender van de gsm: een venster op Android, een wieltje op iOS. */
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useEffect, useEffectEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View } from 'react-native';

import { kleuren } from '@/constants/theme';
import { leesDatum, maskeerDatum, naarIso, vandaag, vanIso } from '@/utils/datum';

import { Button } from './Button';
import { TextField } from './TextField';

type DatumKiezerProps = {
  /** "2027-01-04" */
  waarde: string;
  onKies: (iso: string) => void;
  onSluit: () => void;
};

/** Enkel datums vanaf vandaag. */
export function DatumKiezer(props: DatumKiezerProps) {
  if (Platform.OS === 'android') return <Android {...props} />;
  if (Platform.OS === 'web') return <Web {...props} />;
  return <Ios {...props} />;
}

function Android({ waarde, onKies, onSluit }: DatumKiezerProps) {
  const open = useEffectEvent(() =>
    DateTimePickerAndroid.open({
      mode: 'date',
      value: vanIso(waarde),
      minimumDate: vandaag(),
      onValueChange: (_, datum) => onKies(naarIso(datum)),
      onDismiss: onSluit,
    }),
  );
  useEffect(() => open(), []);
  return null;
}

function Ios({ waarde, onKies, onSluit }: DatumKiezerProps) {
  const { t, i18n } = useTranslation();
  const [datum, setDatum] = useState(() => vanIso(waarde));
  return (
    <View style={styles.blok}>
      <DateTimePicker
        mode="date"
        display="spinner"
        value={datum}
        minimumDate={vandaag()}
        locale={i18n.language}
        themeVariant="light"
        textColor={kleuren.aubergine}
        onValueChange={(_, nieuw) => setDatum(nieuw)}
      />
      <Button title={t('taak.kiesDeze')} variant="secondary" onPress={() => onKies(naarIso(datum))} />
      <Button title={t('algemeen.annuleren')} variant="ghost" onPress={onSluit} />
    </View>
  );
}

/** Het web (enkel om te testen) heeft geen kalender: daar typ je de datum. */
function Web({ onKies, onSluit }: DatumKiezerProps) {
  const { t } = useTranslation();
  const [tekst, setTekst] = useState('');
  const [fout, setFout] = useState(false);
  function kies() {
    const datum = leesDatum(tekst);
    if (!datum || datum < vandaag()) return setFout(true);
    onKies(naarIso(datum));
  }
  return (
    <View style={styles.blok}>
      <TextField
        label={t('taak.kiesDatum')}
        value={tekst}
        onChangeText={(x) => {
          setTekst(maskeerDatum(x));
          setFout(false);
        }}
        placeholder={t('onboarding.datumVoorbeeld')}
        error={fout ? t('taak.datumFout') : undefined}
      />
      <Button title={t('taak.kiesDeze')} variant="secondary" onPress={kies} />
      <Button title={t('algemeen.annuleren')} variant="ghost" onPress={onSluit} />
    </View>
  );
}

const styles = StyleSheet.create({
  blok: {
    gap: 8,
  },
});
