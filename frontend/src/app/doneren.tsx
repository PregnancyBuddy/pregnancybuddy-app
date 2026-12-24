/** Scherm V17 Doneren: enkel een simulatie. Er is geen betaling en we vragen geen betaalgegevens. */
import { Check, Heart, Info } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Bevestiging, BottomBar, Card, FormulierScherm, GradientHeader, Keuzechip, Melding, Tekst, TextField } from '@/components/ui';
import { kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';
import { useTerug } from '@/hooks/useTerug';

const RITMES = ['eenmalig', 'maandelijks'] as const;
const BEDRAGEN = [5, 10, 25] as const;
const DOELEN = ['doel1', 'doel2', 'doel3'] as const;

export default function DonerenScherm() {
  const { t } = useTranslation();
  const terug = useTerug('/instellingen');
  const [ritme, setRitme] = useState<(typeof RITMES)[number]>('eenmalig');
  const [keuze, setKeuze] = useState<number | 'ander'>(10);
  const [eigen, setEigen] = useState('');
  const [fout, setFout] = useState(false);
  const [klaar, setKlaar] = useState(false);
  const bedrag = keuze === 'ander' ? Number(eigen) : keuze;

  function kies(actie: () => void) {
    actie();
    setFout(false);
    setKlaar(false);
  }

  function doneer() {
    if (bedrag < 1 || bedrag > 1000) return setFout(true);
    setKlaar(true);
  }

  return (
    <FormulierScherm
      header={<GradientHeader compact title={t('doneren.titel')} subtitle={t('doneren.ondertitel')} onBack={terug} />}
      bottomBar={
        <BottomBar
          knopTitel={t('doneren.knop', { bedrag: bedrag || '…' })}
          onKnop={doneer}
          boven={klaar ? <Bevestiging tekst={t('doneren.bedankt')} /> : null}
        />
      }>
      <Melding soort="geel" icoon={Info}>
        {t('doneren.simulatie')}
      </Melding>
      <Melding soort="groen" icoon={Heart}>
        {t('doneren.gift')}
      </Melding>
      <Tekst style={styles.slogan}>{t('doneren.slogan')}</Tekst>

      <View style={styles.blok}>
        <Tekst style={styles.label}>{t('doneren.hoeVaak')}</Tekst>
        <View style={styles.chips}>
          {RITMES.map((r) => (
            <Keuzechip key={r} kleur="donker" label={t(`doneren.${r}`)} gekozen={r === ritme} onPress={() => kies(() => setRitme(r))} />
          ))}
        </View>
      </View>

      <View style={styles.blok}>
        <Tekst style={styles.label}>{t('doneren.bedrag')}</Tekst>
        <View style={styles.chips}>
          {BEDRAGEN.map((b) => (
            <Keuzechip key={b} kleur="donker" label={`€ ${b}`} gekozen={b === keuze} onPress={() => kies(() => setKeuze(b))} />
          ))}
          <Keuzechip kleur="donker" label={t('doneren.ander')} gekozen={keuze === 'ander'} onPress={() => kies(() => setKeuze('ander'))} />
        </View>
      </View>
      {keuze === 'ander' ? (
        <TextField
          label={t('doneren.anderLabel')}
          value={eigen}
          onChangeText={(tekst) => kies(() => setEigen(tekst.replace(/\D/g, '')))}
          keyboardType="number-pad"
          maxLength={4}
          error={fout ? t('doneren.anderFout') : undefined}
        />
      ) : null}

      <Card style={styles.kaart}>
        <Tekst style={styles.titel} accessibilityRole="header">
          {t('doneren.waarheen')}
        </Tekst>
        {DOELEN.map((d) => (
          <View key={d} style={styles.doel}>
            <Check color={zwangerKleuren.groenblauw} size={18} strokeWidth={2.6} />
            <Tekst style={styles.tekst}>{t(`doneren.${d}`)}</Tekst>
          </View>
        ))}
      </Card>
    </FormulierScherm>
  );
}

const styles = StyleSheet.create({
  slogan: {
    fontFamily: lettertypen.handschriftVet,
    fontSize: 26,
    textAlign: 'center',
    color: kleuren.rozeAccent,
  },
  blok: {
    gap: 8,
  },
  label: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 14,
    color: kleuren.aubergine,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  kaart: {
    gap: 10,
    borderRadius: 24,
  },
  titel: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
    color: kleuren.aubergine,
  },
  doel: {
    flexDirection: 'row',
    gap: 10,
  },
  tekst: {
    flex: 1,
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    lineHeight: 20,
    color: kleuren.aubergine,
  },
});
