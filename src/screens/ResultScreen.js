import React, { useMemo, useEffect } from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useTheme, radius } from '../theme';
import { Button, Pop } from '../components/ui';
import { ACHIEVEMENTS } from '../game/achievements';
import Confetti from '../components/Confetti';
import { useLang } from '../i18n';
import { notifySuccess } from '../haptics';

export default function ResultScreen({ title, emoji = '🏆', rows, total, max, best, isRecord, verdict, celebrate, shareCode, onShare, onPlayAgain, onHome, onScores, newAchievements }) {
  const { t } = useLang();
  const { colors: c, shadow } = useTheme();
  const styles = useMemo(() => makeStyles(c), [c]);

  useEffect(() => {
    if (celebrate) notifySuccess();
  }, [celebrate]);

  return (
    <View style={styles.wrap}>
      {celebrate && <Confetti count={120} />}
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={styles.title}>{title}</Text>

      {verdict && <View style={styles.verdict}><Text style={styles.verdictText}>{verdict}</Text></View>}
      {isRecord && !verdict && <View style={styles.record}><Text style={styles.recordText}>{t('newRecord')}</Text></View>}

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

      <View style={[styles.card, shadow]}>
        {rows.map((r, i) => (
          <View key={i} style={styles.row}>
            <Text style={styles.k}>{r.label}</Text>
            <Text style={styles.v}>{r.value}</Text>
          </View>
        ))}
        <View style={styles.divider} />
        <View style={styles.row}>
          <Text style={styles.kTotal}>{t('total')}</Text>
          <Text style={styles.vTotal}>{total}{max != null ? <Text style={styles.vMax}> / {max}</Text> : null}</Text>
        </View>
        {best != null && <Text style={styles.best}>{t('bestLabel')}: {best}</Text>}
      </View>

      {shareCode != null && (
        <View style={[styles.codeCard, shadow]}>
          <Text style={styles.codeLabel}>{t('chYourCode')}</Text>
          <Text selectable style={styles.code}>{shareCode}</Text>
          <Text style={styles.codeHint}>{t('chCodeHint')}</Text>
          <Button title={t('chShare')} color={c.success} onPress={onShare} style={{ marginTop: 12, alignSelf: 'stretch' }} />
        </View>
      )}

      <Button title={t('playAgain')} color={c.lavenderDeep} onPress={onPlayAgain} style={styles.btn} />
      <Button title={t('scores')} color={c.surfaceSoft} textColor={c.lavenderDeep} onPress={onScores} style={styles.btn} />
      <Button title={t('home')} color={c.surfaceSoft} textColor={c.textMuted} onPress={onHome} style={styles.btn} />
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
    emoji: { fontSize: 60 },
    title: { fontSize: 29, fontWeight: '900', color: c.textDark, marginTop: 6, marginBottom: 14 },
    record: { backgroundColor: c.yellow, paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.pill, marginBottom: 14 },
    recordText: { fontSize: 15, fontWeight: '900', color: '#8A6D00' },
    verdict: { backgroundColor: c.lavenderDeep, paddingHorizontal: 20, paddingVertical: 10, borderRadius: radius.pill, marginBottom: 14 },
    verdictText: { fontSize: 18, fontWeight: '900', color: '#fff' },
    card: { alignSelf: 'stretch', backgroundColor: c.surface, borderRadius: radius.lg, padding: 22 },
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 9 },
    k: { fontSize: 17, color: c.textMuted, fontWeight: '700' },
    v: { fontSize: 17, color: c.textDark, fontWeight: '800' },
    divider: { height: 1, backgroundColor: c.surfaceSoft, marginVertical: 8 },
    kTotal: { fontSize: 20, color: c.textDark, fontWeight: '900' },
    vTotal: { fontSize: 26, color: c.lavenderDeep, fontWeight: '900' },
    vMax: { fontSize: 17, color: c.textSoft, fontWeight: '700' },
    best: { textAlign: 'right', color: c.textMuted, fontWeight: '700', marginTop: 6 },
    codeCard: { alignSelf: 'stretch', backgroundColor: c.surface, borderRadius: radius.lg, padding: 18, marginTop: 16, alignItems: 'center' },
    codeLabel: { fontSize: 12, fontWeight: '800', color: c.textSoft, letterSpacing: 1.2 },
    code: { fontSize: 24, fontWeight: '900', color: c.lavenderDeep, letterSpacing: 3, marginTop: 8, textAlign: 'center' },
    codeHint: { fontSize: 12.5, color: c.textMuted, marginTop: 8, textAlign: 'center', lineHeight: 18 },
    btn: { alignSelf: 'stretch', marginTop: 12 },
    achWrap: { alignSelf: 'stretch', marginBottom: 12, gap: 8 },
    achBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.yellow, borderRadius: radius.pill, paddingVertical: 8, paddingHorizontal: 14 },
    achEmoji: { fontSize: 20, marginRight: 8 },
    achText: { fontSize: 13.5, fontWeight: '800', color: '#8A6D00', flex: 1 },
  });
