/** V10, deel "Praktische hulp": soort en postcode kiezen, dan een buddy, een vrij moment en versturen. */
import { router } from 'expo-router';
import { Heart, Lock, MapPin } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button, Card, Keuzechip, Laadfout, Melding, Tekst, TextField } from '@/components/ui';
import { kleuren, lettertypen } from '@/constants/theme';
import type { AuthFout } from '@/services/auth';
import { haalBuddies, HULPSOORTEN, vraagHulp, type Buddy, type Hulpsoort, type Moment } from '@/services/hulp';

import { BuddyKeuze } from './BuddyKeuze';
import { BuurtKaart } from './BuurtKaart';

/** Vanaf deze week is hulp de regel; vroeger mag, met een woordje uitleg. */
const HULP_VANAF_WEEK = 14;

type PraktischeHulpProps = {
  week: number;
  postcode: string;
  onPostcode: (postcode: string) => void;
  beginSoort: Hulpsoort;
};

type Gevonden = { sleutel: string; buddies: Buddy[]; fout: AuthFout | null };

export function PraktischeHulp({ week, postcode, onPostcode, beginSoort }: PraktischeHulpProps) {
  const { t } = useTranslation();
  const [soort, setSoort] = useState(beginSoort);
  const [gevonden, setGevonden] = useState<Gevonden | null>(null);
  const [poging, setPoging] = useState(0);
  const [buddyId, setBuddyId] = useState<string | null>(null);
  const [momentId, setMomentId] = useState<string | null>(null);
  const [omschrijving, setOmschrijving] = useState('');
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<AuthFout | 'kies' | null>(null);

  const volledig = /^\d{4}$/.test(postcode);
  /** Bij welke vraag het antwoord hoort: een laat antwoord voor een vorige postcode tonen we niet. */
  const sleutel = `${postcode}-${soort}-${poging}`;

  useEffect(() => {
    if (!volledig) return;
    let actief = true;
    haalBuddies(postcode, soort).then((r) => {
      if (actief) setGevonden({ sleutel, buddies: r.ok ? r.data : [], fout: r.ok ? null : r.fout });
    });
    return () => {
      actief = false;
    };
  }, [sleutel, volledig, postcode, soort]);

  const resultaat = volledig && gevonden?.sleutel === sleutel ? gevonden : null;
  const vrij = resultaat?.buddies.filter((b) => b.momenten.length > 0) ?? [];
  const buddy = vrij.find((b) => b.id === buddyId) ?? null;
  const moment: Moment | null = buddy?.momenten.find((m) => m.id === momentId) ?? null;

  async function verstuur() {
    if (!buddy || !moment) return setFout('kies');
    setBezig(true);
    setFout(null);
    const r = await vraagHulp({ buddy, moment, soort, omschrijving: omschrijving.trim(), postcode });
    setBezig(false);
    if (r.ok) return router.dismissTo('/hulp');
    setFout(r.fout);
    // Dit moment is weg: haal de vrije momenten opnieuw op.
    if (r.fout === 'momentBezet') setPoging((p) => p + 1);
  }

  return (
    <>
      <View style={styles.blok}>
        <Tekst style={styles.label}>{t('hulpVragen.waarmee')}</Tekst>
        <View style={styles.chips}>
          {HULPSOORTEN.map((s) => (
            <Keuzechip key={s} kleur="donker" label={t(`hulp.soort.${s}`)} gekozen={s === soort} onPress={() => setSoort(s)} />
          ))}
        </View>
      </View>

      {week < HULP_VANAF_WEEK ? (
        <Card style={styles.vroeg}>
          <Tekst style={styles.vroegTitel}>{t('hulpVragen.vroegTitel', { week })}</Tekst>
          <Tekst style={styles.vroegTekst}>{t('hulpVragen.vroegUitleg')}</Tekst>
        </Card>
      ) : null}

      <Tekst style={styles.slogan}>{t('hulpVragen.slogan')}</Tekst>

      <TextField
        label={t('hulpVragen.postcode')}
        icon={MapPin}
        value={postcode}
        onChangeText={(tekst) => onPostcode(tekst.replace(/\D/g, '').slice(0, 4))}
        placeholder={t('hulpVragen.postcodeVoorbeeld')}
        keyboardType="number-pad"
        maxLength={4}
      />

      <Melding soort="groen" icoon={Heart} vet={t('hulpVragen.gratis')}>
        {t('hulpVragen.gratisBuddy')}
      </Melding>

      {volledig && !resultaat ? <ActivityIndicator color={kleuren.paarsAccent} /> : null}
      {resultaat?.fout ? <Laadfout fout={resultaat.fout} onOpnieuw={() => setPoging((p) => p + 1)} /> : null}

      {resultaat && !resultaat.fout && vrij.length === 0 ? (
        <Card style={styles.blok}>
          <Tekst style={styles.leeg}>{t('hulpVragen.geenBuddy', { postcode })}</Tekst>
          <Button
            title={t('hulp.watNu')}
            variant="secondary"
            onPress={() => router.push({ pathname: '/geen-buddy', params: { reden: 'geen', soort } })}
          />
        </Card>
      ) : null}

      {vrij.length > 0 ? (
        <>
          <BuurtKaart aantal={vrij.length} />
          <BuddyKeuze
            buddies={vrij}
            buddy={buddy}
            moment={moment}
            onBuddy={(b) => {
              setBuddyId(b.id);
              setMomentId(null);
              setFout(null);
            }}
            onMoment={(m) => {
              setMomentId(m.id);
              setFout(null);
            }}
          />
          <TextField
            label={t('hulpVragen.omschrijving')}
            hint={t('hulpVragen.omschrijvingTip')}
            value={omschrijving}
            onChangeText={setOmschrijving}
            placeholder={t('hulpVragen.omschrijvingVoorbeeld')}
            multiline
            maxLength={1000}
            style={styles.omschrijving}
          />
          <Melding soort="lila" icoon={Lock}>
            {t('hulpVragen.adres')}
          </Melding>
        </>
      ) : null}
      {/* Buiten de lijst: is het laatste vrije moment net bezet, dan blijft de reden zichtbaar. */}
      {fout ? (
        <Tekst style={styles.fout} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {fout === 'kies' ? t('hulpVragen.kiesEerst') : t(`authFout.${fout}`)}
        </Tekst>
      ) : null}
      {vrij.length > 0 ? (
        <Button
          title={week < HULP_VANAF_WEEK ? t('hulpVragen.tochVragen') : t('hulpVragen.versturen')}
          variant="dark"
          size="large"
          onPress={verstuur}
          bezig={bezig}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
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
  vroeg: {
    gap: 4,
    backgroundColor: '#FEF6E7',
  },
  vroegTitel: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 15,
    lineHeight: 21,
    color: '#6B4500',
  },
  vroegTekst: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 19,
    color: '#6B4500',
  },
  slogan: {
    fontFamily: lettertypen.handschriftVet,
    fontSize: 26,
    textAlign: 'center',
    color: kleuren.rozeAccent,
  },
  leeg: {
    fontFamily: lettertypen.tekst,
    fontSize: 15,
    lineHeight: 21,
    color: kleuren.aubergine,
  },
  omschrijving: {
    minHeight: 84,
    paddingVertical: 12,
    textAlignVertical: 'top',
  },
  fout: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 14,
    textAlign: 'center',
    color: kleuren.rozeDonker,
  },
});
