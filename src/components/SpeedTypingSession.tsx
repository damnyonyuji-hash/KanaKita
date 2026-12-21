import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Flame,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ALL_KANA,
  getKanaByGroup,
  getKanaByScript,
} from '../data/kana';
import {
  KanaItem,
  SpeedTypingConfig,
  SpeedTypingScope,
} from '../types';
import {
  playCompleteSound,
  playCorrectSound,
  playTapSound,
  playWrongSound,
  speakJapanese,
} from '../utils/audio';
import { evaluateTypingInput } from '../utils/romaji';

interface SpeedTypingSessionProps {
  config: SpeedTypingConfig;
  soundEnabled: boolean;
  bestKpm: number;
  onToggleSound: () => void;
  onRecordResult: (
    item: KanaItem,
    correct: boolean,
    xpEarned: number,
    newStreak: number
  ) => void;
  onFinishSession: (summary: {
    kpm: number;
    correct: number;
    skipped: number;
    bonusXp: number;
    elapsedSec: number;
  }) => void;
  onExit: () => void;
}

interface PastEntry {
  item: KanaItem;
  status: 'correct' | 'skipped';
}

function buildPool(scope: SpeedTypingScope, customItems?: KanaItem[]): KanaItem[] {
  if (customItems && customItems.length > 0) return customItems;
  switch (scope) {
    case 'hiragana-basic':
      return getKanaByGroup('hiragana', 'basic');
    case 'katakana-basic':
      return getKanaByGroup('katakana', 'basic');
    case 'dakuten-yoon':
      return ALL_KANA.filter((k) => k.group === 'dakuten' || k.group === 'yoon');
    case 'hiragana-all':
      return getKanaByScript('hiragana');
    case 'katakana-all':
      return getKanaByScript('katakana');
    case 'mixed':
    default:
      return [
        ...getKanaByGroup('hiragana', 'basic'),
        ...getKanaByGroup('katakana', 'basic'),
      ];
  }
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeQueue(pool: KanaItem[], count = 80): KanaItem[] {
  const result: KanaItem[] = [];
  while (result.length < count) {
    const batch = shuffle(pool);
    // Avoid immediate duplicate at batch boundary
    if (
      result.length > 0 &&
      batch.length > 1 &&
      batch[0].char === result[result.length - 1].char
    ) {
      [batch[0], batch[1]] = [batch[1], batch[0]];
    }
    result.push(...batch);
  }
  return result.slice(0, count);
}

const SCOPE_LABELS: Record<SpeedTypingScope, string> = {
  'hiragana-basic': 'Hiragana Dasar',
  'katakana-basic': 'Katakana Dasar',
  'dakuten-yoon': 'Dakuten & Yōon',
  'hiragana-all': 'Hiragana Lengkap',
  'katakana-all': 'Katakana Lengkap',
  mixed: 'Campuran Dasar',
};

export function SpeedTypingSession({
  config,
  soundEnabled,
  bestKpm,
  onToggleSound,
  onRecordResult,
  onFinishSession,
  onExit,
}: SpeedTypingSessionProps) {
  const [pool, setPool] = useState<KanaItem[]>(() =>
    buildPool(config.scope, config.customItems)
  );
  const [queue, setQueue] = useState<KanaItem[]>(() =>
    makeQueue(buildPool(config.scope, config.customItems), 100)
  );
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState<PastEntry[]>([]);
  const [input, setInput] = useState('');
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [missedCount, setMissedCount] = useState(0);
  const [typos, setTypos] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [xpEarnedTotal, setXpEarnedTotal] = useState(0);
  const [tileFlash, setTileFlash] = useState<'none' | 'correct' | 'wrong' | 'skip'>(
    'none'
  );
  const [inputShake, setInputShake] = useState(false);
  const [isNewRecord, setIsNewRecord] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const startTimeMsRef = useRef<number | null>(null);
  const finalizedRef = useRef(false);

  const currentItem = queue[index];
  const hasLimit = config.duration > 0;
  const remainingSec = hasLimit ? Math.max(0, config.duration - elapsedSec) : elapsedSec;

  // Compute KPM smoothly
  const computedKpm = useMemo(() => {
    const secs = Math.max(elapsedSec, started ? 1 : 0);
    if (secs <= 0 || correctCount === 0) return 0;
    return Math.round((correctCount / secs) * 60);
  }, [correctCount, elapsedSec, started]);

  const finishNow = useCallback(
    (finalCorrect: number, finalSkipped: number, finalElapsed: number) => {
      if (finalizedRef.current) return;
      finalizedRef.current = true;
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }

      const secs = Math.max(finalElapsed, 1);
      const kpm = finalCorrect > 0 ? Math.round((finalCorrect / secs) * 60) : 0;
      const newRec = hasLimit && kpm > bestKpm && finalCorrect >= 3;
      setIsNewRecord(newRec);
      setFinished(true);
      playCompleteSound(finalCorrect > 0, soundEnabled);

      const bonusXp = newRec ? 25 : finalCorrect >= 10 ? 10 : 0;
      onFinishSession({
        kpm,
        correct: finalCorrect,
        skipped: finalSkipped,
        bonusXp,
        elapsedSec: Math.round(secs),
      });
    },
    [bestKpm, hasLimit, onFinishSession, soundEnabled]
  );

  // Start ticker on first keystroke
  const ensureStarted = useCallback(() => {
    if (started || finished) return;
    setStarted(true);
    startTimeMsRef.current = Date.now();
  }, [started, finished]);

  useEffect(() => {
    if (!started || finished) return;
    timerRef.current = window.setInterval(() => {
      const elapsed = (Date.now() - (startTimeMsRef.current || Date.now())) / 1000;
      if (hasLimit && elapsed >= config.duration) {
        setElapsedSec(config.duration);
        finishNow(correctCount, missedCount, config.duration);
      } else {
        setElapsedSec(elapsed);
      }
    }, 100);
    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [
    started,
    finished,
    hasLimit,
    config.duration,
    correctCount,
    missedCount,
    finishNow,
  ]);

  // Extend infinite conveyor ribbon when approaching end
  useEffect(() => {
    if (queue.length - index < 15) {
      setQueue((prev) => [...prev, ...makeQueue(pool, 60)]);
    }
  }, [index, queue.length, pool]);

  // Auto-focus input on mount / restart
  useEffect(() => {
    if (!finished) {
      const t = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [finished]);

  const handleRestart = (overridePool?: KanaItem[]) => {
    playTapSound(soundEnabled);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const nextPool = overridePool && overridePool.length > 0 ? overridePool : pool;
    setPool(nextPool);
    setQueue(makeQueue(nextPool, 100));
    setIndex(0);
    setHistory([]);
    setInput('');
    setStarted(false);
    setFinished(false);
    setElapsedSec(0);
    setCorrectCount(0);
    setMissedCount(0);
    setTypos(0);
    setStreak(0);
    setBestStreak(0);
    setXpEarnedTotal(0);
    setTileFlash('none');
    setIsNewRecord(false);
    startTimeMsRef.current = null;
    finalizedRef.current = false;
    window.setTimeout(() => inputRef.current?.focus(), 40);
  };

  const triggerSkip = useCallback(() => {
    if (!currentItem || finished) return;
    ensureStarted();
    playWrongSound(soundEnabled);
    setHistory((prev) => [...prev, { item: currentItem, status: 'skipped' }]);
    setMissedCount((prev) => prev + 1);
    setStreak(0);
    setInput('');
    setTileFlash('skip');
    setIndex((prev) => prev + 1);
    onRecordResult(currentItem, false, 0, 0);
    window.setTimeout(() => setTileFlash('none'), 180);
    inputRef.current?.focus();
  }, [currentItem, finished, ensureStarted, soundEnabled, onRecordResult]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (finished || !currentItem) return;
    const raw = e.target.value;

    // Spacebar skips immediately (works reliably on both desktop & Android IME keyboards!)
    if (raw.includes(' ')) {
      triggerSkip();
      return;
    }

    ensureStarted();
    const cleaned = raw.toLowerCase().replace(/[^a-z]/g, '');
    if (!cleaned) {
      setInput('');
      return;
    }

    const result = evaluateTypingInput(cleaned, currentItem);

    if (result === 'exact') {
      const nextStreak = streak + 1;
      const xp = nextStreak >= 5 ? 8 : 5;
      playCorrectSound(Math.min(nextStreak, 8), soundEnabled);
      if (config.speakOnCorrect && soundEnabled) {
        speakJapanese(currentItem.char, { rate: 1.05, enabled: true });
      }
      setHistory((prev) => [...prev, { item: currentItem, status: 'correct' }]);
      setCorrectCount((prev) => prev + 1);
      setStreak(nextStreak);
      setBestStreak((prev) => Math.max(prev, nextStreak));
      setXpEarnedTotal((prev) => prev + xp);
      setInput('');
      setTileFlash('correct');
      setIndex((prev) => prev + 1);
      onRecordResult(currentItem, true, xp, nextStreak);
      window.setTimeout(() => setTileFlash('none'), 160);
    } else if (result === 'prefix') {
      setInput(cleaned);
    } else {
      // Wrong keystroke: quick tactile shake & trim last bad character so rhythm stays fluid!
      setTypos((prev) => prev + 1);
      setTileFlash('wrong');
      setInputShake(true);
      playWrongSound(soundEnabled);
      // Keep valid prefix before the wrong key so user doesn't have to retype
      const fallback = cleaned.slice(0, -1);
      setInput(
        evaluateTypingInput(fallback, currentItem) === 'prefix' ? fallback : ''
      );
      window.setTimeout(() => {
        setInputShake(false);
        setTileFlash('none');
      }, 220);
    }
  };

  const handleEndSession = () => {
    finishNow(correctCount, missedCount, elapsedSec);
  };

  const missedItems = useMemo(() => {
    const map = new Map<string, KanaItem>();
    history.forEach((h) => {
      if (h.status === 'skipped') map.set(h.item.id, h.item);
    });
    return Array.from(map.values());
  }, [history]);

  // Finished speed results screen
  if (finished) {
    const totalAttempted = correctCount + missedCount;
    const accuracy =
      totalAttempted > 0
        ? Math.round((correctCount / totalAttempted) * 100)
        : 0;
    const bonusXp = isNewRecord ? 25 : correctCount >= 10 ? 10 : 0;

    return (
      <div className="pb-safe-badge min-h-dvh bg-[#FAF8F3] px-3.5 pt-6 sm:px-6 sm:pt-14">
        <div className="animate-card-enter mx-auto max-w-lg">
          <div className="rounded-[24px] border border-[#EAE5DA] bg-white px-4 py-6 text-center sm:rounded-[28px] sm:px-8 sm:py-8">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F5ED] text-[#0B733E] sm:h-16 sm:w-16">
              <Trophy className="h-7 w-7 sm:h-8 sm:w-8" />
            </div>

            {isNewRecord && (
              <p className="animate-pop mt-3 inline-flex items-center gap-1 rounded-full bg-[#FEF3DC] px-3 py-1 text-xs font-bold text-[#A66200]">
                Rekor kecepatan baru!
              </p>
            )}

            <h1 className="mt-3 text-xl font-extrabold tracking-tight text-[#1D231F] sm:text-3xl">
              {computedKpm} <span className="text-base font-bold text-[#5D665F] sm:text-xl">huruf/menit</span>
            </h1>
            <p className="mt-1 text-xs text-[#5D665F] sm:text-sm">
              {SCOPE_LABELS[config.scope]} ·{' '}
              {hasLimit ? `${config.duration} detik` : `${Math.round(elapsedSec)} detik`}
              {bestKpm > 0 && ` · Rekor terbaik ${Math.max(bestKpm, computedKpm)}/mnt`}
            </p>

            {/* 4-metric grid */}
            <div className="mt-6 grid grid-cols-2 divide-x divide-[#EAE5DA] overflow-hidden rounded-2xl border border-[#EAE5DA] bg-[#FAF8F3] tabular-nums sm:grid-cols-4">
              <div className="px-2 py-3.5">
                <p className="text-[11px] font-medium text-[#7A827C]">Benar</p>
                <p className="mt-0.5 text-xl font-extrabold text-[#0B733E]">
                  {correctCount}
                </p>
              </div>
              <div className="px-2 py-3.5">
                <p className="text-[11px] font-medium text-[#7A827C]">Terlewat</p>
                <p className="mt-0.5 text-xl font-extrabold text-[#C9372C]">
                  {missedCount}
                </p>
              </div>
              <div className="border-t border-[#EAE5DA] px-2 py-3.5 sm:border-t-0">
                <p className="text-[11px] font-medium text-[#7A827C]">Akurasi</p>
                <p className="mt-0.5 text-xl font-extrabold text-[#1D231F]">
                  {accuracy}%
                </p>
              </div>
              <div className="border-t border-[#EAE5DA] px-2 py-3.5 sm:border-t-0">
                <p className="text-[11px] font-medium text-[#7A827C]">XP</p>
                <p className="mt-0.5 text-xl font-extrabold text-[#A66200]">
                  +{xpEarnedTotal + bonusXp}
                </p>
              </div>
            </div>

            {(bestStreak >= 2 || typos > 0) && (
              <p className="mt-3 text-xs tabular-nums text-[#7A827C]">
                Streak terbaik: <strong className="text-[#1D231F]">{bestStreak}</strong>
                {typos > 0 && (
                  <>
                    {' '}
                    · Salah ketik: <strong className="text-[#1D231F]">{typos}</strong>
                  </>
                )}
              </p>
            )}

            {/* Missed / skipped kana list */}
            {missedItems.length > 0 && (
              <div className="mt-6 text-left">
                <p className="mb-2.5 text-xs font-semibold text-[#5D665F]">
                  Huruf yang dilewati ({missedItems.length}) — ketuk untuk dengar
                </p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {missedItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => speakJapanese(item.char, { enabled: soundEnabled })}
                      className="btn-tactile flex items-center justify-between rounded-xl border border-[#EAE5DA] bg-white px-2.5 py-2 hover:border-[#0B733E]"
                    >
                      <span className="flex items-baseline gap-1.5">
                        <span className="font-jp text-xl font-medium text-[#1D231F]">
                          {item.char}
                        </span>
                        <span className="text-[11px] font-semibold text-[#5D665F]">
                          {item.romaji}
                        </span>
                      </span>
                      <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#0B733E]" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-7 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => handleRestart(buildPool(config.scope, config.customItems))}
                className="btn-primary-tactile inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0B733E] py-3.5 text-sm font-bold text-white sm:text-base"
              >
                <RotateCcw className="h-4 w-4" />
                Main lagi
              </button>

              {missedItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleRestart(missedItems)}
                  className="btn-tactile w-full rounded-2xl border border-[#0B733E] bg-[#E8F5ED] py-3 text-sm font-bold text-[#0B6335]"
                >
                  Latih huruf yang terlewat ({missedItems.length})
                </button>
              )}

              <button
                type="button"
                onClick={onExit}
                className="btn-tactile w-full rounded-2xl border border-[#EAE5DA] bg-white py-3 text-sm font-semibold text-[#1D231F] hover:bg-[#FAF8F3]"
              >
                Kembali
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Conveyor ribbon slots relative to current index
  const prevEntry = index > 0 ? history[index - 1] : null;
  const prev2Entry = index > 1 ? history[index - 2] : null;
  const next1 = queue[index + 1];
  const next2 = queue[index + 2];
  const next3 = queue[index + 3];

  const timerRatio = hasLimit ? Math.max(0, Math.min(1, remainingSec / config.duration)) : 1;
  const timerUrgent = hasLimit && remainingSec <= 5 && started;
  const timerWarn = hasLimit && remainingSec <= 10 && remainingSec > 5 && started;

  const activeBoxClass =
    tileFlash === 'correct'
      ? 'border-[#0B733E] bg-[#0B733E] text-white scale-105'
      : tileFlash === 'wrong'
      ? 'animate-shake border-[#D1382D] bg-[#FDECE9] text-[#C9372C]'
      : tileFlash === 'skip'
      ? 'border-[#E0DACD] bg-[#F4F1EA] text-[#8C928B]'
      : 'border-[#0B733E] bg-[#F2FBF5] text-[#1D231F]';

  return (
    <div className="flex min-h-dvh flex-col bg-[#FAF8F3]">
      {/* Minimal top HUD matching the screenshot */}
      <header className="mx-auto w-full max-w-xl px-4 pt-4 sm:pt-7">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2 text-xs font-semibold tabular-nums text-[#5D665F] sm:text-sm">
            <button
              type="button"
              onClick={onExit}
              aria-label="Tutup tes ketik cepat"
              className="mr-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#EAE5DA] bg-white text-[#5D665F] transition-colors hover:text-[#1D231F]"
            >
              <X className="h-4 w-4" />
            </button>
            <span className="truncate">
              <strong className="text-[#0B733E]">{correctCount}</strong> benar
              <span aria-hidden="true" className="mx-1.5 text-[#CFC7B7]">
                ·
              </span>
              <strong className={missedCount > 0 ? 'text-[#C9372C]' : 'text-[#5D665F]'}>
                {missedCount}
              </strong>{' '}
              lewat
            </span>
            {streak >= 2 && (
              <span className="animate-pop hidden items-center gap-0.5 rounded-full bg-[#FFEAE6] px-2 py-0.5 text-[11px] font-bold text-[#C9372C] sm:inline-flex">
                <Flame className="h-3 w-3 fill-current" />
                {streak}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2 tabular-nums">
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
            <span
              className={`min-w-[38px] text-right text-sm font-extrabold sm:text-base ${
                timerUrgent
                  ? 'text-[#D1382D]'
                  : timerWarn
                  ? 'text-[#A66200]'
                  : 'text-[#1D231F]'
              }`}
            >
              {Math.ceil(remainingSec)}d
            </span>
          </div>
        </div>

        {/* Sleek horizontal timer bar */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#E8E3D9]">
          <div
            className={`h-full rounded-full transition-all duration-100 ${
              timerUrgent
                ? 'bg-[#D1382D]'
                : timerWarn
                ? 'bg-[#F59E0B]'
                : 'bg-[#0B733E]'
            }`}
            style={{ width: `${hasLimit ? timerRatio * 100 : 100}%` }}
          />
        </div>

        {/* Quiet subtitle + live KPM on mobile */}
        <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-[#7A827C]">
          <span>
            Ketik Cepat · {SCOPE_LABELS[config.scope]}
            {streak >= 2 && (
              <span className="ml-1.5 inline-flex items-center gap-0.5 font-bold text-[#C9372C] sm:hidden">
                · {streak} streak
              </span>
            )}
          </span>
          <span className="tabular-nums">
            {started ? `${computedKpm} huruf/mnt` : hasLimit ? 'Mulai saat mengetik' : 'Mode santai'}
          </span>
        </div>
      </header>

      {/* Main conveyor stage + typing box kept compact for mobile keyboards */}
      <main className="pb-safe-badge mx-auto flex w-full max-w-xl flex-1 flex-col px-4 pt-4 sm:pt-7">
        {/* Horizontal Conveyor Card (faithful to screenshot!) */}
        <div
          onClick={() => {
            inputRef.current?.focus();
            if (currentItem) {
              speakJapanese(currentItem.char, { enabled: soundEnabled });
            }
          }}
          className="relative cursor-text overflow-hidden rounded-[26px] border border-[#EAE5DA] bg-white px-2 py-7 sm:rounded-[28px] sm:py-12"
        >
          {/* Edge fade masks */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-white via-white/80 to-transparent sm:w-16"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-white via-white/80 to-transparent sm:w-16"
          />

          <div className="flex items-center justify-center">
            {/* Far left past tile */}
            <div className="hidden w-16 shrink-0 flex-col items-center justify-center opacity-25 sm:flex">
              {prev2Entry && (
                <span className="font-jp text-3xl font-medium text-[#5D665F]">
                  {prev2Entry.item.char}
                </span>
              )}
            </div>

            {/* Immediate past tile (shows green check or skipped romaji) */}
            <div className="flex w-[64px] shrink-0 flex-col items-center justify-center sm:w-20">
              {prevEntry && (
                <div className="animate-card-enter flex flex-col items-center">
                  <span
                    className={`font-jp text-3xl font-medium leading-none sm:text-4xl ${
                      prevEntry.status === 'correct'
                        ? 'text-[#0B733E]/55'
                        : 'text-[#C9372C]/70'
                    }`}
                  >
                    {prevEntry.item.char}
                  </span>
                  {prevEntry.status === 'correct' ? (
                    <span className="mt-1.5 inline-flex items-center text-[10px] font-bold text-[#0B733E]/70">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                  ) : (
                    <span className="mt-1 text-[11px] font-bold text-[#C9372C]">
                      {prevEntry.item.romaji}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Active CENTER focused tile */}
            <div className="mx-2 flex shrink-0 items-center justify-center sm:mx-4">
              <div
                key={`${index}-${currentItem?.id}`}
                className={`animate-card-enter flex h-[96px] w-[96px] items-center justify-center rounded-[22px] border-2 shadow-[0_4px_0_rgba(11,115,62,0.12)] transition-all duration-100 sm:h-[116px] sm:w-[116px] sm:rounded-[26px] ${activeBoxClass}`}
              >
                <span className="font-jp text-5xl font-medium leading-none sm:text-[60px]">
                  {currentItem?.char}
                </span>
              </div>
            </div>

            {/* Upcoming 1 */}
            <div className="flex w-[64px] shrink-0 flex-col items-center justify-center opacity-70 sm:w-20">
              {next1 && (
                <span className="font-jp text-3xl font-medium leading-none text-[#444C46] sm:text-4xl">
                  {next1.char}
                </span>
              )}
            </div>

            {/* Upcoming 2 */}
            <div className="flex w-12 shrink-0 flex-col items-center justify-center opacity-35 sm:w-16">
              {next2 && (
                <span className="font-jp text-2xl font-medium leading-none text-[#5D665F] sm:text-3xl">
                  {next2.char}
                </span>
              )}
            </div>

            {/* Upcoming 3 (desktop wide ribbon) */}
            <div className="hidden w-12 shrink-0 flex-col items-center justify-center opacity-15 sm:flex">
              {next3 && (
                <span className="font-jp text-2xl font-medium leading-none text-[#5D665F]">
                  {next3.char}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Typing Input Box matching screenshot */}
        <div className="mt-4 sm:mt-5">
          <div className={inputShake ? 'animate-shake' : ''}>
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={handleInputChange}
              placeholder="ketik romaji · spasi untuk lewati"
              autoFocus
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              inputMode="text"
              enterKeyHint="next"
              aria-label="Ketik bacaan romaji huruf Jepang"
              className={`w-full rounded-2xl border-2 bg-white px-4 py-3.5 text-center text-lg font-bold tracking-wider text-[#1D231F] placeholder:text-sm placeholder:font-medium placeholder:tracking-normal placeholder:text-[#A4ABA5] focus:outline-none sm:py-4 sm:text-xl ${
                tileFlash === 'wrong'
                  ? 'border-[#D1382D] bg-[#FDECE9]/40'
                  : tileFlash === 'correct'
                  ? 'border-[#0B733E] bg-[#F2FBF5]'
                  : 'border-[#EAE5DA] focus:border-[#0B733E]'
              }`}
            />
          </div>
        </div>

        {/* Quick controls matching screenshot: Restart + End session */}
        <div className="mt-5 flex flex-col items-center gap-3.5 sm:mt-7 sm:gap-4">
          <button
            type="button"
            onClick={() => handleRestart()}
            className="btn-tactile inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#0B733E] bg-white py-3 text-sm font-bold text-[#0B733E] hover:bg-[#F2FBF5] sm:py-3.5 sm:text-base"
          >
            <RotateCcw className="h-4 w-4" />
            Ulangi
          </button>

          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={triggerSkip}
              className="text-xs font-semibold text-[#5D665F] transition-colors hover:text-[#1D231F] sm:hidden"
            >
              Lewati huruf
            </button>
            <button
              type="button"
              onClick={handleEndSession}
              className="text-sm font-semibold text-[#D1382D] transition-colors hover:text-[#A5281F]"
            >
              Akhiri sesi
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
