/** Auth-context: wie is aangemeld (rol, voornaam, uitgerekende datum) en de acties registreren, aanmelden, afmelden. */
// GDPR: log nooit de token, het e-mailadres of de uitgerekende datum.

import type { Href } from 'expo-router';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import * as auth from '@/services/auth';
import type { Gebruiker, RegistreerGegevens, Resultaat, Rol } from '@/services/auth';
import { bewaarToken, laadToken, wisToken } from '@/services/tokenOpslag';
import { bewaarZwangerschap, haalZwangerschap, type OnboardingAntwoorden, type Zwangerschap } from '@/services/zwangerschap';

type AuthWaarde = {
  /** 'laden' = bij het opstarten kijken we nog of er een geldige token is. */
  status: 'laden' | 'afgemeld' | 'aangemeld';
  gebruiker: Gebruiker | null;
  rol: Rol | null;
  voornaam: string;
  /** "2027-04-15", of null zolang de onboarding niet gedaan is. */
  uitgerekend: string | null;
  zwangerschap: Zwangerschap | null;
  registreer: (g: RegistreerGegevens) => Promise<Resultaat<Gebruiker>>;
  meldAan: (email: string, wachtwoord: string) => Promise<Resultaat<Gebruiker>>;
  geefToestemming: () => Promise<Resultaat<Gebruiker>>;
  rondOnboardingAf: (z: OnboardingAntwoorden) => Promise<Resultaat<Zwangerschap>>;
  meldAf: () => Promise<void>;
};

const AuthContext = createContext<AuthWaarde | null>(null);

/** Naar welk scherm moet deze gebruiker na het aanmelden of opstarten? */
export function startScherm(gebruiker: Gebruiker | null, zwangerschap: Zwangerschap | null): Href {
  if (!gebruiker) return '/welkom';
  if (gebruiker.rol === 'buddy') return '/buddy';
  if (gebruiker.rol === 'vroedvrouw') return '/vroedvrouw';
  if (!gebruiker.toestemming) return '/toestemming';
  if (!zwangerschap) return '/onboarding';
  return '/home';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthWaarde['status']>('laden');
  const [token, setToken] = useState<string | null>(null);
  const [gebruiker, setGebruiker] = useState<Gebruiker | null>(null);
  const [zwangerschap, setZwangerschap] = useState<Zwangerschap | null>(null);

  /**
   * Na een geslaagde login of registratie: alles bewaren en de zwangerschap ophalen.
   * Lukt dat ophalen niet, dan starten we niet: anders lijkt het of ze de onboarding nog moet doen.
   */
  async function startSessie(nieuweToken: string, nieuweGebruiker: Gebruiker): Promise<Resultaat<Gebruiker>> {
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
    setToken(nieuweToken);
    setGebruiker(nieuweGebruiker);
    setZwangerschap(nieuweZwangerschap);
    setStatus('aangemeld');
    return { ok: true, data: nieuweGebruiker };
  }

  async function meldAf() {
    await wisToken();
    setToken(null);
    setGebruiker(null);
    setZwangerschap(null);
    setStatus('afgemeld');
  }

  // Bij het opstarten: is er een bewaarde token en is die nog geldig (GET /auth/me)?
  useEffect(() => {
    (async () => {
      const bewaard = await laadToken();
      const mij = bewaard ? await auth.haalMij(bewaard) : null;
      const sessie = bewaard && mij?.ok ? await startSessie(bewaard, mij.data) : null;
      if (!sessie?.ok) await meldAf();
    })();
    // Lege lijst: enkel één keer bij het opstarten.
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
    if (r.ok) setGebruiker(r.data);
    return r;
  }

  async function rondOnboardingAf(z: OnboardingAntwoorden): Promise<Resultaat<Zwangerschap>> {
    if (!gebruiker) return { ok: false, fout: 'nietAangemeld' };
    const r = await bewaarZwangerschap(gebruiker.id, z);
    if (r.ok) setZwangerschap(r.data);
    return r;
  }

  const waarde: AuthWaarde = {
    status,
    gebruiker,
    rol: gebruiker?.rol ?? null,
    voornaam: gebruiker?.voornaam ?? '',
    uitgerekend: zwangerschap?.uitgerekend ?? null,
    zwangerschap,
    registreer,
    meldAan,
    geefToestemming,
    rondOnboardingAf,
    meldAf,
  };

  return <AuthContext value={waarde}>{children}</AuthContext>;
}

/** Gebruik in een scherm: const { rol, meldAan } = useAuth(); */
export function useAuth(): AuthWaarde {
  const waarde = use(AuthContext);
  if (!waarde) throw new Error('useAuth moet binnen <AuthProvider> gebruikt worden.');
  return waarde;
}
