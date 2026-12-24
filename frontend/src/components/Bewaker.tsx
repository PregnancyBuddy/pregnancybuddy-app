/** Bewaakt de schermen van de zwangere vrouw: zonder login naar welkom, en na afsluiten (V21) enkel nog de rustige schermen. */
import { router, usePathname } from 'expo-router';
import { useEffect } from 'react';

import { useAuth } from '@/hooks/useAuth';

/** Schermen die enkel werken met een account. De schermen van buddy, familie, vroedvrouw en beheer staan hier niet bij. */
const MET_LOGIN = [
  'home', 'hulp', 'tijdlijn', 'vraag', 'hulp-vragen', 'geen-buddy', 'review', 'bericht', 'afsluiten',
  'afspraken', 'agenda', 'alarmsignalen', 'contacten', 'instellingen', 'meldingen', 'taak', 'delen', 'doneren',
  'vragen', 'dagboek', 'info', 'artikel', 'luisteren', 'geboren', 'offline', 'basisinstellingen',
];
/** Wat na "Zwangerschap afsluiten" nog open mag: niets over de baby. */
const NA_AFSLUITEN = ['home', 'contacten', 'instellingen', 'afsluiten'];
/** Wat na "Mijn baby is geboren" (V29) niet meer past. */
const NIET_NA_GEBOORTE = ['agenda', 'afsluiten', 'alarmsignalen'];

export function Bewaker() {
  const { status, gebruiker, fase } = useAuth();
  const scherm = usePathname().split('/')[1];
  const zonderLogin = status === 'afgemeld' && MET_LOGIN.includes(scherm);
  const gesloten =
    (fase?.soort === 'afgesloten' && MET_LOGIN.includes(scherm) && !NA_AFSLUITEN.includes(scherm)) ||
    (fase?.soort === 'geboren' && NIET_NA_GEBOORTE.includes(scherm));

  // Toestemming ingetrokken (V28) of nooit gegeven: eerst A04.
  const zonderToestemming = gebruiker?.rol === 'zwanger' && !gebruiker.toestemming && MET_LOGIN.includes(scherm);

  useEffect(() => {
    if (!zonderLogin && !gesloten && !zonderToestemming) return;
    // Eerst alle schermen sluiten, zodat de terugknop er niet meer naartoe gaat.
    if (router.canDismiss()) router.dismissAll();
    router.replace(zonderLogin ? '/welkom' : zonderToestemming ? '/toestemming' : '/home');
  }, [zonderLogin, gesloten, zonderToestemming]);

  return null;
}
