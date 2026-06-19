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
