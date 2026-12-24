/** Scherm V16 Instellingen: profiel, zwangerschap, contacten, taal, beveiliging, tekstgrootte en privacy. */
import { router } from 'expo-router';
import {
  Baby,
  Bell,
  Calendar,
  CalendarDays,
  ClipboardList,
  Contact,
  EyeOff,
  HandHeart,
  HeartOff,
  Lock,
  Mail,
  ShieldCheck,
  Users,
} from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { SchermMetBalk } from '@/components/SchermMetBalk';
import { Button, Card, Kop, LijstRij, SchakelRij, Segment, Tekst } from '@/components/ui';
import { kleuren, lettertypen } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { useLokaal } from '@/hooks/useLokaal';
import type { Taal } from '@/i18n';
import { kiesTaal } from '@/i18n/kiesTaal';
import { TEKSTGROOTTES, type Tekstgrootte } from '@/services/opslag';
import { kanVergrendelen, vraagOntgrendeling } from '@/services/slot';
import { bevestig } from '@/utils/bevestig';
import { korteDatum } from '@/utils/datum';
import { eersteNaam } from '@/utils/naam';

// Elke taal in haar eigen taal, zodat iedereen haar eigen taal herkent.
const TALEN: { waarde: Taal; label: string }[] = [
  { waarde: 'nl', label: 'Nederlands' },
  { waarde: 'fr', label: 'Français' },
  { waarde: 'en', label: 'English' },
];
const GROOTTES = Object.keys(TEKSTGROOTTES) as Tekstgrootte[];

export default function InstellingenScherm() {
  const { t, i18n } = useTranslation();
  const taal = i18n.language as Taal;
  const { gebruiker, voornaam, zwangerschap, fase, meldAf } = useAuth();
  const [grootte, zetGrootte] = useLokaal('tekstgrootte');
  const [discreet, zetDiscreet] = useLokaal('discreet');
  const [nieuwsbrief, zetNieuwsbrief] = useLokaal('nieuwsbrief');
  const [slot, zetSlot] = useLokaal('slot');
  const [slotFout, setSlotFout] = useState<'slotGeenCode' | 'slotMislukt' | null>(null);
  // Na afsluiten (V21) blijft enkel over wat niets met de zwangerschap te maken heeft.
  const gesloten = fase?.soort === 'afgesloten';
  const geboren = fase?.soort === 'geboren';

  /** Het slot gaat pas aan (of uit) nadat ze zich één keer kon aanmelden: zo sluit ze zichzelf niet buiten. */
  async function wisselSlot(aan: boolean) {
    setSlotFout(null);
    if (aan && !(await kanVergrendelen())) return setSlotFout('slotGeenCode');
    if (await vraagOntgrendeling(t('instellingen.slotVraag'), t('algemeen.annuleren'))) zetSlot(aan);
    else if (aan) setSlotFout('slotMislukt');
  }

  /** Eerst waarschuwen: afmelden wist ook wat enkel op de gsm staat. Daarna brengt de Bewaker haar naar welkom. */
  async function afmelden() {
    if (await bevestig(t('algemeen.afmeldenTitel'), t('algemeen.afmeldenUitleg'), t('algemeen.afmelden'))) await meldAf();
  }

  return (
    <SchermMetBalk titel={t('instellingen.titel')} rechts={<View />} zonderBalk={gesloten}>
      <View style={styles.profiel}>
        <View style={styles.avatar} accessible={false}>
          <Tekst style={styles.letter} maxFontSizeMultiplier={1.3}>
            {eersteNaam(voornaam).charAt(0).toUpperCase()}
          </Tekst>
        </View>
        <View style={styles.wie}>
          <Tekst style={styles.naam}>{eersteNaam(voornaam)}</Tekst>
          <Tekst style={styles.uitleg}>{[gebruiker?.email, gesloten ? null : zwangerschap?.gemeente].filter(Boolean).join(' · ')}</Tekst>
        </View>
      </View>

      {gesloten ? null : (
        <>
          <Kop>{t('instellingen.zwangerschap')}</Kop>
          <Card style={styles.lijst}>
            {/* De backend laat de datum niet wijzigen: daarom enkel tonen, geen knop. */}
            {geboren ? (
              <LijstRij icoon={Baby} titel={t('geboren.titel')} uitleg={korteDatum(fase.datum, taal)} onPress={() => router.push('/geboren')} />
            ) : zwangerschap ? (
              <View style={styles.datum} accessible>
                <View style={styles.vak}>
                  <Calendar color={kleuren.paarsAccent} size={18} />
                </View>
                <Tekst style={styles.datumLabel}>{t('instellingen.uitgerekend')}</Tekst>
                <Tekst style={styles.datumWaarde}>{korteDatum(zwangerschap.uitgerekend, taal)}</Tekst>
              </View>
            ) : null}
            {geboren ? null : <LijstRij icoon={Baby} titel={t('geboren.rij')} onPress={() => router.push('/geboren')} />}
            <LijstRij icoon={ClipboardList} titel={t('basis.rij')} onPress={() => router.push('/basisinstellingen')} laatste={geboren} />
            {geboren ? null : <LijstRij icoon={HeartOff} titel={t('afsluiten.titel')} onPress={() => router.push('/afsluiten')} laatste />}
          </Card>
        </>
      )}

      <Kop>{t('instellingen.afsprakenKop')}</Kop>
      <Card style={styles.lijst}>
        {gesloten ? null : <LijstRij icoon={CalendarDays} titel={t('afspraak.titel')} onPress={() => router.push('/afspraken')} />}
        <LijstRij icoon={Contact} titel={t('contacten.titel')} onPress={() => router.push('/contacten')} laatste />
      </Card>

      <Kop>{t('instellingen.app')}</Kop>
      <Segment label={t('instellingen.taal')} keuzes={TALEN} gekozen={taal} onKies={kiesTaal} />
      {gesloten ? null : (
        <Card style={styles.lijst}>
          <LijstRij icoon={Bell} titel={t('meldingen.titel')} onPress={() => router.push('/meldingen')} />
          {geboren ? null : <LijstRij icoon={CalendarDays} titel={t('agenda.titel')} onPress={() => router.push('/agenda')} />}
          <LijstRij icoon={Users} titel={t('instellingen.familie')} onPress={() => router.push('/delen')} laatste />
        </Card>
      )}

      <Kop>{t('instellingen.veiligheid')}</Kop>
      <Card style={styles.lijst}>
        {gesloten ? null : (
          <SchakelRij
            icoon={EyeOff}
            titel={t('instellingen.discreet')}
            uitleg={t('instellingen.discreetUitleg')}
            aan={discreet}
            onWissel={zetDiscreet}
          />
        )}
        <SchakelRij icoon={Lock} titel={t('instellingen.slot')} uitleg={t('instellingen.slotUitleg')} aan={slot} onWissel={wisselSlot} laatste />
      </Card>
      {slotFout ? (
        <Tekst style={styles.fout} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {t(`instellingen.${slotFout}`)}
        </Tekst>
      ) : null}
      <View style={styles.blok}>
        <Tekst style={styles.label}>{t('instellingen.tekstgrootte')}</Tekst>
        <Segment
          label={t('instellingen.tekstgrootte')}
          keuzes={GROOTTES.map((g) => ({ waarde: g, label: t(`instellingen.grootte.${g}`) }))}
          gekozen={grootte}
          onKies={zetGrootte}
        />
      </View>

      {gesloten ? null : (
        <>
          <Kop>{t('instellingen.community')}</Kop>
          <Card style={styles.lijst}>
            <SchakelRij
              icoon={Mail}
              titel={t('instellingen.nieuwsbrief')}
              uitleg={t('instellingen.nieuwsbriefUitleg')}
              aan={nieuwsbrief}
              onWissel={zetNieuwsbrief}
            />
            <LijstRij icoon={HandHeart} titel={t('instellingen.doneren')} onPress={() => router.push('/doneren')} laatste />
          </Card>
        </>
      )}

      <Card style={styles.lijst}>
        <LijstRij icoon={ShieldCheck} titel={t('instellingen.privacy')} onPress={() => router.push('/privacy')} laatste />
      </Card>
      <Button title={t('algemeen.afmelden')} variant="secondary" size="large" onPress={afmelden} />
    </SchermMetBalk>
  );
}

const styles = StyleSheet.create({
  profiel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kleuren.paarsAccent,
  },
  letter: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 22,
    color: kleuren.kaart,
  },
  wie: {
    flex: 1,
    gap: 2,
  },
  naam: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 18,
    color: kleuren.aubergine,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 18,
    color: kleuren.tekstGrijs,
  },
  lijst: {
    paddingVertical: 4,
    borderRadius: 22,
  },
  datum: {
    minHeight: 56,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1ECF8',
  },
  vak: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kleuren.lilaLicht,
  },
  datumLabel: {
    flexGrow: 1,
    flexShrink: 1,
    fontFamily: lettertypen.tekstMedium,
    fontSize: 15,
    color: kleuren.aubergine,
  },
  datumWaarde: {
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    color: kleuren.tekstGrijs,
  },
  blok: {
    gap: 8,
  },
  label: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.aubergine,
  },
  fout: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 13,
    lineHeight: 19,
    color: kleuren.rozeDonker,
  },
});
