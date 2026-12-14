/** TIJDELIJK: wordt later vervangen door de FastAPI-backend. Nepfuncties voor registreren, aanmelden en wachtwoord vergeten. */
// Deze functies doen GEEN netwerkverkeer en bewaren niets.
// GDPR: log hier nooit e-mail, naam of wachtwoord in de console.

export type Rol = 'zwanger' | 'buddy';

export type RegistreerGegevens = {
  voornaam: string;
  email: string;
  wachtwoord: string;
  rol: Rol;
};

export type AuthResultaat = { ok: true } | { ok: false; fout: string };

/** Wacht een halve seconde, zodat het voelt als een echte server. */
function wachtEven(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 500));
}

export async function registreer(_gegevens: RegistreerGegevens): Promise<AuthResultaat> {
  await wachtEven();
  return { ok: true };
}

export async function aanmelden(_email: string, _wachtwoord: string): Promise<AuthResultaat> {
  await wachtEven();
  return { ok: true };
}

export async function wachtwoordVergeten(_email: string): Promise<AuthResultaat> {
  await wachtEven();
  return { ok: true };
}
