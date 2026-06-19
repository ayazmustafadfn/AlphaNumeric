// AsyncStorage native modülü Jest ortamında yüklenmez; resmi mock'u kullan
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

test('App ve ekranlar hatasız import edilir', () => {
  expect(() => require('../../App')).not.toThrow();
  expect(() => require('../screens/ConundrumScreen')).not.toThrow();
  expect(() => require('../screens/ScoresScreen')).not.toThrow();
  expect(() => require('../screens/ResultScreen')).not.toThrow();
  expect(() => require('../screens/HomeScreen')).not.toThrow();
  expect(() => require('../screens/LettersScreen')).not.toThrow();
  expect(() => require('../screens/NumbersScreen')).not.toThrow();
  expect(() => require('../game/challenge')).not.toThrow();

  // default export fonksiyon olmalı (bileşen)
  expect(typeof require('../../App').default).toBe('function');
  expect(typeof require('../screens/ConundrumScreen').default).toBe('function');
  expect(typeof require('../screens/ScoresScreen').default).toBe('function');
  expect(typeof require('../screens/ResultScreen').default).toBe('function');
  expect(typeof require('../screens/HomeScreen').default).toBe('function');
  expect(typeof require('../screens/LettersScreen').default).toBe('function');
  expect(typeof require('../screens/NumbersScreen').default).toBe('function');
});
