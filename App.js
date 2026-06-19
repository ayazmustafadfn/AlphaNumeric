import React, { useState, useCallback } from 'react';
import { SafeAreaView, View, StyleSheet, StatusBar as RNStatusBar, Platform, Share } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider, useTheme } from './src/theme';
import { LanguageProvider, useLang } from './src/i18n';
import HomeScreen from './src/screens/HomeScreen';
import NumbersScreen from './src/screens/NumbersScreen';
import LettersScreen from './src/screens/LettersScreen';
import ConundrumScreen from './src/screens/ConundrumScreen';
import ResultScreen from './src/screens/ResultScreen';
import ScoresScreen from './src/screens/ScoresScreen';
import ChallengeScreen from './src/screens/ChallengeScreen';
import { saveResult } from './src/storage';
import { buildQuestions, encodeChallenge, randomSeed } from './src/game/challenge';
import { CONUNDRUM_SCORE, generateConundrum } from './src/game/conundrum';

const NUM_MAX = 10;
const LET_MAX = 9;
const DUEL_SEQ = ['letters', 'numbers'];

function maxForGame(game, total) {
  if (game === 'numbers') return NUM_MAX * (total - 1) + CONUNDRUM_SCORE;
  if (game === 'letters') return LET_MAX * (total - 1) + CONUNDRUM_SCORE;
  if (game === 'duel') return LET_MAX + NUM_MAX + CONUNDRUM_SCORE;
  if (game === 'conundrum') return CONUNDRUM_SCORE;
  return 0;
}

function AppInner() {
  const { t, lang, setLang } = useLang();
  const { colors: c, mode: themeMode } = useTheme();
  const [mode, setMode] = useState('yarisma');
  const [length, setLength] = useState(5);
  const [route, setRoute] = useState('home');
  const [session, setSession] = useState(null);
  const [result, setResult] = useState(null);

  const goHome = useCallback(() => { setSession(null); setRoute('home'); }, []);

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

  const startChallenge = useCallback((p, role, challengerScore) => {
    const questions = buildQuestions(p);
    setSession({ kind: 'challenge', role, game: p.game, total: questions.length, index: 0, scores: [], metas: [], mode: p.mode, lang: p.lang, seed: p.seed, questions, challengerScore, params: p });
    setRoute('play');
  }, []);

  const onSelect = useCallback((game) => {
    if (game === 'scores') setRoute('scores');
    else if (game === 'challenge') setRoute('challenge');
    else if (game === 'duel') startDuel();
    else startSingle(game);
  }, [startDuel, startSingle]);

  const onCreateChallenge = useCallback((game) => {
    const total = game === 'duel' ? 2 : length;
    startChallenge({ game, mode, lang, total, seed: randomSeed() }, 'creator');
  }, [length, mode, lang, startChallenge]);

  const onPlayCode = useCallback((decoded) => {
    if (decoded.lang !== lang) setLang(decoded.lang);
    startChallenge({ game: decoded.game, mode: decoded.mode, lang: decoded.lang, total: decoded.total, seed: decoded.seed }, 'challengee', decoded.score);
  }, [lang, setLang, startChallenge]);

  const finalize = useCallback(async (scores, sess) => {
    const totalScore = scores.reduce((a, b) => a + b, 0);
    const game = sess.game;
    const max = maxForGame(game, sess.total);

    let rows;
    if (sess.kind === 'challenge' && sess.role === 'challengee') {
      rows = [
        { label: `🆚 ${t('chOpponent')}`, value: `${sess.challengerScore}` },
        { label: `🙋 ${t('chYou')}`, value: `${totalScore}` },
      ];
    } else if (game === 'duel') {
      rows = [
        { label: `🔤 ${t('gLettersTitle')}`, value: `${scores[0]} ${t('points')}` },
        { label: `🔢 ${t('gNumbersTitle')}`, value: `${scores[1]} ${t('points')}` },
        { label: `🧩 ${t('gConundrumTitle')}`, value: `${scores[2]} ${t('points')}` },
      ];
    } else {
      const name = game === 'numbers' ? t('gNumbersTitle')
        : game === 'conundrum' ? t('gConundrumTitle')
        : t('gLettersTitle');
      rows = [{ label: name, value: `${sess.total} ${t('qShort')}` }];
    }

    // metas ve scores'tan başarım metriklerini türet
    const metas = sess.metas || [];
    const qs = sess.questions || [];
    let longestWordLen = 0, longestWord = '', exactTarget = false, conundrumSolved = false;
    qs.forEach((q, i) => {
      const sc = scores[i] || 0;
      if (q.type === 'letters') {
        if (sc > longestWordLen) { longestWordLen = sc; longestWord = metas[i]?.word || longestWord; }
      } else if (q.type === 'numbers') {
        if (metas[i]?.exactTarget) exactTarget = true;
      } else if (q.type === 'conundrum') {
        if (metas[i]?.conundrumSolved) conundrumSolved = true;
      }
    });
    const duelWon = sess.kind === 'challenge' && sess.role === 'challengee' && totalScore > sess.challengerScore;

    const saved = await saveResult({
      game, mode: sess.mode, lang: sess.lang, total: sess.total, score: totalScore, max,
      longestWordLen, longestWord, exactTarget, conundrumSolved, duelWon,
    });

    let title = sess.kind === 'duel' ? t('duelOver') : t('roundOver');
    let emoji = sess.kind === 'duel' ? '🏆' : '🎉';
    let verdict = null;
    let shareCode = null;
    let onShare = null;
    let won = false;

    if (sess.kind === 'challenge') {
      if (sess.role === 'creator') {
        title = t('challenge');
        emoji = '📨';
        shareCode = encodeChallenge({ ...sess.params, score: totalScore });
        onShare = () => Share.share({ message: t('chShareMsg', { code: shareCode }) }).catch(() => {});
      } else {
        title = t('challenge');
        if (totalScore > sess.challengerScore) { verdict = t('chWon'); emoji = '🎉'; won = true; }
        else if (totalScore < sess.challengerScore) { verdict = t('chLost'); emoji = '😅'; }
        else { verdict = t('chTie'); emoji = '🤝'; }
      }
    }

    const replay =
      sess.kind === 'duel' ? () => startDuel()
        : sess.kind === 'challenge' ? () => startChallenge(sess.params, sess.role, sess.challengerScore)
        : () => startSingle(game);

    setResult({ title, emoji, rows, total: totalScore, max, best: saved.best, isRecord: saved.isRecord, verdict, celebrate: saved.isRecord || won, shareCode, onShare, replay, newAchievements: saved.newAchievements });
    setRoute('result');
  }, [t, startDuel, startSingle, startChallenge]);

  const handleComplete = useCallback((score, meta) => {
    if (!session) return;
    const scores = [...session.scores, score];
    const metas = [...(session.metas || []), meta || {}];
    if (session.index + 1 >= session.total) finalize(scores, { ...session, metas });
    else setSession({ ...session, index: session.index + 1, scores, metas });
  }, [session, finalize]);

  let content = null;
  if (route === 'home') {
    content = <HomeScreen mode={mode} setMode={setMode} length={length} setLength={setLength} onSelect={onSelect} />;
  } else if (route === 'scores') {
    content = <ScoresScreen onBack={goHome} />;
  } else if (route === 'challenge') {
    content = <ChallengeScreen onCreate={onCreateChallenge} onPlayCode={onPlayCode} onBack={goHome} />;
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
  } else if (route === 'result' && result) {
    content = <ResultScreen {...result} onPlayAgain={result.replay} onHome={goHome} onScores={() => setRoute('scores')} />;
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]}>
      <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
      <View style={styles.inner}>{content}</View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AppInner />
      </LanguageProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight : 0 },
  inner: { flex: 1 },
});
