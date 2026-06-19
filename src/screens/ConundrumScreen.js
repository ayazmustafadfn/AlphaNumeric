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
