/** V10, deel "Een vraag stellen": kies een vroedvrouw als buddy. Je gaat meteen naar de berichten (V31), zonder tijdslot. */
import { router } from 'expo-router';
import { Heart, MapPin, TriangleAlert } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button, Card, Laadfout, Melding, Tekst, TextField, useGroteTekst } from '@/components/ui';
import { kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';
import type { Taal } from '@/i18n';
import type { AuthFout } from '@/services/auth';
import { haalVroedvrouwen, type Buddy } from '@/services/hulp';
import { eersteNaam } from '@/utils/naam';

import { Avatar } from './Avatar';

type Gevonden = { sleutel: string; lijst: Buddy[]; fout: AuthFout | null };

export function VroedvrouwKeuze({ postcode, onPostcode }: { postcode: string; onPostcode: (postcode: string) => void }) {
  const { t, i18n } = useTranslation();
  const groot = useGroteTekst();
  const [gevonden, setGevonden] = useState<Gevonden | null>(null);
  const [poging, setPoging] = useState(0);
  const volledig = /^\d{4}$/.test(postcode);
  const sleutel = `${postcode}-${poging}`;

  useEffect(() => {
    if (!volledig) return;
    let actief = true;
    haalVroedvrouwen(postcode).then((r) => {
      if (actief) setGevonden({ sleutel, lijst: r.ok ? r.data : [], fout: r.ok ? null : r.fout });
    });
    return () => {
      actief = false;
    };
  }, [sleutel, volledig, postcode]);

  const resultaat = volledig && gevonden?.sleutel === sleutel ? gevonden : null;

  return (
    <>
      <Melding soort="groen" icoon={Heart} vet={t('hulpVragen.gratis')}>
        {t('hulpVragen.gratisVroedvrouw')}
      </Melding>
      <TextField
        label={t('hulpVragen.postcode')}
        icon={MapPin}
        value={postcode}
        onChangeText={(tekst) => onPostcode(tekst.replace(/\D/g, '').slice(0, 4))}
        placeholder={t('hulpVragen.postcodeVoorbeeld')}
        keyboardType="number-pad"
        maxLength={4}
      />

      {volledig && !resultaat ? <ActivityIndicator color={kleuren.paarsAccent} /> : null}
      {resultaat?.fout ? <Laadfout fout={resultaat.fout} onOpnieuw={() => setPoging((p) => p + 1)} /> : null}
      {resultaat && !resultaat.fout && resultaat.lijst.length === 0 ? (
        <Tekst style={styles.uitleg}>{t('hulpVragen.geenVroedvrouw', { postcode })}</Tekst>
      ) : null}
      {resultaat?.lijst.length ? (
        <Tekst style={styles.kop} accessibilityRole="header">
          {t('hulpVragen.vroedvrouwen')}
        </Tekst>
      ) : null}

      {resultaat?.lijst.map((b) => (
        <Card key={b.id} style={styles.kaart}>
          <View style={[styles.rij, groot && styles.onderElkaar]}>
            <Avatar naam={b.naam} kleur="roze" grootte={44} />
            <View style={!groot && styles.tekst}>
              <Tekst style={styles.naam}>{b.naam ?? t('hulpVragen.erkendVroedvrouw')}</Tekst>
              <Tekst style={styles.uitleg}>{[b.postcode, b.over?.[i18n.language as Taal]].filter(Boolean).join(' · ')}</Tekst>
              <View style={styles.labels}>
                <Tekst style={[styles.label, styles.labelGroen]}>{t('hulpVragen.erkendVroedvrouw')}</Tekst>
                {b.talen ? <Tekst style={[styles.label, styles.labelLila]}>{b.talen.join(', ')}</Tekst> : null}
              </View>
            </View>
          </View>
          <Button
            title={b.naam ? t('hulpVragen.kiesVroedvrouw', { naam: eersteNaam(b.naam) }) : t('hulpVragen.kiesDeze')}
            variant="dark"
            onPress={() =>
              router.push({ pathname: '/bericht/[id]', params: { id: `vroedvrouw-${b.id}`, naam: b.naam ? eersteNaam(b.naam) : '' } })
            }
          />
        </Card>
      ))}

      <Melding soort="alarm" icoon={TriangleAlert}>
        {t('hulpVragen.alarm')}
      </Melding>
    </>
  );
}

const styles = StyleSheet.create({
  kop: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 14,
    color: kleuren.aubergine,
  },
  kaart: {
    gap: 12,
  },
  rij: {
    flexDirection: 'row',
    gap: 12,
  },
  onderElkaar: {
    flexDirection: 'column',
  },
  tekst: {
    flex: 1,
  },
  naam: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 16,
    color: kleuren.aubergine,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 18,
    color: kleuren.tekstGrijs,
  },
  labels: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 3,
  },
  label: {
    maxWidth: '100%',
    fontFamily: lettertypen.tekstVet,
    fontSize: 11,
    paddingVertical: 3,
    paddingHorizontal: 9,
    borderRadius: 12,
    overflow: 'hidden',
  },
  labelGroen: {
    backgroundColor: zwangerKleuren.groenblauwLicht,
    color: zwangerKleuren.groenblauwTekst,
  },
  labelLila: {
    backgroundColor: kleuren.lilaLicht,
    color: kleuren.paarsAccent,
  },
});
