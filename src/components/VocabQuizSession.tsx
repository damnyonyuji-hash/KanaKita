import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Flame,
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

interface VocabQuizSessionProps {
  config: VocabQuizConfig;
  initialXp: number;
  initialStreak: number;
  soundEnabled: boolean;
  showKanji: boolean;
  showRomaji: boolean;
  onToggleSound: () => void;
  onAnswer: (item: VocabItem, correct: boolean, xpEarned: number, newStreak: number) => void;
  onComplete: (passedIds: string[], bonusXp: number) => void;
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
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<{ q: VocabQuizQuestion; correct: boolean }[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [displayXp, setDisplayXp] = useState(initialXp);
  const [streak, setStreak] = useState(initialStreak);
  const [lastXp, setLastXp] = useState(0);
  const [praise, setPraise] = useState(PRAISE_CORRECT[0]);
  const [finished, setFinished] = useState(false);

  const current = config.questions[index];
  const answered = selectedId !== null;

  const displayJp = useCallback(
    (item: VocabItem) => (showKanji && item.kanji ? item.kanji : item.kana),
    [showKanji]
  );

  // Auto-play audio for listening & JP→ID questions
  useEffect(() => {
    if (!current || finished) return;
    if (current.mode === 'listening' || current.mode === 'jp-to-id') {
      const t = window.setTimeout(() => {
        speakJapanese(current.target.kana, { enabled: soundEnabled });
      }, 150);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [current, finished, soundEnabled]);

  const submitOption = useCallback(
    (optionId: string) => {
      if (answered || !current || finished) return;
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
      const correctIds = results.filter((r) => r.correct).map((r) => r.q.target.id);
      const passed = correctIds.length / Math.max(config.questions.length, 1) >= 0.7;
      const bonusXp = passed ? 25 : 0;
      playCompleteSound(passed, soundEnabled);
      onComplete(correctIds, bonusXp);
      setFinished(true);
      return;
    }
    setSelectedId(null);
    setIsCorrect(null);
    setIndex((prev) => prev + 1);
  }, [index, config.questions.length, results, soundEnabled, onComplete]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onExit();
        return;
      }
      if (finished) return;
      if (!answered) {
        const d = Number(e.key);
        if (d >= 1 && d <= 4 && current?.options[d - 1]) {
          e.preventDefault();
          submitOption(current.options[d - 1].id);
        } else if (e.key.toLowerCase() === 'r' || e.key === ' ') {
          e.preventDefault();
          speakJapanese(current.target.kana, { enabled: soundEnabled });
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [answered, finished, current, submitOption, handleNext, soundEnabled, onExit]);

  if (finished) {
    const correctCount = results.filter((r) => r.correct).length;
    const accuracy = Math.round(
      (correctCount / Math.max(results.length, 1)) * 100
    );
    const bonusXp = accuracy >= 70 ? 25 : 0;
    const earnedXp = displayXp - initialXp + bonusXp;
    const missed = results.filter((r) => !r.correct).map((r) => r.q.target);

    return (
      <div className="min-h-dvh bg-[#FAF8F3] px-3.5 py-6 sm:px-6 sm:py-14">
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
  const modeLabel = isListening
    ? 'MENDENGAR'
    : isIdToJp
    ? 'BAHASA JEPANG'
    : 'ARTI KATA';
  const promptChip = isListening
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

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-between px-3.5 pb-6 pt-4 sm:px-6 sm:pt-7">
        <div
          key={current.id}
          className="animate-card-enter flex min-h-[200px] flex-1 flex-col items-center justify-center rounded-[24px] border border-[#EAE5DA] bg-white px-5 py-7 text-center sm:min-h-[260px] sm:flex-none sm:rounded-[28px]"
        >
          <span className="rounded-full bg-[#E8F5ED] px-3.5 py-1.5 text-[11px] font-semibold text-[#0B6335] sm:text-xs">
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
          ) : isIdToJp ? (
            <div className="my-6">
              <p className="text-2xl font-extrabold text-[#1D231F] sm:text-4xl">
                {current.target.meaning}
              </p>
              <p className="mt-1.5 text-xs font-medium text-[#7A827C]">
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
            onClick={() =>
              speakJapanese(current.target.kana, { enabled: soundEnabled })
            }
            className="inline-flex items-center gap-2 rounded-full bg-[#E8F5ED] px-4 py-2 text-xs font-semibold text-[#0B6335] hover:bg-[#D7EEE0] sm:text-sm"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Putar audio
          </button>
        </div>

        <div
          className={`mt-4 grid grid-cols-1 gap-2.5 sm:mt-6 sm:grid-cols-2 sm:gap-3.5 ${
            answered ? 'pb-56 sm:pb-48' : 'pb-safe'
          }`}
        >
          {current.options.map((opt, idx) => {
            const isSel = selectedId === opt.id;
            const isTgt = opt.id === current.target.id;

            let cls =
              'btn-tactile border-2 border-[#E2DDD2] bg-white text-[#1D231F] hover:border-[#C5BEB0]';
            if (answered) {
              if (isTgt) cls = 'btn-correct-tactile border-2 border-[#08582F] bg-[#0B733E] text-white';
              else if (isSel && !isCorrect)
                cls = 'btn-wrong-tactile animate-shake border-2 border-[#A5281F] bg-[#D1382D] text-white';
              else cls = 'border-2 border-[#EAE5DA] bg-[#F5F2EB] text-[#9BA29C] opacity-70';
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={answered}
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
      </main>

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
