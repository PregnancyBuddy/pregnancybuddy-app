/* global jest */
// De echte AsyncStorage bestaat enkel op een gsm; in de tests gebruiken we de nepversie van het pakket zelf.
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
