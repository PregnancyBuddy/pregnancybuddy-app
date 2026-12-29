/** De nepdata van een buddy blijft per account bewaard, en de open aanvragen liggen nooit in het verleden. */
import {
  aanvaardAanvraag,
  activeerBuddyAccount,
  DEMO_ACTIVATIECODE,
  haalMijnAanvragen,
  haalOpenAanvragen,
  isBuddyGeactiveerd,
  wisBuddyGegevens,
} from '@/services/buddy';
import { laadOpslag, wisAlles, wisPersoonlijk, zet } from '@/services/opslag';
import { naarIso } from '@/utils/datum';

afterEach(() => wisAlles());

test('Youssef is al erkend, een nieuwe buddy nog niet', () => {
  expect(isBuddyGeactiveerd('nep-buddy')).toBe(true);
  expect(isBuddyGeactiveerd('nep-nieuw')).toBe(false);
});

test('activatie en aanvaarde hulp blijven na afmelden, enkel voor dat account', async () => {
  await zet('eigenaar', 'nep-nieuw');
  await activeerBuddyAccount(DEMO_ACTIVATIECODE);
  expect((await aanvaardAanvraag('2')).ok).toBe(true);
  expect((await aanvaardAanvraag('2')).ok).toBe(false);

  await wisPersoonlijk();
  await laadOpslag();
  expect(isBuddyGeactiveerd('nep-nieuw')).toBe(true);
  expect(isBuddyGeactiveerd('nep-ander')).toBe(false);

  await zet('eigenaar', 'nep-nieuw');
  expect((await haalOpenAanvragen()).map((a) => a.id)).toEqual(['1', '3']);
  expect((await haalMijnAanvragen()).map((a) => a.id)).toEqual(['4', '2']);

  await wisBuddyGegevens('nep-nieuw');
  expect(isBuddyGeactiveerd('nep-nieuw')).toBe(false);
});

test('open aanvragen liggen in de toekomst', async () => {
  const vandaag = naarIso(new Date());
  for (const aanvraag of await haalOpenAanvragen()) expect(aanvraag.datum > vandaag).toBe(true);
});
