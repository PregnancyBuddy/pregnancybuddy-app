/** Scherm V23 Mijn afspraken: de lijst van komende afspraken en een formulier om er een toe te voegen. */
import { router } from 'expo-router';
import { Calendar, CircleHelp, Clock, MapPin } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Bevestiging, BottomBar, Card, FormulierScherm, GradientHeader, Keuzechip, LijstRij, Tekst, TextField } from '@/components/ui';
import { kleuren, lettertypen, tijdlijnKleuren } from '@/constants/theme';
import { SOORTEN, type Afspraak, type Soort } from '@/data/afspraken';
import { useTerug } from '@/hooks/useTerug';
import { useTijdlijn } from '@/hooks/useTijdlijn';
import type { Taal } from '@/i18n';
import { korteMaand, korteWeekdag, leesDatum, maskeerDatum, naarIso, vandaag, vanIso } from '@/utils/datum';

type Fout = 'datum' | 'verleden' | 'uur';

/** Wat je typt ("0930") wordt "09:30". */
function maskeerUur(invoer: string): string {
  const cijfers = invoer.replace(/\D/g, '').slice(0, 4);
  return cijfers.length > 2 ? `${cijfers.slice(0, 2)}:${cijfers.slice(2)}` : cijfers;
}

/** "09:30" is geldig, "25:00" of "9:3" niet. */
function geldigUur(uur: string): boolean {
  const m = /^(\d{2}):(\d{2})$/.exec(uur);
  return !!m && Number(m[1]) < 24 && Number(m[2]) < 60;
}

export default function AfsprakenScherm() {
  const { t } = useTranslation();
  const terug = useTerug('/home');
  const { afspraken, voegAfspraakToe } = useTijdlijn();
  const [soort, setSoort] = useState<Soort>('vroedvrouw');
  const [datum, setDatum] = useState('');
  const [uur, setUur] = useState('');
  const [waar, setWaar] = useState('');
  const [fout, setFout] = useState<Fout | null>(null);
  const [opgeslagen, setOpgeslagen] = useState(false);

  const vandaagIso = naarIso(vandaag());
  const komend = afspraken.filter((a) => a.datum >= vandaagIso);

  /** Bij elke wijziging: de oude fout en bevestiging weg. */
  function wijzig(actie: () => void) {
    actie();
    setFout(null);
    setOpgeslagen(false);
  }

  function opslaan() {
    const gelezen = leesDatum(datum);
    if (!gelezen) return setFout('datum');
    if (gelezen < vandaag()) return setFout('verleden');
    if (!geldigUur(uur)) return setFout('uur');

    voegAfspraakToe({ datum: naarIso(gelezen), uur, soort, waar: waar.trim() || undefined });
    setDatum('');
    setUur('');
    setWaar('');
    setOpgeslagen(true);
  }

  return (
    <FormulierScherm
      header={<GradientHeader compact title={t('afspraak.titel')} subtitle={t('afspraak.ondertitel')} onBack={terug} />}
      bottomBar={
        <BottomBar
          knopTitel={t('afspraak.opslaan')}
          onKnop={opslaan}
          boven={opgeslagen ? <Bevestiging tekst={t('afspraak.opgeslagen')} /> : null}
        />
      }>
      <Card style={styles.lijst}>
        {komend.length === 0 ? <Tekst style={styles.meta}>{t('afspraak.geen')}</Tekst> : null}
        {komend.map((a, i) => (
          <AfspraakRij key={a.id} afspraak={a} laatste={i === komend.length - 1} />
        ))}
      </Card>

      <Card style={styles.lijst}>
        <LijstRij icoon={CircleHelp} titel={t('vragen.titel')} uitleg={t('vragen.ondertitel')} onPress={() => router.push('/vragen')} laatste />
      </Card>

      <Tekst style={styles.kop} accessibilityRole="header">
        {t('afspraak.nieuw')}
      </Tekst>

      <View style={styles.veld}>
        <Tekst style={styles.label}>{t('afspraak.soort')}</Tekst>
        <View style={styles.chips}>
          {SOORTEN.map((s) => (
            <Keuzechip
              key={s}
              kleur="donker"
              label={t(`afspraak.soorten.${s}`)}
              gekozen={soort === s}
              onPress={() => wijzig(() => setSoort(s))}
            />
          ))}
        </View>
      </View>

      <View style={styles.rij}>
        <View style={styles.helft}>
          <TextField
            label={t('afspraak.datum')}
            icon={Calendar}
            value={datum}
            onChangeText={(tekst) => wijzig(() => setDatum(maskeerDatum(tekst)))}
            placeholder={t('onboarding.datumVoorbeeld')}
            keyboardType="number-pad"
            maxLength={14}
            error={fout === 'datum' || fout === 'verleden' ? t(`afspraak.fout.${fout}`) : undefined}
          />
        </View>
        <View style={styles.helft}>
          <TextField
            label={t('afspraak.uur')}
            icon={Clock}
            value={uur}
            onChangeText={(tekst) => wijzig(() => setUur(maskeerUur(tekst)))}
            placeholder={t('afspraak.uurVoorbeeld')}
            keyboardType="number-pad"
            maxLength={5}
            error={fout === 'uur' ? t('afspraak.fout.uur') : undefined}
          />
        </View>
      </View>

      <TextField
        label={t('afspraak.waar')}
        icon={MapPin}
        value={waar}
        onChangeText={(tekst) => wijzig(() => setWaar(tekst))}
        placeholder={t('afspraak.waarVoorbeeld')}
        maxLength={80}
      />

      <Tekst style={styles.meta}>{t('afspraak.vragenGaanMee')}</Tekst>
    </FormulierScherm>
  );
}

/** Eén afspraak: datumvakje links, titel en "Di 10:30 · Praktijk De Wieg · 3 vragen klaar". */
function AfspraakRij({ afspraak, laatste }: { afspraak: Afspraak; laatste: boolean }) {
  const { t, i18n } = useTranslation();
  const taal = i18n.language as Taal;
  const titel = afspraak.titel?.[taal] ?? t(`afspraak.standaardTitel.${afspraak.soort}`);
  const meta = [
    `${korteWeekdag(afspraak.datum, taal)} ${afspraak.uur}`,
    afspraak.waar,
    afspraak.aantalVragen > 0 ? t('home.vragenKlaar', { count: afspraak.aantalVragen }) : undefined,
  ]
    .filter(Boolean)
    .join(' · ');
  const dag = vanIso(afspraak.datum).getDate();
  const maand = korteMaand(afspraak.datum, taal);

  return (
    <View
      style={[styles.afspraak, !laatste && styles.afspraakLijn]}
      accessible
      accessibilityLabel={`${dag} ${maand}. ${titel}. ${meta}`}>
      <View style={styles.datumVak}>
        <Tekst style={styles.maand}>{maand}</Tekst>
        <Tekst style={styles.dag}>{dag}</Tekst>
      </View>
      <View style={styles.afspraakTekst}>
        <Tekst style={styles.titel}>{titel}</Tekst>
        <Tekst style={styles.meta}>{meta}</Tekst>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  lijst: {
    paddingVertical: 4,
    borderRadius: 22,
  },
  afspraak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
  },
  afspraakLijn: {
    borderBottomWidth: 1,
    borderBottomColor: tijdlijnKleuren.lijn,
  },
  datumVak: {
    width: 48,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kleuren.lilaLicht,
  },
  maand: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 11,
    color: kleuren.paarsDonker,
  },
  dag: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 19,
    lineHeight: 22,
    color: kleuren.paarsDonker,
  },
  afspraakTekst: {
    flex: 1,
    gap: 2,
  },
  titel: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
    color: kleuren.aubergine,
  },
  meta: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 18,
    color: kleuren.tekstGrijs,
  },
  kop: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 17,
    color: kleuren.aubergine,
  },
  veld: {
    gap: 8,
  },
  label: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.aubergine,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  rij: {
    flexDirection: 'row',
    gap: 10,
  },
  helft: {
    flex: 1,
  },
});
