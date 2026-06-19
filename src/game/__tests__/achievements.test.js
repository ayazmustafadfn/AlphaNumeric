import { ACHIEVEMENTS, checkAchievements } from '../achievements';

const baseStats = { gamesPlayed: 1, totalScore: 0, byGame: { numbers: 0, letters: 0, duel: 0, conundrum: 0 }, longestWordLen: 0, conundrumsSolved: 0, langsPlayed: ['tr'] };

describe('achievements', () => {
  test('her rozetin benzersiz id ve check fonksiyonu var', () => {
    const ids = ACHIEVEMENTS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ACHIEVEMENTS.every((a) => typeof a.check === 'function')).toBe(true);
  });

  test('7+ harfli kelime rozeti açılır', () => {
    const stats = { ...baseStats, longestWordLen: 7 };
    const entry = { game: 'letters', lang: 'tr', score: 7, longestWordLen: 7 };
    const newly = checkAchievements(stats, entry, {});
    expect(newly).toContain('word7');
  });

  test('zaten açık rozet tekrar dönmez', () => {
    const stats = { ...baseStats, longestWordLen: 7 };
    const entry = { game: 'letters', lang: 'tr', score: 7, longestWordLen: 7 };
    const newly = checkAchievements(stats, entry, { word7: { unlockedAt: 1 } });
    expect(newly).not.toContain('word7');
  });

  test('conundrum çözünce rozet açılır', () => {
    const stats = { ...baseStats, conundrumsSolved: 1 };
    const entry = { game: 'conundrum', lang: 'tr', score: 18, conundrumSolved: true };
    expect(checkAchievements(stats, entry, {})).toContain('conundrum1');
  });
});
