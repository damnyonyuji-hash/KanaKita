import { useCallback, useEffect, useState } from 'react';
import {
  LESSONS,
  getLessonById,
  getLessonsByScriptAndGroup,
} from './data/kana';
import { createVocabQuiz } from './data/vocabN5';
import {
  ActiveDrillConfig,
  AppView,
  DrillAnswerRecord,
  KanaDeliveryMode,
  KanaItem,
  KanaScript,
  LessonDef,
  SpeedTypingConfig,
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
import { getTodayKey, loadProgress, saveProgress } from './utils/storage';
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
    (summary: { kpm: number; correct: number; skipped: number; bonusXp: number }) => {
      const today = getTodayKey();
      setProgress((prev) => ({
        ...prev,
        xp: prev.xp + summary.bonusXp,
        dailyXp:
          prev.lastPracticeDate === today
            ? prev.dailyXp + summary.bonusXp
            : summary.bonusXp,
        lastPracticeDate: today,
        bestKpm:
          summary.correct >= 3 ? Math.max(prev.bestKpm || 0, summary.kpm) : prev.bestKpm || 0,
      }));
    },
    []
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
      setActiveVocabQuiz(
        createVocabQuiz(title, subtitle, items, count, progress.vocabDeliveryModes)
      );
    },
    [progress.soundEnabled, progress.vocabDeliveryModes]
  );

  const handleVocabQuizAnswer = useCallback(
    (_item: VocabItem, _correct: boolean, xpEarned: number, newStreak: number) => {
      const today = getTodayKey();
      setProgress((prev) => ({
        ...prev,
        xp: prev.xp + xpEarned,
        dailyXp: prev.lastPracticeDate === today ? prev.dailyXp + xpEarned : xpEarned,
        streak: newStreak,
        bestStreak: Math.max(prev.bestStreak, newStreak),
        lastPracticeDate: today,
      }));
    },
    []
  );

  const handleVocabQuizComplete = useCallback((passedIds: string[], bonusXp: number) => {
    const today = getTodayKey();
    setProgress((prev) => {
      const nextMastered = new Set(prev.masteredVocab || []);
      passedIds.forEach((id) => nextMastered.add(id));
      return {
        ...prev,
        xp: prev.xp + bonusXp,
        dailyXp: prev.lastPracticeDate === today ? prev.dailyXp + bonusXp : bonusXp,
        lastPracticeDate: today,
        masteredVocab: Array.from(nextMastered),
      };
    });
  }, []);

  const handleRecordAnswer = useCallback(
    (item: KanaItem, correct: boolean, xpEarned: number, newStreak: number) => {
      const today = getTodayKey();
      const statKey = `${item.script}:${item.char}`;
      setProgress((prev) => {
        const existing = prev.charStats[statKey] || { correct: 0, wrong: 0 };
        return {
          ...prev,
          xp: prev.xp + xpEarned,
          dailyXp: prev.lastPracticeDate === today ? prev.dailyXp + xpEarned : xpEarned,
          streak: newStreak,
          bestStreak: Math.max(prev.bestStreak, newStreak),
          lastPracticeDate: today,
          charStats: {
            ...prev.charStats,
            [statKey]: {
              correct: existing.correct + (correct ? 1 : 0),
              wrong: existing.wrong + (correct ? 0 : 1),
            },
          },
        };
      });
    },
    []
  );

  const handleCompleteDrill = useCallback(
    (records: DrillAnswerRecord[], elapsedMs: number) => {
      if (!activeDrill) return;

      const firstPass = records.filter((r) => !r.question.isRetry);
      const correctCount = firstPass.filter((r) => r.correct).length;
      const accuracy = firstPass.length > 0 ? correctCount / firstPass.length : 0;
      const isTestOut = activeDrill.kind === 'testout';
      const isWritingTest = activeDrill.kind === 'writing-test';
      const passed = isTestOut || isWritingTest
        ? accuracy >= (activeDrill.passThreshold ?? 0.7)
        : accuracy >= 0.7;

      playCompleteSound(passed, progress.soundEnabled);

      if (passed && activeDrill.rowKeys && activeDrill.rowKeys.length > 0) {
        setProgress((prev) => {
          const nextMastered = { ...prev.masteredRows };
          // Only mark all rows mastered on full test-out or lesson/custom drills
          if (!isWritingTest) {
            activeDrill.rowKeys?.forEach((k) => {
              nextMastered[k] = true;
            });
          }
          const nextCompleted = new Set(prev.completedLessons);
          if (activeDrill.lessonId) {
            nextCompleted.add(activeDrill.lessonId);
          }
          const bonusXp = isTestOut ? 50 : isWritingTest ? 35 : 20;
          return {
            ...prev,
            xp: prev.xp + bonusXp,
            dailyXp: prev.dailyXp + bonusXp,
            masteredRows: nextMastered,
            completedLessons: Array.from(nextCompleted),
          };
        });
      }

      setFinishedDrill({ config: activeDrill, records, elapsedMs });
      setActiveDrill(null);
    },
    [activeDrill, progress.soundEnabled]
  );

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

      {activeView === 'vocab' && (
        <VocabHubView
          progress={progress}
          onToggleMastered={handleToggleVocabMastered}
          onToggleRomaji={handleToggleVocabRomaji}
          onToggleKanji={handleToggleVocabKanji}
          onToggleVocabMode={handleToggleVocabMode}
          onStartQuiz={handleStartVocabQuiz}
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
            setActiveView('vocab');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {activeView === 'testout' && (
        <TestOutView
          timerLimit={progress.timerLimit}
          soundEnabled={progress.soundEnabled}
          bestKpm={progress.bestKpm || 0}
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
