import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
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
import { VocabItem, VocabQuizConfig, VocabQuizQuestion } from '../types';
import {
  playCompleteSound,
  playCorrectSound,
  playTapSound,
  playWrongSound,
  speakJapanese,
} from '../utils/audio';
import { evaluateVocabTypingPrefix } from '../utils/romaji';

interface VocabQuizSessionProps {
  config: VocabQuizConfig;
  initialXp: number;
  initialStreak: number;
  soundEnabled: boolean;
  showKanji: boolean;
  showRomaji: boolean;
  onToggleSound: () => void;
  onAnswer: (item: VocabItem, correct: boolean, xpEarned: number, newStreak: number) => void;
  onComplete: (
    passedIds: string[],
    bonusXp: number,
    summary: { correctCount: number; totalCount: number; durationMs: number }
  ) => void;
  onExit: () => void;
}

export function VocabQuizSession({
  config,
  initialXp,
  initialStreak,
  soundEnabled,
  showKanji,
  showRomaji,
  onToggleSound,
  onAnswer,
  onComplete,
  onExit,
}: VocabQuizSessionProps) {
  const introItems = config.introItems ?? [];
  const [introDone, setIntroDone] = useState(introItems.length === 0);
  const [introIndex, setIntroIndex] = useState(0);
  const inIntro = !introDone && introItems.length > 0;
  const currentIntro = inIntro ? introItems[introIndex] : undefined;

  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<{ q: VocabQuizQuestion; correct: boolean }[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [eliminatedIds, setEliminatedIds] = useState<string[]>([]);
  const [displayXp, setDisplayXp] = useState(initialXp);
  const [streak, setStreak] = useState(initialStreak);
  const [lastXp, setLastXp] = useState(0);
  const [praise, setPraise] = useState(PRAISE_CORRECT[0]);
  const [finished, setFinished] = useState(false);
  const [typedInput, setTypedInput] = useState('');
  const [typingFlash, setTypingFlash] = useState<'none' | 'correct' | 'wrong' | 'skip'>('none');
  const [typingShake, setTypingShake] = useState(false);
  const typingInputRef = useRef<HTMLInputElement | null>(null);
  const typingLockedRef = useRef(false);
  const typingAdvanceTimerRef = useRef<number | null>(null);
  const typingShakeTimerRef = useRef<number | null>(null);
  const isComposingRef = useRef(false);
  const sessionStartRef = useRef<number>(Date.now());

  const current = config.questions[index];
  const answered = selectedId !== null;

  const displayJp = useCallback(
    (item: VocabItem) => (showKanji && item.kanji ? item.kanji : item.kana),
    [showKanji]
  );

  const finishIntro = useCallback(() => {
    playTapSound(soundEnabled);
    sessionStartRef.current = Date.now();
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
    if (!inIntro || !currentIntro || finished) return;
    const t = window.setTimeout(() => {
      speakJapanese(currentIntro.kana, { enabled: soundEnabled, rate: 0.88 });
    }, 150);
    return () => window.clearTimeout(t);
  }, [inIntro, currentIntro, finished, soundEnabled]);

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

  // Auto-play audio for listening & JP→ID questions
  useEffect(() => {
    if (inIntro || !current || finished) return;
    typingLockedRef.current = false;
    isComposingRef.current = false;
    setShowHint(false);
    setEliminatedIds([]);
    setTypedInput('');
    setTypingFlash('none');
    setTypingShake(false);
    if (current.mode === 'typing') {
      const f = window.setTimeout(
        () => typingInputRef.current?.focus({ preventScroll: true }),
        60
      );
      return () => window.clearTimeout(f);
    }
    if (current.mode === 'listening' || current.mode === 'jp-to-id') {
      const t = window.setTimeout(() => {
        speakJapanese(current.target.kana, { enabled: soundEnabled });
      }, 150);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [inIntro, current, finished, soundEnabled]);

  const finishWithResults = useCallback(
    (finalResults: { q: VocabQuizQuestion; correct: boolean }[]) => {
      const correctResults = finalResults.filter((r) => r.correct);
      const correctIds = correctResults.map((r) => r.q.target.id);
      const totalCount = Math.max(config.questions.length, finalResults.length, 1);
      const passed = correctResults.length / totalCount >= 0.7;
      const bonusXp = passed ? 25 : 0;
      const durationMs = Date.now() - sessionStartRef.current;
      playCompleteSound(passed, soundEnabled);
      onComplete(correctIds, bonusXp, {
        correctCount: correctResults.length,
        totalCount,
        durationMs,
      });
      setFinished(true);
    },
    [config.questions.length, soundEnabled, onComplete]
  );

  const submitOption = useCallback(
    (optionId: string) => {
      if (answered || !current || finished || typingLockedRef.current) return;
      const correct = optionId === current.target.id;
      const nextStreak = correct ? streak + 1 : 0;
      const xpEarned = correct ? (nextStreak >= 3 ? 15 : 10) : 0;

      setSelectedId(optionId);
      setIsCorrect(correct);
      setStreak(nextStreak);
      setLastXp(xpEarned);

      if (correct) {
        setDisplayXp((prev) => prev + xpEarned);
        setPraise(PRAISE_CORRECT[Math.floor(Math.random() * PRAISE_CORRECT.length)]);
        playCorrectSound(nextStreak, soundEnabled);
      } else {
        setPraise(PRAISE_WRONG[Math.floor(Math.random() * PRAISE_WRONG.length)]);
        playWrongSound(soundEnabled);
        window.setTimeout(() => {
          speakJapanese(current.target.kana, { enabled: soundEnabled, rate: 0.85 });
        }, 250);
      }

      setResults((prev) => [...prev, { q: current, correct }]);
      onAnswer(current.target, correct, xpEarned, nextStreak);
    },
    [answered, current, finished, streak, soundEnabled, onAnswer]
  );

  const handleNext = useCallback(() => {
    playTapSound(soundEnabled);
    if (index + 1 >= config.questions.length) {
      finishWithResults(results);
      return;
    }
    setSelectedId(null);
    setIsCorrect(null);
    setIndex((prev) => prev + 1);
  }, [index, config.questions.length, results, soundEnabled, finishWithResults]);

  const advanceFromTyping = useCallback(
    (nextResults: { q: VocabQuizQuestion; correct: boolean }[]) => {
      if (index + 1 >= config.questions.length) {
        finishWithResults(nextResults);
        return;
      }
      typingLockedRef.current = false;
      setTypingFlash('none');
      setTypingShake(false);
      setTypedInput('');
      setSelectedId(null);
      setIsCorrect(null);
      setIndex((prev) => prev + 1);
    },
    [index, config.questions.length, finishWithResults]
  );

  const handleTypingSkip = useCallback(() => {
    if (typingLockedRef.current || answered || !current || finished) return;
    typingLockedRef.current = true;
    setStreak(0);
    setLastXp(0);
    setTypingFlash('skip');
    setTypingShake(true);
    playWrongSound(soundEnabled);
    speakJapanese(current.target.kana, { enabled: soundEnabled, rate: 0.88 });

    if (typingShakeTimerRef.current !== null) {
      window.clearTimeout(typingShakeTimerRef.current);
    }
    typingShakeTimerRef.current = window.setTimeout(() => {
      setTypingShake(false);
    }, 240);

    const nextResults = [...results, { q: current, correct: false }];
    setResults(nextResults);
    onAnswer(current.target, false, 0, 0);

    if (typingAdvanceTimerRef.current !== null) {
      window.clearTimeout(typingAdvanceTimerRef.current);
    }
    typingAdvanceTimerRef.current = window.setTimeout(() => {
      advanceFromTyping(nextResults);
    }, 950);
  }, [answered, current, finished, soundEnabled, results, onAnswer, advanceFromTyping]);

  const gradeVocabInput = useCallback(
    (raw: string) => {
      if (typingLockedRef.current || answered || !current || finished) return;
      if (!raw.trim()) {
        setTypedInput(raw);
        return;
      }

      const status = evaluateVocabTypingPrefix(raw, current.target);
      if (status === 'exact') {
        typingLockedRef.current = true;
        setTypedInput(raw);
        const nextStreak = streak + 1;
        const xpEarned = nextStreak >= 3 ? 15 : 10;

        setDisplayXp((prev) => prev + xpEarned);
        setStreak(nextStreak);
        setLastXp(xpEarned);
        setTypingFlash('correct');
        playCorrectSound(nextStreak, soundEnabled);
        speakJapanese(current.target.kana, { enabled: soundEnabled, rate: 0.98 });

        const nextResults = [...results, { q: current, correct: true }];
        setResults(nextResults);
        onAnswer(current.target, true, xpEarned, nextStreak);

        if (typingAdvanceTimerRef.current !== null) {
          window.clearTimeout(typingAdvanceTimerRef.current);
        }
        typingAdvanceTimerRef.current = window.setTimeout(() => {
          advanceFromTyping(nextResults);
        }, 360);
      } else if (status === 'prefix') {
        setTypedInput(raw);
      } else {
        playWrongSound(soundEnabled);
        setTypingShake(true);
        setTypingFlash('wrong');
        const fallback = raw.slice(0, -1);
        setTypedInput(
          fallback && evaluateVocabTypingPrefix(fallback, current.target) === 'prefix'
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
    [answered, current, finished, streak, soundEnabled, results, onAnswer, advanceFromTyping]
  );

  const handleEliminateTwo = useCallback(() => {
    if (!current || eliminatedIds.length > 0 || answered) return;
    playTapSound(soundEnabled);
    const wrong = current.options.filter((opt) => opt.id !== current.target.id);
    setEliminatedIds(wrong.slice(0, 2).map((opt) => opt.id));
  }, [current, eliminatedIds.length, answered, soundEnabled]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onExit();
        return;
      }
      if (finished) return;
      if (inIntro && currentIntro) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleIntroNext();
        } else if (e.key.toLowerCase() === 'r') {
          e.preventDefault();
          speakJapanese(currentIntro.kana, { enabled: soundEnabled, rate: 0.88 });
        } else if (e.key === 'ArrowLeft' && introIndex > 0) {
          e.preventDefault();
          setIntroIndex((prev) => Math.max(0, prev - 1));
        }
        return;
      }
      if (!answered) {
        if (current?.mode === 'typing') {
          return;
        }
        const d = Number(e.key);
        const opt = current?.options[d - 1];
        if (d >= 1 && d <= 4 && opt && !eliminatedIds.includes(opt.id)) {
          e.preventDefault();
          submitOption(opt.id);
        } else if (e.key.toLowerCase() === 'r' || e.key === ' ') {
          e.preventDefault();
          speakJapanese(current.target.kana, { enabled: soundEnabled });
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
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    inIntro,
    currentIntro,
    introIndex,
    handleIntroNext,
    answered,
    finished,
    current,
    eliminatedIds,
    submitOption,
    handleNext,
    soundEnabled,
    onExit,
  ]);

  // Guided vocabulary introduction before quiz questions
  if (inIntro && currentIntro) {
    const isLastIntro = introIndex + 1 >= introItems.length;
    return (
      <div className="flex min-h-dvh flex-col bg-[#FAF8F3]">
        <header className="sticky top-0 z-30 border-b border-[#EAE5DA] bg-[#FAF8F3]/95 backdrop-blur-md">
          <div className="mx-auto max-w-2xl px-3 pb-2 pt-2.5 sm:px-6">
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={onExit}
                aria-label="Keluar dari materi"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E5DFD2] bg-white text-[#5D665F]"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex min-w-0 flex-1 items-center gap-[3px] sm:gap-1">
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
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#5D665F]"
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
                className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold text-[#5D665F] hover:bg-[#EFECE3] hover:text-[#1D231F]"
              >
                Lewati
              </button>
            </div>

            <div className="mt-1.5 flex items-center justify-between text-[10px] font-semibold tracking-[0.12em] text-[#0B733E] sm:text-[11px]">
              <span>PENGENALAN KATA · KOSAKATA N5</span>
              <span className="tracking-normal tabular-nums text-[#8C928B]">
                {introIndex + 1} / {introItems.length}
              </span>
            </div>
          </div>
        </header>

        <main className="pb-safe-badge mx-auto flex w-full max-w-2xl flex-1 flex-col justify-between px-3.5 pt-4 sm:px-6 sm:pt-7">
          <div
            key={currentIntro.id}
            className="animate-card-enter flex flex-1 flex-col items-center justify-center rounded-[24px] border border-[#EAE5DA] bg-white px-5 py-7 text-center sm:flex-none sm:rounded-[28px] sm:px-8 sm:py-9"
          >
            <span className="rounded-full bg-[#E8F5ED] px-3.5 py-1.5 text-[11px] font-semibold text-[#0B6335] sm:text-xs">
              Kenali kata baru ini · {currentIntro.pos}
            </span>

            <p className="font-jp mt-5 text-4xl font-bold text-[#1D231F] sm:text-6xl">
              {displayJp(currentIntro)}
            </p>
            {showKanji && currentIntro.kanji && (
              <p className="font-jp mt-2 text-lg font-medium text-[#5D665F]">
                {currentIntro.kana}
              </p>
            )}
            <p className="mt-1 text-sm font-semibold text-[#0B733E]">
              {currentIntro.romaji}
            </p>

            <div className="mt-4 rounded-2xl bg-[#FAF8F3] px-5 py-2.5">
              <p className="text-[11px] font-medium text-[#7A827C]">Artinya</p>
              <p className="text-xl font-extrabold text-[#1D231F] sm:text-2xl">
                {currentIntro.meaning}
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                speakJapanese(currentIntro.kana, { enabled: soundEnabled, rate: 0.88 })
              }
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#E8F5ED] px-4 py-2 text-xs font-semibold text-[#0B6335] hover:bg-[#D7EEE0] sm:text-sm"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Putar audio
            </button>

            <button
              type="button"
              onClick={() =>
                speakJapanese(currentIntro.exampleJp, { enabled: soundEnabled, rate: 0.88 })
              }
              className="mt-5 flex w-full max-w-md items-center justify-between gap-3 rounded-2xl border border-[#EAE5DA] bg-white px-4 py-3 text-left transition-colors hover:border-[#0B733E]"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#7A827C]">Contoh kalimat</p>
                <p className="font-jp mt-0.5 text-sm font-bold text-[#1D231F]">
                  {currentIntro.exampleJp}
                </p>
                <p className="mt-0.5 text-xs text-[#5D665F]">
                  {currentIntro.exampleId}
                </p>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8F5ED] text-[#0B6335]">
                <Volume2 className="h-4 w-4" />
              </span>
            </button>
          </div>

          <div className="mt-5 flex items-center gap-2.5 sm:mt-6">
            {introIndex > 0 && (
              <button
                type="button"
                onClick={() => {
                  playTapSound(soundEnabled);
                  setIntroIndex((prev) => Math.max(0, prev - 1));
                }}
                aria-label="Kata sebelumnya"
                className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl border-2 border-[#E2DDD2] bg-white text-[#5D665F]"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            <button
              type="button"
              onClick={handleIntroNext}
              className="btn-primary-tactile flex-1 rounded-2xl bg-[#0B733E] py-3.5 text-base font-bold text-white"
            >
              {isLastIntro ? 'Mulai kuis' : 'Mengerti, lanjut'}
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (finished) {
    const correctCount = results.filter((r) => r.correct).length;
    const accuracy = Math.round(
      (correctCount / Math.max(results.length, 1)) * 100
    );
    const bonusXp = accuracy >= 70 ? 25 : 0;
    const earnedXp = displayXp - initialXp + bonusXp;
    const missed = results.filter((r) => !r.correct).map((r) => r.q.target);

    return (
      <div className="pb-safe-badge min-h-dvh bg-[#FAF8F3] px-3.5 pt-6 sm:px-6 sm:pt-14">
        <div className="animate-card-enter mx-auto max-w-lg rounded-[26px] border border-[#EAE5DA] bg-white px-5 py-7 text-center sm:px-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F5ED] text-[#0B733E]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <p className="font-jp mt-4 text-sm font-semibold text-[#0B733E]">
            {accuracy >= 80 ? '完璧！お疲れさま！' : 'お疲れさま！'}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#1D231F]">
            Kuis N5 selesai
          </h1>
          <p className="mt-1 text-xs text-[#5D665F]">
            {config.title} · {correctCount}/{results.length} benar
          </p>

          <div className="mt-6 grid grid-cols-2 divide-x divide-[#EAE5DA] rounded-2xl border border-[#EAE5DA] bg-[#FAF8F3] py-4 tabular-nums">
            <div>
              <p className="text-xs font-medium text-[#7A827C]">Akurasi</p>
              <p className="mt-1 text-2xl font-extrabold text-[#0B733E]">
                {accuracy}%
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#7A827C]">XP Didapat</p>
              <p className="mt-1 text-2xl font-extrabold text-[#A66200]">
                +{earnedXp}
              </p>
            </div>
          </div>

          {missed.length > 0 && (
            <div className="mt-6 text-left">
              <p className="mb-2.5 text-xs font-semibold text-[#5D665F]">
                Kata yang perlu diingat ({missed.length})
              </p>
              <div className="space-y-2">
                {missed.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      speakJapanese(item.kana, { enabled: soundEnabled })
                    }
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#EAE5DA] bg-[#FAF8F3] px-3.5 py-2.5 text-left hover:border-[#0B733E]"
                  >
                    <div className="min-w-0">
                      <p className="font-jp truncate text-sm font-bold text-[#1D231F]">
                        {displayJp(item)}{' '}
                        {showKanji && item.kanji && (
                          <span className="font-normal text-[#5D665F]">
                            ({item.kana})
                          </span>
                        )}
                      </p>
                      <p className="truncate text-xs text-[#5D665F]">
                        {item.meaning}
                      </p>
                    </div>
                    <Volume2 className="h-4 w-4 shrink-0 text-[#0B733E]" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onExit}
            className="btn-primary-tactile mt-7 w-full rounded-2xl bg-[#0B733E] py-3.5 text-base font-bold text-white"
          >
            Kembali ke Kosakata N5
          </button>
        </div>
      </div>
    );
  }

  if (!current) return null;

  const isListening = current.mode === 'listening';
  const isIdToJp = current.mode === 'id-to-jp';
  const isTyping = current.mode === 'typing';
  const modeLabel = isTyping
    ? 'MENGETIK'
    : isListening
    ? 'MENDENGAR'
    : isIdToJp
    ? 'BAHASA JEPANG'
    : 'ARTI KATA';
  const promptChip = isTyping
    ? 'Ketik bahasa Jepangnya (romaji / kana)'
    : isListening
    ? 'Dengar dan pilih artinya'
    : isIdToJp
    ? 'Pilih bahasa Jepangnya'
    : 'Pilih arti bahasa Indonesia';

  return (
    <div className="flex min-h-dvh flex-col bg-[#FAF8F3]">
      <header className="sticky top-0 z-30 border-b border-[#EAE5DA] bg-[#FAF8F3]/95 backdrop-blur-md">
        <div className="mx-auto max-w-2xl px-3 pb-2 pt-2.5 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onExit}
              aria-label="Keluar dari kuis"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E5DFD2] bg-white text-[#5D665F]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex min-w-0 flex-1 items-center gap-[3px] sm:gap-1">
              {config.questions.map((q, idx) => {
                const rec = results[idx];
                const isCur = idx === index && !rec;
                return (
                  <span
                    key={q.id}
                    className={`flex h-3.5 min-w-0 flex-1 max-w-[24px] items-center justify-center rounded-full sm:h-4 ${
                      rec
                        ? rec.correct
                          ? 'bg-[#0B733E]'
                          : 'bg-[#D1382D]'
                        : isCur
                        ? 'border-2 border-[#0B733E] bg-white'
                        : 'bg-[#E8E3D9]'
                    }`}
                  />
                );
              })}
            </div>

            <div className="flex shrink-0 items-center gap-1.5 tabular-nums">
              {streak >= 2 && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FFEAE6] px-2 py-0.5 text-[11px] font-bold text-[#C9372C]">
                  <Flame className="h-3 w-3 fill-current" />
                  {streak}
                </span>
              )}
              <span className="whitespace-nowrap text-xs font-extrabold text-[#A66200] sm:text-sm">
                {displayXp} <span className="text-[10px]">XP</span>
              </span>
              <button
                type="button"
                onClick={onToggleSound}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5D665F]"
              >
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4 text-[#C9372C]" />
                )}
              </button>
            </div>
          </div>

          <div className="mt-1.5 flex items-center justify-between text-[10px] font-semibold tracking-[0.12em] text-[#7A827C] sm:text-[11px]">
            <span>{modeLabel} · KOSAKATA N5</span>
            <span className="tracking-normal tabular-nums">
              {index + 1} / {config.questions.length}
            </span>
          </div>
        </div>
      </header>

      <main
        className={`mx-auto flex w-full max-w-2xl flex-1 flex-col px-3.5 sm:px-6 ${
          isTyping
            ? 'justify-start pb-4 pt-2.5 sm:pb-safe-badge sm:pt-6'
            : 'pb-safe-badge justify-between pt-4 sm:pt-7'
        }`}
      >
        <div
          key={current.id}
          className={`animate-card-enter relative flex flex-col items-center justify-center rounded-[24px] border-2 bg-white text-center transition-colors duration-150 sm:flex-none sm:rounded-[28px] ${
            isTyping
              ? `min-h-0 flex-none px-4 py-4 sm:min-h-[240px] sm:px-6 sm:py-8 ${
                  typingShake ? 'animate-shake' : ''
                } ${
                  typingFlash === 'correct'
                    ? 'border-[#0B733E] bg-[#F2FBF5]'
                    : typingFlash === 'wrong' || typingFlash === 'skip'
                    ? 'border-[#D1382D] bg-[#FDECE9]'
                    : 'border-[#EAE5DA]'
                }`
              : 'min-h-[200px] flex-1 border-[#EAE5DA] px-5 py-7 sm:min-h-[260px]'
          }`}
        >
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

          <span className="max-w-[78%] rounded-full bg-[#E8F5ED] px-3 py-1 text-[11px] font-semibold text-[#0B6335] sm:px-3.5 sm:py-1.5 sm:text-xs">
            {promptChip}
          </span>

          {isListening ? (
            <div className="my-6">
              <button
                type="button"
                onClick={() =>
                  speakJapanese(current.target.kana, { enabled: soundEnabled })
                }
                className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#E8F5ED] text-[#0B733E] transition-transform active:scale-95"
              >
                <Volume2 className="h-8 w-8" />
              </button>
            </div>
          ) : isIdToJp || isTyping ? (
            <div className={isTyping ? 'my-2.5 sm:my-5' : 'my-6'}>
              <p
                className={`font-extrabold text-[#1D231F] ${
                  isTyping ? 'text-xl sm:text-3xl' : 'text-2xl sm:text-4xl'
                }`}
              >
                {current.target.meaning}
              </p>
              <p className="mt-1 text-xs font-medium text-[#7A827C]">
                {current.target.pos}
              </p>
            </div>
          ) : (
            <div className="my-5">
              <p className="font-jp text-4xl font-bold text-[#1D231F] sm:text-6xl">
                {displayJp(current.target)}
              </p>
              {showKanji && current.target.kanji && (
                <p className="font-jp mt-2 text-base font-medium text-[#5D665F]">
                  {current.target.kana}
                </p>
              )}
              {showRomaji && (
                <p className="mt-1 text-xs font-semibold text-[#0B733E]">
                  {current.target.romaji}
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            onMouseDown={(e) => {
              if (isTyping) e.preventDefault();
            }}
            onClick={() =>
              speakJapanese(current.target.kana, { enabled: soundEnabled })
            }
            className={`inline-flex items-center gap-2 rounded-full bg-[#E8F5ED] font-semibold text-[#0B6335] hover:bg-[#D7EEE0] ${
              isTyping
                ? 'min-h-[34px] px-3.5 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm'
                : 'px-4 py-2 text-xs sm:text-sm'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Putar audio
          </button>

          {showHint && !answered && (
            <div className="animate-card-enter mt-4 w-full max-w-md rounded-2xl border border-[#F5DFA8] bg-[#FFFBEB] px-3.5 py-2.5 text-left text-[11px] leading-relaxed text-[#5D5337] sm:px-4 sm:py-3 sm:text-xs">
              <p className="font-semibold text-[#8A5200]">
                Petunjuk: <span className="font-normal text-[#4F4835]">Jenis kata {current.target.pos}</span>
              </p>
              {isListening && (
                <p className="mt-1 font-jp text-sm font-bold text-[#1D231F]">
                  {displayJp(current.target)}{' '}
                  <span className="font-sans text-xs font-semibold text-[#0B733E]">
                    ({current.target.romaji})
                  </span>
                </p>
              )}
              {(isIdToJp || isTyping) && (
                <p className="mt-1">
                  Awalan bunyi:{' '}
                  <span className="font-bold text-[#8A5200]">
                    &ldquo;{current.target.romaji.slice(0, 2)}…&rdquo;
                  </span>
                </p>
              )}
              {!isListening && !isIdToJp && !isTyping && (
                <p className="mt-1">
                  Awalan arti:{' '}
                  <span className="font-bold text-[#8A5200]">
                    &ldquo;{current.target.meaning[0]}…&rdquo;
                  </span>
                  {!showRomaji && (
                    <>
                      {' · '}Romaji:{' '}
                      <span className="font-semibold text-[#0B733E]">
                        {current.target.romaji}
                      </span>
                    </>
                  )}
                </p>
              )}
              {!isIdToJp && !isTyping && (
                <button
                  type="button"
                  onClick={() =>
                    speakJapanese(current.target.exampleJp, { enabled: soundEnabled })
                  }
                  className="mt-1.5 inline-flex items-center gap-1.5 text-left font-medium text-[#0B733E] hover:underline"
                >
                  <Volume2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="font-jp">{current.target.exampleJp}</span>
                </button>
              )}
              {!isTyping && eliminatedIds.length === 0 && (
                <div className="mt-2">
                  <button
                    type="button"
                    onClick={handleEliminateTwo}
                    className="rounded-lg border border-[#E5C878] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#8A5200] hover:bg-[#FEF3DC]"
                  >
                    Persempit 2 pilihan
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {isTyping ? (
          <div className="mt-2.5 flex flex-col gap-2 sm:mt-4 sm:gap-2.5">
            <div className={typingShake ? 'animate-shake' : ''}>
              <input
                ref={typingInputRef}
                type="text"
                value={typedInput}
                readOnly={typingFlash === 'correct' || typingFlash === 'skip'}
                onCompositionStart={() => {
                  isComposingRef.current = true;
                }}
                onCompositionEnd={(e) => {
                  isComposingRef.current = false;
                  gradeVocabInput(e.currentTarget.value);
                }}
                onChange={(e) => {
                  const val = e.target.value;
                  if (isComposingRef.current) {
                    setTypedInput(val);
                    return;
                  }
                  gradeVocabInput(val);
                }}
                placeholder="Ketik romaji atau kana (mis. taberu)"
                inputMode="text"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                className={`w-full rounded-2xl border-2 px-4 py-3 text-center text-lg font-bold tracking-wide transition-colors duration-150 focus:outline-none sm:py-4 sm:text-2xl ${
                  typingFlash === 'correct'
                    ? 'border-[#0B733E] bg-[#E8F5ED] text-[#08582F]'
                    : typingFlash === 'wrong' || typingFlash === 'skip'
                    ? 'border-[#D1382D] bg-[#FDECE9] text-[#A5281F]'
                    : 'border-[#E2DDD2] bg-white text-[#1D231F] placeholder:text-sm placeholder:font-medium placeholder:text-[#9BA29C] focus:border-[#0B733E]'
                }`}
              />
            </div>

            <div className="flex min-h-[32px] items-center justify-between gap-2 px-1">
              <div className="min-w-0 truncate text-xs font-semibold">
                {typingFlash === 'correct' ? (
                  <span className="animate-pop inline-flex items-center gap-1 text-[#0B733E]">
                    <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={3} />
                    Benar! +{lastXp} XP
                  </span>
                ) : typingFlash === 'skip' ? (
                  <span className="text-[#C9372C]">
                    <span className="font-bold">{current.target.romaji}</span> ·{' '}
                    <span className="font-jp">{current.target.kana}</span>
                  </span>
                ) : typingFlash === 'wrong' ? (
                  <span className="text-[#C9372C]">Huruf salah, coba lagi</span>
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
          className={`mt-4 grid grid-cols-1 gap-2.5 sm:mt-6 sm:grid-cols-2 sm:gap-3.5 ${
            answered ? 'pb-72 sm:pb-64' : ''
          }`}
        >
          {current.options.map((opt, idx) => {
            const isSel = selectedId === opt.id;
            const isTgt = opt.id === current.target.id;
            const isEliminated = !answered && eliminatedIds.includes(opt.id);

            let cls =
              'btn-tactile border-2 border-[#E2DDD2] bg-white text-[#1D231F] hover:border-[#C5BEB0]';
            if (isEliminated) {
              cls =
                'border-2 border-dashed border-[#E5DFD2] bg-[#F5F2EB] text-[#B3B8B2] opacity-40 line-through';
            } else if (answered) {
              if (isTgt) cls = 'btn-correct-tactile border-2 border-[#08582F] bg-[#0B733E] text-white';
              else if (isSel && !isCorrect)
                cls = 'btn-wrong-tactile animate-shake border-2 border-[#A5281F] bg-[#D1382D] text-white';
              else cls = 'border-2 border-[#EAE5DA] bg-[#F5F2EB] text-[#9BA29C] opacity-70';
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={answered || isEliminated}
                onClick={() => submitOption(opt.id)}
                className={`relative flex min-h-[58px] items-center justify-center rounded-2xl px-4 py-3 text-center font-bold sm:min-h-[76px] ${cls}`}
              >
                {!answered && (
                  <span className="absolute left-3 top-2.5 hidden text-[11px] font-semibold text-[#A4ABA5] sm:inline">
                    {idx + 1}
                  </span>
                )}
                <span className="flex items-center gap-2">
                  {answered && isTgt && <Check className="h-4 w-4 shrink-0" strokeWidth={3} />}
                  {answered && isSel && !isCorrect && <X className="h-4 w-4 shrink-0" strokeWidth={3} />}
                  <span
                    className={
                      isIdToJp
                        ? 'font-jp text-lg font-semibold sm:text-xl'
                        : 'text-sm font-bold sm:text-base'
                    }
                  >
                    {isIdToJp ? displayJp(opt) : opt.meaning}
                  </span>
                </span>
                {answered && isTgt && isCorrect && lastXp > 0 && (
                  <span className="animate-pop absolute right-3 top-1/2 hidden -translate-y-1/2 items-center gap-1 rounded-full bg-[#F59E0B] px-2 py-0.5 text-[11px] font-extrabold text-[#1D231F] sm:inline-flex">
                    <Zap className="h-3 w-3 fill-current" />+{lastXp} XP
                  </span>
                )}
              </button>
            );
          })}
        </div>
        )}
      </main>

      {answered && !isTyping && (
        <div className="fixed inset-x-0 bottom-0 z-40">
          <div
            className={`animate-sheet-up pb-safe-lg mx-auto max-w-2xl rounded-t-[26px] border-t-4 bg-white px-4 pt-4 shadow-[0_-10px_40px_rgba(29,35,31,0.12)] sm:px-7 ${
              isCorrect ? 'border-[#0B733E]' : 'border-[#D1382D]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-white ${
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
                    className={`font-jp text-base font-bold ${
                      isCorrect ? 'text-[#0B733E]' : 'text-[#C9372C]'
                    }`}
                  >
                    {praise.jp}
                  </p>
                  <p className="text-xs text-[#5D665F]">{praise.id}</p>
                </div>
              </div>
              {isCorrect && lastXp > 0 && (
                <span className="rounded-full bg-[#FEF3DC] px-2.5 py-1 text-xs font-extrabold text-[#A66200]">
                  +{lastXp} XP
                </span>
              )}
            </div>

            <div className="mt-3 border-b border-[#EFECE3] pb-2.5">
              <p className="font-jp text-lg font-bold text-[#1D231F]">
                {current.target.kanji ? `${current.target.kanji} · ` : ''}
                {current.target.kana}{' '}
                <span className="font-sans text-xs font-semibold text-[#0B733E]">
                  {current.target.romaji}
                </span>
              </p>
              <p className="text-xs font-semibold text-[#5D665F]">
                {current.target.meaning}
              </p>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0 text-xs">
                <p className="font-jp truncate font-semibold text-[#1D231F]">
                  {current.target.exampleJp}
                </p>
                <p className="truncate text-[#5D665F]">{current.target.exampleId}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  speakJapanese(current.target.exampleJp, { enabled: soundEnabled })
                }
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8F5ED] text-[#0B6335]"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className={`mt-4 w-full rounded-2xl py-3.5 text-base font-bold text-white ${
                isCorrect ? 'btn-primary-tactile bg-[#0B733E]' : 'btn-wrong-tactile bg-[#D1382D]'
              }`}
            >
              {index + 1 >= config.questions.length ? 'Lihat hasil' : 'Lanjut'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
