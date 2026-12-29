/** Toegang tot het beheer: enkel een aangemelde beheerder ziet de schermen. */
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Slot } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';

import BeheerLayout from '@/app/(beheer)/beheer/_layout';
import Dashboard from '@/app/(beheer)/beheer/index';
import Meldingen from '@/app/(beheer)/beheer/meldingen';
import { AuthProvider } from '@/hooks/useAuth';
import { wisPersoonlijk } from '@/services/opslag';
import { bewaarToken } from '@/services/tokenOpslag';

const routes = {
  _layout: () => (
    <AuthProvider>
      <Slot />
    </AuthProvider>
  ),
  aanmelden: () => <Text>Aanmeldscherm</Text>,
  // Het testaccount van de buddy is al erkend, dus het start bij de aanvragen.
  'buddy/aanvragen': () => <Text>Buddyscherm</Text>,
  'beheer/_layout': BeheerLayout,
  'beheer/index': Dashboard,
  'beheer/meldingen': Meldingen,
};

const wacht = { timeout: 4000 };

// Ook de bewaarde sessie weg, anders start de volgende test met de vorige gebruiker.
afterEach(() => wisPersoonlijk());

test('niet aangemeld: naar het aanmeldscherm', async () => {
  await renderRouter(routes, { initialUrl: '/beheer' });
  expect(await screen.findByText('Aanmeldscherm', {}, wacht)).toBeTruthy();
  expect(screen.queryByText('Taakbibliotheek')).toBeNull();
});

test('aangemeld als buddy: naar het eigen scherm', async () => {
  await bewaarToken('nep-token-nep-buddy');
  await renderRouter(routes, { initialUrl: '/beheer/meldingen' });
  expect(await screen.findByText('Buddyscherm', {}, wacht)).toBeTruthy();
});

describe('aangemeld als beheerder', () => {
  beforeEach(async () => {
    await bewaarToken('nep-token-nep-beheer');
    await renderRouter(routes, { initialUrl: '/beheer' });
    await screen.findByText('Wacht op jou', {}, wacht);
  });

  /** In de tests is het scherm smal: het menu zit dan achter een knop. */
  async function openMenu() {
    const knop = screen.queryByLabelText('Menu openen');
    if (knop) await fireEvent.press(knop);
  }

  test('ziet het menu, de naam en het aantal open meldingen', async () => {
    await openMenu();
    expect(screen.getByText('Hassan')).toBeTruthy();
    expect(screen.getByText('Beheerder')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Hulpaanvragen' })).toBeTruthy();
    expect((await screen.findByTestId('open-meldingen', {}, wacht)).props.children).toBe(2);
  });

  test('kan via het menu naar Meldingen', async () => {
    await openMenu();
    await fireEvent.press(screen.getByRole('link', { name: 'Meldingen' }));
    expect(await screen.findByRole('heading', { name: 'Meldingen' }, wacht)).toBeTruthy();
    expect(screen).toHavePathname('/beheer/meldingen');
  });

  test('uitloggen sluit het beheer af', async () => {
    await openMenu();
    await fireEvent.press(screen.getByLabelText('Uitloggen'));
    await waitFor(() => expect(screen.getByText('Aanmeldscherm')).toBeTruthy(), wacht);
  });
});
