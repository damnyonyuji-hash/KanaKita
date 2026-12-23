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
import { GrammarItem, GrammarQuizConfig, GrammarQuizQuestion } from '../types';
import {
  playCompleteSound,
  playCorrectSound,
  playTapSound,
  playWrongSound,
  speakJapanese,
} from '../utils/audio';

interface GrammarQuizSessionProps {
  config: GrammarQuizConfig;
  initialXp: number;
  initialStreak: number;
  soundEnabled: boolean;
  showKanji: boolean;
  showRomaji: boolean;
  onToggleSound: () => void;
  onAnswer: (
    item: GrammarItem,
    correct: boolean,
    xpEarned: number,
    newStreak: number
  ) => void;
  onComplete: (
    passedIds: string[],
    bonusXp: number,
    summary: { correctCount: number; totalCount: number; durationMs: number }
  ) => void;
  onExit: () => void;
}

export function GrammarQuizSession({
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
}: GrammarQuizSessionProps) {
  const introItems = config.introItems ?? [];
  const [introDone, setIntroDone] = useState(introItems.length === 0);
  const [introIndex, setIntroIndex] = useState(0);
  const inIntro = !introDone && introItems.length > 0;
  const currentIntro = inIntro ? introItems[introIndex] : undefined;

  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<
    { q: GrammarQuizQuestion; correct: boolean }[]
  >([]);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [eliminatedOptions, setEliminatedOptions] = useState<string[]>([]);
  const [displayXp, setDisplayXp] = useState(initialXp);
  const [streak, setStreak] = useState(initialStreak);
  const [lastXp, setLastXp] = useState(0);
  const [praise, setPraise] = useState(PRAISE_CORRECT[0]);
  const [finished, setFinished] = useState(false);
  const sessionStartRef = useRef<number>(Date.now());

  const current = config.questions[index];
  const answered = selectedOption !== null;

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

  useEffect(() => {
    if (!inIntro || !currentIntro || finished) return;
    const ex = currentIntro.examples[0];
    if (!ex) return;
    const t = window.setTimeout(() => {
      speakJapanese(ex.kana.replace(/\s+/g, ''), {
        enabled: soundEnabled,
        rate: 0.88,
      });
    }, 180);
    return () => window.clearTimeout(t);
  }, [inIntro, currentIntro, finished, soundEnabled]);

  useEffect(() => {
    if (inIntro || !current || finished) return;
    setShowHint(false);
    setEliminatedOptions([]);
  }, [inIntro, current, finished]);

  const submitOption = useCallback(
    (option: string) => {
      if (answered || !current || finished) return;
      const correct = option === current.quiz.correctAnswer;
      const nextStreak = correct ? streak + 1 : 0;
      const xpEarned = correct ? (nextStreak >= 3 ? 15 : 10) : 0;

      setSelectedOption(option);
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
      }

      window.setTimeout(() => {
        speakJapanese(current.quiz.completedKana, {
          enabled: soundEnabled,
          rate: 0.9,
        });
      }, 220);

      setResults((prev) => [...prev, { q: current, correct }]);
      onAnswer(current.grammar, correct, xpEarned, nextStreak);
    },
    [answered, current, finished, streak, soundEnabled, onAnswer]
  );

  const handleNext = useCallback(() => {
    playTapSound(soundEnabled);
    if (index + 1 >= config.questions.length) {
      const correctResults = results.filter((r) => r.correct);
      const passedIds = Array.from(
        new Set(correctResults.map((r) => r.q.grammar.id))
      );
      const totalCount = Math.max(config.questions.length, results.length, 1);
      const passed = correctResults.length / totalCount >= 0.7;
      const bonusXp = passed ? 30 : 0;
      playCompleteSound(passed, soundEnabled);
      onComplete(passedIds, bonusXp, {
        correctCount: correctResults.length,
        totalCount,
        durationMs: Date.now() - sessionStartRef.current,
      });
      setFinished(true);
      return;
    }
    setSelectedOption(null);
    setIsCorrect(null);
    setIndex((prev) => prev + 1);
  }, [index, config.questions.length, results, soundEnabled, onComplete]);

  const handleEliminateTwo = useCallback(() => {
    if (!current || eliminatedOptions.length > 0 || answered) return;
    playTapSound(soundEnabled);
    const wrong = current.shuffledOptions.filter(
      (opt) => opt !== current.quiz.correctAnswer
    );
    setEliminatedOptions(wrong.slice(0, 2));
  }, [current, eliminatedOptions.length, answered, soundEnabled]);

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
        } else if (e.key === 'ArrowLeft' && introIndex > 0) {
          e.preventDefault();
          setIntroIndex((prev) => Math.max(0, prev - 1));
        }
        return;
      }
      if (!answered && current) {
        const d = Number(e.key);
        const opt = current.shuffledOptions[d - 1];
        if (d >= 1 && d <= 4 && opt && !eliminatedOptions.includes(opt)) {
          e.preventDefault();
          submitOption(opt);
        } else if (e.key.toLowerCase() === 'h') {
          e.preventDefault();
          playTapSound(soundEnabled);
          setShowHint((prev) => !prev);
        } else if (e.key.toLowerCase() === 'r') {
          e.preventDefault();
          speakJapanese(current.quiz.completedKana, {
            enabled: soundEnabled,
            rate: 0.9,
          });
        }
      } else if (answered && (e.key === 'Enter' || e.key === ' ')) {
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
    eliminatedOptions,
    submitOption,
    handleNext,
    soundEnabled,
    onExit,
  ]);

  // Guided grammar intro cards before quiz questions
  if (inIntro && currentIntro) {
    const isLastIntro = introIndex + 1 >= introItems.length;
    const firstEx = currentIntro.examples[0];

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
              <span>PENGENALAN POLA · BUNPŌ N5</span>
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
              Pahami pola ini dulu
            </span>

            <p className="font-jp mt-5 text-3xl font-bold text-[#0B733E] sm:text-4xl">
              {currentIntro.pattern}
            </p>
            <h2 className="mt-2 text-lg font-extrabold text-[#1D231F] sm:text-2xl">
              {currentIntro.title}
            </h2>

            <div className="mt-4 w-full max-w-md rounded-2xl border border-[#EFECE3] bg-[#FAF8F3] px-4 py-3 text-left">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A827C]">
                Rumus
              </p>
              <p className="font-jp mt-0.5 text-sm font-bold text-[#0B733E]">
                {currentIntro.structure}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#3B423D] sm:text-sm">
                {currentIntro.explanation}
              </p>
            </div>

            {firstEx && (
              <button
                type="button"
                onClick={() =>
                  speakJapanese(firstEx.kana.replace(/\s+/g, ''), {
                    enabled: soundEnabled,
                    rate: 0.88,
                  })
                }
                className="mt-4 flex w-full max-w-md items-center justify-between gap-3 rounded-2xl border border-[#EAE5DA] bg-white px-4 py-3 text-left transition-colors hover:border-[#0B733E]"
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold text-[#7A827C]">
                    Contoh kalimat
                  </p>
                  <p className="font-jp mt-0.5 text-sm font-bold text-[#1D231F] sm:text-base">
                    {showKanji ? firstEx.jp : firstEx.kana}
                  </p>
                  {showRomaji && (
                    <p className="mt-0.5 text-xs font-semibold text-[#0B733E]">
                      {firstEx.romaji}
                    </p>
                  )}
                  <p className="mt-0.5 text-xs text-[#5D665F]">{firstEx.id}</p>
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8F5ED] text-[#0B6335]">
                  <Volume2 className="h-4 w-4" />
                </span>
              </button>
            )}
          </div>

          <div className="mt-5 flex items-center gap-2.5 sm:mt-6">
            {introIndex > 0 && (
              <button
                type="button"
                onClick={() => {
                  playTapSound(soundEnabled);
                  setIntroIndex((prev) => Math.max(0, prev - 1));
                }}
                aria-label="Pola sebelumnya"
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
              {isLastIntro ? 'Mulai kuis Bunpō' : 'Mengerti, lanjut'}
            </button>
          </div>
        </main>
      </div>
    );
  }

  // Summary screen
  if (finished) {
    const correctCount = results.filter((r) => r.correct).length;
    const accuracy = Math.round(
      (correctCount / Math.max(results.length, 1)) * 100
    );
    const bonusXp = accuracy >= 70 ? 30 : 0;
    const earnedXp = displayXp - initialXp + bonusXp;
    const missedMap = new Map<string, GrammarItem>();
    results
      .filter((r) => !r.correct)
      .forEach((r) => missedMap.set(r.q.grammar.id, r.q.grammar));
    const missed = Array.from(missedMap.values());

    return (
      <div className="pb-safe-badge min-h-dvh bg-[#FAF8F3] px-3.5 pt-6 sm:px-6 sm:pt-14">
        <div className="animate-card-enter mx-auto max-w-lg rounded-[26px] border border-[#EAE5DA] bg-white px-5 py-7 text-center sm:px-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F5ED] text-[#0B733E]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <p className="font-jp mt-4 text-sm font-semibold text-[#0B733E]">
            {accuracy >= 80 ? '素晴らしい！' : 'お疲れさま！'}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#1D231F]">
            Kuis Bunpō N5 selesai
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
                Pola yang perlu diulang ({missed.length})
              </p>
              <div className="space-y-2">
                {missed.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[#EAE5DA] bg-[#FAF8F3] px-3.5 py-2.5"
                  >
                    <p className="font-jp text-sm font-bold text-[#0B733E]">
                      {item.pattern}
                    </p>
                    <p className="text-xs font-semibold text-[#1D231F]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#5D665F]">{item.tip}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onExit}
            className="btn-primary-tactile mt-7 w-full rounded-2xl bg-[#0B733E] py-3.5 text-base font-bold text-white"
          >
            Kembali ke Bunpō N5
          </button>
        </div>
      </div>
    );
  }

  if (!current) return null;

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
            <span>BUNPŌ N5 · ISI RUMPANG</span>
            <span className="tracking-normal tabular-nums">
              {index + 1} / {config.questions.length}
            </span>
          </div>
        </div>
      </header>

      <main className="pb-safe-badge mx-auto flex w-full max-w-2xl flex-1 flex-col justify-between px-3.5 pt-4 sm:px-6 sm:pt-7">
        <div
          key={current.id}
          className="animate-card-enter relative flex min-h-[210px] flex-1 flex-col items-center justify-center rounded-[24px] border border-[#EAE5DA] bg-white px-5 py-7 text-center sm:min-h-[260px] sm:flex-none sm:rounded-[28px]"
        >
          {!answered && (
            <button
              type="button"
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

          <span className="max-w-[78%] rounded-full bg-[#E8F5ED] px-3.5 py-1.5 text-[11px] font-semibold text-[#0B6335] sm:text-xs">
            {current.quiz.prompt}
          </span>

          <div className="my-5 space-y-1.5 sm:my-6">
            <p className="font-jp text-2xl font-bold leading-snug text-[#1D231F] sm:text-3xl">
              {showKanji ? current.quiz.blankSentence : current.quiz.blankKana}
            </p>
            {showKanji && (
              <p className="font-jp text-sm text-[#7A827C]">
                {current.quiz.blankKana}
              </p>
            )}
            {showRomaji && (
              <p className="text-xs font-semibold text-[#0B733E] sm:text-sm">
                {current.quiz.blankRomaji}
              </p>
            )}
            <p className="pt-1 text-xs font-medium text-[#5D665F] sm:text-sm">
              Arti: &ldquo;{current.quiz.meaningId}&rdquo;
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              speakJapanese(current.quiz.completedKana, {
                enabled: soundEnabled,
                rate: 0.9,
              })
            }
            className="inline-flex items-center gap-2 rounded-full bg-[#E8F5ED] px-4 py-2 text-xs font-semibold text-[#0B6335] hover:bg-[#D7EEE0] sm:text-sm"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Dengar kalimat
          </button>

          {showHint && !answered && (
            <div className="animate-card-enter mt-4 w-full max-w-md rounded-2xl border border-[#F5DFA8] bg-[#FFFBEB] px-3.5 py-2.5 text-left text-[11px] leading-relaxed text-[#5D5337] sm:px-4 sm:py-3 sm:text-xs">
              <p className="font-semibold text-[#8A5200]">
                Petunjuk:{' '}
                <span className="font-normal text-[#4F4835]">
                  {current.quiz.hint}
                </span>
              </p>
              {eliminatedOptions.length === 0 && (
                <button
                  type="button"
                  onClick={handleEliminateTwo}
                  className="mt-2 rounded-lg border border-[#E5C878] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#8A5200] hover:bg-[#FEF3DC]"
                >
                  Persempit 2 pilihan
                </button>
              )}
            </div>
          )}
        </div>

        {/* 2x2 Options */}
        <div
          className={`mt-4 grid grid-cols-2 gap-2.5 sm:mt-6 sm:gap-3.5 ${
            answered ? 'pb-72 sm:pb-64' : ''
          }`}
        >
          {current.shuffledOptions.map((opt, idx) => {
            const isSel = selectedOption === opt;
            const isTgt = opt === current.quiz.correctAnswer;
            const isEliminated = !answered && eliminatedOptions.includes(opt);

            let cls =
              'btn-tactile border-2 border-[#E2DDD2] bg-white text-[#1D231F] hover:border-[#C5BEB0]';
            if (isEliminated) {
              cls =
                'border-2 border-dashed border-[#E5DFD2] bg-[#F5F2EB] text-[#B3B8B2] opacity-40 line-through';
            } else if (answered) {
              if (isTgt)
                cls =
                  'btn-correct-tactile border-2 border-[#08582F] bg-[#0B733E] text-white';
              else if (isSel && !isCorrect)
                cls =
                  'btn-wrong-tactile animate-shake border-2 border-[#A5281F] bg-[#D1382D] text-white';
              else
                cls =
                  'border-2 border-[#EAE5DA] bg-[#F5F2EB] text-[#9BA29C] opacity-70';
            }

            return (
              <button
                key={opt}
                type="button"
                disabled={answered || isEliminated}
                onClick={() => submitOption(opt)}
                className={`relative flex min-h-[62px] items-center justify-center rounded-2xl px-3 py-3 text-center font-bold sm:min-h-[78px] ${cls}`}
              >
                {!answered && (
                  <span className="absolute left-3 top-2.5 hidden text-[11px] font-semibold text-[#A4ABA5] sm:inline">
                    {idx + 1}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  {answered && isTgt && (
                    <Check className="h-4 w-4 shrink-0" strokeWidth={3} />
                  )}
                  {answered && isSel && !isCorrect && (
                    <X className="h-4 w-4 shrink-0" strokeWidth={3} />
                  )}
                  <span className="font-jp text-base font-bold sm:text-xl">
                    {opt}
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
      </main>

      {/* Bottom explanation feedback sheet */}
      {answered && (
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
                  <p className="text-xs text-[#5D665F]">
                    Jawaban: <span className="font-jp font-bold">{current.quiz.correctAnswer}</span>
                  </p>
                </div>
              </div>
              {isCorrect && lastXp > 0 && (
                <span className="rounded-full bg-[#FEF3DC] px-2.5 py-1 text-xs font-extrabold text-[#A66200]">
                  +{lastXp} XP
                </span>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-[#FAF8F3] px-3 py-2.5">
              <p className="font-jp text-sm font-bold text-[#1D231F]">
                {current.quiz.completedJp}
              </p>
              <button
                type="button"
                onClick={() =>
                  speakJapanese(current.quiz.completedKana, {
                    enabled: soundEnabled,
                    rate: 0.9,
                  })
                }
                aria-label="Dengar kalimat lengkap"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E8F5ED] text-[#0B6335]"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-[#4F5852]">
              {current.quiz.explanation}
            </p>

            <button
              type="button"
              onClick={handleNext}
              className={`mt-4 w-full rounded-2xl py-3.5 text-base font-bold text-white ${
                isCorrect
                  ? 'btn-primary-tactile bg-[#0B733E]'
                  : 'btn-wrong-tactile bg-[#D1382D]'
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
