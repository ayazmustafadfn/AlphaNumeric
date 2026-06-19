import { generateConundrum, checkConundrum, CONUNDRUM_SCORE } from '../conundrum';
import { mulberry32 } from '../challenge';
import { lower } from '../dictionary';

describe('conundrum', () => {
  test('generateConundrum 9 harfli kaynak ve karışık üretir', () => {
    const { source, scrambled } = generateConundrum('tr', mulberry32(12345));
    expect([...source].length).toBe(9);
    expect(scrambled.length).toBe(9);
    // karışık, kaynak harflerinin permütasyonu
    expect([...scrambled].sort().join('')).toBe([...source].sort().join(''));
  });

  test('aynı seed aynı conundrum (determinizm)', () => {
    const a = generateConundrum('tr', mulberry32(999));
    const b = generateConundrum('tr', mulberry32(999));
    expect(a.source).toBe(b.source);
    expect(a.scrambled.join('')).toBe(b.scrambled.join(''));
  });

  test('checkConundrum kaynak kelimeyi doğru kabul eder', () => {
    const { source, scrambled } = generateConundrum('tr', mulberry32(7));
    expect(checkConundrum(source, scrambled, 'tr')).toBe(true);
  });

  test('checkConundrum eksik/yanlış harfi reddeder', () => {
    const { scrambled } = generateConundrum('en', mulberry32(7));
    expect(checkConundrum('abc', scrambled, 'en')).toBe(false);
  });

  test('CONUNDRUM_SCORE pozitif sabit', () => {
    expect(CONUNDRUM_SCORE).toBeGreaterThan(0);
  });
});
