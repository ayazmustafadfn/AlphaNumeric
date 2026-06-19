import React, { useMemo } from 'react';
import { Text, View, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useTheme, radius } from '../theme';
import { useLang } from '../i18n';
import { wordCount } from '../game/dictionary';
import { tapLight } from '../haptics';

function Segmented({ options, value, onChange, styles, c, shadowSoft }) {
  return (
    <View style={styles.toggle}>
      {options.map((o) => {
        const active = value === o.key;
        return (
          <Pressable
            key={o.key}
            onPress={() => { tapLight(); onChange(o.key); }}
            style={[styles.toggleItem, active && [styles.toggleItemActive, shadowSoft]]}
          >
            <Text style={[styles.toggleText, active && styles.toggleTextActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function GameCard({ title, subtitle, emoji, color, onPress, styles, shadow }) {
  return (
    <Pressable onPress={() => { tapLight(); onPress(); }} style={[styles.gameCard, shadow]}>
      <View style={[styles.emojiWrap, { backgroundColor: color }]}>
        <Text style={styles.emoji}>{emoji}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.gameTitle}>{title}</Text>
        <Text style={styles.gameSub}>{subtitle}</Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

export default function HomeScreen({ mode, setMode, length, setLength, onSelect }) {
  const { t, lang, setLang } = useLang();
  const { colors: c, shadow, shadowSoft, mode: themeMode, toggle } = useTheme();
  const styles = useMemo(() => makeStyles(c), [c]);

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.topBar}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{t('badge')}</Text>
        </View>
        <View style={styles.topBtns}>
          <Pressable onPress={() => { tapLight(); toggle(); }} style={[styles.themeBtn, shadowSoft]}>
            <Text style={styles.themeIcon}>{themeMode === 'light' ? '🌙' : '☀️'}</Text>
          </Pressable>
          <View style={styles.langSwitch}>
            {['tr', 'en'].map((l) => (
              <Pressable key={l} onPress={() => { tapLight(); setLang(l); }} style={[styles.langBtn, lang === l && styles.langBtnActive]}>
                <Text style={[styles.langText, lang === l && styles.langTextActive]}>{l.toUpperCase()}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>

      <Text style={styles.title}>{t('appTitle1')}</Text>
      <Text style={styles.titleAccent}>{t('appTitle2')}</Text>
      <Text style={styles.tagline}>{t('tagline')}</Text>

      <Text style={styles.sectionLabel}>{t('secMode')}</Text>
      <Segmented styles={styles} c={c} shadowSoft={shadowSoft} value={mode} onChange={setMode}
        options={[{ key: 'yarisma', label: `⏱ ${t('modeTimed')}` }, { key: 'rahat', label: `🌿 ${t('modeRelaxed')}` }]} />

      <Text style={styles.sectionLabel}>{t('secLength')}</Text>
      <Segmented styles={styles} c={c} shadowSoft={shadowSoft} value={length} onChange={setLength}
        options={[{ key: 5, label: `5 ${t('qShort')}` }, { key: 10, label: `10 ${t('qShort')}` }]} />

      <Text style={styles.sectionLabel}>{t('secSelect')}</Text>
      <GameCard styles={styles} shadow={shadow} title={t('gNumbersTitle')} subtitle={t('gNumbersSub')} emoji="🔢" color={c.blue} onPress={() => onSelect('numbers')} />
      <GameCard styles={styles} shadow={shadow} title={t('gLettersTitle')} subtitle={t('gLettersSub')} emoji="🔤" color={c.peach} onPress={() => onSelect('letters')} />
      <GameCard styles={styles} shadow={shadow} title={t('gDuelTitle')} subtitle={t('gDuelSub')} emoji="🏆" color={c.mint} onPress={() => onSelect('duel')} />
      <GameCard styles={styles} shadow={shadow} title={t('gConundrumTitle')} subtitle={t('gConundrumSub')} emoji="🧩" color={c.yellow} onPress={() => onSelect('conundrum')} />
      <GameCard styles={styles} shadow={shadow} title={t('challenge')} subtitle={t('challengeSub')} emoji="👥" color={c.pink} onPress={() => onSelect('challenge')} />

      <Pressable onPress={() => { tapLight(); onSelect('scores'); }} style={[styles.scoresBtn, shadowSoft]}>
        <Text style={styles.scoresText}>📊  {t('scores')}</Text>
        <Text style={styles.chevron}>›</Text>
      </Pressable>

      <View style={styles.footer}>
        <Text style={styles.footerText}>{mode === 'yarisma' ? t('footTimed') : t('footRelaxed')}</Text>
        <Text style={styles.footerSmall}>{t('footDict', { n: wordCount(lang).toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US') })}</Text>
      </View>
    </ScrollView>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    container: { padding: 22, paddingTop: 10, paddingBottom: 40 },
    topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
    badge: { backgroundColor: c.surfaceSoft, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill },
    badgeText: { fontSize: 11, fontWeight: '800', color: c.lavenderDeep, letterSpacing: 1 },
    topBtns: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    themeBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' },
    themeIcon: { fontSize: 17 },
    langSwitch: { flexDirection: 'row', backgroundColor: c.surfaceSoft, borderRadius: radius.pill, padding: 4 },
    langBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill },
    langBtnActive: { backgroundColor: c.lavenderDeep },
    langText: { fontSize: 13, fontWeight: '800', color: c.textMuted },
    langTextActive: { color: '#fff' },
    title: { fontSize: 40, fontWeight: '900', color: c.textDark, lineHeight: 44 },
    titleAccent: { fontSize: 40, fontWeight: '900', color: c.lavenderDeep, lineHeight: 44, marginBottom: 8 },
    tagline: { fontSize: 15, color: c.textMuted, marginBottom: 8, lineHeight: 21 },
    sectionLabel: { fontSize: 12, fontWeight: '800', color: c.textSoft, letterSpacing: 1.2, marginTop: 16, marginBottom: 10 },
    toggle: { flexDirection: 'row', backgroundColor: c.surfaceSoft, borderRadius: radius.pill, padding: 5 },
    toggleItem: { flex: 1, paddingVertical: 12, borderRadius: radius.pill, alignItems: 'center' },
    toggleItemActive: { backgroundColor: c.surface },
    toggleText: { fontSize: 15, fontWeight: '700', color: c.textMuted },
    toggleTextActive: { color: c.lavenderDeep },
    gameCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.surface, borderRadius: radius.lg, padding: 16, marginBottom: 14 },
    emojiWrap: { width: 56, height: 56, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
    emoji: { fontSize: 28 },
    gameTitle: { fontSize: 19, fontWeight: '800', color: c.textDark },
    gameSub: { fontSize: 13.5, color: c.textMuted, marginTop: 2 },
    chevron: { fontSize: 30, color: c.textSoft, fontWeight: '300' },
    scoresBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: c.surfaceSoft, borderRadius: radius.lg, paddingVertical: 16, paddingHorizontal: 20, marginTop: 2 },
    scoresText: { fontSize: 17, fontWeight: '800', color: c.lavenderDeep },
    footer: { marginTop: 18, alignItems: 'center' },
    footerText: { fontSize: 13, color: c.textMuted, textAlign: 'center', lineHeight: 19 },
    footerSmall: { fontSize: 12, color: c.textSoft, marginTop: 8 },
  });
