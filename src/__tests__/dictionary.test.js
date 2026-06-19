import { isValidWord, bestWords, wordCount, wordsByLength } from '../game/dictionary';

describe('dictionary', () => {
  test('isValidWord TR bilinen kelimeyi doğrular', () => {
    expect(isValidWord('kelime', 'tr')).toBe(true);
    expect(isValidWord('zzzxq', 'tr')).toBe(false);
  });

  test('wordsByLength yalnızca o uzunlukta kelime döner ve boş değil', () => {
    const nine = wordsByLength('tr', 9);
    expect(nine.length).toBeGreaterThan(0);
    expect(nine.every((w) => [...w].length === 9)).toBe(true);
  });

  test('bestWords harflerden kurulabilen en uzun kelimeyi bulur', () => {
    // 'kelime' (6) kurulabilir bir rack
    const res = bestWords(['k', 'e', 'l', 'i', 'm', 'e', 'a', 'r', 't'], 'tr');
    expect(res.length).toBeGreaterThanOrEqual(4);
    expect(res.words.length).toBeGreaterThan(0);
    expect(res.words.every((w) => w.length === res.length)).toBe(true);
  });

  test('wordCount pozitif', () => {
    expect(wordCount('tr')).toBeGreaterThan(1000);
    expect(wordCount('en')).toBeGreaterThan(1000);
  });
});
