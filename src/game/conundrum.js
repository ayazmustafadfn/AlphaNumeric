// Conundrum (anagram) turu: 9 harfli gerçek bir kelime karıştırılır.
// rng enjekte edilir → seed'li meydan okuma ile birebir aynı soru üretilir.
import { wordsByLength, isValidWord, lower } from './dictionary';

export const CONUNDRUM_SCORE = 18;

// Harf çokluklarını imza string'e çevirir (anagram karşılaştırması için).
function signature(letters) {
  return [...letters].sort().join('');
}

export function generateConundrum(lang, rng = Math.random) {
  const pool = wordsByLength(lang, 9);
  const source = pool.length ? pool[Math.floor(rng() * pool.length)] : '';
  const chars = [...source];
  // Fisher-Yates ile karıştır; kaynağa eşit kalırsa tekrar dene.
  for (let attempt = 0; attempt < 6; attempt++) {
    for (let i = chars.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    if (chars.join('') !== source) break;
  }
  return { source, scrambled: chars };
}

export function checkConundrum(answer, scrambled, lang) {
  if (!answer) return false;
  const a = lower(answer.trim(), lang);
  if ([...a].length !== scrambled.length) return false;
  if (signature(a) !== signature(scrambled.map((c) => lower(c, lang)))) return false;
  return isValidWord(a, lang);
}
