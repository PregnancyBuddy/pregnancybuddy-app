/** Zoeken in de topbar, en een controle dat de demodata geen gevoelige velden bevat. */
import { mockBeheerData } from '@/mocks/beheerder';
import { zoekInBeheer } from '@/utils/beheerZoeken';

test('vindt buddy, aanvraag en taak, zonder op hoofdletters te letten', () => {
  expect(zoekInBeheer(mockBeheerData, 'JONAS')).toMatchObject([{ soort: 'Buddy', href: '/beheer/erkenning' }]);
  expect(zoekInBeheer(mockBeheerData, 'poetsen · elsene')).toMatchObject([{ soort: 'Aanvraag' }]);
  expect(zoekInBeheer(mockBeheerData, 'ziekenhuistas')).toMatchObject([{ soort: 'Taak' }]);
});

test('zoekt pas vanaf 2 tekens en geeft niets terug zonder treffer', () => {
  expect(zoekInBeheer(mockBeheerData, 'a')).toEqual([]);
  expect(zoekInBeheer(mockBeheerData, 'xyz')).toEqual([]);
});

test('een hulpaanvraag bevat enkel velden zonder adres of gezondheidsgegevens (GDPR)', () => {
  for (const aanvraag of mockBeheerData.hulpaanvragen) {
    expect(Object.keys(aanvraag).sort()).toEqual(['buddy', 'datum', 'gemeente', 'id', 'soortHulp', 'status']);
  }
});
