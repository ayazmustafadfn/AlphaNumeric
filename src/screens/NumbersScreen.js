import React, { useState, useMemo } from 'react';
import { Text, View, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useTheme, radius } from '../theme';
import { Header, Button, Card, Pop } from '../components/ui';
import Confetti from '../components/Confetti';
import { useCountdown } from '../components/useCountdown';
import { useLang } from '../i18n';
import { generatePuzzle, applyOp, OP_SYMBOL } from '../game/numbers';
import { tapLight, notifySuccess, notifyError } from '../haptics';

const ROUND_SECONDS = 45;
const OPS = ['+', '-', '*', '/'];
const HINT_PENALTY = 2;

export function scoreFor(diff) {
  if (diff === 0) return 10;
  if (diff <= 5) return 7;
  if (diff <= 10) return 5;
  return 0;
}

export default function NumbersScreen({ mode, onBack, series, puzzle: propPuzzle }) {
  const { t } = useLang();
  const { colors: c, shadow, shadowSoft } = useTheme();
  const styles = useMemo(() => makeStyles(c), [c]);
  const timed = mode === 'yarisma';

  const [puzzle] = useState(() => propPuzzle || generatePuzzle());
  const [tiles, setTiles] = useState(() => puzzle.numbers.map((v, i) => ({ id: i, value: v, used: false })));
  const [selA, setSelA] = useState(null);
  const [selOp, setSelOp] = useState(null);
  const [history, setHistory] = useState([]);
  const [finished, setFinished] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [hintCount, setHintCount] = useState(0);
  const [toast, setToast] = useState(null);
  const nextId = useMemo(() => ({ v: 6 }), []);

  const bestDiff = useMemo(() => {
    let d = Infinity;
    for (const tt of tiles) d = Math.min(d, Math.abs(tt.value - puzzle.target));
    return d;
  }, [tiles, puzzle.target]);

  const solved = bestDiff === 0;
  const finalScore = Math.max(0, scoreFor(bestDiff) - HINT_PENALTY * hintCount);

  const { remaining } = useCountdown(ROUND_SECONDS, timed && !finished && !solved, () => endRound());

  function flash(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 1300);
  }
  function endRound() {
    setFinished(true);
    setRevealed(true);
  }
  function complete() {
    series && series.onComplete(finalScore, { exactTarget: bestDiff === 0 });
  }
  const tileById = (id) => tiles.find((tt) => tt.id === id);

  function onTileTap(tile) {
    if (finished || tile.used) return;
    tapLight();
    if (selA === null) return setSelA(tile.id);
    if (tile.id === selA) { setSelA(null); setSelOp(null); return; }
    if (selOp === null) return setSelA(tile.id);
    const res = applyOp(tileById(selA).value, tile.value, selOp);
    if (res === null) {
      notifyError();
      flash(selOp === '/' ? t('notDivisible') : t('mustBePositive'));
      return;
    }
    const newTile = { id: nextId.v++, value: res, used: false };
    setHistory((h) => [...h, { aId: selA, bId: tile.id, newId: newTile.id }]);
    setTiles((prev) => prev.map((tt) => (tt.id === selA || tt.id === tile.id ? { ...tt, used: true } : tt)).concat(newTile));
    setSelA(null);
    setSelOp(null);
    if (res === puzzle.target) notifySuccess();
  }

  function undo() {
    if (finished || history.length === 0) return;
    tapLight();
    const last = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setTiles((prev) => prev.filter((tt) => tt.id !== last.newId).map((tt) => (tt.id === last.aId || tt.id === last.bId ? { ...tt, used: false } : tt)));
    setSelA(null);
    setSelOp(null);
  }
  function resetMoves() {
    if (finished) return;
    tapLight();
    setTiles(puzzle.numbers.map((v, i) => ({ id: i, value: v, used: false })));
    nextId.v = 6;
    setSelA(null);
    setSelOp(null);
    setHistory([]);
  }
  function showHint() {
    if (hintCount >= puzzle.solution.length) return;
    tapLight();
    setHintCount((n) => n + 1);
  }

  const previewA = selA !== null ? tileById(selA)?.value : null;
  const title = series?.label || t('gNumbersTitle');

  return (
    <View style={styles.root}>
      {solved && <Confetti />}
      <Header title={title} onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {series && <Text style={styles.counter}>{t('question')} {series.step}/{series.total}</Text>}

        <View style={styles.topRow}>
          <View style={[styles.targetBox, shadow]}>
            <Text style={styles.targetLabel}>{t('target')}</Text>
            <Text style={styles.targetValue}>{puzzle.target}</Text>
          </View>
          {timed && (
            <View style={[styles.timerBox, remaining <= 10 && styles.timerDanger, shadow]}>
              <Text style={[styles.timerValue, remaining <= 10 && styles.timerValueDanger]}>{remaining}</Text>
              <Text style={styles.timerLabel}>{t('seconds')}</Text>
            </View>
          )}
        </View>

        {solved && (
          <Pop style={[styles.banner, { backgroundColor: c.successSoft }]}>
            <Text style={[styles.bannerText, { color: c.successText }]}>{t('reached', { n: finalScore })}</Text>
          </Pop>
        )}

        <Text style={styles.sectionLabel}>{t('numbers')}</Text>
        <View style={styles.tileGrid}>
          {tiles.map((tt) => {
            const isSel = tt.id === selA;
            const isTarget = tt.value === puzzle.target && !tt.used;
            return (
              <Pressable key={tt.id} disabled={tt.used || finished} onPress={() => onTileTap(tt)}
                style={[styles.tile, shadowSoft, tt.used && styles.tileUsed, isSel && styles.tileSelected, isTarget && styles.tileTarget]}>
                <Text style={[styles.tileText, tt.used && styles.tileTextUsed, isSel && styles.tileTextSelected]}>{tt.value}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.sectionLabel}>{t('operation')}</Text>
        <View style={styles.opRow}>
          {OPS.map((op) => (
            <Pressable key={op} disabled={selA === null || finished} onPress={() => { tapLight(); setSelOp(op); }}
              style={[styles.opBtn, shadowSoft, selOp === op && styles.opBtnActive, selA === null && styles.opBtnDisabled]}>
              <Text style={[styles.opText, selOp === op && styles.opTextActive]}>{OP_SYMBOL[op]}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.previewBox}>
          <Text style={styles.previewText}>{previewA !== null ? previewA : '·'} {selOp ? OP_SYMBOL[selOp] : ''} {selOp ? '?' : ''}</Text>
        </View>

        {toast && <Pop style={[styles.toast, { backgroundColor: c.dangerSoft }]}><Text style={[styles.toastText, { color: c.danger }]}>{toast}</Text></Pop>}

        <View style={styles.actionRow}>
          <Button title={t('undo')} small color={c.peach} textColor={c.ink} onPress={undo} style={styles.flexBtn} disabled={finished || history.length === 0} haptic={false} />
          <Button title={t('reset')} small color={c.surfaceSoft} textColor={c.textMuted} onPress={resetMoves} style={styles.flexBtn} disabled={finished} haptic={false} />
        </View>

        {!finished && !solved && (
          <View style={styles.actionRow}>
            <Button title={t('hint')} small color={c.yellow} textColor={c.ink} onPress={showHint} style={styles.flexBtn} disabled={hintCount >= puzzle.solution.length} haptic={false} />
            <Button title={t('endRound')} small color={c.blue} textColor={c.ink} onPress={endRound} style={styles.flexBtn} haptic={false} />
          </View>
        )}

        {hintCount > 0 && !revealed && (
          <Card style={{ marginTop: 14, backgroundColor: c.bgAlt }}>
            <Text style={styles.solTitle}>💡 {t('hintTitle')}</Text>
            {puzzle.solution.slice(0, hintCount).map((s, i) => (
              <Text key={i} style={styles.solStep}>{i + 1}.  {s}</Text>
            ))}
          </Card>
        )}

        {revealed && (
          <Card style={{ marginTop: 16, backgroundColor: c.bgAlt }}>
            <Text style={styles.solTitle}>{t('exampleSolution')}</Text>
            {puzzle.solution.map((s, i) => (<Text key={i} style={styles.solStep}>{i + 1}.  {s}</Text>))}
            <Text style={styles.solNote}>{t('targetIs', { n: puzzle.target })}</Text>
          </Card>
        )}

        {(finished || solved) && series && (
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
    topRow: { flexDirection: 'row', gap: 12, marginBottom: 8 },
    targetBox: { flex: 1, backgroundColor: c.lavenderDeep, borderRadius: radius.lg, padding: 16 },
    targetLabel: { color: '#EDE7FF', fontSize: 12, fontWeight: '800', letterSpacing: 1.5 },
    targetValue: { color: '#fff', fontSize: 46, fontWeight: '900', marginTop: 2 },
    timerBox: { width: 96, backgroundColor: c.surface, borderRadius: radius.lg, padding: 12, alignItems: 'center', justifyContent: 'center' },
    timerDanger: { backgroundColor: c.dangerSoft },
    timerValue: { fontSize: 34, fontWeight: '900', color: c.textDark },
    timerValueDanger: { color: c.danger },
    timerLabel: { fontSize: 11, color: c.textMuted, fontWeight: '600' },
    banner: { borderRadius: radius.md, padding: 14, marginTop: 10, alignItems: 'center' },
    bannerText: { fontSize: 16, fontWeight: '800' },
    sectionLabel: { fontSize: 12, fontWeight: '800', color: c.textSoft, letterSpacing: 1.2, marginTop: 18, marginBottom: 10 },
    tileGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    tile: { width: 64, height: 64, borderRadius: radius.md, backgroundColor: c.tile, alignItems: 'center', justifyContent: 'center' },
    tileUsed: { backgroundColor: c.surfaceSoft, opacity: 0.45 },
    tileSelected: { backgroundColor: c.lavenderDeep },
    tileTarget: { borderWidth: 2, borderColor: c.mint },
    tileText: { fontSize: 24, fontWeight: '800', color: c.tileText },
    tileTextUsed: { color: c.textSoft },
    tileTextSelected: { color: '#fff' },
    opRow: { flexDirection: 'row', gap: 10 },
    opBtn: { flex: 1, height: 56, borderRadius: radius.md, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' },
    opBtnActive: { backgroundColor: c.blue },
    opBtnDisabled: { opacity: 0.5 },
    opText: { fontSize: 28, fontWeight: '800', color: c.textDark },
    opTextActive: { color: '#fff' },
    previewBox: { marginTop: 14, alignItems: 'center', minHeight: 32 },
    previewText: { fontSize: 26, fontWeight: '800', color: c.textMuted, letterSpacing: 2 },
    toast: { borderRadius: radius.md, padding: 10, marginTop: 6, alignItems: 'center' },
    toastText: { fontWeight: '700' },
    actionRow: { flexDirection: 'row', gap: 12, marginTop: 12 },
    flexBtn: { flex: 1 },
    solTitle: { fontSize: 16, fontWeight: '800', color: c.textDark, marginBottom: 10 },
    solStep: { fontSize: 16, color: c.textMuted, marginBottom: 6, fontWeight: '600' },
    solNote: { fontSize: 14, color: c.lavenderDeep, fontWeight: '700', marginTop: 6 },
  });
