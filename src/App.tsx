import { useCallback, useEffect, useState } from 'react';
import {
  LESSONS,
  getLessonById,
  getLessonsByScriptAndGroup,
} from './data/kana';
import { createVocabQuiz } from './data/vocabN5';
import { createGrammarQuiz } from './data/grammarN5';
import {
  ActiveDrillConfig,
  AppView,
  DrillAnswerRecord,
  GrammarItem,
  GrammarQuizConfig,
  KanaDeliveryMode,
  KanaItem,
  KanaScript,
  LessonDef,
  SessionRecord,
  SpeedTypingConfig,
  SpeedTypingScope,
  TimerLimit,
  UserProgress,
  VocabDeliveryMode,
  VocabItem,
  VocabQuizConfig,
} from './types';
import { playCompleteSound, playTapSound } from './utils/audio';
import {
  createCustomRowDrill,
  createLessonDrill,
  createRetryDrill,
  createTestOutDrill,
  createWritingTestDrill,
} from './utils/drillGenerator';
import {
  appendSessionAndRecord,
  computeDayStreakUpdate,
  getTodayKey,
  loadProgress,
  resetProgressStorage,
  saveProgress,
  updateDailyHistory,
} from './utils/storage';
import { TopBar } from './components/TopBar';
import { LessonHubView } from './components/LessonHubView';
import { DrillSession } from './components/DrillSession';
import { DrillSummary } from './components/DrillSummary';
import { ChartExplorerView } from './components/ChartExplorerView';
import { LearningPathView } from './components/LearningPathView';
import { TestOutView, TestScope, WritingTestScope } from './components/TestOutView';
import { SpeedTypingSession } from './components/SpeedTypingSession';
import { VocabHubView } from './components/VocabHubView';
import { VocabQuizSession } from './components/VocabQuizSession';
import { GrammarHubView } from './components/GrammarHubView';
import { GrammarQuizSession } from './components/GrammarQuizSession';
import { ProgressView } from './components/ProgressView';

const SPEED_SCOPE_LABELS: Record<SpeedTypingScope, string> = {
  'hiragana-basic': 'Hiragana Dasar',
  'katakana-basic': 'Katakana Dasar',
  'dakuten-yoon': 'Dakuten & Yōon',
  'hiragana-all': 'Hiragana Lengkap',
  'katakana-all': 'Katakana Lengkap',
  mixed: 'Campuran',
};

interface FinishedDrill {
  config: ActiveDrillConfig;
  records: DrillAnswerRecord[];
  elapsedMs: number;
}

export default function App() {
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [activeView, setActiveView] = useState<AppView>('learn');
  const [activeDrill, setActiveDrill] = useState<ActiveDrillConfig | null>(null);
  const [finishedDrill, setFinishedDrill] = useState<FinishedDrill | null>(null);
  const [activeSpeedTyping, setActiveSpeedTyping] = useState<SpeedTypingConfig | null>(null);
  const [activeVocabQuiz, setActiveVocabQuiz] = useState<VocabQuizConfig | null>(null);
  const [activeGrammarQuiz, setActiveGrammarQuiz] = useState<GrammarQuizConfig | null>(null);
  const [n5Tab, setN5Tab] = useState<'vocab' | 'grammar'>('vocab');

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const handleSelectScript = useCallback((script: KanaScript) => {
    setProgress((prev) => {
      const currentLesson = getLessonById(prev.activeLessonId);
      const nextLessonId =
        currentLesson.script === script
          ? currentLesson.id
          : getLessonsByScriptAndGroup(script, 'basic')[0].id;
      return {
        ...prev,
        selectedScript: script,
        activeLessonId: nextLessonId,
      };
    });
  }, []);

  const handleSelectLesson = useCallback((lesson: LessonDef) => {
    setProgress((prev) => ({
      ...prev,
      selectedScript: lesson.script,
      activeLessonId: lesson.id,
    }));
  }, []);

  const handleCycleQuestionCount = useCallback(() => {
    const cycle: (10 | 17 | 25)[] = [10, 17, 25];
    setProgress((prev) => {
      const idx = cycle.indexOf(prev.questionCountPref);
      const next = cycle[(idx + 1) % cycle.length];
      return { ...prev, questionCountPref: next };
    });
  }, []);

  const handleCycleTimerLimit = useCallback(() => {
    const cycle: TimerLimit[] = [0, 10, 5];
    setProgress((prev) => {
      const idx = cycle.indexOf(prev.timerLimit);
      const next = cycle[(idx + 1) % cycle.length];
      return { ...prev, timerLimit: next };
    });
  }, []);

  const handleSetTimerLimit = useCallback((limit: TimerLimit) => {
    setProgress((prev) => ({ ...prev, timerLimit: limit }));
  }, []);

  const handleToggleSound = useCallback(() => {
    setProgress((prev) => {
      const nextEnabled = !prev.soundEnabled;
      if (nextEnabled) playTapSound(true);
      return { ...prev, soundEnabled: nextEnabled };
    });
  }, []);

  const handleToggleKanaMode = useCallback((mode: KanaDeliveryMode) => {
    setProgress((prev) => {
      const current = prev.kanaDeliveryModes?.length
        ? prev.kanaDeliveryModes
        : (['choice', 'listening', 'typing', 'writing'] as KanaDeliveryMode[]);
      const exists = current.includes(mode);
      if (exists && current.length <= 1) return prev;
      const next = exists ? current.filter((m) => m !== mode) : [...current, mode];
      return { ...prev, kanaDeliveryModes: next };
    });
  }, []);

  const handleToggleVocabMode = useCallback((mode: VocabDeliveryMode) => {
    setProgress((prev) => {
      const current = prev.vocabDeliveryModes?.length
        ? prev.vocabDeliveryModes
        : (['choice', 'listening', 'typing'] as VocabDeliveryMode[]);
      const exists = current.includes(mode);
      if (exists && current.length <= 1) return prev;
      const next = exists ? current.filter((m) => m !== mode) : [...current, mode];
      return { ...prev, vocabDeliveryModes: next };
    });
  }, []);

  const handleStartLesson = useCallback(
    (lesson: LessonDef) => {
      playTapSound(progress.soundEnabled);
      setProgress((prev) => ({
        ...prev,
        selectedScript: lesson.script,
        activeLessonId: lesson.id,
      }));
      const drill = createLessonDrill(
        lesson,
        progress.questionCountPref,
        progress.timerLimit,
        progress.masteredRows,
        progress.kanaDeliveryModes
      );
      setFinishedDrill(null);
      setActiveDrill(drill);
    },
    [
      progress.soundEnabled,
      progress.questionCountPref,
      progress.timerLimit,
      progress.masteredRows,
      progress.kanaDeliveryModes,
    ]
  );

  const handleStartCustomDrill = useCallback(
    (script: KanaScript, rowIds: string[]) => {
      if (!rowIds.length) return;
      playTapSound(progress.soundEnabled);
      const drill = createCustomRowDrill(
        script,
        rowIds,
        progress.questionCountPref,
        progress.timerLimit,
        progress.kanaDeliveryModes
      );
      setFinishedDrill(null);
      setActiveDrill(drill);
    },
    [
      progress.soundEnabled,
      progress.questionCountPref,
      progress.timerLimit,
      progress.kanaDeliveryModes,
    ]
  );

  const handleStartTestOut = useCallback(
    (scope: TestScope) => {
      playTapSound(progress.soundEnabled);
      const drill = createTestOutDrill(
        scope,
        progress.timerLimit,
        progress.kanaDeliveryModes
      );
      setFinishedDrill(null);
      setActiveDrill(drill);
    },
    [progress.soundEnabled, progress.timerLimit, progress.kanaDeliveryModes]
  );

  const handleStartWritingTest = useCallback(
    (scope: WritingTestScope, hideGuide: boolean) => {
      playTapSound(progress.soundEnabled);
      const drill = createWritingTestDrill(scope, hideGuide);
      setFinishedDrill(null);
      setActiveDrill(drill);
    },
    [progress.soundEnabled]
  );

  const handleStartSpeedTyping = useCallback(
    (config: SpeedTypingConfig) => {
      playTapSound(progress.soundEnabled);
      setFinishedDrill(null);
      setActiveDrill(null);
      setActiveSpeedTyping(config);
    },
    [progress.soundEnabled]
  );

  const handleFinishSpeedTyping = useCallback(
    (summary: {
      kpm: number;
      correct: number;
      skipped: number;
      bonusXp: number;
      elapsedSec: number;
    }) => {
      const today = getTodayKey();
      const scope = activeSpeedTyping?.scope ?? 'hiragana-basic';
      const duration = activeSpeedTyping?.duration ?? 60;
      const total = Math.max(summary.correct + summary.skipped, 0);
      const accuracy = total > 0 ? Math.round((summary.correct / total) * 100) : 0;
      const durationLabel = duration > 0 ? `${duration} dtk` : 'Santai';
      const rec: SessionRecord = {
        id: `speed-${Date.now()}`,
        kind: 'speed-typing',
        title: `Ketik Cepat ${SPEED_SCOPE_LABELS[scope]} (${durationLabel})`,
        timestamp: Date.now(),
        score: summary.correct,
        total,
        accuracy,
        passed: summary.correct >= 3,
        xpEarned: summary.bonusXp,
        durationMs: Math.max(summary.elapsedSec, 1) * 1000,
        kpm: summary.kpm,
        scope: `${scope}:${duration}`,
      };

      setProgress((prev) => {
        const streakUpdate = computeDayStreakUpdate(prev, today);
        const { sessionHistory, testRecords } = appendSessionAndRecord(prev, rec);
        return {
          ...prev,
          xp: prev.xp + summary.bonusXp,
          dailyXp:
            prev.lastPracticeDate === today
              ? prev.dailyXp + summary.bonusXp
              : summary.bonusXp,
          ...streakUpdate,
          lastPracticeDate: today,
          bestKpm:
            summary.correct >= 3
              ? Math.max(prev.bestKpm || 0, summary.kpm)
              : prev.bestKpm || 0,
          dailyHistory: updateDailyHistory(prev.dailyHistory || {}, today, {
            xp: summary.bonusXp,
            sessions: total > 0 ? 1 : 0,
          }),
          sessionHistory: total > 0 ? sessionHistory : prev.sessionHistory || [],
          testRecords: total > 0 ? testRecords : prev.testRecords || {},
        };
      });
    },
    [activeSpeedTyping]
  );

  const handleToggleVocabMastered = useCallback((vocabId: string, mastered: boolean) => {
    setProgress((prev) => {
      const next = new Set(prev.masteredVocab || []);
      if (mastered) {
        next.add(vocabId);
      } else {
        next.delete(vocabId);
      }
      return { ...prev, masteredVocab: Array.from(next) };
    });
  }, []);

  const handleToggleVocabRomaji = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      showVocabRomaji: !(prev.showVocabRomaji ?? true),
    }));
  }, []);

  const handleToggleVocabKanji = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      showVocabKanji: !(prev.showVocabKanji ?? true),
    }));
  }, []);

  const handleStartVocabQuiz = useCallback(
    (title: string, subtitle: string, items: VocabItem[], count = 12) => {
      playTapSound(progress.soundEnabled);
      setFinishedDrill(null);
      setActiveDrill(null);
      setActiveSpeedTyping(null);
      setActiveGrammarQuiz(null);
      setActiveVocabQuiz(
        createVocabQuiz(title, subtitle, items, count, progress.vocabDeliveryModes)
      );
    },
    [progress.soundEnabled, progress.vocabDeliveryModes]
  );

  const handleToggleGrammarMastered = useCallback(
    (grammarId: string, mastered: boolean) => {
      setProgress((prev) => {
        const next = new Set(prev.masteredGrammar || []);
        if (mastered) next.add(grammarId);
        else next.delete(grammarId);
        return { ...prev, masteredGrammar: Array.from(next) };
      });
    },
    []
  );

  const handleStartGrammarQuiz = useCallback(
    (title: string, subtitle: string, items: GrammarItem[], count = 10) => {
      playTapSound(progress.soundEnabled);
      setFinishedDrill(null);
      setActiveDrill(null);
      setActiveSpeedTyping(null);
      setActiveVocabQuiz(null);
      setActiveGrammarQuiz(createGrammarQuiz(title, subtitle, items, count));
    },
    [progress.soundEnabled]
  );

  const handleGrammarQuizAnswer = useCallback(
    (item: GrammarItem, correct: boolean, xpEarned: number, newStreak: number) => {
      const today = getTodayKey();
      setProgress((prev) => {
        const existing = (prev.grammarStats || {})[item.id] || {
          correct: 0,
          wrong: 0,
        };
        const streakUpdate = computeDayStreakUpdate(prev, today);
        return {
          ...prev,
          xp: prev.xp + xpEarned,
          dailyXp:
            prev.lastPracticeDate === today ? prev.dailyXp + xpEarned : xpEarned,
          streak: newStreak,
          bestStreak: Math.max(prev.bestStreak, newStreak),
          ...streakUpdate,
          lastPracticeDate: today,
          grammarStats: {
            ...(prev.grammarStats || {}),
            [item.id]: {
              correct: existing.correct + (correct ? 1 : 0),
              wrong: existing.wrong + (correct ? 0 : 1),
            },
          },
          dailyHistory: updateDailyHistory(prev.dailyHistory || {}, today, {
            xp: xpEarned,
            answers: 1,
            correct: correct ? 1 : 0,
          }),
        };
      });
    },
    []
  );

  const handleGrammarQuizComplete = useCallback(
    (
      passedIds: string[],
      bonusXp: number,
      summary: { correctCount: number; totalCount: number; durationMs: number }
    ) => {
      const today = getTodayKey();
      const quizTitle = activeGrammarQuiz?.title || 'Kuis Bunpō N5';
      const scope = quizTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const accuracy = Math.round(
        (summary.correctCount / Math.max(summary.totalCount, 1)) * 100
      );
      const passed = accuracy >= 70;
      const rec: SessionRecord = {
        id: `grammar-${Date.now()}`,
        kind: 'grammar-quiz',
        title: quizTitle,
        timestamp: Date.now(),
        score: summary.correctCount,
        total: summary.totalCount,
        accuracy,
        passed,
        xpEarned: bonusXp,
        durationMs: summary.durationMs,
        scope,
      };

      setProgress((prev) => {
        const nextMastered = new Set(prev.masteredGrammar || []);
        passedIds.forEach((id) => nextMastered.add(id));
        const streakUpdate = computeDayStreakUpdate(prev, today);
        const { sessionHistory, testRecords } = appendSessionAndRecord(prev, rec);
        return {
          ...prev,
          xp: prev.xp + bonusXp,
          dailyXp:
            prev.lastPracticeDate === today ? prev.dailyXp + bonusXp : bonusXp,
          ...streakUpdate,
          lastPracticeDate: today,
          masteredGrammar: Array.from(nextMastered),
          dailyHistory: updateDailyHistory(prev.dailyHistory || {}, today, {
            xp: bonusXp,
            sessions: 1,
          }),
          sessionHistory,
          testRecords,
        };
      });
    },
    [activeGrammarQuiz]
  );

  const handleVocabQuizAnswer = useCallback(
    (item: VocabItem, correct: boolean, xpEarned: number, newStreak: number) => {
      const today = getTodayKey();
      setProgress((prev) => {
        const existing = (prev.vocabStats || {})[item.id] || { correct: 0, wrong: 0 };
        const streakUpdate = computeDayStreakUpdate(prev, today);
        return {
          ...prev,
          xp: prev.xp + xpEarned,
          dailyXp: prev.lastPracticeDate === today ? prev.dailyXp + xpEarned : xpEarned,
          streak: newStreak,
          bestStreak: Math.max(prev.bestStreak, newStreak),
          ...streakUpdate,
          lastPracticeDate: today,
          vocabStats: {
            ...(prev.vocabStats || {}),
            [item.id]: {
              correct: existing.correct + (correct ? 1 : 0),
              wrong: existing.wrong + (correct ? 0 : 1),
            },
          },
          dailyHistory: updateDailyHistory(prev.dailyHistory || {}, today, {
            xp: xpEarned,
            answers: 1,
            correct: correct ? 1 : 0,
          }),
        };
      });
    },
    []
  );

  const handleVocabQuizComplete = useCallback(
    (
      passedIds: string[],
      bonusXp: number,
      summary: { correctCount: number; totalCount: number; durationMs: number }
    ) => {
      const today = getTodayKey();
      const quizTitle = activeVocabQuiz?.title || 'Kuis Kosakata N5';
      const scope = quizTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const accuracy = Math.round(
        (summary.correctCount / Math.max(summary.totalCount, 1)) * 100
      );
      const passed = accuracy >= 70;
      const rec: SessionRecord = {
        id: `vocab-${Date.now()}`,
        kind: 'vocab-quiz',
        title: quizTitle,
        timestamp: Date.now(),
        score: summary.correctCount,
        total: summary.totalCount,
        accuracy,
        passed,
        xpEarned: bonusXp,
        durationMs: summary.durationMs,
        scope,
      };

      setProgress((prev) => {
        const nextMastered = new Set(prev.masteredVocab || []);
        passedIds.forEach((id) => nextMastered.add(id));
        const streakUpdate = computeDayStreakUpdate(prev, today);
        const { sessionHistory, testRecords } = appendSessionAndRecord(prev, rec);
        return {
          ...prev,
          xp: prev.xp + bonusXp,
          dailyXp: prev.lastPracticeDate === today ? prev.dailyXp + bonusXp : bonusXp,
          ...streakUpdate,
          lastPracticeDate: today,
          masteredVocab: Array.from(nextMastered),
          dailyHistory: updateDailyHistory(prev.dailyHistory || {}, today, {
            xp: bonusXp,
            sessions: 1,
          }),
          sessionHistory,
          testRecords,
        };
      });
    },
    [activeVocabQuiz]
  );

  const handleRecordAnswer = useCallback(
    (item: KanaItem, correct: boolean, xpEarned: number, newStreak: number) => {
      const today = getTodayKey();
      const statKey = `${item.script}:${item.char}`;
      setProgress((prev) => {
        const existing = prev.charStats[statKey] || { correct: 0, wrong: 0 };
        const streakUpdate = computeDayStreakUpdate(prev, today);
        return {
          ...prev,
          xp: prev.xp + xpEarned,
          dailyXp: prev.lastPracticeDate === today ? prev.dailyXp + xpEarned : xpEarned,
          streak: newStreak,
          bestStreak: Math.max(prev.bestStreak, newStreak),
          ...streakUpdate,
          lastPracticeDate: today,
          charStats: {
            ...prev.charStats,
            [statKey]: {
              correct: existing.correct + (correct ? 1 : 0),
              wrong: existing.wrong + (correct ? 0 : 1),
            },
          },
          dailyHistory: updateDailyHistory(prev.dailyHistory || {}, today, {
            xp: xpEarned,
            answers: 1,
            correct: correct ? 1 : 0,
          }),
        };
      });
    },
    []
  );

  const handleCompleteDrill = useCallback(
    (records: DrillAnswerRecord[], elapsedMs: number) => {
      if (!activeDrill) return;

      const today = getTodayKey();
      const firstPass = records.filter((r) => !r.question.isRetry);
      const correctCount = firstPass.filter((r) => r.correct).length;
      const totalCount = Math.max(firstPass.length, 1);
      const accuracy = firstPass.length > 0 ? correctCount / firstPass.length : 0;
      const accuracyPct = Math.round(accuracy * 100);
      const isTestOut = activeDrill.kind === 'testout';
      const isWritingTest = activeDrill.kind === 'writing-test';
      const passed = isTestOut || isWritingTest
        ? accuracy >= (activeDrill.passThreshold ?? 0.7)
        : accuracy >= 0.7;

      playCompleteSound(passed, progress.soundEnabled);

      const writingScores = firstPass
        .map((r) => r.writingScore)
        .filter((s): s is number => typeof s === 'number');
      const avgWritingScore =
        writingScores.length > 0
          ? Math.round(
              writingScores.reduce((acc, s) => acc + s, 0) / writingScores.length
            )
          : undefined;

      const answerXp = records.reduce((acc, r) => acc + r.xpEarned, 0);
      const shouldAwardBonus =
        passed && activeDrill.rowKeys && activeDrill.rowKeys.length > 0;
      const bonusXp = shouldAwardBonus
        ? isTestOut
          ? 50
          : isWritingTest
          ? 35
          : 20
        : 0;

      const rec: SessionRecord = {
        id: `drill-${Date.now()}`,
        kind: activeDrill.kind,
        title: activeDrill.title,
        subtitle: activeDrill.subtitle,
        timestamp: Date.now(),
        score: correctCount,
        total: totalCount,
        accuracy: accuracyPct,
        passed,
        xpEarned: answerXp + bonusXp,
        durationMs: elapsedMs,
        avgWritingScore,
        scope: activeDrill.scope,
      };

      setProgress((prev) => {
        const nextMastered = { ...prev.masteredRows };
        const nextCompleted = new Set(prev.completedLessons);

        if (shouldAwardBonus && activeDrill.rowKeys) {
          if (!isWritingTest) {
            activeDrill.rowKeys.forEach((k) => {
              nextMastered[k] = true;
            });
          }
          if (activeDrill.lessonId) {
            nextCompleted.add(activeDrill.lessonId);
          }
        }

        const streakUpdate = computeDayStreakUpdate(prev, today);
        const { sessionHistory, testRecords } = appendSessionAndRecord(prev, rec);

        return {
          ...prev,
          xp: prev.xp + bonusXp,
          dailyXp:
            prev.lastPracticeDate === today ? prev.dailyXp + bonusXp : bonusXp,
          ...streakUpdate,
          lastPracticeDate: today,
          masteredRows: nextMastered,
          completedLessons: Array.from(nextCompleted),
          dailyHistory: updateDailyHistory(prev.dailyHistory || {}, today, {
            xp: bonusXp,
            sessions: 1,
          }),
          sessionHistory,
          testRecords,
        };
      });

      setFinishedDrill({ config: activeDrill, records, elapsedMs });
      setActiveDrill(null);
    },
    [activeDrill, progress.soundEnabled]
  );

  const handleImportProgress = useCallback((imported: UserProgress) => {
    setProgress(imported);
    saveProgress(imported);
    setFinishedDrill(null);
    setActiveDrill(null);
    setActiveSpeedTyping(null);
    setActiveVocabQuiz(null);
    setActiveGrammarQuiz(null);
  }, []);

  const handleApplyKatakanaPreset = useCallback((includeDakutenYoon: boolean) => {
    const basicLessons = getLessonsByScriptAndGroup('hiragana', 'basic');
    const extraLessons = includeDakutenYoon
      ? [
          ...getLessonsByScriptAndGroup('hiragana', 'dakuten'),
          ...getLessonsByScriptAndGroup('hiragana', 'yoon'),
        ]
      : [];
    const targetLessons = [...basicLessons, ...extraLessons];
    const firstKatakanaLesson = getLessonsByScriptAndGroup('katakana', 'basic')[0];

    setProgress((prev) => {
      const nextMasteredRows = { ...prev.masteredRows };
      const nextCompletedLessons = new Set(prev.completedLessons);

      targetLessons.forEach((lesson) => {
        nextMasteredRows[`hiragana:${lesson.rowId}`] = true;
        nextCompletedLessons.add(lesson.id);
      });

      const next: UserProgress = {
        ...prev,
        masteredRows: nextMasteredRows,
        completedLessons: Array.from(nextCompletedLessons),
        selectedScript: 'katakana',
        activeLessonId: firstKatakanaLesson?.id || 'katakana:basic:a',
      };
      saveProgress(next);
      return next;
    });
  }, []);

  const handleResetProgress = useCallback(() => {
    const fresh = resetProgressStorage();
    setProgress(fresh);
    setFinishedDrill(null);
    setActiveDrill(null);
    setActiveSpeedTyping(null);
    setActiveVocabQuiz(null);
    setActiveGrammarQuiz(null);
    setN5Tab('vocab');
    setActiveView('learn');
  }, []);

  const handleRetryMissed = useCallback(
    (missedItems: KanaItem[]) => {
      playTapSound(progress.soundEnabled);
      const drill = createRetryDrill(
        missedItems,
        progress.timerLimit,
        progress.kanaDeliveryModes
      );
      setFinishedDrill(null);
      setActiveDrill(drill);
    },
    [progress.soundEnabled, progress.timerLimit, progress.kanaDeliveryModes]
  );

  const getNextLesson = (config: ActiveDrillConfig): LessonDef | undefined => {
    if (config.kind !== 'lesson' || !config.lessonId) return undefined;
    const idx = LESSONS.findIndex((l) => l.id === config.lessonId);
    if (idx === -1 || idx + 1 >= LESSONS.length) return undefined;
    return LESSONS[idx + 1];
  };

  // Distraction-free N5 grammar (Bunpo) quiz
  if (activeGrammarQuiz) {
    return (
      <GrammarQuizSession
        config={activeGrammarQuiz}
        initialXp={progress.xp}
        initialStreak={progress.streak}
        soundEnabled={progress.soundEnabled}
        showKanji={progress.showVocabKanji ?? true}
        showRomaji={progress.showVocabRomaji ?? true}
        onToggleSound={handleToggleSound}
        onAnswer={handleGrammarQuizAnswer}
        onComplete={handleGrammarQuizComplete}
        onExit={() => {
          playTapSound(progress.soundEnabled);
          setActiveGrammarQuiz(null);
        }}
      />
    );
  }

  // Distraction-free N5 vocabulary quiz
  if (activeVocabQuiz) {
    return (
      <VocabQuizSession
        config={activeVocabQuiz}
        initialXp={progress.xp}
        initialStreak={progress.streak}
        soundEnabled={progress.soundEnabled}
        showKanji={progress.showVocabKanji ?? true}
        showRomaji={progress.showVocabRomaji ?? true}
        onToggleSound={handleToggleSound}
        onAnswer={handleVocabQuizAnswer}
        onComplete={handleVocabQuizComplete}
        onExit={() => {
          playTapSound(progress.soundEnabled);
          setActiveVocabQuiz(null);
        }}
      />
    );
  }

  // Conveyor-belt speed typing test
  if (activeSpeedTyping) {
    return (
      <SpeedTypingSession
        config={activeSpeedTyping}
        soundEnabled={progress.soundEnabled}
        bestKpm={progress.bestKpm || 0}
        onToggleSound={handleToggleSound}
        onRecordResult={handleRecordAnswer}
        onFinishSession={handleFinishSpeedTyping}
        onExit={() => {
          playTapSound(progress.soundEnabled);
          setActiveSpeedTyping(null);
        }}
      />
    );
  }

  // Distraction-free drill screen (Screenshots 2 & 3)
  if (activeDrill) {
    return (
      <DrillSession
        config={activeDrill}
        initialXp={progress.xp}
        initialStreak={progress.streak}
        soundEnabled={progress.soundEnabled}
        onToggleSound={handleToggleSound}
        onRecordAnswer={handleRecordAnswer}
        onComplete={handleCompleteDrill}
        onExit={() => {
          playTapSound(progress.soundEnabled);
          setActiveDrill(null);
        }}
      />
    );
  }

  // Post-drill summary screen
  if (finishedDrill) {
    const nextLesson = getNextLesson(finishedDrill.config);
    return (
      <DrillSummary
        config={finishedDrill.config}
        records={finishedDrill.records}
        elapsedMs={finishedDrill.elapsedMs}
        soundEnabled={progress.soundEnabled}
        onRetryMissed={handleRetryMissed}
        onNextLesson={nextLesson ? () => handleStartLesson(nextLesson) : undefined}
        nextLessonLabel={
          nextLesson
            ? `Lanjut: ${nextLesson.script === 'hiragana' ? 'Hiragana' : 'Katakana'} · ${nextLesson.title}`
            : undefined
        }
        onReplay={() => {
          if (finishedDrill.config.kind === 'lesson' && finishedDrill.config.lessonId) {
            handleStartLesson(getLessonById(finishedDrill.config.lessonId));
          } else if (
            finishedDrill.config.kind === 'custom' &&
            finishedDrill.config.rowKeys
          ) {
            const script =
              finishedDrill.config.script === 'katakana' ? 'katakana' : 'hiragana';
            const rowIds = finishedDrill.config.rowKeys.map((k) => k.split(':')[1]);
            handleStartCustomDrill(script, rowIds);
          } else {
            setFinishedDrill(null);
            setActiveView('testout');
          }
        }}
        onBackHome={() => {
          setFinishedDrill(null);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#1D231F]">
      <TopBar
        activeView={activeView}
        onNavigate={(view) => {
          playTapSound(progress.soundEnabled);
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {activeView === 'learn' && (
        <LessonHubView
          progress={progress}
          onSelectScript={handleSelectScript}
          onSelectLesson={handleSelectLesson}
          onCycleQuestionCount={handleCycleQuestionCount}
          onCycleTimerLimit={handleCycleTimerLimit}
          onToggleSound={handleToggleSound}
          onToggleKanaMode={handleToggleKanaMode}
          onStartLesson={handleStartLesson}
          onOpenTestOut={() => setActiveView('testout')}
          onOpenFullChart={() => setActiveView('chart')}
        />
      )}

      {activeView === 'vocab' && n5Tab === 'vocab' && (
        <VocabHubView
          progress={progress}
          onToggleMastered={handleToggleVocabMastered}
          onToggleRomaji={handleToggleVocabRomaji}
          onToggleKanji={handleToggleVocabKanji}
          onToggleVocabMode={handleToggleVocabMode}
          onStartQuiz={handleStartVocabQuiz}
          onSwitchTab={setN5Tab}
        />
      )}

      {activeView === 'vocab' && n5Tab === 'grammar' && (
        <GrammarHubView
          progress={progress}
          onToggleMastered={handleToggleGrammarMastered}
          onToggleRomaji={handleToggleVocabRomaji}
          onToggleKanji={handleToggleVocabKanji}
          onStartQuiz={handleStartGrammarQuiz}
          onSwitchTab={setN5Tab}
        />
      )}

      {activeView === 'chart' && (
        <ChartExplorerView
          progress={progress}
          onSelectScript={handleSelectScript}
          onToggleKanaMode={handleToggleKanaMode}
          onStartCustomDrill={handleStartCustomDrill}
        />
      )}

      {activeView === 'path' && (
        <LearningPathView
          progress={progress}
          onStartLesson={handleStartLesson}
          onOpenTestOut={() => setActiveView('testout')}
          onOpenVocab={() => {
            playTapSound(progress.soundEnabled);
            setN5Tab('vocab');
            setActiveView('vocab');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenGrammar={() => {
            playTapSound(progress.soundEnabled);
            setN5Tab('grammar');
            setActiveView('vocab');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {activeView === 'progress' && (
        <ProgressView
          progress={progress}
          onNavigate={(view) => {
            playTapSound(progress.soundEnabled);
            setActiveView(view);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenN5Tab={(tab) => {
            playTapSound(progress.soundEnabled);
            setN5Tab(tab);
            setActiveView('vocab');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onStartTest={handleStartTestOut}
          onStartSpeedTyping={handleStartSpeedTyping}
          onStartWritingTest={handleStartWritingTest}
          onRetryWeakKana={handleRetryMissed}
          onImportProgress={handleImportProgress}
          onApplyKatakanaPreset={handleApplyKatakanaPreset}
          onResetProgress={handleResetProgress}
        />
      )}

      {activeView === 'testout' && (
        <TestOutView
          timerLimit={progress.timerLimit}
          soundEnabled={progress.soundEnabled}
          bestKpm={progress.bestKpm || 0}
          testRecords={progress.testRecords || {}}
          kanaDeliveryModes={progress.kanaDeliveryModes}
          onToggleKanaMode={handleToggleKanaMode}
          onSelectTimer={handleSetTimerLimit}
          onStartTest={handleStartTestOut}
          onStartSpeedTyping={handleStartSpeedTyping}
          onStartWritingTest={handleStartWritingTest}
        />
      )}
    </div>
  );
}
