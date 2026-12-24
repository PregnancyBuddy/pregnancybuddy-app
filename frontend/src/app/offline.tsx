/** Scherm V22 Offline: 112, de bewaarde taken en wat er op internet wacht. */
import { Bot, HeartHandshake, Phone, Wifi, WifiOff } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { SchermMetBalk } from '@/components/SchermMetBalk';
import { Bevestiging, Card, Kop, Melding, Tekst, Vinkje } from '@/components/ui';
import { kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';
import { NOODNUMMER } from '@/data/contacten';
import { useAuth } from '@/hooks/useAuth';
import { useOnline } from '@/hooks/useOnline';
import { useTijdlijn } from '@/hooks/useTijdlijn';
import type { Taal } from '@/i18n';
import { tijdstipTekst } from '@/utils/datum';
import { dezeWeek } from '@/utils/tijdlijn';
import { berekenVoortgang } from '@/utils/zwangerschapsweek';

export default function OfflineScherm() {
  const { t, i18n } = useTranslation();
  const taal = i18n.language as Taal;
  const online = useOnline();
  const { uitgerekend } = useAuth();
  const { taken, bewaardOp, aantalWachtend, zetKlaar } = useTijdlijn();
  const lijst = uitgerekend ? dezeWeek(taken, berekenVoortgang(uitgerekend).week) : [];

  return (
    <SchermMetBalk titel={t('offline.titel')} rechts={<View />}>
      {online ? (
        <Melding soort="groen" icoon={Wifi} voorlezen>
          {t('offline.terugOnline')}
        </Melding>
      ) : (
        <Melding soort="geel" icoon={WifiOff}>
          {bewaardOp ? t('offline.uitlegVan', { moment: tijdstipTekst(bewaardOp, taal) }) : t('offline.uitleg')}
        </Melding>
      )}

      <Pressable
        onPress={() => Linking.openURL(`tel:${NOODNUMMER}`)}
        accessibilityRole="link"
        style={({ pressed }) => [styles.nood, pressed && styles.ingedrukt]}>
        <Phone color={kleuren.kaart} size={22} />
        <View style={styles.tekst}>
          <Tekst style={styles.noodTitel}>{t('offline.nood')}</Tekst>
          <Tekst style={styles.noodUitleg}>{t('offline.noodUitleg')}</Tekst>
        </View>
      </Pressable>

      <Kop>{t('home.dezeWeek')}</Kop>
      {lijst.length === 0 ? <Tekst style={styles.uitleg}>{t('tijdlijn.geenTaken')}</Tekst> : null}
      {lijst.map((taak) => (
        <Pressable
          key={taak.id}
          onPress={() => zetKlaar(taak.id, !taak.klaar)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: taak.klaar }}
          style={styles.taak}>
          <Vinkje klaar={taak.klaar} grootte={26} />
          <View style={styles.tekst}>
            <Tekst style={styles.titel}>{taak.titel[taal]}</Tekst>
            <Tekst style={styles.uitleg}>{t(`tijdlijn.categorie.${taak.categorie}`)}</Tekst>
          </View>
        </Pressable>
      ))}
      {aantalWachtend > 0 ? <Bevestiging tekst={t('offline.wachtend', { count: aantalWachtend })} /> : null}
      <Tekst style={styles.uitleg}>{t('offline.afvinken')}</Tekst>

      {online ? null : (
        <>
          <Kop>{t('offline.niet')}</Kop>
          <Card style={styles.kaart}>
            {(
              [
                [HeartHandshake, t('home.hulp.knop')],
                [Bot, t('offline.vraag')],
              ] as const
            ).map(([Icoon, titel]) => (
              <View key={titel} style={styles.wacht} accessible>
                <Icoon color={kleuren.tekstGrijs} size={18} />
                <View style={styles.tekst}>
                  <Tekst style={styles.wachtTitel}>{titel}</Tekst>
                  <Tekst style={styles.uitleg}>{t('offline.wacht')}</Tekst>
                </View>
              </View>
            ))}
          </Card>
        </>
      )}
    </SchermMetBalk>
  );
}

const styles = StyleSheet.create({
  ingedrukt: {
    opacity: 0.85,
  },
  nood: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: zwangerKleuren.alarmTekst,
  },
  noodTitel: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 15,
    color: kleuren.kaart,
  },
  noodUitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    color: kleuren.kaart,
  },
  tekst: {
    flex: 1,
    gap: 3,
  },
  taak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: kleuren.kaart,
  },
  titel: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
    color: kleuren.aubergine,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 18,
    color: kleuren.tekstGrijs,
  },
  kaart: {
    gap: 6,
    borderRadius: 22,
  },
  wacht: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  wachtTitel: {
    fontFamily: lettertypen.tekstMedium,
    fontSize: 15,
    color: kleuren.tekstGrijs,
  },
});
