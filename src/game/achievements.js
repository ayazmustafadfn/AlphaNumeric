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
