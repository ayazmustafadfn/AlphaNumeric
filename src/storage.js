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
