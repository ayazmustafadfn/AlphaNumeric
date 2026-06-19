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
