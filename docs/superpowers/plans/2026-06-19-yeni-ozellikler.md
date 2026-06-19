# AlphaNumeric Yeni Özellikler Implementasyon Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bir Kelime Bir İşlem oyununa Conundrum anagram turu, başarım/istatistik sistemi, sözlük performans iyileştirmesi ve erişilebilirlik/animasyon cilası eklemek.

**Architecture:** Mevcut `route` tabanlı `App.js` yönlendirmesi ve seed'li deterministik (`mulberry32`) soru üretimi korunur. Yeni saf mantık `src/game/`'e (conundrum, achievements) eklenir; kalıcılık `src/storage.js`'te tek yazma noktasından (saveResult) yönetilir. UI mevcut bileşen/tema desenlerini izler. Çevrimdışı ve backend'siz kalır.

**Tech Stack:** React Native 0.85.3, Expo ~56, React 19.2.3, AsyncStorage 2.x. Test: jest + jest-expo (yalnızca saf mantık ve storage için devDependency).

## Global Constraints

- **Yeni runtime bağımlılığı eklenmez** (yalnızca devDependency olarak jest/jest-expo). Animasyonlar RN dahili `Animated`/`LayoutAnimation` ile.
- **Çevrimdışı + backend yok**; tüm yeni veriler AsyncStorage'da.
- **Determinizm:** Conundrum üretimi `rng` parametresi alır; kod ile meydan okuma (challenge) akışında birebir aynı soruyu üretmelidir.
- **İki dil (TR+EN):** Her yeni kullanıcı-görür metin `src/i18n.js`'te iki dilde tanımlanır. TR büyük/küçük harf için `dictionary.js`'teki `lower/upper` kullanılır (İ/ı tuzağı).
- **Tema:** Renkler her zaman `useTheme().colors`'tan; sabit renk gömülmez (pastel taşlardaki `#fff`/`c.ink` mevcut deseni hariç).
- **Ses kapsam dışı.**
- **Storage anahtar sürümleme:** Yeni anahtarlar `@bkbi/<ad>/v1` biçiminde.

---

## Dosya Yapısı

**Oluşturulacak:**
- `src/game/conundrum.js` — anagram üretimi/doğrulama (saf)
- `src/game/achievements.js` — rozet tanımları + kontrol (saf)
- `src/screens/ConundrumScreen.js` — Conundrum UI
- `src/hooks/useReduceMotion.js` — reduce-motion durumu kancası
- `src/game/__tests__/conundrum.test.js`, `achievements.test.js`
- `src/__tests__/dictionary.test.js`, `storage.test.js`

**Değiştirilecek:**
- `src/game/dictionary.js` — lazy EN + uzunluk indeksi + 9-harfli havuz
- `src/storage.js` — stats + achievements kalıcılığı, zenginleştirilmiş `saveResult`
- `src/i18n.js` — yeni TR+EN anahtarları
- `src/screens/HomeScreen.js` — Conundrum kartı
- `src/screens/LettersScreen.js` — `onComplete`'e en uzun kelime meta'sı
- `src/screens/ResultScreen.js` — yeni-rozet banner'ı
- `src/screens/ScoresScreen.js` — sekmeli İstatistik/Skorlar/Başarımlar
- `src/components/Confetti.js` — reduce-motion ile devre dışı
- `App.js` — conundrum final turu + bağımsız mod + meta toplama
- `package.json` — test script + devDeps
- `README.md` — özellik listesi güncelleme

---

## Task 1: Test altyapısı (jest-expo)

**Files:**
- Modify: `package.json`
- Create: `src/__tests__/smoke.test.js`

**Interfaces:**
- Produces: `npm test` komutu (jest-expo preset) — sonraki saf-mantık görevleri bunu kullanır.

- [ ] **Step 1: devDependency ve script ekle**

`package.json`'a ekle (mevcut `scripts` içine `"test"`, ve yeni `devDependencies` + `jest` bloğu):

```json
  "scripts": {
    "start": "expo start",
    "android": "expo run:android",
    "ios": "expo run:ios",
    "web": "expo start --web",
    "test": "jest"
  },
  "devDependencies": {
    "jest": "^29.7.0",
    "jest-expo": "~56.0.0"
  },
  "jest": {
    "preset": "jest-expo",
    "testMatch": ["**/__tests__/**/*.test.js"],
    "transformIgnorePatterns": [
      "node_modules/(?!((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@react-native-async-storage))"
    ]
  }
```

- [ ] **Step 2: Bağımlılıkları kur**

Run: `cd /d/Project/ClaudeRepo/AlphaNumeric && npm install`
Expected: Hatasız tamamlanır, `node_modules/jest-expo` oluşur.

- [ ] **Step 3: Smoke test yaz**

`src/__tests__/smoke.test.js`:

```js
test('test altyapısı çalışıyor', () => {
  expect(1 + 1).toBe(2);
});
```

- [ ] **Step 4: Çalıştır**

Run: `npm test -- src/__tests__/smoke.test.js`
Expected: PASS (1 passed).

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json src/__tests__/smoke.test.js
git commit -m "test: jest-expo altyapısı kur"
```

---

## Task 2: dictionary.js — lazy EN + uzunluk indeksi + 9-harfli havuz

**Files:**
- Modify: `src/game/dictionary.js`
- Create: `src/__tests__/dictionary.test.js`

**Interfaces:**
- Consumes: `src/data/words.json` (TR), `src/data/words_en.json` (EN).
- Produces:
  - `isValidWord(w, lang): boolean` (mevcut, davranış korunur)
  - `bestWords(rack, lang, limit=5): { words: string[], length: number }` (mevcut, davranış korunur)
  - `wordCount(lang): number` (mevcut)
  - `lower(s, lang)`, `upper(s, lang)` (mevcut)
  - `wordsByLength(lang, len): string[]` — YENİ; o dildeki tam `len` harfli kelimeler (memoized). Conundrum havuzu için `wordsByLength(lang, 9)`.

- [ ] **Step 1: Failing test yaz**

`src/__tests__/dictionary.test.js`:

```js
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
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

Run: `npm test -- src/__tests__/dictionary.test.js`
Expected: FAIL — `wordsByLength is not a function`.

- [ ] **Step 3: dictionary.js'i yeniden yaz**

`src/game/dictionary.js` tam içerik:

```js
// Dil-duyarlı sözlük yardımcıları (TR + EN)
// TR varsayılan eager; EN (2MB) yalnızca gerektiğinde tembel yüklenir.
import TR from '../data/words.json';

let EN = null;
function getList(lang) {
  if (lang === 'en') {
    if (!EN) EN = require('../data/words_en.json');
    return EN;
  }
  return TR;
}

const SETS = {};      // dil başına Set (tembel)
const BYLEN = {};     // dil başına { [len]: string[] } (tembel)

function getSet(lang) {
  if (!SETS[lang]) SETS[lang] = new Set(getList(lang));
  return SETS[lang];
}

function getByLen(lang) {
  if (!BYLEN[lang]) {
    const map = {};
    const list = getList(lang);
    for (let i = 0; i < list.length; i++) {
      const w = list[i];
      const n = w.length;
      (map[n] || (map[n] = [])).push(w);
    }
    BYLEN[lang] = map;
  }
  return BYLEN[lang];
}

export function wordsByLength(lang, len) {
  return getByLen(lang)[len] || [];
}

export function lower(s, lang) {
  return lang === 'tr' ? s.toLocaleLowerCase('tr') : s.toLowerCase();
}

export function upper(s, lang) {
  return lang === 'tr' ? s.toLocaleUpperCase('tr') : s.toUpperCase();
}

export function isValidWord(w, lang) {
  if (!w) return false;
  return getSet(lang).has(lower(w.trim(), lang));
}

function canBuild(word, rackCount) {
  const need = {};
  for (const ch of word) {
    need[ch] = (need[ch] || 0) + 1;
    if (!rackCount[ch] || need[ch] > rackCount[ch]) return false;
  }
  return true;
}

// Verilen harflerden kurulabilecek en uzun kelimeleri bulur.
export function bestWords(rack, lang, limit = 5) {
  const rackCount = {};
  for (const ch of rack) {
    const c = lower(ch, lang);
    rackCount[c] = (rackCount[c] || 0) + 1;
  }
  const rackLen = rack.length;
  const byLen = getByLen(lang);
  // Uzunluğa göre büyükten küçüğe; ilk dolu uzunluk en uzun kelimedir.
  for (let n = rackLen; n >= 2; n--) {
    const bucket = byLen[n];
    if (!bucket) continue;
    let found = [];
    for (let i = 0; i < bucket.length; i++) {
      if (canBuild(bucket[i], rackCount)) found.push(bucket[i]);
    }
    if (found.length > 0) {
      if (found.length > limit) {
        for (let i = found.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [found[i], found[j]] = [found[j], found[i]];
        }
        found = found.slice(0, limit);
      }
      return { words: found, length: n };
    }
  }
  return { words: [], length: 0 };
}

export function wordCount(lang) {
  return getList(lang).length;
}
```

- [ ] **Step 4: Testi çalıştır, geçtiğini gör**

Run: `npm test -- src/__tests__/dictionary.test.js`
Expected: PASS (4 passed).

- [ ] **Step 5: Commit**

```bash
git add src/game/dictionary.js src/__tests__/dictionary.test.js
git commit -m "perf: sözlükte lazy EN + uzunluk indeksi; wordsByLength ekle"
```

---

## Task 3: game/conundrum.js — anagram üretimi & doğrulama

**Files:**
- Create: `src/game/conundrum.js`
- Create: `src/game/__tests__/conundrum.test.js`

**Interfaces:**
- Consumes: `wordsByLength`, `isValidWord`, `lower` (dictionary.js); `mulberry32` (challenge.js).
- Produces:
  - `CONUNDRUM_SCORE = 18` (sabit puan)
  - `generateConundrum(lang, rng = Math.random): { source: string, scrambled: string[] }`
    — `source`: 9 harfli kaynak kelime (lower); `scrambled`: 9 elemanlı karışık harf dizisi (kaynağa eşit değil).
  - `checkConundrum(answer, scrambled, lang): boolean`
    — `answer` 9 harfli, `scrambled` ile birebir anagram ve geçerli kelime ise true.

- [ ] **Step 1: Failing test yaz**

`src/game/__tests__/conundrum.test.js`:

```js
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
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

Run: `npm test -- src/game/__tests__/conundrum.test.js`
Expected: FAIL — modül bulunamadı.

- [ ] **Step 3: conundrum.js'i yaz**

`src/game/conundrum.js`:

```js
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
```

- [ ] **Step 4: Testi çalıştır, geçtiğini gör**

Run: `npm test -- src/game/__tests__/conundrum.test.js`
Expected: PASS (5 passed).

- [ ] **Step 5: Commit**

```bash
git add src/game/conundrum.js src/game/__tests__/conundrum.test.js
git commit -m "feat: conundrum üretim ve doğrulama mantığı"
```

---

## Task 4: game/achievements.js — rozet tanımları & kontrol

**Files:**
- Create: `src/game/achievements.js`
- Create: `src/game/__tests__/achievements.test.js`

**Interfaces:**
- Consumes: hiçbir runtime bağımlılığı yok (saf).
- Produces:
  - `ACHIEVEMENTS: Array<{ id, emoji, titleKey, descKey, check(stats, entry): boolean }>`
  - `checkAchievements(stats, entry, unlocked): string[]` — yeni açılan id listesi.
  - `stats` şekli (Task 5 ile aynı): `{ gamesPlayed, totalScore, byGame:{numbers,letters,duel,conundrum}, longestWordLen, conundrumsSolved, langsPlayed:string[] }`.
  - `entry` şekli: `{ game, lang, score, max, longestWordLen, conundrumSolved, exactTarget, duelWon }`.
  - `unlocked`: `{ [id]: { unlockedAt } }`.

- [ ] **Step 1: Failing test yaz**

`src/game/__tests__/achievements.test.js`:

```js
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
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

Run: `npm test -- src/game/__tests__/achievements.test.js`
Expected: FAIL — modül bulunamadı.

- [ ] **Step 3: achievements.js'i yaz**

`src/game/achievements.js`:

```js
// Başarım (rozet) tanımları — saf. titleKey/descKey i18n anahtarlarıdır.
// check(stats, entry) => boolean (koşul sağlandı mı). stats güncellenmiş haliyle gelir.
export const ACHIEVEMENTS = [
  { id: 'firstGame', emoji: '🎮', titleKey: 'achFirstGameT', descKey: 'achFirstGameD',
    check: (s) => s.gamesPlayed >= 1 },
  { id: 'games10', emoji: '🔁', titleKey: 'achGames10T', descKey: 'achGames10D',
    check: (s) => s.gamesPlayed >= 10 },
  { id: 'games50', emoji: '🏅', titleKey: 'achGames50T', descKey: 'achGames50D',
    check: (s) => s.gamesPlayed >= 50 },
  { id: 'games100', emoji: '👑', titleKey: 'achGames100T', descKey: 'achGames100D',
    check: (s) => s.gamesPlayed >= 100 },
  { id: 'word7', emoji: '✍️', titleKey: 'achWord7T', descKey: 'achWord7D',
    check: (s) => s.longestWordLen >= 7 },
  { id: 'word9', emoji: '🌟', titleKey: 'achWord9T', descKey: 'achWord9D',
    check: (s) => s.longestWordLen >= 9 },
  { id: 'exactTarget', emoji: '🎯', titleKey: 'achExactT', descKey: 'achExactD',
    check: (s, e) => e.exactTarget === true },
  { id: 'duelWin', emoji: '🏆', titleKey: 'achDuelWinT', descKey: 'achDuelWinD',
    check: (s, e) => e.duelWon === true },
  { id: 'conundrum1', emoji: '🧩', titleKey: 'achCon1T', descKey: 'achCon1D',
    check: (s) => s.conundrumsSolved >= 1 },
  { id: 'conundrum10', emoji: '🧠', titleKey: 'achCon10T', descKey: 'achCon10D',
    check: (s) => s.conundrumsSolved >= 10 },
  { id: 'bilingual', emoji: '🌍', titleKey: 'achBilingualT', descKey: 'achBilingualD',
    check: (s) => (s.langsPlayed || []).includes('tr') && (s.langsPlayed || []).includes('en') },
  { id: 'score100', emoji: '💯', titleKey: 'achScore100T', descKey: 'achScore100D',
    check: (s) => s.totalScore >= 100 },
];

export function checkAchievements(stats, entry, unlocked) {
  const newly = [];
  for (const a of ACHIEVEMENTS) {
    if (unlocked[a.id]) continue;
    try {
      if (a.check(stats, entry)) newly.push(a.id);
    } catch (e) { /* güvenli geç */ }
  }
  return newly;
}
```

- [ ] **Step 4: Testi çalıştır, geçtiğini gör**

Run: `npm test -- src/game/__tests__/achievements.test.js`
Expected: PASS (4 passed).

- [ ] **Step 5: Commit**

```bash
git add src/game/achievements.js src/game/__tests__/achievements.test.js
git commit -m "feat: başarım tanımları ve kontrol mantığı"
```

---

## Task 5: storage.js — stats + achievements kalıcılığı

**Files:**
- Modify: `src/storage.js`
- Create: `src/__tests__/storage.test.js`

**Interfaces:**
- Consumes: `checkAchievements` (achievements.js).
- Produces:
  - `loadStats(): Promise<stats>` (varsayılan dolu nesne)
  - `loadAchievements(): Promise<{[id]:{unlockedAt}}>`
  - `saveResult(entry): Promise<{ isRecord, best, newAchievements: string[] }>`
    — `entry`: `{ game, mode, lang, total, score, max, longestWordLen?, conundrumSolved?, exactTarget?, duelWon? }`
  - `clearAll()` — history + highscores + stats + achievements temizler.

- [ ] **Step 1: Failing test yaz**

`src/__tests__/storage.test.js`:

```js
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
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

Run: `npm test -- src/__tests__/storage.test.js`
Expected: FAIL — `loadStats is not a function`.

- [ ] **Step 3: storage.js'i güncelle**

`src/storage.js` tam içerik:

```js
import AsyncStorage from '@react-native-async-storage/async-storage';
import { checkAchievements } from './game/achievements';

const HISTORY_KEY = '@bkbi/history/v1';
const HIGH_KEY = '@bkbi/highscores/v1';
const STATS_KEY = '@bkbi/stats/v1';
const ACH_KEY = '@bkbi/achievements/v1';
const HISTORY_LIMIT = 50;

function highKey(game, total) {
  return `${game}-${total}`;
}

function defaultStats() {
  return {
    gamesPlayed: 0,
    totalScore: 0,
    byGame: { numbers: 0, letters: 0, duel: 0, conundrum: 0 },
    longestWordLen: 0,
    longestWord: '',
    conundrumsSolved: 0,
    langsPlayed: [],
    daysPlayed: [],
    firstPlayedAt: null,
    lastPlayedAt: null,
  };
}

async function readJSON(key, fallback) {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

export async function loadHistory() { return readJSON(HISTORY_KEY, []); }
export async function loadHighScores() { return readJSON(HIGH_KEY, {}); }
export async function loadAchievements() { return readJSON(ACH_KEY, {}); }

export async function loadStats() {
  const s = await readJSON(STATS_KEY, null);
  return s ? { ...defaultStats(), ...s, byGame: { ...defaultStats().byGame, ...(s.byGame || {}) } } : defaultStats();
}

// entry: { game, mode, lang, total, score, max, longestWordLen?, conundrumSolved?, exactTarget?, duelWon? }
export async function saveResult(entry) {
  const now = new Date();
  const record = { ...entry, id: Date.now(), date: now.toISOString() };

  // 1) history
  const history = await loadHistory();
  history.unshift(record);
  if (history.length > HISTORY_LIMIT) history.length = HISTORY_LIMIT;
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history));

  // 2) highscores
  const highs = await loadHighScores();
  const key = highKey(entry.game, entry.total);
  const prevBest = highs[key]?.score ?? -1;
  let isRecord = false;
  if (entry.score > prevBest) {
    highs[key] = { score: entry.score, max: entry.max, date: record.date, lang: entry.lang };
    isRecord = true;
    await AsyncStorage.setItem(HIGH_KEY, JSON.stringify(highs));
  }

  // 3) stats
  const stats = await loadStats();
  stats.gamesPlayed += 1;
  stats.totalScore += entry.score || 0;
  if (stats.byGame[entry.game] != null) stats.byGame[entry.game] += 1;
  if ((entry.longestWordLen || 0) > stats.longestWordLen) {
    stats.longestWordLen = entry.longestWordLen;
    if (entry.longestWord) stats.longestWord = entry.longestWord;
  }
  if (entry.conundrumSolved) stats.conundrumsSolved += 1;
  if (entry.lang && !stats.langsPlayed.includes(entry.lang)) stats.langsPlayed.push(entry.lang);
  const day = record.date.slice(0, 10);
  if (!stats.daysPlayed.includes(day)) stats.daysPlayed.push(day);
  if (!stats.firstPlayedAt) stats.firstPlayedAt = record.date;
  stats.lastPlayedAt = record.date;
  await AsyncStorage.setItem(STATS_KEY, JSON.stringify(stats));

  // 4) achievements
  const unlocked = await loadAchievements();
  const newAchievements = checkAchievements(stats, entry, unlocked);
  if (newAchievements.length) {
    for (const id of newAchievements) unlocked[id] = { unlockedAt: record.date };
    await AsyncStorage.setItem(ACH_KEY, JSON.stringify(unlocked));
  }

  return { isRecord, best: Math.max(entry.score, prevBest), newAchievements };
}

export async function getBest(game, total) {
  const highs = await loadHighScores();
  return highs[highKey(game, total)] || null;
}

export async function clearAll() {
  await AsyncStorage.multiRemove([HISTORY_KEY, HIGH_KEY, STATS_KEY, ACH_KEY]);
}
```

- [ ] **Step 4: Testi çalıştır, geçtiğini gör**

Run: `npm test -- src/__tests__/storage.test.js`
Expected: PASS (4 passed).

- [ ] **Step 5: Tüm testleri çalıştır (regresyon)**

Run: `npm test`
Expected: Tüm suite PASS.

- [ ] **Step 6: Commit**

```bash
git add src/storage.js src/__tests__/storage.test.js
git commit -m "feat: storage stats + başarım kalıcılığı; zenginleştirilmiş saveResult"
```

---

## Task 6: i18n — yeni TR+EN anahtarları

**Files:**
- Modify: `src/i18n.js`

**Interfaces:**
- Produces: Conundrum, başarım, istatistik ekranları için tüm `t()` anahtarları (TR+EN).

- [ ] **Step 1: TR bloğuna anahtarları ekle**

`src/i18n.js` içinde `tr:` nesnesine (kapanış `}` öncesi) ekle:

```js
    // conundrum
    gConundrumTitle: 'Conundrum',
    gConundrumSub: '9 karışık harf • kelimeyi çöz',
    conundrumLead: 'Karışık 9 harften gizli kelimeyi bul',
    conundrumReveal: 'Cevap: {w}',
    conundrumCorrect: '✓ Doğru! +{n} puan',
    conundrumWrong: '✗ Olmadı',
    duelConundrum: 'Final • Conundrum',

    // istatistik & başarımlar
    tabStats: 'İstatistik',
    tabScores: 'Skorlar',
    tabAch: 'Başarımlar',
    statGames: 'Oynanan oyun',
    statTotalScore: 'Toplam puan',
    statLongestWord: 'En uzun kelime',
    statConundrums: 'Çözülen Conundrum',
    statDays: 'Oynanan gün',
    achUnlocked: 'Açıldı',
    achLocked: 'Kilitli',
    newAchievement: '🎉 Yeni başarım!',

    // rozet başlık/açıklama
    achFirstGameT: 'İlk Adım', achFirstGameD: 'İlk oyununu oyna',
    achGames10T: 'Düzenli', achGames10D: '10 oyun oyna',
    achGames50T: 'Tiryaki', achGames50D: '50 oyun oyna',
    achGames100T: 'Usta', achGames100D: '100 oyun oyna',
    achWord7T: 'Kelime Avcısı', achWord7D: '7+ harfli kelime bul',
    achWord9T: 'Mükemmel Dokuz', achWord9D: '9 harfli kelime bul',
    achExactT: 'Tam İsabet', achExactD: 'Hedefe tam ulaş',
    achDuelWinT: 'Düello Galibi', achDuelWinD: 'Bir meydan okumayı kazan',
    achCon1T: 'Bulmaca Çözücü', achCon1D: 'İlk Conundrum’u çöz',
    achCon10T: 'Anagram Ustası', achCon10D: '10 Conundrum çöz',
    achBilingualT: 'İki Dilli', achBilingualD: 'Hem TR hem EN oyna',
    achScore100T: 'Yüz Puan', achScore100D: 'Toplam 100 puana ulaş',
```

- [ ] **Step 2: EN bloğuna karşılıklarını ekle**

`src/i18n.js` içinde `en:` nesnesine ekle:

```js
    // conundrum
    gConundrumTitle: 'Conundrum',
    gConundrumSub: '9 scrambled letters • solve it',
    conundrumLead: 'Find the hidden word from 9 scrambled letters',
    conundrumReveal: 'Answer: {w}',
    conundrumCorrect: '✓ Correct! +{n} points',
    conundrumWrong: '✗ Not quite',
    duelConundrum: 'Final • Conundrum',

    // stats & achievements
    tabStats: 'Stats',
    tabScores: 'Scores',
    tabAch: 'Achievements',
    statGames: 'Games played',
    statTotalScore: 'Total score',
    statLongestWord: 'Longest word',
    statConundrums: 'Conundrums solved',
    statDays: 'Days played',
    achUnlocked: 'Unlocked',
    achLocked: 'Locked',
    newAchievement: '🎉 New achievement!',

    achFirstGameT: 'First Step', achFirstGameD: 'Play your first game',
    achGames10T: 'Regular', achGames10D: 'Play 10 games',
    achGames50T: 'Devoted', achGames50D: 'Play 50 games',
    achGames100T: 'Master', achGames100D: 'Play 100 games',
    achWord7T: 'Word Hunter', achWord7D: 'Find a 7+ letter word',
    achWord9T: 'Perfect Nine', achWord9D: 'Find a 9-letter word',
    achExactT: 'Bullseye', achExactD: 'Hit the target exactly',
    achDuelWinT: 'Duel Winner', achDuelWinD: 'Win a challenge',
    achCon1T: 'Puzzle Solver', achCon1D: 'Solve your first Conundrum',
    achCon10T: 'Anagram Master', achCon10D: 'Solve 10 Conundrums',
    achBilingualT: 'Bilingual', achBilingualD: 'Play in both TR and EN',
    achScore100T: 'Century', achScore100D: 'Reach 100 total points',
```

- [ ] **Step 3: Sözdizimi doğrula**

Run: `node -e "require('@babel/core'); console.log('ok')" 2>/dev/null || node --check src/i18n.js && echo "i18n.js sözdizimi OK"`
Expected: `i18n.js sözdizimi OK` (JSX yok, düz JS → `node --check` geçer).

> Not: `node --check` JSX'i parse edemez ama `i18n.js` saf JS olduğu için geçer. Geçmezse `npm test` sırasında jest transformu yakalar.

- [ ] **Step 4: Commit**

```bash
git add src/i18n.js
git commit -m "i18n: conundrum + başarım/istatistik metinleri (TR+EN)"
```

---

## Task 7: ConundrumScreen.js — anagram UI

**Files:**
- Create: `src/screens/ConundrumScreen.js`

**Interfaces:**
- Consumes: `generateConundrum`, `checkConundrum`, `CONUNDRUM_SCORE` (conundrum.js); `useCountdown`, `Header/Button/Card/Pop`, `Confetti`, `upper` (dictionary), haptics, theme, i18n.
- Props: `{ mode, onBack, series, fixed }` — `fixed`: `{ source, scrambled }` (challenge/duel için önceden üretilmiş). Yoksa ekran kendi üretir (bağımsız mod).
- Produces: `series.onComplete(score, meta)` — score 0 veya `CONUNDRUM_SCORE`; `meta = { conundrumSolved: boolean }`.

- [ ] **Step 1: ConundrumScreen.js'i yaz**

`src/screens/ConundrumScreen.js`:

```js
import React, { useState, useMemo, useEffect } from 'react';
import { Text, View, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useTheme, radius } from '../theme';
import { Header, Button, Card, Pop } from '../components/ui';
import Confetti from '../components/Confetti';
import { useCountdown } from '../components/useCountdown';
import { useLang } from '../i18n';
import { upper } from '../game/dictionary';
import { generateConundrum, checkConundrum, CONUNDRUM_SCORE } from '../game/conundrum';
import { tapLight, notifySuccess, notifyError } from '../haptics';

const ROUND_SECONDS = 30;

export default function ConundrumScreen({ mode, onBack, series, fixed }) {
  const { t, lang } = useLang();
  const { colors: c, shadow, shadowSoft } = useTheme();
  const styles = useMemo(() => makeStyles(c), [c]);
  const timed = mode === 'yarisma';
  const U = (s) => (s ? upper(s, lang) : '');

  const puzzle = useMemo(() => fixed || generateConundrum(lang), [fixed, lang]);
  const tiles = useMemo(() => puzzle.scrambled.map((ch, i) => ({ id: i, ch })), [puzzle]);

  const [used, setUsed] = useState({});      // { tileId: true }
  const [word, setWord] = useState([]);      // tileId dizisi
  const [result, setResult] = useState(null); // { ok }
  const [finished, setFinished] = useState(false);
  const [score, setScore] = useState(0);
  const [celebrateKey, setCelebrateKey] = useState(0);

  const { remaining } = useCountdown(ROUND_SECONDS, timed && !finished, () => endRound());

  function tapTile(tile) {
    if (finished || used[tile.id]) return;
    tapLight();
    setUsed((u) => ({ ...u, [tile.id]: true }));
    setWord((w) => [...w, tile.id]);
    setResult(null);
  }
  function removeAt(pos) {
    if (finished) return;
    tapLight();
    const id = word[pos];
    setUsed((u) => ({ ...u, [id]: false }));
    setWord((w) => w.filter((_, i) => i !== pos));
    setResult(null);
  }
  function clearWord() {
    if (finished) return;
    tapLight();
    setUsed({}); setWord([]); setResult(null);
  }
  const answer = word.map((id) => tiles[id].ch).join('');

  function submit() {
    if (finished || word.length !== tiles.length) return;
    const ok = checkConundrum(answer, puzzle.scrambled, lang);
    if (ok) { notifySuccess(); setScore(CONUNDRUM_SCORE); setCelebrateKey((k) => k + 1); }
    else notifyError();
    setResult({ ok });
    if (ok) endRound(CONUNDRUM_SCORE);
  }
  function endRound(finalScore) {
    setFinished(true);
    if (typeof finalScore === 'number') setScore(finalScore);
  }
  function complete() {
    series && series.onComplete(score, { conundrumSolved: score > 0 });
  }

  const title = series?.label || t('gConundrumTitle');

  return (
    <View style={styles.root}>
      {celebrateKey > 0 && <Confetti key={celebrateKey} count={90} />}
      <Header title={title} onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {series && <Text style={styles.counter}>{t('question')} {series.step}/{series.total}</Text>}
        <Text style={styles.lead}>{t('conundrumLead')}</Text>

        {timed && !finished && (
          <View style={[styles.timerBar, remaining <= 10 && styles.timerDanger, shadowSoft]}
            accessibilityLiveRegion="polite">
            <Text style={[styles.timerText, remaining <= 10 && { color: c.danger }]}>⏱ {remaining} {t('seconds')}</Text>
          </View>
        )}

        <View style={[styles.wordArea, shadowSoft]}>
          {word.length === 0 ? (
            <Text style={styles.wordPlaceholder}>{t('wordPlaceholder')}</Text>
          ) : (
            word.map((id, pos) => (
              <Pressable key={pos} onPress={() => removeAt(pos)} style={styles.wordTile}
                accessibilityRole="button" accessibilityLabel={U(tiles[id].ch)}>
                <Text style={styles.wordTileText}>{U(tiles[id].ch)}</Text>
              </Pressable>
            ))
          )}
        </View>

        {result && (
          <Pop style={[styles.banner, { backgroundColor: result.ok ? c.successSoft : c.dangerSoft }]}>
            <Text style={[styles.bannerText, { color: result.ok ? c.successText : c.danger }]}
              accessibilityLiveRegion="polite">
              {result.ok ? t('conundrumCorrect', { n: CONUNDRUM_SCORE }) : t('conundrumWrong')}
            </Text>
          </Pop>
        )}

        <View style={styles.rackGrid}>
          {tiles.map((tile) => (
            <Pressable key={tile.id} disabled={used[tile.id] || finished} onPress={() => tapTile(tile)}
              style={[styles.tile, shadowSoft, styles.tileCons, used[tile.id] && styles.tileUsed]}
              accessibilityRole="button" accessibilityLabel={U(tile.ch)}>
              <Text style={[styles.tileText, used[tile.id] && styles.tileTextUsed]}>{U(tile.ch)}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.actionRow}>
          <Button title={t('clear')} small color={c.surfaceSoft} textColor={c.textMuted} onPress={clearWord} style={{ flex: 1 }} disabled={finished} haptic={false} />
        </View>

        {!finished && <Button title={t('submit')} color={c.success} onPress={submit} style={{ marginTop: 12 }} disabled={word.length !== tiles.length} haptic={false} />}
        {!finished && <Button title={series ? t('endRound') : t('finishShow')} color={c.blue} textColor={c.ink} onPress={() => endRound(0)} style={{ marginTop: 10 }} />}

        {finished && (
          <Card style={{ marginTop: 16, backgroundColor: c.bgAlt }}>
            <Text style={styles.solTitle}>{t('conundrumReveal', { w: U(puzzle.source) })}</Text>
          </Card>
        )}

        {finished && series && (
          <Button title={series.step >= series.total ? t('seeResults') : t('next')} color={c.lavenderDeep} onPress={complete} style={{ marginTop: 16 }} />
        )}
      </ScrollView>
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    root: { flex: 1, paddingHorizontal: 18, paddingTop: 6 },
    scroll: { paddingBottom: 40 },
    counter: { fontSize: 14, fontWeight: '800', color: c.lavenderDeep, marginBottom: 10 },
    lead: { fontSize: 22, fontWeight: '900', color: c.textDark, marginTop: 4, marginBottom: 12 },
    timerBar: { alignSelf: 'center', backgroundColor: c.surface, paddingHorizontal: 20, paddingVertical: 8, borderRadius: radius.pill, marginVertical: 8 },
    timerDanger: { backgroundColor: c.dangerSoft },
    timerText: { fontSize: 18, fontWeight: '800', color: c.textDark },
    wordArea: { minHeight: 64, borderRadius: radius.md, backgroundColor: c.surface, padding: 10, flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginTop: 6 },
    wordPlaceholder: { color: c.textSoft, fontSize: 15, paddingHorizontal: 8 },
    wordTile: { width: 40, height: 46, borderRadius: radius.sm, backgroundColor: c.lavenderDeep, alignItems: 'center', justifyContent: 'center' },
    wordTileText: { fontSize: 20, fontWeight: '800', color: '#fff' },
    banner: { borderRadius: radius.md, padding: 14, marginTop: 12, alignItems: 'center' },
    bannerText: { fontSize: 15, fontWeight: '800', textAlign: 'center' },
    rackGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, justifyContent: 'center', marginTop: 18 },
    tile: { width: 54, height: 60, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
    tileCons: { backgroundColor: c.tile },
    tileUsed: { opacity: 0.35 },
    tileText: { fontSize: 26, fontWeight: '900', color: c.tileText },
    tileTextUsed: { color: c.textSoft },
    actionRow: { flexDirection: 'row', gap: 12, marginTop: 16 },
    solTitle: { fontSize: 17, fontWeight: '800', color: c.textDark },
  });
```

- [ ] **Step 2: Sözdizimi/test regresyon kontrolü**

Run: `npm test`
Expected: Mevcut testler hâlâ PASS (yeni ekran test edilmez ama import zinciri kırılmamalı; bu adımda yalnızca regresyon).

- [ ] **Step 3: Commit**

```bash
git add src/screens/ConundrumScreen.js
git commit -m "feat: ConundrumScreen anagram ekranı"
```

---

## Task 8: App.js + challenge.js — final turu, bağımsız mod, meta toplama

**Files:**
- Modify: `src/game/challenge.js`
- Modify: `App.js`
- Modify: `src/screens/HomeScreen.js`
- Modify: `src/screens/LettersScreen.js`

**Interfaces:**
- Consumes: `generateConundrum` (conundrum.js), `ConundrumScreen`.
- Produces: Düello ve tüm tek-tür oturumların sonunda Conundrum final turu; HomeScreen'de bağımsız Conundrum kartı; `series.onComplete(score, meta)` ikinci parametre.

> **Tasarım kararı:** Final turu, session'ın soru dizisine sona bir `conundrum` adımı eklenerek uygulanır. Böylece `App.js`'teki play render'ı tek bir `currentGame` switch'iyle çalışır ve challenge (kod) akışı da deterministik final içerir.

- [ ] **Step 1: challenge.js'e conundrum desteği ekle**

`src/game/challenge.js` içinde:

import satırına ekle (en üste, mevcut importların yanına):

```js
import { generateConundrum } from './conundrum';
```

`buildQuestions`'ı değiştir (final turunu dizinin sonuna ekler):

```js
// Bir meydan okumanın tüm sorularını deterministik üretir.
// challenge: { game, lang, total, seed }
export function buildQuestions({ game, lang, total, seed }) {
  const seq = game === 'duel' ? DUEL_SEQ : Array(total).fill(game);
  const questions = seq.map((type, i) => {
    const rng = mulberry32(questionSeed(seed, i));
    if (type === 'numbers') return { type: 'numbers', puzzle: generatePuzzle({ rng }) };
    return { type: 'letters', rack: seededRack(lang, rng) };
  });
  // Final Conundrum (deterministik, ayrı tohumla)
  const frng = mulberry32(questionSeed(seed, seq.length + 100));
  questions.push({ type: 'conundrum', conundrum: generateConundrum(lang, frng) });
  return questions;
}
```

- [ ] **Step 2: App.js'i güncelle**

`src/App.js` (kök `App.js`) değişiklikleri:

(a) import ekle:

```js
import ConundrumScreen from './src/screens/ConundrumScreen';
import { buildQuestions, encodeChallenge, randomSeed } from './src/game/challenge';
import { CONUNDRUM_SCORE, generateConundrum } from './src/game/conundrum';
```

(b) Sabitleri güncelle (Conundrum final puanını üst sınıra kat):

```js
const NUM_MAX = 10;
const LET_MAX = 9;
const DUEL_SEQ = ['letters', 'numbers'];

function maxForGame(game, total) {
  if (game === 'numbers') return NUM_MAX * total + CONUNDRUM_SCORE;
  if (game === 'letters') return LET_MAX * total + CONUNDRUM_SCORE;
  if (game === 'duel') return LET_MAX + NUM_MAX + CONUNDRUM_SCORE;
  if (game === 'conundrum') return CONUNDRUM_SCORE;
  return 0;
}
```

(c) `startSingle` ve `startDuel` — soru dizisi üret ve final ekle. `single`/`duel` artık `questions` taşır:

```js
  const startSingle = useCallback((game) => {
    if (game === 'conundrum') {
      // Bağımsız Conundrum: tek soru, final yok
      setSession({ kind: 'single', game: 'conundrum', total: 1, index: 0, scores: [], metas: [], mode, lang,
        questions: [{ type: 'conundrum', conundrum: generateConundrum(lang) }] });
      setRoute('play');
      return;
    }
    const base = Array(length).fill(game).map((type) => (
      type === 'numbers'
        ? { type: 'numbers' }   // puzzle ekran tarafından üretilir (mevcut davranış)
        : { type: 'letters' }
    ));
    base.push({ type: 'conundrum', conundrum: generateConundrum(lang) });
    setSession({ kind: 'single', game, total: base.length, index: 0, scores: [], metas: [], mode, lang, questions: base });
    setRoute('play');
  }, [length, mode, lang]);

  const startDuel = useCallback(() => {
    const qs = DUEL_SEQ.map((type) => ({ type }));
    qs.push({ type: 'conundrum', conundrum: generateConundrum(lang) });
    setSession({ kind: 'duel', game: 'duel', total: qs.length, index: 0, scores: [], metas: [], mode, lang, questions: qs });
    setRoute('play');
  }, [mode, lang]);
```

> Not: Tek-tür `letters`/`numbers` oturumları artık `questions` dizisi taşır ama `letters`/`numbers` adımlarında ekranlar kendi rastgele sorularını üretmeye devam eder (puzzle/rack alanı boş bırakıldı → mevcut "fixedRack yok" yolu). Yalnızca conundrum adımı önceden üretilir.

(d) `startChallenge` — metas dizisi ekle:

```js
  const startChallenge = useCallback((p, role, challengerScore) => {
    const questions = buildQuestions(p);
    setSession({ kind: 'challenge', role, game: p.game, total: questions.length, index: 0, scores: [], metas: [], mode: p.mode, lang: p.lang, seed: p.seed, questions, challengerScore, params: p });
    setRoute('play');
  }, []);
```

> `buildQuestions` artık final conundrum dahil `questions` döndürdüğü için `total = questions.length`. `encodeChallenge`/`decodeChallenge` değişmez (total alanı kullanıcı seçimi kalır); meydan okuma karşılaştırması toplam skora göredir.

(e) `onSelect` — conundrum'u single'a yönlendir:

```js
  const onSelect = useCallback((game) => {
    if (game === 'scores') setRoute('scores');
    else if (game === 'challenge') setRoute('challenge');
    else if (game === 'duel') startDuel();
    else startSingle(game); // 'numbers' | 'letters' | 'conundrum'
  }, [startDuel, startSingle]);
```

(f) `handleComplete` — meta topla:

```js
  const handleComplete = useCallback((score, meta) => {
    if (!session) return;
    const scores = [...session.scores, score];
    const metas = [...(session.metas || []), meta || {}];
    if (session.index + 1 >= session.total) finalize(scores, { ...session, metas });
    else setSession({ ...session, index: session.index + 1, scores, metas });
  }, [session, finalize]);
```

(g) `finalize` — entry'yi zenginleştir (türetilmiş metrikler) ve conundrum satırını ekle. `saveResult` çağrısını değiştir:

```js
    // metas ve scores'tan başarım metriklerini türet
    const metas = sess.metas || [];
    const qs = sess.questions || [];
    let longestWordLen = 0, longestWord = '', exactTarget = false, conundrumSolved = false;
    qs.forEach((q, i) => {
      const sc = scores[i] || 0;
      if (q.type === 'letters') {
        if (sc > longestWordLen) { longestWordLen = sc; longestWord = metas[i]?.word || longestWord; }
      } else if (q.type === 'numbers') {
        if (sc >= NUM_MAX) exactTarget = true;
      } else if (q.type === 'conundrum') {
        if (metas[i]?.conundrumSolved) conundrumSolved = true;
      }
    });
    const duelWon = sess.kind === 'challenge' && sess.role === 'challengee' && totalScore > sess.challengerScore;

    const saved = await saveResult({
      game, mode: sess.mode, lang: sess.lang, total: sess.total, score: totalScore, max,
      longestWordLen, longestWord, exactTarget, conundrumSolved, duelWon,
    });
```

Ve `setResult(...)`'a yeni başarımları geçir:

```js
    setResult({ title, emoji, rows, total: totalScore, max, best: saved.best, isRecord: saved.isRecord, verdict, celebrate: saved.isRecord || won, shareCode, onShare, replay, newAchievements: saved.newAchievements });
```

(h) play render dalında conundrum'u ekle:

```js
  } else if (route === 'play' && session) {
    const step = session.index + 1;
    const q = session.questions ? session.questions[session.index] : null;
    const currentGame = q ? q.type : (session.kind === 'duel' ? DUEL_SEQ[session.index] : session.game);
    const isDuelish = session.kind === 'duel' || (session.kind === 'challenge' && session.game === 'duel');
    const label =
      currentGame === 'conundrum' ? t('duelConundrum')
      : isDuelish ? (currentGame === 'letters' ? t('duelLetters') : t('duelNumbers'))
      : undefined;
    const series = { step, total: session.total, label, onComplete: handleComplete };
    const key = `${session.kind}-${currentGame}-${session.index}`;
    if (currentGame === 'numbers') {
      content = <NumbersScreen key={key} mode={session.mode} onBack={goHome} series={series} puzzle={q && q.puzzle ? q.puzzle : undefined} />;
    } else if (currentGame === 'conundrum') {
      content = <ConundrumScreen key={key} mode={session.mode} onBack={goHome} series={series} fixed={q && q.conundrum ? q.conundrum : undefined} />;
    } else {
      content = <LettersScreen key={key} mode={session.mode} onBack={goHome} series={series} fixedRack={q && q.rack ? q.rack : undefined} />;
    }
  }
```

> `replay` mantığı değişmez (startSingle/startDuel/startChallenge zaten final ekliyor).

- [ ] **Step 3: HomeScreen'e Conundrum kartı ekle**

`src/screens/HomeScreen.js` — Düello kartından sonra ekle (satır ~82 civarı, Düello GameCard'ının altına):

```js
      <GameCard styles={styles} shadow={shadow} title={t('gConundrumTitle')} subtitle={t('gConundrumSub')} emoji="🧩" color={c.yellow} onPress={() => onSelect('conundrum')} />
```

- [ ] **Step 4: LettersScreen — en uzun kelime meta'sını geçir**

`src/screens/LettersScreen.js` içinde:

`roundBest` yanında en iyi kelimeyi de tut. `submit()` içinde geçerli kelime `roundBest`'i aşarsa kelimeyi sakla:

`useState` ekle (mevcut `roundBest` satırının yanına):

```js
  const [roundBestWord, setRoundBestWord] = useState('');
```

`submit()` içinde `if (word.length > roundBest)` bloğunu güncelle:

```js
    if (valid) {
      notifySuccess();
      if (word.length > roundBest) { setRoundBest(word.length); setRoundBestWord(currentWord); }
      if (word.length >= 6) setCelebrateKey((k) => k + 1);
    } else {
```

`complete()`'i güncelle:

```js
  function complete() { series && series.onComplete(roundBest, { word: roundBestWord }); }
```

- [ ] **Step 5: NumbersScreen onComplete imzası kontrolü**

`src/screens/NumbersScreen.js`'te `series.onComplete(...)` çağrısı zaten tek argümanla skor geçiriyor. İkinci argüman opsiyonel olduğundan değişiklik gerekmez — ama `App.js handleComplete` ikinci argümanı `{}`'a düşürür. Doğrula:

Run: `grep -n "onComplete" src/screens/NumbersScreen.js`
Expected: Skoru geçen satır(lar) görünür; değişiklik gerekmez.

- [ ] **Step 6: Regresyon testleri**

Run: `npm test`
Expected: Tüm suite PASS (mantık modülleri kırılmamış).

- [ ] **Step 7: Manuel doğrulama (Expo)**

Run: `npm start` (ardından Expo Go ile QR okut veya `w` ile web)
Doğrula:
- Ana menüde **Conundrum** kartı görünür ve açılır; karışık 9 harf gelir.
- Tek-tür Kelime (5 soru) oynanınca **6. adım** Conundrum final turu gelir.
- Düello: Kelime → İşlem → **Conundrum** sırası.
- Kod ile meydan okuma: oluşturulan kod karşı tarafta birebir aynı conundrum'u getirir.

- [ ] **Step 8: Commit**

```bash
git add App.js src/game/challenge.js src/screens/HomeScreen.js src/screens/LettersScreen.js
git commit -m "feat: conundrum final turu + bağımsız mod + başarım metrik toplama"
```

---

## Task 9: ResultScreen — yeni-rozet banner'ı

**Files:**
- Modify: `src/screens/ResultScreen.js`

**Interfaces:**
- Consumes: `newAchievements: string[]` prop (App.js'ten); `ACHIEVEMENTS` (achievements.js).
- Produces: Sonuç ekranında açılan rozetlerin emoji+başlık banner'ı.

- [ ] **Step 1: ResultScreen'e rozet banner'ı ekle**

`src/screens/ResultScreen.js`:

import ekle:

```js
import { Pop } from '../components/ui';
import { ACHIEVEMENTS } from '../game/achievements';
```

(Mevcut `import { Button } from '../components/ui';` satırını `import { Button, Pop } from '../components/ui';` yap.)

Props imzasına `newAchievements` ekle:

```js
export default function ResultScreen({ title, emoji = '🏆', rows, total, max, best, isRecord, verdict, celebrate, shareCode, onShare, onPlayAgain, onHome, onScores, newAchievements }) {
```

`record`/`verdict` bloğundan sonra, `card`'tan önce ekle:

```js
      {newAchievements && newAchievements.length > 0 && (
        <Pop style={[styles.achWrap]}>
          {newAchievements.map((id) => {
            const a = ACHIEVEMENTS.find((x) => x.id === id);
            if (!a) return null;
            return (
              <View key={id} style={[styles.achBadge, shadow]} accessibilityLiveRegion="polite">
                <Text style={styles.achEmoji}>{a.emoji}</Text>
                <Text style={styles.achText}>{t('newAchievement')} {t(a.titleKey)}</Text>
              </View>
            );
          })}
        </Pop>
      )}
```

`makeStyles` içine stilleri ekle:

```js
    achWrap: { alignSelf: 'stretch', marginBottom: 12, gap: 8 },
    achBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.yellow, borderRadius: radius.pill, paddingVertical: 8, paddingHorizontal: 14 },
    achEmoji: { fontSize: 20, marginRight: 8 },
    achText: { fontSize: 13.5, fontWeight: '800', color: '#8A6D00', flex: 1 },
```

- [ ] **Step 2: Regresyon testleri**

Run: `npm test`
Expected: PASS.

- [ ] **Step 3: Manuel doğrulama**

Run: `npm start`
Doğrula: İlk oyun bitince sonuç ekranında "🎉 Yeni başarım! İlk Adım" banner'ı görünür.

- [ ] **Step 4: Commit**

```bash
git add src/screens/ResultScreen.js
git commit -m "feat: sonuç ekranında yeni-başarım banner'ı"
```

---

## Task 10: ScoresScreen — sekmeli İstatistik / Skorlar / Başarımlar

**Files:**
- Modify: `src/screens/ScoresScreen.js`

**Interfaces:**
- Consumes: `loadHistory`, `loadHighScores`, `loadStats`, `loadAchievements`, `clearAll` (storage.js); `ACHIEVEMENTS` (achievements.js).
- Produces: 3 sekmeli skor ekranı.

- [ ] **Step 1: ScoresScreen'i sekmeli yap**

`src/screens/ScoresScreen.js` tam içerik:

```js
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Text, View, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useTheme, radius } from '../theme';
import { Header, Button, Card } from '../components/ui';
import { useLang } from '../i18n';
import { loadHistory, loadHighScores, loadStats, loadAchievements, clearAll } from '../storage';
import { ACHIEVEMENTS } from '../game/achievements';
import { tapLight } from '../haptics';

const GAME_EMOJI = { numbers: '🔢', letters: '🔤', duel: '🏆', conundrum: '🧩' };

function gameName(game, t) {
  if (game === 'numbers') return t('gNumbersTitle');
  if (game === 'letters') return t('gLettersTitle');
  if (game === 'conundrum') return t('gConundrumTitle');
  return t('gDuelTitle');
}

export default function ScoresScreen({ onBack }) {
  const { t, lang } = useLang();
  const { colors: c, shadowSoft, shadow } = useTheme();
  const styles = useMemo(() => makeStyles(c), [c]);
  const [tab, setTab] = useState('stats');
  const [history, setHistory] = useState([]);
  const [highs, setHighs] = useState({});
  const [stats, setStats] = useState(null);
  const [ach, setAch] = useState({});

  const refresh = useCallback(async () => {
    setHistory(await loadHistory());
    setHighs(await loadHighScores());
    setStats(await loadStats());
    setAch(await loadAchievements());
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const highList = Object.entries(highs)
    .map(([key, val]) => {
      const idx = key.lastIndexOf('-');
      return { game: key.slice(0, idx), total: Number(key.slice(idx + 1)), ...val };
    })
    .sort((a, b) => b.score - a.score);

  async function onClear() { await clearAll(); refresh(); }

  function fmtDate(iso) {
    try {
      return new Date(iso).toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-US', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return ''; }
  }

  const TABS = [
    { key: 'stats', label: t('tabStats') },
    { key: 'scores', label: t('tabScores') },
    { key: 'ach', label: t('tabAch') },
  ];

  return (
    <View style={styles.root}>
      <Header title={t('scoresTitle')} onBack={onBack} />
      <View style={styles.tabBar}>
        {TABS.map((tb) => {
          const active = tab === tb.key;
          return (
            <Pressable key={tb.key} onPress={() => { tapLight(); setTab(tb.key); }}
              style={[styles.tabItem, active && [styles.tabItemActive, shadowSoft]]}
              accessibilityRole="button" accessibilityLabel={tb.label}>
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{tb.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {tab === 'stats' && stats && (
          <>
            <StatCard styles={styles} shadowSoft={shadowSoft} label={t('statGames')} value={stats.gamesPlayed} />
            <StatCard styles={styles} shadowSoft={shadowSoft} label={t('statTotalScore')} value={stats.totalScore} />
            <StatCard styles={styles} shadowSoft={shadowSoft} label={t('statLongestWord')} value={stats.longestWord ? `${stats.longestWord.toLocaleUpperCase(lang === 'tr' ? 'tr' : 'en')} (${stats.longestWordLen})` : '—'} />
            <StatCard styles={styles} shadowSoft={shadowSoft} label={t('statConundrums')} value={stats.conundrumsSolved} />
            <StatCard styles={styles} shadowSoft={shadowSoft} label={t('statDays')} value={(stats.daysPlayed || []).length} />
          </>
        )}

        {tab === 'scores' && (
          <>
            <Text style={styles.sectionLabel}>{t('bestScores')}</Text>
            {highList.length === 0 ? (
              <Card style={styles.empty}><Text style={styles.emptyText}>{t('noGames')}</Text></Card>
            ) : (
              highList.map((h, i) => (
                <View key={i} style={[styles.bestRow, shadowSoft]}>
                  <Text style={styles.bestEmoji}>{GAME_EMOJI[h.game]}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.bestName}>{gameName(h.game, t)}</Text>
                    <Text style={styles.bestSub}>{h.total} {t('qShort')} · {h.lang ? h.lang.toUpperCase() : ''}</Text>
                  </View>
                  <Text style={styles.bestScore}>{h.score}<Text style={styles.bestMax}> / {h.max}</Text></Text>
                </View>
              ))
            )}
            {history.length > 0 && (
              <>
                <Text style={styles.sectionLabel}>{t('history')}</Text>
                {history.map((g) => (
                  <View key={g.id} style={styles.histRow}>
                    <Text style={styles.histEmoji}>{GAME_EMOJI[g.game]}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.histName}>{gameName(g.game, t)} · {g.total} {t('qShort')}</Text>
                      <Text style={styles.histDate}>{fmtDate(g.date)} · {g.mode === 'yarisma' ? t('modeTimed') : t('modeRelaxed')}</Text>
                    </View>
                    <Text style={styles.histScore}>{g.score}<Text style={styles.histMax}>/{g.max}</Text></Text>
                  </View>
                ))}
                <Button title={t('clearHistory')} color={c.dangerSoft} textColor={c.danger} onPress={onClear} style={{ marginTop: 18 }} />
              </>
            )}
          </>
        )}

        {tab === 'ach' && (
          <View style={styles.achGrid}>
            {ACHIEVEMENTS.map((a) => {
              const unlocked = !!ach[a.id];
              return (
                <View key={a.id} style={[styles.achCard, shadowSoft, !unlocked && styles.achCardLocked]}>
                  <Text style={[styles.achEmoji, !unlocked && styles.achLockedDim]}>{unlocked ? a.emoji : '🔒'}</Text>
                  <Text style={[styles.achTitle, !unlocked && styles.achLockedDim]}>{t(a.titleKey)}</Text>
                  <Text style={styles.achDesc}>{t(a.descKey)}</Text>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function StatCard({ styles, shadowSoft, label, value }) {
  return (
    <View style={[styles.statRow, shadowSoft]}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    root: { flex: 1, paddingHorizontal: 18, paddingTop: 6 },
    scroll: { paddingBottom: 40 },
    tabBar: { flexDirection: 'row', backgroundColor: c.surfaceSoft, borderRadius: radius.pill, padding: 5, marginBottom: 6 },
    tabItem: { flex: 1, paddingVertical: 10, borderRadius: radius.pill, alignItems: 'center' },
    tabItemActive: { backgroundColor: c.surface },
    tabText: { fontSize: 14, fontWeight: '700', color: c.textMuted },
    tabTextActive: { color: c.lavenderDeep },
    sectionLabel: { fontSize: 12, fontWeight: '800', color: c.textSoft, letterSpacing: 1.2, marginTop: 18, marginBottom: 10 },
    empty: { alignItems: 'center' },
    emptyText: { color: c.textMuted, fontSize: 15 },
    statRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: c.surface, borderRadius: radius.md, padding: 16, marginTop: 10 },
    statLabel: { fontSize: 15, fontWeight: '700', color: c.textMuted },
    statValue: { fontSize: 20, fontWeight: '900', color: c.lavenderDeep },
    bestRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.surface, borderRadius: radius.md, padding: 14, marginBottom: 10 },
    bestEmoji: { fontSize: 26, marginRight: 14 },
    bestName: { fontSize: 17, fontWeight: '800', color: c.textDark },
    bestSub: { fontSize: 12.5, color: c.textMuted, marginTop: 2 },
    bestScore: { fontSize: 22, fontWeight: '900', color: c.lavenderDeep },
    bestMax: { fontSize: 14, color: c.textSoft, fontWeight: '700' },
    histRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.bgAlt, borderRadius: radius.md, padding: 12, marginBottom: 8 },
    histEmoji: { fontSize: 20, marginRight: 12 },
    histName: { fontSize: 15, fontWeight: '700', color: c.textDark },
    histDate: { fontSize: 12, color: c.textMuted, marginTop: 2 },
    histScore: { fontSize: 18, fontWeight: '800', color: c.textDark },
    histMax: { fontSize: 13, color: c.textSoft, fontWeight: '600' },
    achGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12, justifyContent: 'space-between' },
    achCard: { width: '48%', backgroundColor: c.surface, borderRadius: radius.md, padding: 14, alignItems: 'center' },
    achCardLocked: { opacity: 0.55 },
    achEmoji: { fontSize: 30 },
    achLockedDim: { color: c.textSoft },
    achTitle: { fontSize: 14.5, fontWeight: '800', color: c.textDark, marginTop: 6, textAlign: 'center' },
    achDesc: { fontSize: 11.5, color: c.textMuted, marginTop: 4, textAlign: 'center', lineHeight: 16 },
  });
```

> **Not (highKey ayrıştırma):** Anahtarlar artık `conundrum-1` gibi tek-tireli; `key.lastIndexOf('-')` ile ayrıştırma `numbers-5` ve `conundrum-1` için güvenlidir.

- [ ] **Step 2: Regresyon testleri**

Run: `npm test`
Expected: PASS.

- [ ] **Step 3: Manuel doğrulama**

Run: `npm start`
Doğrula: Skorlar ekranında 3 sekme; İstatistik sayaçları, Başarımlar ızgarası (kilitli/açık) görünür.

- [ ] **Step 4: Commit**

```bash
git add src/screens/ScoresScreen.js
git commit -m "feat: skor ekranı sekmeli istatistik + başarım görünümü"
```

---

## Task 11: Erişilebilirlik & reduce-motion

**Files:**
- Create: `src/hooks/useReduceMotion.js`
- Modify: `src/components/Confetti.js`
- Modify: `src/screens/LettersScreen.js` (taş etiketleri)

**Interfaces:**
- Produces: `useReduceMotion(): boolean` — sistem "hareketi azalt" açıksa true.

- [ ] **Step 1: useReduceMotion kancası**

`src/hooks/useReduceMotion.js`:

```js
import { useState, useEffect } from 'react';
import { AccessibilityInfo } from 'react-native';

export function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (mounted) setReduce(!!v); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => setReduce(!!v));
    return () => { mounted = false; sub && sub.remove && sub.remove(); };
  }, []);
  return reduce;
}
```

- [ ] **Step 2: Confetti'yi reduce-motion'da devre dışı bırak**

`src/components/Confetti.js` — bileşenin en başına ekle (mevcut render'ı koşula bağla):

import ekle:

```js
import { useReduceMotion } from '../hooks/useReduceMotion';
```

Bileşen gövdesinin başında:

```js
  const reduce = useReduceMotion();
  if (reduce) return null;
```

(Mevcut Confetti içeriği aynen kalır; yalnızca erken `return null` eklenir.)

- [ ] **Step 3: LettersScreen taşlarına erişilebilirlik etiketi**

`src/screens/LettersScreen.js` — rack taşı `Pressable`'ına (satır ~176) ekle:

```js
              <Pressable key={tile.id} disabled={tile.used || finished} onPress={() => tapRackTile(tile)}
                accessibilityRole="button" accessibilityLabel={U(tile.ch)}
                style={[styles.tile, shadowSoft, vowel ? styles.tileVowel : styles.tileCons, tile.used && styles.tileUsed]}>
```

Ve sonuç banner'ına (satır ~164 `Pop` içindeki `Text`) `accessibilityLiveRegion="polite"` ekle:

```js
            <Text style={[styles.bannerText, { color: result.valid ? c.successText : c.danger }]}
              accessibilityLiveRegion="polite">
```

- [ ] **Step 4: Regresyon testleri**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Manuel doğrulama**

Run: `npm start`
Doğrula: Cihaz ayarlarında "Hareketi azalt" açıkken konfeti çıkmaz; ekran okuyucu açıkken harf taşları okunur.

- [ ] **Step 6: Commit**

```bash
git add src/hooks/useReduceMotion.js src/components/Confetti.js src/screens/LettersScreen.js
git commit -m "a11y: reduce-motion desteği + harf taşı erişilebilirlik etiketleri"
```

---

## Task 12: Son entegrasyon doğrulaması + README

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Tüm testleri çalıştır**

Run: `npm test`
Expected: Tüm suite PASS (dictionary, conundrum, achievements, storage, smoke).

- [ ] **Step 2: Uçtan uca manuel akış**

Run: `npm start`
Doğrula (tek tek):
- Kelime 5 oturum → final Conundrum → sonuç + (varsa) rozet banner'ı.
- Düello → Kelime/İşlem/Conundrum → sonuç.
- Bağımsız Conundrum kartı.
- Kod ile meydan okuma: kod üret → aynı kodla oyna → birebir aynı sorular (conundrum dahil).
- Skorlar: 3 sekme; istatistik sayaçları artıyor; başarımlar açılıyor.
- TR↔EN geçişi tüm yeni metinlerde çalışıyor.
- Açık/koyu tema yeni ekranlarda doğru.

- [ ] **Step 3: README özellik listesini güncelle**

`README.md`'de özellik bölümüne ekle (öne çıkanlar listesine):

```markdown
- 🧩 **Conundrum** — 9 karışık harften gizli kelimeyi çöz; Düello ve oturum
  sonunda büyük puanlı final turu, ayrıca ana menüden bağımsız mod.
- 🏅 **Başarımlar & istatistik** — rozetler ve ömür-boyu istatistik (oynanan
  oyun, toplam puan, en uzun kelime, çözülen Conundrum) Skorlar ekranında.
- ♿ **Erişilebilirlik** — ekran okuyucu etiketleri ve "hareketi azalt" desteği.
```

Ayrıca `## 🛠 Geliştirme` altına test komutunu ekle:

```markdown
Testleri çalıştır (saf oyun mantığı):

```bash
npm test
```
```

- [ ] **Step 4: Commit**

```bash
git add README.md
git commit -m "docs: README'ye conundrum, başarımlar ve test komutu"
```

---

## Tamamlanma Kriterleri

- `npm test` tüm suite yeşil (dictionary, conundrum, achievements, storage).
- Conundrum hem bağımsız hem final turu olarak çalışıyor; meydan okuma kodu deterministik.
- Başarımlar açılıyor, sonuç ekranında kutlanıyor, Skorlar > Başarımlar'da listeleniyor.
- İstatistik sayaçları doğru artıyor.
- EN sözlüğü yalnızca EN'e geçince yükleniyor (açılış TR'de 2MB parse etmiyor).
- Reduce-motion ve ekran okuyucu etiketleri çalışıyor.
- TR+EN ve açık/koyu tema tüm yeni yüzeylerde tutarlı.

## Özdenetim Notları (plan ↔ spec kapsamı)

- Conundrum (spec 3.1) → Task 3, 7, 8 ✓
- Başarımlar & istatistik (spec 3.2) → Task 4, 5, 9, 10 ✓
- Performans: lazy EN + indeks (spec 3.3) → Task 2 ✓
- Erişilebilirlik & animasyon (spec 3.4) → Task 11 (+ mevcut `Pop`/`Animated` korunur) ✓
- Ses → kapsam dışı (spec) ✓
- Tip tutarlılığı: `series.onComplete(score, meta)`, `saveResult(entry)→{isRecord,best,newAchievements}`, `generateConundrum→{source,scrambled}`, `wordsByLength(lang,len)` tüm görevlerde tutarlı.
