/** De login-token: in de sleutelhanger van de gsm (zie opslag.ts), nooit als gewone tekst. */
import { lees, zet } from './opslag';

export async function laadToken(): Promise<string | null> {
  return lees('token');
}

export async function bewaarToken(nieuw: string): Promise<void> {
  await zet('token', nieuw);
}

export async function wisToken(): Promise<void> {
  await zet('token', null);
}
