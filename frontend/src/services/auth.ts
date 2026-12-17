/** Registreren, aanmelden, wie ben ik en toestemming: echte backend (/auth/...) of nepfuncties, volgens EXPO_PUBLIC_USE_MOCK. */
// GDPR: log hier nooit e-mail, naam, wachtwoord of token in de console.

import type { Taal } from '@/i18n';
import type { FoutSleutel, RegistratieVeld } from '@/utils/validatie';

import { api, ApiFout, GEBRUIK_NEP } from './api';
import { lees, zet, type NepAccount } from './opslag';

/** Rollen in de app. De backend gebruikt Engelse namen (zie ROL_NAAR_API). */
export type Rol = 'zwanger' | 'buddy' | 'vroedvrouw' | 'beheerder';

/** Rollen die je zelf kan kiezen bij het registreren. Een beheerder maak je nooit aan in de app. */
export type RegistreerRol = Exclude<Rol, 'beheerder'>;

export type Gebruiker = {
  id: string;
  voornaam: string;
  email: string;
  rol: Rol;
  taal: Taal;
  /** Heeft ze de privacyvoorwaarden (A04) al aanvaard? */
  toestemming: boolean;
};

/** Wat je na registreren of aanmelden krijgt: de token en wie je bent. */
export type Sessie = { token: string; gebruiker: Gebruiker };

export type RegistreerGegevens = {
  voornaam: string;
  email: string;
  wachtwoord: string;
  rol: RegistreerRol;
  taal: Taal;
};

/** Sleutels onder "authFout" in de vertaalbestanden. */
export type AuthFout =
  | 'emailBestaat' // 409
  | 'verkeerdeLogin' // 401 bij aanmelden: we zeggen niet of het e-mail of het wachtwoord is (security)
  | 'nietAangemeld' // 401 met een token: verlopen of ongeldig
  | 'nietActief' // 403
  | 'ongeldig' // 422, met de fouten per veld
  | 'zwangerschapBestaat' // onboarding: er is al een zwangerschap met een andere datum
  | 'momentBezet' // 409 bij een hulpaanvraag: iemand anders nam dit moment
  | 'aanvraagVeranderd' // 409: de aanvraag is intussen al geannuleerd, geweigerd of afgerond
  | 'nietBewaard' // opslaan op de gsm lukte niet
  | 'geenVerbinding'
  | 'onbekend';

export type Resultaat<T> =
  | { ok: true; data: T }
  | { ok: false; fout: AuthFout; velden?: Partial<Record<RegistratieVeld, FoutSleutel>> };

// ---------------------------------------------------------------------------
// Vertalen tussen de app en de backend

type ApiRol = 'pregnant' | 'buddy' | 'midwife' | 'admin';
type ApiGebruiker = { id: string; email: string; first_name: string | null; role: string; language: string; consent_at: string | null };
type ApiAuthAntwoord = { access_token: string; user: ApiGebruiker };

const ROL_NAAR_API: Record<Rol, ApiRol> = { zwanger: 'pregnant', buddy: 'buddy', vroedvrouw: 'midwife', beheerder: 'admin' };

function naarGebruiker(u: ApiGebruiker): Gebruiker {
  const rol = (Object.keys(ROL_NAAR_API) as Rol[]).find((r) => ROL_NAAR_API[r] === u.role) ?? 'zwanger';
  const taal: Taal = u.language === 'fr' || u.language === 'en' ? u.language : 'nl';
  return { id: u.id, voornaam: u.first_name ?? '', email: u.email, rol, taal, toestemming: u.consent_at !== null };
}

/** Veldnamen van de backend (422) naar ons veld en onze foutmelding. */
const VELD_VAN_API: Record<string, [RegistratieVeld, FoutSleutel]> = {
  first_name: ['voornaam', 'voornaamVerplicht'],
  email: ['email', 'emailOngeldig'],
  password: ['wachtwoord', 'wachtwoordKort'],
};

/** Zet een ApiFout om naar een AuthFout. bij401 = wat een 401 hier betekent. Ook gebruikt door de andere services. */
export function naarFout(e: unknown, bij401: AuthFout = 'nietAangemeld'): Resultaat<never> {
  if (!(e instanceof ApiFout)) return { ok: false, fout: 'onbekend' };
  if (e.soort === 'geenVerbinding') return { ok: false, fout: 'geenVerbinding' };
  switch (e.status) {
    case 409:
      return { ok: false, fout: 'emailBestaat' };
    case 401:
      return { ok: false, fout: bij401 };
    case 403:
      return { ok: false, fout: 'nietActief' };
    case 422: {
      // FastAPI: detail = [{ loc: ['body', 'email'], msg: '...' }, ...]
      const velden: Partial<Record<RegistratieVeld, FoutSleutel>> = {};
      for (const fout of Array.isArray(e.detail) ? e.detail : []) {
        const gevonden = VELD_VAN_API[String(fout?.loc?.at(-1))];
        if (gevonden) velden[gevonden[0]] = gevonden[1];
      }
      return { ok: false, fout: 'ongeldig', velden };
    }
    default:
      return { ok: false, fout: 'onbekend' };
  }
}

// ---------------------------------------------------------------------------
// Echte backend

const echt = {
  async registreer(g: RegistreerGegevens): Promise<Resultaat<Sessie>> {
    try {
      const body = { first_name: g.voornaam, email: g.email, password: g.wachtwoord, role: ROL_NAAR_API[g.rol], language: g.taal };
      const a = await api<ApiAuthAntwoord>('/auth/register', { methode: 'POST', body });
      return { ok: true, data: { token: a.access_token, gebruiker: naarGebruiker(a.user) } };
    } catch (e) {
      return naarFout(e);
    }
  },
  async aanmelden(email: string, wachtwoord: string): Promise<Resultaat<Sessie>> {
    try {
      const a = await api<ApiAuthAntwoord>('/auth/login', { methode: 'POST', body: { email, password: wachtwoord } });
      return { ok: true, data: { token: a.access_token, gebruiker: naarGebruiker(a.user) } };
    } catch (e) {
      return naarFout(e, 'verkeerdeLogin');
    }
  },
  async haalMij(token: string): Promise<Resultaat<Gebruiker>> {
    try {
      return { ok: true, data: naarGebruiker(await api<ApiGebruiker>('/auth/me', { token })) };
    } catch (e) {
      return naarFout(e);
    }
  },
  async geefToestemming(token: string): Promise<Resultaat<Gebruiker>> {
    try {
      return { ok: true, data: naarGebruiker(await api<ApiGebruiker>('/auth/consent', { methode: 'POST', token })) };
    } catch (e) {
      return naarFout(e);
    }
  },
  async verwijderAccount(token: string): Promise<Resultaat<null>> {
    try {
      await api('/auth/me', { methode: 'DELETE', token });
      return { ok: true, data: null };
    } catch (e) {
      return naarFout(e);
    }
  },
};

// ---------------------------------------------------------------------------
// Nepfuncties: geen netwerk, de accounts blijven op de gsm bewaard.

/** Testaccounts voor op de gsm (fictief). Wachtwoord van allemaal: Wachtwoord12 */
const NEP_WACHTWOORD = 'Wachtwoord12';
function testAccount(id: string, voornaam: string, rol: Rol, toestemming = true, actief = true): NepAccount {
  const email = `${id}@voorbeeld.be`;
  return { email, wachtwoord: NEP_WACHTWOORD, actief, gebruiker: { id: `nep-${id}`, voornaam, email, rol, taal: 'nl', toestemming } };
}
const TEST_ACCOUNTS = [
  testAccount('sarah', 'Sarah', 'zwanger'),
  testAccount('lien', 'Lien', 'zwanger', false),
  testAccount('buddy', 'Youssef', 'buddy'),
  testAccount('beheer', 'Hassan', 'beheerder'),
  testAccount('geblokkeerd', 'Eva', 'zwanger', true, false),
];

/** De mock-database: de bewaarde accounts gaan voor op de testaccounts hierboven. */
function nepAccounts(): NepAccount[] {
  const bewaard = lees('nepAccounts');
  const nieuw = TEST_ACCOUNTS.filter((a) => !bewaard.some((b) => b.email === a.email));
  return [...bewaard, ...nieuw].filter((a) => !a.verwijderd);
}
async function bewaarNepAccount(account: NepAccount): Promise<void> {
  await zet('nepAccounts', (oud) => [...oud.filter((a) => a.email !== account.email), account]);
}
/** Met dit e-mailadres doet de nepserver alsof er geen verbinding is. */
const NEP_GEEN_VERBINDING = 'offline@voorbeeld.be';

/** Wacht een halve seconde, zodat het voelt als een echte server. */
const wachtEven = () => new Promise((resolve) => setTimeout(resolve, 500));
const nepToken = (g: Gebruiker) => `nep-token-${g.id}`;
const accountMetToken = (token: string) => nepAccounts().find((a) => nepToken(a.gebruiker) === token);

const nep = {
  async registreer(g: RegistreerGegevens): Promise<Resultaat<Sessie>> {
    await wachtEven();
    if (g.email === NEP_GEEN_VERBINDING) return { ok: false, fout: 'geenVerbinding' };
    if (nepAccounts().some((a) => a.email === g.email)) return { ok: false, fout: 'emailBestaat' };
    const { voornaam, email, rol, taal } = g;
    const gebruiker: Gebruiker = { id: `nep-${Date.now()}`, voornaam, email, rol, taal, toestemming: false };
    await bewaarNepAccount({ email, wachtwoord: g.wachtwoord, actief: true, gebruiker });
    return { ok: true, data: { token: nepToken(gebruiker), gebruiker } };
  },
  async aanmelden(email: string, wachtwoord: string): Promise<Resultaat<Sessie>> {
    await wachtEven();
    if (email === NEP_GEEN_VERBINDING) return { ok: false, fout: 'geenVerbinding' };
    const account = nepAccounts().find((a) => a.email === email);
    if (!account || account.wachtwoord !== wachtwoord) return { ok: false, fout: 'verkeerdeLogin' };
    if (!account.actief) return { ok: false, fout: 'nietActief' };
    return { ok: true, data: { token: nepToken(account.gebruiker), gebruiker: account.gebruiker } };
  },
  async haalMij(token: string): Promise<Resultaat<Gebruiker>> {
    await wachtEven();
    const account = accountMetToken(token);
    return account ? { ok: true, data: account.gebruiker } : { ok: false, fout: 'nietAangemeld' };
  },
  async geefToestemming(token: string): Promise<Resultaat<Gebruiker>> {
    await wachtEven();
    const account = accountMetToken(token);
    if (!account) return { ok: false, fout: 'nietAangemeld' };
    const gebruiker = { ...account.gebruiker, toestemming: true };
    await bewaarNepAccount({ ...account, gebruiker });
    return { ok: true, data: gebruiker };
  },
  async verwijderAccount(token: string): Promise<Resultaat<null>> {
    await wachtEven();
    const account = accountMetToken(token);
    if (!account) return { ok: false, fout: 'nietAangemeld' };
    const { id } = account.gebruiker;
    // Van een testaccount onthouden we enkel dat het verwijderd is, anders komt het vanzelf terug.
    const isTest = TEST_ACCOUNTS.some((a) => a.email === account.email);
    await zet('nepAccounts', (oud) => [
      ...oud.filter((a) => a.email !== account.email),
      ...(isTest ? [{ ...account, wachtwoord: '', verwijderd: true }] : []),
    ]);
    await zet('nepZwangerschappen', ({ [id]: _weg, ...rest }) => rest);
    return { ok: true, data: null };
  },
};

// ---------------------------------------------------------------------------
// Wat de schermen en useAuth gebruiken

const bron = GEBRUIK_NEP ? nep : echt;

/** POST /auth/register: maakt een account en meldt meteen aan. */
export const registreer = bron.registreer;
/** POST /auth/login */
export const aanmelden = bron.aanmelden;
/** GET /auth/me: controleert of een bewaarde token nog geldig is. */
export const haalMij = bron.haalMij;
/** POST /auth/consent: de gebruiker aanvaardt de privacyvoorwaarden (A04). */
export const geefToestemming = bron.geefToestemming;
/** DELETE /auth/me: wist het account en alles wat erbij hoort, meteen. */
export const verwijderAccount = bron.verwijderAccount;
