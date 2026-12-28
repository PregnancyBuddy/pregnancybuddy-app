/** Scherm V24 Mijn contacten: de nummers van haar zorgverleners. Ze staan klaar bij Alarmsignalen (V07). */
import { Lock, Phone } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { Bevestiging, BottomBar, Card, FormulierScherm, GradientHeader, Melding, Tekst, TextField } from '@/components/ui';
import { kleuren, lettertypen } from '@/constants/theme';
import { CONTACT_SOORTEN, type Contact, type ContactSoort } from '@/data/contacten';
import { useAuth } from '@/hooks/useAuth';
import { useLokaal } from '@/hooks/useLokaal';
import { useTerug } from '@/hooks/useTerug';

type Velden = Record<ContactSoort, Contact>;

/** 8 tot 15 cijfers, met + vooraan en spaties, punten, schuine strepen, streepjes of haakjes ertussen. */
function geldigNummer(telefoon: string): boolean {
  return /^\+?[\d\s./()-]+$/.test(telefoon) && /^\d{8,15}$/.test(telefoon.replace(/\D/g, ''));
}

export default function ContactenScherm() {
  const { t } = useTranslation();
  const terug = useTerug('/home');
  const { fase } = useAuth();
  // Na afsluiten (V21) verwijzen we nergens meer naar de zwangerschap.
  const ondertitel = fase ? (fase.soort === 'geboren' ? t('contacten.ondertitelGeboren') : undefined) : t('contacten.ondertitel');
  const [bewaard, bewaar] = useLokaal('contacten');
  const [velden, setVelden] = useState<Velden>(
    () => Object.fromEntries(CONTACT_SOORTEN.map((s) => [s, bewaard[s] ?? { naam: '', telefoon: '' }])) as Velden,
  );
  const [fouten, setFouten] = useState<ContactSoort[]>([]);
  const [stand, setStand] = useState<'open' | 'opgeslagen' | 'mislukt'>('open');

  function wijzig(soort: ContactSoort, deel: Partial<Contact>) {
    setVelden((oud) => ({ ...oud, [soort]: { ...oud[soort], ...deel } }));
    setFouten((oud) => oud.filter((s) => s !== soort));
    setStand('open');
  }

  async function opslaan() {
    const schoon = CONTACT_SOORTEN.map((s) => [s, { naam: velden[s].naam.trim(), telefoon: velden[s].telefoon.trim() }] as const);
    // Leeg mag. Wel een nummer, of enkel een naam? Dan moet het nummer kloppen, want je belt het in nood.
    const fout = schoon.filter(([, c]) => (c.naam || c.telefoon) && !geldigNummer(c.telefoon)).map(([s]) => s);
    setFouten(fout);
    if (fout.length > 0) return;
    const gelukt = await bewaar(Object.fromEntries(schoon.filter(([, c]) => c.telefoon)));
    setStand(gelukt ? 'opgeslagen' : 'mislukt');
  }

  return (
    <FormulierScherm
      header={<GradientHeader compact title={t('contacten.titel')} subtitle={ondertitel} onBack={terug} />}
      bottomBar={
        <BottomBar
          knopTitel={t('contacten.opslaan')}
          onKnop={opslaan}
          fout={fouten.length > 0 ? t('authFout.ongeldig') : stand === 'mislukt' ? t('authFout.nietBewaard') : undefined}
          boven={stand === 'opgeslagen' ? <Bevestiging tekst={t('contacten.opgeslagen')} /> : null}
        />
      }>
      {CONTACT_SOORTEN.map((soort) => {
        const naamLabel = t(soort === 'materniteit' ? 'contacten.ziekenhuis' : 'contacten.naam');
        const wie = t(`contacten.soort.${soort}`);
        return (
          <Card key={soort} style={styles.kaart}>
            <Tekst style={styles.titel} accessibilityRole="header">
              {wie}
            </Tekst>
            <TextField
              label={naamLabel}
              accessibilityLabel={`${wie}: ${naamLabel}`}
              value={velden[soort].naam}
              onChangeText={(naam) => wijzig(soort, { naam })}
              maxLength={80}
            />
            <TextField
              label={t('contacten.telefoon')}
              accessibilityLabel={`${wie}: ${t('contacten.telefoon')}`}
              icon={Phone}
              value={velden[soort].telefoon}
              onChangeText={(telefoon) => wijzig(soort, { telefoon })}
              placeholder={t('contacten.telefoonVoorbeeld')}
              keyboardType="phone-pad"
              maxLength={25}
              error={fouten.includes(soort) ? t('contacten.telefoonFout') : undefined}
            />
          </Card>
        );
      })}
      <Melding soort="lila" icoon={Lock}>
        {t('contacten.privacy')}
      </Melding>
    </FormulierScherm>
  );
}

const styles = StyleSheet.create({
  kaart: {
    gap: 12,
    borderRadius: 24,
  },
  titel: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 15,
    color: kleuren.aubergine,
  },
});
