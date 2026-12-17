/** Controles voor de formulieren: geeft per veld de sleutel van de foutmelding terug (vertaald in het scherm). */

/** Minimale lengte van een wachtwoord. */
export const MIN_WACHTWOORD = 12;

/** Sleutels onder "validatie" in de vertaalbestanden. */
export type FoutSleutel = 'voornaamVerplicht' | 'emailOngeldig' | 'emailBestaat' | 'wachtwoordKort' | 'wachtwoordVerplicht';

export type RegistratieVeld = 'voornaam' | 'email' | 'wachtwoord';
export type AanmeldVeld = 'email' | 'wachtwoord';
export type Fouten<Veld extends string> = Partial<Record<Veld, FoutSleutel>>;

/** Spaties weg en kleine letters: " Amine@Mail.BE " wordt "amine@mail.be". */
export function normaliseerEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Ruwe controle: iets@iets.iets zonder spaties. De backend controleert later strenger. */
export function isGeldigEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normaliseerEmail(email));
}

export function isSterkGenoeg(wachtwoord: string): boolean {
  return wachtwoord.length >= MIN_WACHTWOORD;
}

export function valideerRegistratie(voornaam: string, email: string, wachtwoord: string): Fouten<RegistratieVeld> {
  const fouten: Fouten<RegistratieVeld> = {};
  if (!voornaam.trim()) fouten.voornaam = 'voornaamVerplicht';
  if (!isGeldigEmail(email)) fouten.email = 'emailOngeldig';
  if (!isSterkGenoeg(wachtwoord)) fouten.wachtwoord = 'wachtwoordKort';
  return fouten;
}

export function valideerAanmelden(email: string, wachtwoord: string): Fouten<AanmeldVeld> {
  const fouten: Fouten<AanmeldVeld> = {};
  if (!isGeldigEmail(email)) fouten.email = 'emailOngeldig';
  if (!wachtwoord) fouten.wachtwoord = 'wachtwoordVerplicht';
  return fouten;
}

/** Het eerste veld (in volgorde van het scherm) dat een fout heeft, of undefined. */
export function eersteFout<Veld extends string>(volgorde: Veld[], fouten: Fouten<Veld>): Veld | undefined {
  return volgorde.find((veld) => fouten[veld]);
}
