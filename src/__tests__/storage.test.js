jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

import { saveResult, loadStats, loadAchievements, clearAll } from '../storage';

beforeEach(async () => { await clearAll(); });

describe('storage stats + achievements', () => {
  test('saveResult stats sayaçlarını günceller', async () => {
    await saveResult({ game: 'letters', mode: 'yarisma', lang: 'tr', total: 5, score: 7, max: 45, longestWordLen: 7 });
    const s = await loadStats();
    expect(s.gamesPlayed).toBe(1);
    expect(s.totalScore).toBe(7);
    expect(s.byGame.letters).toBe(1);
    expect(s.longestWordLen).toBe(7);
  });

  test('saveResult ilk oyunda başarım açar', async () => {
    const res = await saveResult({ game: 'letters', mode: 'yarisma', lang: 'tr', total: 5, score: 7, max: 45, longestWordLen: 7 });
    expect(res.newAchievements).toContain('firstGame');
    expect(res.newAchievements).toContain('word7');
    const ach = await loadAchievements();
    expect(ach.firstGame).toBeDefined();
  });

  test('açık başarım ikinci oyunda tekrar dönmez', async () => {
    await saveResult({ game: 'letters', mode: 'yarisma', lang: 'tr', total: 5, score: 7, max: 45, longestWordLen: 7 });
    const res2 = await saveResult({ game: 'letters', mode: 'yarisma', lang: 'tr', total: 5, score: 3, max: 45, longestWordLen: 3 });
    expect(res2.newAchievements).not.toContain('firstGame');
  });

  test('isRecord ilk skorda true', async () => {
    const res = await saveResult({ game: 'numbers', mode: 'yarisma', lang: 'tr', total: 5, score: 30, max: 50 });
    expect(res.isRecord).toBe(true);
  });
});
