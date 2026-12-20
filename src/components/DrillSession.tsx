import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  Flame,
  Lightbulb,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { PRAISE_CORRECT, PRAISE_WRONG } from '../data/kana';
import {
  ActiveDrillConfig,
  DrillAnswerRecord,
  DrillQuestion,
  KanaItem,
} from '../types';
import {
  playCorrectSound,
  playTapSound,
  playWrongSound,
  speakJapanese,
} from '../utils/audio';
import { KanaTracingPad, TraceResult } from './KanaTracingPad';
import { evaluateTypingInput } from '../utils/romaji';

interface DrillSessionProps {
  config: ActiveDrillConfig;
  initialXp: number;
  initialStreak: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onRecordAnswer: (
    item: KanaItem,
    correct: boolean,
    xpEarned: number,
    newStreak: number
  ) => void;
  onComplete: (records: DrillAnswerRecord[], elapsedMs: number) => void;
  onExit: () => void;
}

const BURST_PARTICLES = [
  { tx: '-38px', ty: '-36px', color: '#0B733E' },
  { tx: '36px', ty: '-38px', color: '#F59E0B' },
  { tx: '-54px', ty: '-8px', color: '#34D399' },
  { tx: '54px', ty: '-12px', color: '#FBBF24' },
  { tx: '-18px', ty: '-48px', color: '#10B981' },
  { tx: '18px', ty: '-52px', color: '#0B733E' },
];

export function DrillSession({
  config,
  initialXp,
  initialStreak,
  soundEnabled,
  onToggleSound,
  onRecordAnswer,
  onComplete,
  onExit,
}: DrillSessionProps) {
  const introItems = config.introItems ?? [];
  const [introDone, setIntroDone] = useState(introItems.length === 0);
  const [introIndex, setIntroIndex] = useState(0);
  const inIntro = !introDone && introItems.length > 0;
  const currentIntroItem = inIntro ? introItems[introIndex] : undefined;

  const [queue, setQueue] = useState<DrillQuestion[]>(() => config.questions);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [records, setRecords] = useState<DrillAnswerRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [revealClue, setRevealClue] = useState(false);
  const [eliminatedIds, setEliminatedIds] = useState<string[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [displayXp, setDisplayXp] = useState(initialXp);
  const [streak, setStreak] = useState(initialStreak);
  const [lastXpEarned, setLastXpEarned] = useState(0);
  const [praise, setPraise] = useState<{ jp: string; id: string }>(PRAISE_CORRECT[0]);
  const [burstKey, setBurstKey] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number>(config.timerLimit);
  const [writingScore, setWritingScore] = useState<number | null>(null);
  const [typedInput, setTypedInput] = useState('');
  const [typingFlash, setTypingFlash] = useState<'none' | 'correct' | 'wrong' | 'skip'>('none');
  const [typingShake, setTypingShake] = useState(false);

  const sessionStartRef = useRef<number>(Date.now());
  const questionStartRef = useRef<number>(Date.now());
  const retryQueuedRef = useRef<Set<string>>(new Set());
  const typingInputRef = useRef<HTMLInputElement | null>(null);
  const typingLockedRef = useRef(false);
  const typingAdvanceTimerRef = useRef<number | null>(null);
  const typingShakeTimerRef = useRef<number | null>(null);

  const currentQuestion = queue[currentIndex];
  const answered = selectedId !== null;
  const totalBase = config.questions.length;

  const playCharAudio = useCallback(
    (char: string, rate = 0.88) => {
      if (!soundEnabled) return;
      setIsSpeaking(true);
      speakJapanese(char, {
        rate,
        enabled: soundEnabled,
        onEnd: () => setIsSpeaking(false),
      });
      // Safety reset in case browser speech doesn't fire onEnd
      window.setTimeout(() => setIsSpeaking(false), 900);
    },
    [soundEnabled]
  );

  const playQuestionAudio = useCallback(
    (q: DrillQuestion | undefined, rate = 0.88) => {
      if (!q) return;
      playCharAudio(q.target.char, rate);
    },
    [playCharAudio]
  );

  const finishIntro = useCallback(() => {
    playTapSound(soundEnabled);
    sessionStartRef.current = Date.now();
    questionStartRef.current = Date.now();
    setIntroDone(true);
  }, [soundEnabled]);

  const handleIntroNext = useCallback(() => {
    playTapSound(soundEnabled);
    if (introIndex + 1 >= introItems.length) {
      finishIntro();
    } else {
      setIntroIndex((prev) => prev + 1);
    }
  }, [introIndex, introItems.length, finishIntro, soundEnabled]);

  // Auto-play audio during intro cards
  useEffect(() => {
    if (!inIntro || !currentIntroItem) return;
    const timer = window.setTimeout(() => {
      playCharAudio(currentIntroItem.char, 0.84);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [inIntro, currentIntroItem, playCharAudio]);

  // Cleanup pending typing timers on unmount
  useEffect(() => {
    return () => {
      if (typingAdvanceTimerRef.current !== null) {
        window.clearTimeout(typingAdvanceTimerRef.current);
      }
      if (typingShakeTimerRef.current !== null) {
        window.clearTimeout(typingShakeTimerRef.current);
      }
    };
  }, []);

  // Auto-play audio when a new question loads
  useEffect(() => {
    if (inIntro || !currentQuestion) return;
    questionStartRef.current = Date.now();
    typingLockedRef.current = false;
    setShowHint(false);
    setRevealClue(false);
    setEliminatedIds([]);
    setWritingScore(null);
    setTypedInput('');
    setTypingFlash('none');
    setTypingShake(false);
    setTimeLeft(config.timerLimit);

    if (currentQuestion.mode === 'typing') {
      const focusTimer = window.setTimeout(() => {
        typingInputRef.current?.focus({ preventScroll: true });
      }, 60);
      return () => window.clearTimeout(focusTimer);
    }

    if (
      currentQuestion.mode === 'listening' ||
      currentQuestion.mode === 'reading' ||
      currentQuestion.mode === 'writing'
    ) {
      const timer = window.setTimeout(() => {
        playQuestionAudio(currentQuestion);
      }, 140);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [inIntro, currentIndex, currentQuestion, config.timerLimit, playQuestionAudio]);

  // Handle answer submission (single source of truth for click, key, timeout)
  const submitAnswer = useCallback(
    (optionId: string, timedOut = false) => {
      if (answered || !currentQuestion) return;

      const correct = !timedOut && optionId === currentQuestion.target.id;
      const elapsed = Date.now() - questionStartRef.current;

      const nextStreak = correct ? streak + 1 : 0;
      const xpEarned = correct ? (nextStreak >= 3 ? 15 : 10) : 0;

      setSelectedId(optionId);
      setIsCorrect(correct);
      setStreak(nextStreak);
      setLastXpEarned(xpEarned);

      if (correct) {
        setDisplayXp((prev) => prev + xpEarned);
        setBurstKey((prev) => prev + 1);
        setPraise(PRAISE_CORRECT[Math.floor(Math.random() * PRAISE_CORRECT.length)]);
        playCorrectSound(nextStreak, soundEnabled);
      } else {
        setPraise(PRAISE_WRONG[Math.floor(Math.random() * PRAISE_WRONG.length)]);
        playWrongSound(soundEnabled);
        // Play the correct pronunciation gently after a wrong answer so it sticks
        window.setTimeout(() => {
          speakJapanese(currentQuestion.target.char, {
            rate: 0.82,
            enabled: soundEnabled,
          });
        }, 260);

        // Re-queue missed question once in non-testout drills for genuine mastery
        if (
          config.kind !== 'testout' &&
          !currentQuestion.isRetry &&
          !retryQueuedRef.current.has(currentQuestion.target.id)
        ) {
          retryQueuedRef.current.add(currentQuestion.target.id);
          setQueue((prev) => [
            ...prev,
            {
              ...currentQuestion,
              id: `${currentQuestion.id}-retry`,
              isRetry: true,
            },
          ]);
        }
      }

      const record: DrillAnswerRecord = {
        question: currentQuestion,
        selectedId: optionId,
        correct,
        xpEarned,
        timeMs: elapsed,
      };
      setRecords((prev) => [...prev, record]);
      onRecordAnswer(currentQuestion.target, correct, xpEarned, nextStreak);
    },
    [answered, currentQuestion, streak, soundEnabled, config.kind, onRecordAnswer]
  );

  const submitWritingResult = useCallback(
    (result: TraceResult) => {
      if (answered || !currentQuestion) return;
      const correct = result.passed;
      const elapsed = Date.now() - questionStartRef.current;

      const nextStreak = correct ? streak + 1 : 0;
      const xpEarned = correct ? (nextStreak >= 3 ? 15 : 10) : 0;

      setWritingScore(result.score);
      setSelectedId(correct ? currentQuestion.target.id : '__WRITING_MISS__');
      setIsCorrect(correct);
      setStreak(nextStreak);
      setLastXpEarned(xpEarned);

      if (correct) {
        setDisplayXp((prev) => prev + xpEarned);
        setBurstKey((prev) => prev + 1);
        setPraise(PRAISE_CORRECT[Math.floor(Math.random() * PRAISE_CORRECT.length)]);
        playCorrectSound(nextStreak, soundEnabled);
      } else {
        setPraise(PRAISE_WRONG[Math.floor(Math.random() * PRAISE_WRONG.length)]);
        playWrongSound(soundEnabled);
        window.setTimeout(() => {
          speakJapanese(currentQuestion.target.char, {
            rate: 0.82,
            enabled: soundEnabled,
          });
        }, 260);
      }

      const record: DrillAnswerRecord = {
        question: currentQuestion,
        selectedId: correct ? currentQuestion.target.id : '__WRITING_MISS__',
        correct,
        xpEarned,
        timeMs: elapsed,
        writingScore: result.score,
      };
      setRecords((prev) => [...prev, record]);
      onRecordAnswer(currentQuestion.target, correct, xpEarned, nextStreak);
    },
    [answered, currentQuestion, streak, soundEnabled, onRecordAnswer]
  );

  // Per-question countdown timer (paused during intro, writing mode, and typing auto-advance)
  useEffect(() => {
    if (
      inIntro ||
      !config.timerLimit ||
      answered ||
      typingLockedRef.current ||
      !currentQuestion ||
      currentQuestion.mode === 'writing'
    ) {
      return;
    }
    const interval = window.setInterval(() => {
      if (typingLockedRef.current) return;
      setTimeLeft((prev) => {
        if (prev <= 0.1) {
          window.clearInterval(interval);
          submitAnswer('__TIMEOUT__', true);
          return 0;
        }
        return Math.max(0, Number((prev - 0.1).toFixed(1)));
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [inIntro, config.timerLimit, answered, currentQuestion, submitAnswer]);

  const handleNext = useCallback(() => {
    playTapSound(soundEnabled);
    if (currentIndex + 1 >= queue.length) {
      onComplete(records, Date.now() - sessionStartRef.current);
      return;
    }
    setSelectedId(null);
    setIsCorrect(null);
    setCurrentIndex((prev) => prev + 1);
  }, [currentIndex, queue.length, onComplete, records, soundEnabled]);

  const advanceFromTyping = useCallback(
    (nextRecords: DrillAnswerRecord[], queuedRetry: boolean) => {
      const nextLen = queue.length + (queuedRetry ? 1 : 0);
      if (currentIndex + 1 >= nextLen) {
        onComplete(nextRecords, Date.now() - sessionStartRef.current);
        return;
      }
      typingLockedRef.current = false;
      setTypingFlash('none');
      setTypingShake(false);
      setTypedInput('');
      setSelectedId(null);
      setIsCorrect(null);
      setCurrentIndex((prev) => prev + 1);
    },
    [currentIndex, queue.length, onComplete]
  );

  const handleTypingSkip = useCallback(() => {
    if (typingLockedRef.current || answered || !currentQuestion) return;
    typingLockedRef.current = true;
    const elapsed = Date.now() - questionStartRef.current;

    setStreak(0);
    setLastXpEarned(0);
    setTypingFlash('skip');
    setTypingShake(true);
    playWrongSound(soundEnabled);
    speakJapanese(currentQuestion.target.char, {
      rate: 0.85,
      enabled: soundEnabled,
    });

    if (typingShakeTimerRef.current !== null) {
      window.clearTimeout(typingShakeTimerRef.current);
    }
    typingShakeTimerRef.current = window.setTimeout(() => {
      setTypingShake(false);
    }, 240);

    let queuedRetry = false;
    if (
      config.kind !== 'testout' &&
      !currentQuestion.isRetry &&
      !retryQueuedRef.current.has(currentQuestion.target.id)
    ) {
      retryQueuedRef.current.add(currentQuestion.target.id);
      queuedRetry = true;
      setQueue((prev) => [
        ...prev,
        {
          ...currentQuestion,
          id: `${currentQuestion.id}-retry`,
          isRetry: true,
        },
      ]);
    }

    const record: DrillAnswerRecord = {
      question: currentQuestion,
      selectedId: '__TYPING_SKIP__',
      correct: false,
      xpEarned: 0,
      timeMs: elapsed,
    };
    const nextRecords = [...records, record];
    setRecords(nextRecords);
    onRecordAnswer(currentQuestion.target, false, 0, 0);

    if (typingAdvanceTimerRef.current !== null) {
      window.clearTimeout(typingAdvanceTimerRef.current);
    }
    typingAdvanceTimerRef.current = window.setTimeout(() => {
      advanceFromTyping(nextRecords, queuedRetry);
    }, 700);
  }, [
    answered,
    currentQuestion,
    soundEnabled,
    config.kind,
    records,
    onRecordAnswer,
    advanceFromTyping,
  ]);

  const handleTypingInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (typingLockedRef.current || answered || !currentQuestion) return;
      const raw = e.target.value;

      // Space skips just like Speed Typing
      if (raw.includes(' ')) {
        handleTypingSkip();
        return;
      }

      const cleaned = raw.toLowerCase().replace(/[^a-z]/g, '');
      if (!cleaned) {
        setTypedInput('');
        return;
      }

      const status = evaluateTypingInput(cleaned, currentQuestion.target);

      if (status === 'exact') {
        typingLockedRef.current = true;
        setTypedInput(cleaned);
        const elapsed = Date.now() - questionStartRef.current;
        const nextStreak = streak + 1;
        const xpEarned = nextStreak >= 3 ? 15 : 10;

        setDisplayXp((prev) => prev + xpEarned);
        setStreak(nextStreak);
        setLastXpEarned(xpEarned);
        setBurstKey((prev) => prev + 1);
        setTypingFlash('correct');
        playCorrectSound(nextStreak, soundEnabled);
        speakJapanese(currentQuestion.target.char, {
          rate: 1.0,
          enabled: soundEnabled,
        });

        const record: DrillAnswerRecord = {
          question: currentQuestion,
          selectedId: currentQuestion.target.id,
          correct: true,
          xpEarned,
          timeMs: elapsed,
        };
        const nextRecords = [...records, record];
        setRecords(nextRecords);
        onRecordAnswer(currentQuestion.target, true, xpEarned, nextStreak);

        if (typingAdvanceTimerRef.current !== null) {
          window.clearTimeout(typingAdvanceTimerRef.current);
        }
        typingAdvanceTimerRef.current = window.setTimeout(() => {
          advanceFromTyping(nextRecords, false);
        }, 260);
      } else if (status === 'prefix') {
        setTypedInput(cleaned);
      } else {
        // Instant shake + keep valid prefix just like Speed Typing
        playWrongSound(soundEnabled);
        setTypingShake(true);
        setTypingFlash('wrong');
        const fallback = cleaned.slice(0, -1);
        setTypedInput(
          evaluateTypingInput(fallback, currentQuestion.target) === 'prefix'
            ? fallback
            : ''
        );
        if (typingShakeTimerRef.current !== null) {
          window.clearTimeout(typingShakeTimerRef.current);
        }
        typingShakeTimerRef.current = window.setTimeout(() => {
          setTypingShake(false);
          setTypingFlash((prev) => (prev === 'wrong' ? 'none' : prev));
        }, 220);
      }
    },
    [
      answered,
      currentQuestion,
      handleTypingSkip,
      streak,
      soundEnabled,
      records,
      onRecordAnswer,
      advanceFromTyping,
    ]
  );

  const handleEliminateTwo = useCallback(() => {
    if (!currentQuestion || eliminatedIds.length > 0 || answered) return;
    playTapSound(soundEnabled);
    const wrong = currentQuestion.options.filter(
      (opt) => opt.id !== currentQuestion.target.id
    );
    const toRemove = wrong.slice(0, 2).map((opt) => opt.id);
    setEliminatedIds(toRemove);
  }, [currentQuestion, eliminatedIds.length, answered, soundEnabled]);

  // Lightning-fast keyboard shortcuts: 1-4 answer, R/Space audio, H hint, Enter next
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onExit();
        return;
      }
      if (inIntro && currentIntroItem) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleIntroNext();
        } else if (e.key.toLowerCase() === 'r') {
          e.preventDefault();
          playCharAudio(currentIntroItem.char, 0.84);
        } else if (e.key === 'ArrowLeft' && introIndex > 0) {
          e.preventDefault();
          setIntroIndex((prev) => Math.max(0, prev - 1));
        }
        return;
      }
      if (!answered) {
        if (currentQuestion?.mode === 'typing') {
          return;
        }
        const digit = Number(e.key);
        const opt = currentQuestion?.options[digit - 1];
        if (digit >= 1 && digit <= 4 && opt && !eliminatedIds.includes(opt.id)) {
          e.preventDefault();
          submitAnswer(opt.id);
          return;
        }
        if (e.key.toLowerCase() === 'r' || e.key === ' ') {
          e.preventDefault();
          playQuestionAudio(currentQuestion);
        } else if (e.key.toLowerCase() === 'h') {
          e.preventDefault();
          playTapSound(soundEnabled);
          setShowHint((prev) => !prev);
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    inIntro,
    currentIntroItem,
    introIndex,
    handleIntroNext,
    playCharAudio,
    answered,
    currentQuestion,
    eliminatedIds,
    submitAnswer,
    handleNext,
    playQuestionAudio,
    soundEnabled,
    onExit,
  ]);

  // Guided introduction phase before quiz questions
  if (inIntro && currentIntroItem) {
    const isLastIntro = introIndex + 1 >= introItems.length;
    const scriptName = currentIntroItem.script === 'hiragana' ? 'Hiragana' : 'Katakana';

    return (
      <div className="flex min-h-dvh flex-col bg-[#FAF8F3]">
        <header className="sticky top-0 z-30 border-b border-[#EAE5DA] bg-[#FAF8F3]/95 backdrop-blur-md">
          <div className="mx-auto max-w-2xl px-3 pb-2 pt-2.5 sm:px-6 sm:pb-2.5 sm:pt-3">
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={onExit}
                aria-label="Keluar dari materi"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E5DFD2] bg-white text-[#5D665F] transition-colors hover:border-[#CFC7B7] hover:text-[#1D231F] sm:h-10 sm:w-10"
              >
                <X className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>

              <div className="flex min-w-0 flex-1 items-center gap-1">
                {introItems.map((item, idx) => (
                  <span
                    key={item.id}
                    className={`h-2.5 min-w-0 flex-1 rounded-full transition-colors ${
                      idx < introIndex
                        ? 'bg-[#0B733E]'
                        : idx === introIndex
                        ? 'border-2 border-[#0B733E] bg-white'
                        : 'bg-[#E8E3D9]'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={onToggleSound}
                aria-label={soundEnabled ? 'Bisukan suara' : 'Aktifkan suara'}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#5D665F] hover:bg-[#EFECE3]"
              >
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4 text-[#C9372C]" />
                )}
              </button>

              <button
                type="button"
                onClick={finishIntro}
                className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold text-[#5D665F] transition-colors hover:bg-[#EFECE3] hover:text-[#1D231F]"
              >
                Lewati
              </button>
            </div>

            <div className="mt-1.5 flex items-center justify-between text-[10px] font-semibold tracking-[0.12em] text-[#0B733E] sm:mt-2 sm:text-[11px]">
              <span>PENGENALAN · {config.title.toUpperCase()}</span>
              <span className="shrink-0 whitespace-nowrap tracking-normal tabular-nums text-[#8C928B]">
                {introIndex + 1} / {introItems.length}
              </span>
            </div>
          </div>
        </header>

        <main className="pb-safe-badge mx-auto flex w-full max-w-2xl flex-1 flex-col justify-between px-3.5 pt-4 sm:px-6 sm:pt-7">
          <div
            key={currentIntroItem.id}
            className="animate-card-enter flex flex-1 flex-col items-center justify-center rounded-[24px] border border-[#EAE5DA] bg-white px-5 py-7 text-center sm:flex-none sm:rounded-[28px] sm:px-8 sm:py-10"
          >
            <span className="rounded-full bg-[#E8F5ED] px-3.5 py-1.5 text-[11px] font-semibold text-[#0B6335] sm:text-xs">
              Kenali huruf {scriptName} ini
            </span>

            <p className="font-jp mt-5 text-7xl font-medium leading-none text-[#1D231F] sm:mt-6 sm:text-8xl">
              {currentIntroItem.char}
            </p>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-xs font-medium text-[#7A827C]">Dibaca</span>
              <span className="text-3xl font-extrabold tracking-tight text-[#0B733E] sm:text-4xl">
                {currentIntroItem.romaji}
              </span>
            </div>

            <button
              type="button"
              onClick={() => playCharAudio(currentIntroItem.char, 0.84)}
              className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#E8F5ED] px-4 py-2 text-xs font-semibold text-[#0B6335] transition-all hover:bg-[#D7EEE0] active:scale-95 sm:px-5 sm:py-2.5 sm:text-sm"
            >
              <RotateCcw className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${isSpeaking ? 'animate-spin' : ''}`} />
              Putar audio
            </button>

            <div className="mt-6 w-full max-w-md space-y-2.5 text-left">
              <div className="rounded-2xl border border-[#EFECE3] bg-[#FAF8F3] px-4 py-3">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#A66200]">
                  <Lightbulb className="h-3.5 w-3.5" />
                  Cara mengingat
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#3B423D] sm:text-sm">
                  {currentIntroItem.tip}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  speakJapanese(currentIntroItem.exampleWord, {
                    enabled: soundEnabled,
                    rate: 0.85,
                  })
                }
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#EAE5DA] bg-white px-4 py-3 text-left transition-colors hover:border-[#0B733E]"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#7A827C]">Contoh kata</p>
                  <p className="font-jp mt-0.5 text-base font-bold text-[#1D231F]">
                    {currentIntroItem.exampleWord}
                    <span className="ml-2 font-sans text-xs font-semibold text-[#0B733E]">
                      {currentIntroItem.exampleReading}
                    </span>
                  </p>
                  <p className="text-xs text-[#5D665F]">
                    Artinya: {currentIntroItem.exampleMeaning}
                  </p>
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8F5ED] text-[#0B6335]">
                  <Volume2 className="h-4 w-4" />
                </span>
              </button>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-2.5 sm:mt-6">
            {introIndex > 0 && (
              <button
                type="button"
                onClick={() => {
                  playTapSound(soundEnabled);
                  setIntroIndex((prev) => Math.max(0, prev - 1));
                }}
                aria-label="Huruf sebelumnya"
                className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl border-2 border-[#E2DDD2] bg-white text-[#5D665F] hover:border-[#C5BEB0] hover:text-[#1D231F]"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            <button
              type="button"
              onClick={handleIntroNext}
              className="btn-primary-tactile flex-1 rounded-2xl bg-[#0B733E] py-3.5 text-base font-bold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B733E] focus-visible:ring-offset-2 sm:py-4"
            >
              {isLastIntro ? 'Mulai latihan' : 'Mengerti, lanjut'}
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (!currentQuestion) return null;

  const isListening = currentQuestion.mode === 'listening';
  const isReverse = currentQuestion.mode === 'reverse';
  const isTyping = currentQuestion.mode === 'typing';
  const isWriting = currentQuestion.mode === 'writing';
  const modeLabel = isWriting
    ? 'MENULIS'
    : isTyping
    ? 'MENGETIK'
    : isListening
    ? 'MENDENGAR'
    : isReverse
    ? 'TEBAK HURUF'
    : 'MEMBACA';

  const promptChipText = isWriting
    ? currentQuestion.hideGuide
      ? 'Tulis huruf dari ingatan'
      : 'Ikuti garis hurufnya'
    : isTyping
    ? 'Ketik bacaan romaji huruf ini'
    : isListening
    ? 'Dengar dan pilih hurufnya'
    : isReverse
    ? 'Pilih huruf untuk bacaan ini'
    : 'Dengar dan pilih bacaannya';

  const showKanaAsAnswer = isListening || isReverse;

  // Progress bar capsule segments (cap visual density nicely for long drills)
  const progressSlots = queue.length;

  return (
    <div className="flex min-h-dvh flex-col bg-[#FAF8F3]">
      {/* Screenshot 2 & 3 style distraction-free drill header */}
      <header className="sticky top-0 z-30 border-b border-[#EAE5DA] bg-[#FAF8F3]/95 backdrop-blur-md">
        <div className="mx-auto max-w-2xl px-3 pb-2 pt-2.5 sm:px-6 sm:pb-2.5 sm:pt-3">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onExit}
              aria-label="Keluar dari latihan"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E5DFD2] bg-white text-[#5D665F] transition-colors hover:border-[#CFC7B7] hover:text-[#1D231F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B733E] sm:h-10 sm:w-10"
            >
              <X className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            {/* Segmented capsule progress bar — fluidly fits 320px phones without clipping */}
            <div
              className="flex min-w-0 flex-1 items-center gap-[2.5px] sm:gap-1"
              role="progressbar"
              aria-valuenow={records.length}
              aria-valuemax={progressSlots}
              aria-label="Progres latihan"
            >
              {queue.map((q, idx) => {
                const rec = records[idx];
                const isCurrent = idx === currentIndex && !rec;
                const dense = queue.length > 14;
                const slotBase =
                  'flex h-3.5 min-w-0 flex-1 max-w-[20px] items-center justify-center rounded-full transition-all duration-200 sm:h-5';
                if (rec) {
                  return (
                    <span
                      key={q.id}
                      className={`${slotBase} ${
                        rec.correct ? 'bg-[#0B733E] text-white' : 'bg-[#D1382D] text-white'
                      }`}
                    >
                      {rec.correct ? (
                        <Check
                          className={`${dense ? 'hidden sm:block' : 'block'} h-2.5 w-2.5 sm:h-3 sm:w-3`}
                          strokeWidth={3.2}
                        />
                      ) : (
                        <X
                          className={`${dense ? 'hidden sm:block' : 'block'} h-2 w-2 sm:h-2.5 sm:w-2.5`}
                          strokeWidth={3.2}
                        />
                      )}
                    </span>
                  );
                }
                if (isCurrent) {
                  return (
                    <span
                      key={q.id}
                      className={`${slotBase} border-[1.5px] border-[#0B733E] bg-white sm:border-2`}
                    />
                  );
                }
                return (
                  <span
                    key={q.id}
                    className={`${slotBase} ${
                      q.isRetry ? 'bg-[#F5E0D6]' : 'bg-[#E8E3D9]'
                    }`}
                  />
                );
              })}
            </div>

            {/* Live streak & XP */}
            <div className="flex shrink-0 items-center gap-1.5 tabular-nums sm:gap-2">
              {streak >= 2 && (
                <span className="animate-pop inline-flex items-center gap-0.5 rounded-full bg-[#FFEAE6] px-1.5 py-0.5 text-[11px] font-bold text-[#C9372C] sm:gap-1 sm:px-2.5 sm:py-1 sm:text-xs">
                  <Flame className="h-3 w-3 fill-current sm:h-3.5 sm:w-3.5" />
                  {streak}
                </span>
              )}
              <span className="whitespace-nowrap text-xs font-extrabold text-[#A66200] sm:text-sm">
                {displayXp} <span className="text-[10px] font-bold sm:text-[11px]">XP</span>
              </span>
              <button
                type="button"
                onClick={onToggleSound}
                aria-label={soundEnabled ? 'Bisukan suara' : 'Aktifkan suara'}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5D665F] hover:bg-[#EFECE3]"
              >
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4 text-[#C9372C]" />
                )}
              </button>
            </div>
          </div>

          <div className="mt-1.5 flex items-center justify-between text-[10px] font-semibold tracking-[0.12em] text-[#7A827C] sm:mt-2 sm:text-[11px]">
            <span className="truncate">
              {modeLabel}
              {currentQuestion.isRetry && (
                <span className="ml-1.5 tracking-normal text-[#C9372C] sm:ml-2">
                  · Ulangi
                </span>
              )}
              {currentQuestion.isReview && !currentQuestion.isRetry && (
                <span className="ml-1.5 tracking-normal text-[#0B733E] sm:ml-2">
                  · Tinjauan
                </span>
              )}
            </span>
            <span className="shrink-0 whitespace-nowrap tracking-normal tabular-nums text-[#8C928B]">
              {Math.min(currentIndex + 1, queue.length)} / {queue.length}
              {queue.length > totalBase && ' (+ulang)'}
            </span>
          </div>

          {/* Optional timer bar (hidden on writing mode) */}
          {config.timerLimit > 0 && !answered && !isWriting && (
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E8E3D9]">
              <div
                className={`h-full rounded-full transition-all duration-100 ${
                  timeLeft <= 2.5 ? 'bg-[#D1382D]' : 'bg-[#0B733E]'
                }`}
                style={{ width: `${(timeLeft / config.timerLimit) * 100}%` }}
              />
            </div>
          )}
        </div>
      </header>

      {/* Centered drill stage (compact & top-aligned in typing mode so mobile keyboard never pushes input off-screen) */}
      <main
        className={`mx-auto flex w-full max-w-2xl flex-1 flex-col px-3.5 sm:px-6 ${
          isTyping
            ? 'justify-start pb-4 pt-2.5 sm:pb-safe-badge sm:pt-6'
            : 'pb-safe-badge justify-between pt-3.5 sm:pt-7'
        }`}
      >
        {/* Prompt Card (Screenshot 2 & 3 white rounded-3xl stage) */}
        <div
          key={currentQuestion.id}
          className={`animate-card-enter relative flex flex-col items-center justify-center rounded-[24px] border-2 bg-white transition-colors duration-150 sm:flex-none sm:rounded-[28px] ${
            isTyping
              ? `min-h-0 flex-none px-4 py-4 sm:min-h-[260px] sm:px-6 sm:py-8 ${
                  typingShake ? 'animate-shake' : ''
                } ${
                  typingFlash === 'correct'
                    ? 'border-[#0B733E] bg-[#F2FBF5]'
                    : typingFlash === 'wrong' || typingFlash === 'skip'
                    ? 'border-[#D1382D] bg-[#FDECE9]'
                    : 'border-[#EAE5DA]'
                }`
              : 'min-h-[210px] flex-1 border-[#EAE5DA] px-4 py-7 sm:min-h-[320px] sm:px-6 sm:py-10'
          }`}
        >
          {/* Clear Hint button in top-right (replaces subtle flag icon) */}
          {!answered && (
            <button
              type="button"
              onMouseDown={(e) => {
                if (isTyping) e.preventDefault();
              }}
              onClick={() => {
                playTapSound(soundEnabled);
                setShowHint((prev) => !prev);
              }}
              aria-label="Lihat petunjuk"
              className={`absolute right-3 top-3 inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold transition-colors sm:right-4 sm:top-4 sm:h-9 sm:px-3 sm:text-xs ${
                showHint
                  ? 'bg-[#FEF3DC] text-[#A66200] ring-1 ring-[#F5C96B]'
                  : 'bg-[#FAF8F3] text-[#7A827C] hover:bg-[#FEF3DC] hover:text-[#A66200]'
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5" />
              <span>Hint</span>
            </button>
          )}

          {/* Soft mint instruction chip */}
          <span className="max-w-[78%] rounded-full bg-[#E8F5ED] px-3 py-1 text-center text-[11px] font-semibold text-[#0B6335] sm:px-4 sm:py-1.5 sm:text-xs">
            {promptChipText}
          </span>

          {/* Central Stimulus */}
          {isWriting ? (
            <div className={`mt-4 flex w-full flex-col items-center ${answered ? 'pb-4' : ''}`}>
              {currentQuestion.hideGuide && !answered && (
                <p className="mb-3 text-lg font-extrabold text-[#1D231F]">
                  {currentQuestion.target.romaji}
                </p>
              )}
              <KanaTracingPad
                char={currentQuestion.target.char}
                romaji={currentQuestion.target.romaji}
                initialShowGuide={!currentQuestion.hideGuide}
                allowToggleGuide={config.kind !== 'writing-test' || !currentQuestion.hideGuide}
                soundEnabled={soundEnabled}
                disabled={answered}
                resultStatus={
                  answered ? (isCorrect ? 'correct' : 'wrong') : 'none'
                }
                resultScore={writingScore}
                submitLabel="Selesai"
                onSubmit={submitWritingResult}
              />
            </div>
          ) : isListening ? (
            <div className="my-5 flex h-16 items-center justify-center gap-1.5 sm:my-7 sm:h-20">
              {[0, 1, 2, 3, 4].map((bar) => (
                <span
                  key={bar}
                  className={`w-2 rounded-full bg-[#0B733E] transition-all ${
                    isSpeaking ? 'h-12' : 'h-4 opacity-30'
                  }`}
                  style={
                    isSpeaking
                      ? {
                          animation: `soundPulse 550ms ease-in-out ${bar * 90}ms infinite`,
                        }
                      : undefined
                  }
                />
              ))}
            </div>
          ) : isReverse ? (
            <div className="my-5 text-center sm:my-6">
              <span className="text-5xl font-extrabold tracking-tight text-[#1D231F] sm:text-7xl">
                {currentQuestion.target.romaji}
              </span>
            </div>
          ) : (
            <div className={`text-center ${isTyping ? 'my-2 sm:my-4' : 'my-4 sm:my-5'}`}>
              <span
                className={`font-jp font-medium leading-none text-[#1D231F] ${
                  isTyping ? 'text-5xl sm:text-7xl' : 'text-6xl sm:text-8xl'
                }`}
              >
                {currentQuestion.target.char}
              </span>
            </div>
          )}

          {/* Replay audio button (hidden in writing mode since canvas has audio button) */}
          {!isWriting && (
            <button
              type="button"
              onMouseDown={(e) => {
                if (isTyping) e.preventDefault();
              }}
              onClick={() => playQuestionAudio(currentQuestion)}
              className={`inline-flex items-center gap-2 rounded-full bg-[#E8F5ED] font-semibold text-[#0B6335] transition-all hover:bg-[#D7EEE0] active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B733E] ${
                isTyping
                  ? 'min-h-[34px] px-3.5 py-1.5 text-xs sm:min-h-[40px] sm:px-5 sm:py-2 sm:text-sm'
                  : 'min-h-[40px] px-4 py-2 text-xs sm:px-5 sm:py-2.5 sm:text-sm'
              }`}
            >
              <RotateCcw className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${isSpeaking ? 'animate-spin' : ''}`} />
              Putar audio
            </button>
          )}

          {/* Helpful mode-aware hint panel */}
          {showHint && !answered && (
            <div className="animate-card-enter mt-4 w-full max-w-md rounded-2xl border border-[#F5DFA8] bg-[#FFFBEB] px-3.5 py-2.5 text-left text-[11px] leading-relaxed text-[#5D5337] sm:mt-5 sm:px-4 sm:py-3 sm:text-xs">
              <p className="font-semibold text-[#8A5200]">
                Petunjuk: <span className="font-normal text-[#4F4835]">{currentQuestion.target.tip}</span>
              </p>
              {isReverse ? (
                <p className="mt-1">
                  Contoh kata: <span className="font-semibold">{currentQuestion.target.exampleReading}</span> ({currentQuestion.target.exampleMeaning})
                </p>
              ) : (
                <p className="mt-1">
                  Awalan bunyi: <span className="font-bold text-[#8A5200]">&ldquo;{currentQuestion.target.romaji[0]}…&rdquo;</span>
                  {' · '}Contoh arti: {currentQuestion.target.exampleMeaning}
                </p>
              )}
              {revealClue && (
                <p className="mt-1.5 rounded-lg bg-white/80 px-2.5 py-1 font-semibold text-[#0B733E]">
                  {isReverse ? (
                    <>Bentuk huruf: <span className="font-jp text-base">{currentQuestion.target.char}</span></>
                  ) : (
                    <>Bacaan lengkap: {currentQuestion.target.romaji}</>
                  )}
                </p>
              )}
              {!isWriting && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {!isTyping && eliminatedIds.length === 0 && (
                    <button
                      type="button"
                      onClick={handleEliminateTwo}
                      className="rounded-lg border border-[#E5C878] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#8A5200] hover:bg-[#FEF3DC]"
                    >
                      Persempit 2 pilihan
                    </button>
                  )}
                  {!revealClue && (
                    <button
                      type="button"
                      onClick={() => {
                        playTapSound(soundEnabled);
                        setRevealClue(true);
                      }}
                      className="rounded-lg border border-[#E5C878] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#8A5200] hover:bg-[#FEF3DC]"
                    >
                      {isReverse ? 'Lihat huruf' : 'Lihat bacaan'}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Tactile Answer Area: Writing Canvas, Typing Input, or 2x2 Choice Grid */}
        {isWriting ? (
          <div className={answered ? 'h-72 sm:h-64' : 'h-4'} aria-hidden="true" />
        ) : isTyping ? (
          <div className="mt-2.5 flex flex-col gap-2 sm:mt-4 sm:gap-2.5">
            <div className={typingShake ? 'animate-shake' : ''}>
              <input
                ref={typingInputRef}
                type="text"
                value={typedInput}
                readOnly={typingFlash === 'correct' || typingFlash === 'skip'}
                onChange={handleTypingInputChange}
                placeholder="Ketik romaji · spasi untuk lewati"
                inputMode="text"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                className={`w-full rounded-2xl border-2 px-4 py-3 text-center text-2xl font-bold tracking-widest transition-colors duration-150 focus:outline-none sm:py-4 sm:text-3xl ${
                  typingFlash === 'correct'
                    ? 'border-[#0B733E] bg-[#E8F5ED] text-[#08582F]'
                    : typingFlash === 'wrong' || typingFlash === 'skip'
                    ? 'border-[#D1382D] bg-[#FDECE9] text-[#A5281F]'
                    : 'border-[#E2DDD2] bg-white text-[#1D231F] placeholder:text-sm placeholder:font-medium placeholder:tracking-normal placeholder:text-[#9BA29C] focus:border-[#0B733E]'
                }`}
              />
            </div>

            <div className="flex min-h-[32px] items-center justify-between gap-2 px-1">
              <div className="min-w-0 text-xs font-semibold">
                {typingFlash === 'correct' ? (
                  <span className="animate-pop inline-flex items-center gap-1 text-[#0B733E]">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                    Benar! +{lastXpEarned} XP
                  </span>
                ) : typingFlash === 'skip' ? (
                  <span className="text-[#C9372C]">
                    Jawaban: <span className="font-bold">{currentQuestion.target.romaji}</span>
                  </span>
                ) : typingFlash === 'wrong' ? (
                  <span className="text-[#C9372C]">Coba lagi</span>
                ) : (
                  <span className="font-medium text-[#8C928B]">
                    Otomatis lanjut saat benar
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={typingLockedRef.current}
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleTypingSkip}
                className="shrink-0 whitespace-nowrap rounded-full border border-[#E2DDD2] bg-white px-3 py-1 text-xs font-semibold text-[#5D665F] transition-colors hover:border-[#CFC7B7] hover:text-[#1D231F] disabled:opacity-40"
              >
                Lewati
              </button>
            </div>
          </div>
        ) : (
        <div
          className={`mt-4 grid grid-cols-2 gap-2.5 sm:mt-6 sm:gap-4 ${
            answered ? 'pb-72 sm:pb-64' : ''
          }`}
        >
          {currentQuestion.options.map((option, idx) => {
            const isSelected = selectedId === option.id;
            const isTarget = option.id === currentQuestion.target.id;
            const isEliminated = !answered && eliminatedIds.includes(option.id);

            let stateClass =
              'btn-tactile border-2 border-[#E2DDD2] bg-white text-[#1D231F] hover:border-[#C5BEB0] hover:bg-[#FCFBF7]';
            if (isEliminated) {
              stateClass =
                'border-2 border-dashed border-[#E5DFD2] bg-[#F5F2EB] text-[#B3B8B2] opacity-40 line-through';
            } else if (answered) {
              if (isTarget) {
                stateClass =
                  'btn-correct-tactile border-2 border-[#08582F] bg-[#0B733E] text-white';
              } else if (isSelected && !isCorrect) {
                stateClass =
                  'btn-wrong-tactile animate-shake border-2 border-[#A5281F] bg-[#D1382D] text-white';
              } else {
                stateClass =
                  'border-2 border-[#EAE5DA] bg-[#F5F2EB] text-[#9BA29C] opacity-70';
              }
            }

            return (
              <button
                key={option.id}
                type="button"
                disabled={answered || isEliminated}
                onClick={() => submitAnswer(option.id)}
                className={`relative flex min-h-[68px] items-center justify-center rounded-2xl px-3 py-3 font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B733E] sm:min-h-[88px] sm:px-4 sm:py-4 ${stateClass}`}
              >
                {/* Keyboard number hint on desktop */}
                {!answered && (
                  <span className="absolute left-3 top-2.5 hidden text-[11px] font-semibold text-[#A4ABA5] sm:inline">
                    {idx + 1}
                  </span>
                )}

                {/* Burst confetti particles on correct option */}
                {answered && isTarget && isCorrect && (
                  <span
                    key={burstKey}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  >
                    {BURST_PARTICLES.map((p, pIdx) => (
                      <span
                        key={pIdx}
                        className="animate-particle absolute h-2.5 w-2.5 rounded-full"
                        style={
                          {
                            backgroundColor: p.color,
                            '--tx': p.tx,
                            '--ty': p.ty,
                          } as React.CSSProperties
                        }
                      />
                    ))}
                  </span>
                )}

                <span className="flex items-center gap-2 sm:gap-2.5">
                  {answered && isTarget && (
                    <Check className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" strokeWidth={3} />
                  )}
                  {answered && isSelected && !isCorrect && (
                    <X className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" strokeWidth={3} />
                  )}
                  <span
                    className={
                      showKanaAsAnswer
                        ? 'font-jp text-[26px] font-medium leading-none sm:text-4xl'
                        : 'text-xl font-bold tracking-tight sm:text-3xl'
                    }
                  >
                    {showKanaAsAnswer ? option.char : option.romaji}
                  </span>
                </span>

                {/* Gold +XP pill inside correct button (desktop only; mobile shows cleanly in bottom sheet) */}
                {answered && isTarget && isCorrect && lastXpEarned > 0 && (
                  <span className="animate-pop absolute right-3 top-1/2 hidden -translate-y-1/2 items-center gap-1 rounded-full bg-[#F59E0B] px-2.5 py-1 text-xs font-extrabold text-[#1D231F] sm:inline-flex">
                    <Zap className="h-3 w-3 fill-current" />+{lastXpEarned} XP
                  </span>
                )}
              </button>
            );
          })}
        </div>
        )}
      </main>

      {/* Satisfying Slide-Up Bottom Feedback Sheet (suppressed in typing mode for fast Speed-Typing flow) */}
      {answered && !isTyping && (
        <div className="fixed inset-x-0 bottom-0 z-40">
          <div
            className={`animate-sheet-up pb-safe-lg mx-auto max-w-2xl rounded-t-[26px] border-t-4 bg-white px-4 pt-4 shadow-[0_-10px_40px_rgba(29,35,31,0.12)] sm:rounded-t-[28px] sm:px-7 sm:pt-5 ${
              isCorrect ? 'border-[#0B733E]' : 'border-[#D1382D]'
            }`}
          >
            {/* Header row: status circle + Japanese praise + XP badge */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white ${
                    isCorrect ? 'bg-[#0B733E]' : 'bg-[#D1382D]'
                  }`}
                >
                  {isCorrect ? (
                    <Check className="h-5 w-5" strokeWidth={3} />
                  ) : (
                    <X className="h-5 w-5" strokeWidth={3} />
                  )}
                </span>
                <div>
                  <p
                    className={`font-jp text-lg font-bold leading-tight ${
                      isCorrect ? 'text-[#0B733E]' : 'text-[#C9372C]'
                    }`}
                  >
                    {selectedId === '__TIMEOUT__' ? '時間切れ！' : praise.jp}
                  </p>
                  <p className="text-xs font-medium text-[#5D665F]">
                    {selectedId === '__TIMEOUT__'
                      ? 'Waktu habis.'
                      : selectedId === '__WRITING_MISS__' && writingScore !== null
                      ? `Kemiripan ${writingScore}% — coba ikuti bentuk hurufnya.`
                      : writingScore !== null
                      ? `${praise.id} · Kemiripan ${writingScore}%`
                      : praise.id}
                  </p>
                </div>
              </div>

              {isCorrect && lastXpEarned > 0 && (
                <span className="animate-pop inline-flex items-center gap-1 rounded-full bg-[#FEF3DC] px-3 py-1 text-xs font-extrabold text-[#A66200]">
                  +{lastXpEarned} XP
                </span>
              )}
            </div>

            {/* Target kana + romaji row */}
            <div className="mt-4 flex items-center justify-between border-b border-[#EFECE3] pb-3">
              <div className="flex items-baseline gap-3">
                <span className="font-jp text-3xl font-medium text-[#1D231F]">
                  {currentQuestion.target.char}
                </span>
                <span className="text-base font-semibold text-[#5D665F]">
                  {currentQuestion.target.romaji}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  speakJapanese(currentQuestion.target.char, {
                    enabled: soundEnabled,
                  })
                }
                aria-label="Dengar pelafalan"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E8F5ED] text-[#0B6335] transition-colors hover:bg-[#D4ECDE]"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>

            {/* Example word row (matching Screenshot 3) */}
            <div className="mt-3 flex items-start justify-between gap-4 text-sm">
              <div className="flex items-baseline gap-5">
                <span className="w-14 shrink-0 text-xs font-medium text-[#7A827C]">
                  Contoh
                </span>
                <div>
                  <button
                    type="button"
                    onClick={() =>
                      speakJapanese(currentQuestion.target.exampleWord, {
                        enabled: soundEnabled,
                      })
                    }
                    className="font-jp inline-flex items-center gap-1.5 font-semibold text-[#1D231F] hover:text-[#0B733E]"
                  >
                    {currentQuestion.target.exampleWord}
                    <Volume2 className="h-3.5 w-3.5 text-[#0B733E]" />
                  </button>
                  <p className="text-xs text-[#5D665F]">
                    {currentQuestion.target.exampleReading} ·{' '}
                    {currentQuestion.target.exampleMeaning}
                  </p>
                </div>
              </div>
            </div>

            {/* Extra mnemonic tip on wrong answer so mistake becomes instant learning */}
            {!isCorrect && (
              <p className="mt-2.5 rounded-xl bg-[#FDECE9]/70 px-3 py-2 text-xs text-[#7D241C]">
                Tips: {currentQuestion.target.tip}
              </p>
            )}

            <button
              type="button"
              onClick={handleNext}
              className={`mt-5 w-full rounded-2xl py-3.5 text-base font-bold text-white transition-transform active:translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                isCorrect
                  ? 'btn-primary-tactile bg-[#0B733E] focus-visible:ring-[#0B733E]'
                  : 'btn-wrong-tactile bg-[#D1382D] hover:bg-[#BC3127] focus-visible:ring-[#D1382D]'
              }`}
            >
              {currentIndex + 1 >= queue.length ? 'Lihat hasil' : 'Lanjut'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
