/** Meldingen: buddy blokkeren, waarschuwen en afsluiten. */
import { fireEvent, screen } from '@testing-library/react-native';
import { Slot } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import BeheerLayout from '@/app/(beheer)/beheer/_layout';
import Meldingen from '@/app/(beheer)/beheer/meldingen';
import { AuthProvider } from '@/hooks/useAuth';
import { wisAlles } from '@/services/opslag';
import { bewaarToken } from '@/services/tokenOpslag';

const wacht = { timeout: 4000 };

beforeEach(async () => {
  await bewaarToken('nep-token-nep-beheer');
  await renderRouter(
    {
      _layout: () => (
        <AuthProvider>
          <Slot />
        </AuthProvider>
      ),
      'beheer/_layout': BeheerLayout,
      'beheer/meldingen': Meldingen,
    },
    { initialUrl: '/beheer/meldingen' },
  );
  await screen.findByText('Tom (Elsene)', {}, wacht);
});

afterEach(() => wisAlles());

const knop = (naam: string) => screen.getByRole('button', { name: naam });

test('de eerste open melding staat open, en anoniem wordt zo getoond', () => {
  expect(screen.getByRole('heading', { name: 'Buddy kwam niet' })).toBeTruthy();
  expect(screen.getByText('Anoniem')).toBeTruthy();
  expect(screen.getByTestId('open-meldingen')).toHaveTextContent('2');
});

test('buddy blokkeren vraagt eerst een bevestiging', async () => {
  await fireEvent.press(knop('Buddy blokkeren'));
  expect(screen.getByText(/Tom \(Elsene\) blokkeren\?/)).toBeTruthy();

  await fireEvent.press(knop('Annuleren'));
  expect(screen.queryByText(/blokkeren\?/)).toBeNull();
  expect(knop('Buddy blokkeren')).toBeTruthy();
});

test('na bevestigen is de buddy geblokkeerd en de melding afgesloten', async () => {
  await fireEvent.press(knop('Buddy blokkeren'));
  await fireEvent.press(knop('Ja, blokkeren'));

  expect(screen.getByText('Afgesloten: de buddy is geblokkeerd.')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Buddy blokkeren' })).toBeNull();
  // De bel telt één open melding minder.
  expect(screen.getByTestId('open-meldingen')).toHaveTextContent('1');
});

test('een waarschuwing sturen kan maar één keer, de melding blijft open', async () => {
  await fireEvent.press(knop('Waarschuwing sturen'));

  expect(knop('Waarschuwing gestuurd')).toBeDisabled();
  expect(screen.getByTestId('open-meldingen')).toHaveTextContent('2');
});

test('een melding over een taak toont de taak, zonder knoppen om een buddy te blokkeren', async () => {
  await fireEvent.press(screen.getByRole('button', { name: /^Info klopt niet/ }));

  expect(screen.getByText('Kinkhoestvaccin')).toBeTruthy();
  expect(knop('Naar de taak')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Buddy blokkeren' })).toBeNull();

  await fireEvent.press(knop('Afsluiten'));
  expect(screen.getByText('Deze melding is afgesloten.')).toBeTruthy();
});
