/** Scherm V32 Basisinstellingen: optionele gezondheidsinfo, enkel na een aparte toestemming. */
import { router } from 'expo-router';
import { Info, Lock } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import {
  Bevestiging,
  BottomBar,
  Button,
  FormulierScherm,
  GradientHeader,
  Keuzechip,
  Laadfout,
  Melding,
  Tekst,
  TextField,
  Vinkvak,
} from '@/components/ui';
import { kleuren, lettertypen } from '@/constants/theme';
import { useTerug } from '@/hooks/useTerug';
import type { AuthFout } from '@/services/auth';
import { AANDOENINGEN, bewaarGezondheid, haalGezondheid, VOEDINGEN, wisGezondheid, type Aandoening, type Voeding } from '@/services/gezondheid';
import { bevestig } from '@/utils/bevestig';

const wissel = <T,>(lijst: T[], x: T) => (lijst.includes(x) ? lijst.filter((y) => y !== x) : [...lijst, x]);

export default function BasisinstellingenScherm() {
  const { t } = useTranslation();
  const terug = useTerug('/instellingen');
  const [geladen, setGeladen] = useState(false);
  const [laadFout, setLaadFout] = useState<AuthFout | null>(null);
  /** Staat er al iets bewaard? Dan kan ze het wissen. */
  const [bewaard, setBewaard] = useState(false);
  // Niets vooraf aangevinkt: ze kiest zelf.
  const [metAllergie, setMetAllergie] = useState(false);
  const [allergie, setAllergie] = useState('');
  const [aandoeningen, setAandoeningen] = useState<Aandoening[]>([]);
  const [voeding, setVoeding] = useState<Voeding[]>([]);
  const [akkoord, setAkkoord] = useState(false);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [veldFout, setVeldFout] = useState(false);
  const [klaar, setKlaar] = useState<'opgeslagen' | 'gewist' | null>(null);

  const laad = useCallback(async () => {
    const r = await haalGezondheid();
    setLaadFout(r.ok ? null : r.fout);
    if (!r.ok) return;
    if (r.data) {
      setMetAllergie(!!r.data.allergie);
      setAllergie(r.data.allergie);
      setAandoeningen(r.data.aandoeningen);
      setVoeding(r.data.voeding);
      // Ze ging hier eerder al mee akkoord, anders stond er niets.
      setAkkoord(true);
      setBewaard(true);
    }
    setGeladen(true);
  }, []);

  useEffect(() => {
    // Pas na het antwoord wijzigt de state.
    Promise.resolve().then(laad);
  }, [laad]);

  function wijzig(actie: () => void) {
    actie();
    setFout(null);
    setVeldFout(false);
    setKlaar(null);
  }

  async function opslaan() {
    if (metAllergie && !allergie.trim()) return setVeldFout(true);
    if (!akkoord) return setFout(t('basis.akkoordFout'));
    setBezig(true);
    setFout(null);
    const r = await bewaarGezondheid({ allergie: metAllergie ? allergie.trim() : '', aandoeningen, voeding });
    setBezig(false);
    if (!r.ok) return setFout(t(`authFout.${r.fout}`));
    setBewaard(true);
    setKlaar('opgeslagen');
  }

  async function wis() {
    if (!(await bevestig(t('basis.wissenTitel'), t('basis.wissenUitleg'), t('basis.wissen')))) return;
    setBezig(true);
    setFout(null);
    const r = await wisGezondheid();
    setBezig(false);
    if (!r.ok) return setFout(t(`authFout.${r.fout}`));
    setMetAllergie(false);
    setAllergie('');
    setAandoeningen([]);
    setVoeding([]);
    setAkkoord(false);
    setBewaard(false);
    setKlaar('gewist');
  }

  return (
    <FormulierScherm
      header={<GradientHeader compact title={t('basis.titel')} subtitle={t('basis.ondertitel')} onBack={terug} />}
      bottomBar={
        geladen ? (
          <BottomBar
            knopTitel={t('basis.opslaan')}
            onKnop={opslaan}
            bezig={bezig}
            fout={fout ?? undefined}
            boven={klaar ? <Bevestiging tekst={t(`basis.${klaar}`)} /> : null}
          />
        ) : null
      }>
      {laadFout ? <Laadfout fout={laadFout} onOpnieuw={laad} /> : null}
      {!geladen && !laadFout ? <ActivityIndicator color={kleuren.paarsAccent} /> : null}
      {geladen ? (
        <>
          <View style={styles.blok}>
            <Tekst style={styles.vraag}>{t('basis.heb')}</Tekst>
            <View style={styles.chips}>
              <Keuzechip
                kleur="donker"
                label={t('basis.aandoening.allergie')}
                gekozen={metAllergie}
                onPress={() => wijzig(() => setMetAllergie(!metAllergie))}
              />
              {AANDOENINGEN.map((a) => (
                <Keuzechip
                  key={a}
                  kleur="donker"
                  label={t(`basis.aandoening.${a}`)}
                  gekozen={aandoeningen.includes(a)}
                  onPress={() => wijzig(() => setAandoeningen((oud) => wissel(oud, a)))}
                />
              ))}
            </View>
          </View>
          {metAllergie ? (
            <TextField
              label={t('basis.welke')}
              hint={t('basis.welkeHulp')}
              value={allergie}
              onChangeText={(tekst) => wijzig(() => setAllergie(tekst))}
              maxLength={500}
              error={veldFout ? t('basis.welkeFout') : undefined}
            />
          ) : null}
          <View style={styles.blok}>
            <Tekst style={styles.vraag}>{t('basis.eten')}</Tekst>
            <View style={styles.chips}>
              {VOEDINGEN.map((v) => (
                <Keuzechip
                  key={v}
                  kleur="donker"
                  label={t(`basis.voeding.${v}`)}
                  gekozen={voeding.includes(v)}
                  onPress={() => wijzig(() => setVoeding((oud) => wissel(oud, v)))}
                />
              ))}
            </View>
          </View>
          <Melding soort="geel" icoon={Info}>
            {t('basis.nietVerplicht')}
          </Melding>
          <Vinkvak
            checked={akkoord}
            onChange={(aan) => wijzig(() => setAkkoord(aan))}
            label={
              <>
                {t('basis.akkoordVoor')}{' '}
                <Tekst style={styles.link} accessibilityRole="link" onPress={() => router.push('/privacy')}>
                  {t('basis.akkoordLink')}
                </Tekst>{' '}
                {t('basis.akkoordNa')}
              </>
            }
          />
          <Melding soort="lila" icoon={Lock}>
            {t('basis.privacy')}
          </Melding>
          {bewaard ? <Button title={t('basis.wissen')} variant="gevaar" onPress={wis} disabled={bezig} /> : null}
        </>
      ) : null}
    </FormulierScherm>
  );
}

const styles = StyleSheet.create({
  blok: {
    gap: 8,
  },
  vraag: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.aubergine,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  link: {
    fontFamily: lettertypen.tekstVet,
    color: kleuren.paarsAccent,
  },
});
