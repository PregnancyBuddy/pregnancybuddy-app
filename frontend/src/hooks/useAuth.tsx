/** Auth-context: wie is aangemeld (rol, voornaam, uitgerekende datum) en de acties registreren, aanmelden, afmelden. */
// GDPR: log nooit de token, het e-mailadres of de uitgerekende datum.

import type { Href } from 'expo-router';
import { createContext, use, useEffect, useEffectEvent, useState, type ReactNode } from 'react';

import { useLokaal } from '@/hooks/useLokaal';
import i18n from '@/i18n';
import * as auth from '@/services/auth';
import { laadOpslag, lees, wisPersoonlijk, zet, type Fase } from '@/services/opslag';
import type { Gebruiker, RegistreerGegevens, Resultaat, Rol } from '@/services/auth';
import { bewaarToken, laadToken, wisToken } from '@/services/tokenOpslag';
import { bewaarZwangerschap, haalZwangerschap, type OnboardingAntwoorden, type Zwangerschap } from '@/services/zwangerschap';
import { isBuddyGeactiveerd } from '@/services/buddy';

type AuthWaarde = {
  /** 'laden' = bij het opstarten kijken we nog of er een geldige token is. */
  status: 'laden' | 'afgemeld' | 'aangemeld';
  gebruiker: Gebruiker | null;
  rol: Rol | null;
  voornaam: string;
  /** "2027-04-15", of null zolang de onboarding niet gedaan is. */
  uitgerekend: string | null;
  zwangerschap: Zwangerschap | null;
  /** Afgesloten (V21) of bevallen (V29), of null zolang ze zwanger is. */
  fase: Fase | null;
  registreer: (g: RegistreerGegevens) => Promise<Resultaat<Gebruiker>>;
  meldAan: (email: string, wachtwoord: string) => Promise<Resultaat<Gebruiker>>;
  geefToestemming: () => Promise<Resultaat<Gebruiker>>;
  rondOnboardingAf: (z: OnboardingAntwoorden) => Promise<Resultaat<Zwangerschap>>;
  /** Meldt af en wist alles wat persoonlijk is van deze gsm. Waarschuw de gebruiker eerst. */
  meldAf: () => Promise<void>;
  /** Trekt de toestemming in (V28): de tijdlijn is dan gepauzeerd tot ze A04 opnieuw invult. */
  trekToestemmingIn: () => Promise<boolean>;
  /** Wist het account op de server en alles op de gsm. */
  verwijderAccount: () => Promise<Resultaat<null>>;
};

const AuthContext = createContext<AuthWaarde | null>(null);

/** Naar welk scherm moet deze gebruiker na het aanmelden of opstarten? */
export function startScherm(gebruiker: Gebruiker | null, zwangerschap: Zwangerschap | null): Href {
  if (!gebruiker) return '/welkom';
  if (gebruiker.rol === 'buddy') return isBuddyGeactiveerd(gebruiker.id) ? '/buddy/aanvragen' : '/buddy';
  if (gebruiker.rol === 'vroedvrouw') return '/vroedvrouw';
  if (gebruiker.rol === 'beheerder') return '/beheer';
  if (!gebruiker.toestemming) return '/toestemming';
  if (!zwangerschap) return '/onboarding';
  return '/home';
}

/** Onthoudt wie aangemeld is, zodat de app ook zonder internet kan starten. */
const bewaarSessie = (gebruiker: Gebruiker, zwangerschap: Zwangerschap | null) => zet('sessie', { gebruiker, zwangerschap });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthWaarde['status']>('laden');
  const [token, setToken] = useState<string | null>(null);
  const [gebruiker, setGebruiker] = useState<Gebruiker | null>(null);
  const [zwangerschap, setZwangerschap] = useState<Zwangerschap | null>(null);
  const [fases, zetFases] = useLokaal('fase');
  const [ingetrokken, zetIngetrokken] = useLokaal('ingetrokken');
  // TODO backend: intrekken bestaat nog niet op de server, dus we onthouden het op de gsm.
  const zichtbaar = gebruiker && ingetrokken[gebruiker.id] ? { ...gebruiker, toestemming: false } : gebruiker;

  function toonSessie(nieuweToken: string, nieuweGebruiker: Gebruiker, nieuweZwangerschap: Zwangerschap | null) {
    setToken(nieuweToken);
    setGebruiker(nieuweGebruiker);
    setZwangerschap(nieuweZwangerschap);
    setStatus('aangemeld');
  }

  /**
   * Na een geslaagde login of registratie: alles bewaren en de zwangerschap ophalen.
   * Lukt dat ophalen niet, dan starten we niet: anders lijkt het of ze de onboarding nog moet doen.
   */
  async function startSessie(nieuweToken: string, nieuweGebruiker: Gebruiker): Promise<Resultaat<Gebruiker>> {
    // Staan er nog gegevens van iemand anders op deze gsm (bv. na een verlopen sessie)? Eerst wissen.
    const eigenaar = lees('eigenaar');
    if (eigenaar && eigenaar !== nieuweGebruiker.id) await wisPersoonlijk();
    await bewaarToken(nieuweToken);
    let nieuweZwangerschap: Zwangerschap | null = null;
    if (nieuweGebruiker.rol === 'zwanger') {
      const z = await haalZwangerschap(nieuweGebruiker.id);
      if (!z.ok) {
        await wisToken();
        return z;
      }
      nieuweZwangerschap = z.data;
    }
    await zet('eigenaar', nieuweGebruiker.id);
    await bewaarSessie(nieuweGebruiker, nieuweZwangerschap);
    toonSessie(nieuweToken, nieuweGebruiker, nieuweZwangerschap);
    return { ok: true, data: nieuweGebruiker };
  }

  function toonAfgemeld() {
    setToken(null);
    setGebruiker(null);
    setZwangerschap(null);
    setStatus('afgemeld');
  }

  async function meldAf() {
    toonAfgemeld();
    await wisPersoonlijk();
  }

  async function trekToestemmingIn(): Promise<boolean> {
    return gebruiker ? zetIngetrokken((oud) => ({ ...oud, [gebruiker.id]: true })) : false;
  }

  async function verwijderAccount(): Promise<Resultaat<null>> {
    if (!token || !gebruiker) return { ok: false, fout: 'nietAangemeld' };
    const r = await auth.verwijderAccount(token);
    if (!r.ok) return r;
    const { id } = gebruiker;
    await zetFases(({ [id]: _weg, ...rest }) => rest);
    await zetIngetrokken(({ [id]: _weg, ...rest }) => rest);
    await meldAf();
    return r;
  }

  // Bij het opstarten: is er een bewaarde token en is die nog geldig (GET /auth/me)?
  const herstelSessie = useEffectEvent(async () => {
    const bewaard = await laadToken();
    if (!bewaard) return toonAfgemeld();
    // Meteen starten met wat we laatst wisten: zo wacht ze niet op de server en werkt de app ook zonder internet.
    const laatste = lees('sessie');
    if (laatste) toonSessie(bewaard, laatste.gebruiker, laatste.zwangerschap);

    const mij = await auth.haalMij(bewaard);
    const z = mij.ok && mij.data.rol === 'zwanger' ? await haalZwangerschap(mij.data.id) : null;
    // Intussen zelf afgemeld of met een ander account aangemeld? Dan is dit antwoord niet meer van tel.
    if (lees('token') !== bewaard) return;
    const fout = !mij.ok ? mij.fout : z && !z.ok ? z.fout : null;
    if (mij.ok && !fout) {
      // Rondde ze intussen de onboarding af? Dan is de zwangerschap op de gsm nieuwer dan dit antwoord.
      const zwanger = (z?.ok ? z.data : null) ?? lees('sessie')?.zwangerschap ?? null;
      await bewaarSessie(mij.data, zwanger);
      return toonSessie(bewaard, mij.data, zwanger);
    }
    // Enkel een ongeldige sessie meldt af. Geen internet of een serverfout: gewoon verder.
    if (laatste && fout !== 'nietAangemeld' && fout !== 'nietActief') return;
    // Dagboek en afspraken blijven staan: na opnieuw aanmelden met hetzelfde account zijn ze er nog.
    await wisToken();
    toonAfgemeld();
  });
  useEffect(() => {
    laadOpslag().then(() => {
      const taal = lees('taal');
      if (taal) i18n.changeLanguage(taal);
      herstelSessie();
    });
  }, []);

  async function registreer(g: RegistreerGegevens): Promise<Resultaat<Gebruiker>> {
    const r = await auth.registreer(g);
    if (!r.ok) return r;
    return startSessie(r.data.token, r.data.gebruiker);
  }

  async function meldAan(email: string, wachtwoord: string): Promise<Resultaat<Gebruiker>> {
    const r = await auth.aanmelden(email, wachtwoord);
    if (!r.ok) return r;
    return startSessie(r.data.token, r.data.gebruiker);
  }

  async function geefToestemming(): Promise<Resultaat<Gebruiker>> {
    if (!token) return { ok: false, fout: 'nietAangemeld' };
    const r = await auth.geefToestemming(token);
    if (r.ok) {
      await zetIngetrokken(({ [r.data.id]: _weg, ...rest }) => rest);
      setGebruiker(r.data);
      await bewaarSessie(r.data, zwangerschap);
    }
    return r;
  }

  async function rondOnboardingAf(z: OnboardingAntwoorden): Promise<Resultaat<Zwangerschap>> {
    if (!gebruiker) return { ok: false, fout: 'nietAangemeld' };
    const r = await bewaarZwangerschap(gebruiker.id, z);
    if (r.ok) {
      setZwangerschap(r.data);
      await bewaarSessie(gebruiker, r.data);
    }
    return r;
  }

  const waarde: AuthWaarde = {
    status,
    gebruiker: zichtbaar,
    rol: gebruiker?.rol ?? null,
    voornaam: gebruiker?.voornaam ?? '',
    uitgerekend: zwangerschap?.uitgerekend ?? null,
    zwangerschap,
    fase: gebruiker ? (fases[gebruiker.id] ?? null) : null,
    registreer,
    meldAan,
    geefToestemming,
    rondOnboardingAf,
    meldAf,
    trekToestemmingIn,
    verwijderAccount,
  };

  return <AuthContext value={waarde}>{children}</AuthContext>;
}

/** Gebruik in een scherm: const { rol, meldAan } = useAuth(); */
export function useAuth(): AuthWaarde {
  const waarde = use(AuthContext);
  if (!waarde) throw new Error('useAuth moet binnen <AuthProvider> gebruikt worden.');
  return waarde;
}
