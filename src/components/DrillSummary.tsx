import { CheckCircle2, RotateCcw, Volume2, ArrowRight, Trophy } from 'lucide-react';
import { ActiveDrillConfig, DrillAnswerRecord, KanaItem } from '../types';
import { speakJapanese } from '../utils/audio';

interface DrillSummaryProps {
  config: ActiveDrillConfig;
  records: DrillAnswerRecord[];
  elapsedMs: number;
  soundEnabled: boolean;
  onRetryMissed: (missedItems: KanaItem[]) => void;
  onNextLesson?: () => void;
  nextLessonLabel?: string;
  onReplay: () => void;
  onBackHome: () => void;
}

export function DrillSummary({
  config,
  records,
  elapsedMs,
  soundEnabled,
  onRetryMissed,
  onNextLesson,
  nextLessonLabel,
  onReplay,
  onBackHome,
}: DrillSummaryProps) {
  const firstPass = records.filter((r) => !r.question.isRetry);
  const correctCount = firstPass.filter((r) => r.correct).length;
  const totalCount = Math.max(firstPass.length, 1);
  const accuracy = Math.round((correctCount / totalCount) * 100);
  const isTestOut = config.kind === 'testout' || config.kind === 'writing-test';
  const passed = isTestOut
    ? accuracy >= (config.passThreshold ?? 0.8) * 100
    : accuracy >= 70;
  const bonusXp = passed && config.rowKeys && config.rowKeys.length > 0 ? (config.kind === 'testout' ? 50 : config.kind === 'writing-test' ? 35 : 20) : 0;
  const totalXp = records.reduce((sum, r) => sum + r.xpEarned, 0) + bonusXp;
  const totalSeconds = Math.max(1, Math.round(elapsedMs / 1000));
  const avgSec = (totalSeconds / Math.max(records.length, 1)).toFixed(1);

  const missedMap = new Map<string, KanaItem>();
  firstPass.forEach((r) => {
    if (!r.correct) missedMap.set(r.question.target.id, r.question.target);
  });
  const missedItems = Array.from(missedMap.values());

  return (
    <div className="pb-safe-badge min-h-dvh bg-[#FAF8F3] px-3.5 pt-6 sm:px-6 sm:pt-16">
      <div className="animate-card-enter mx-auto max-w-lg">
        <div className="rounded-[24px] border border-[#EAE5DA] bg-white px-4 py-6 text-center sm:rounded-[28px] sm:px-8 sm:py-8">
          <div
            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full sm:h-16 sm:w-16 ${
              passed ? 'bg-[#E8F5ED] text-[#0B733E]' : 'bg-[#FDECE9] text-[#D1382D]'
            }`}
          >
            {isTestOut ? (
              <Trophy className="h-7 w-7 sm:h-8 sm:w-8" />
            ) : (
              <CheckCircle2 className="h-7 w-7 sm:h-8 sm:w-8" />
            )}
          </div>

          <p className="font-jp mt-4 text-sm font-semibold text-[#0B733E] sm:mt-5">
            {accuracy === 100
              ? '完璧！お疲れさま！'
              : passed
              ? 'お疲れさま！'
              : 'よく頑張った！'}
          </p>
          <h1 className="mt-1 text-xl font-extrabold tracking-tight text-[#1D231F] sm:text-3xl">
            {isTestOut
              ? passed
                ? 'Tes langsung lulus!'
                : 'Belum lolos, coba lagi ya'
              : 'Latihan selesai'}
          </h1>
          <p className="mt-1.5 text-xs text-[#5D665F] sm:mt-2 sm:text-sm">
            {config.title} · {config.subtitle}
          </p>

          {/* Clean unboxed tabular stats row */}
          <div className="mt-6 grid grid-cols-3 divide-x divide-[#EAE5DA] rounded-2xl border border-[#EAE5DA] bg-[#FAF8F3] py-3.5 tabular-nums sm:mt-7 sm:py-4">
            <div className="px-1">
              <p className="text-[11px] font-medium text-[#7A827C] sm:text-xs">Akurasi</p>
              <p
                className={`mt-1 text-xl font-extrabold sm:text-2xl ${
                  passed ? 'text-[#0B733E]' : 'text-[#C9372C]'
                }`}
              >
                {accuracy}%
              </p>
            </div>
            <div className="px-1">
              <p className="text-[11px] font-medium text-[#7A827C] sm:text-xs">XP Didapat</p>
              <p className="mt-1 text-xl font-extrabold text-[#A66200] sm:text-2xl">
                +{totalXp}
              </p>
            </div>
            <div className="px-1">
              <p className="text-[11px] font-medium text-[#7A827C] sm:text-xs">Rata-rata</p>
              <p className="mt-1 text-xl font-extrabold text-[#1D231F] sm:text-2xl">
                {avgSec}d
              </p>
            </div>
          </div>

          {config.kind === 'testout' && passed && (
            <p className="mt-5 rounded-xl bg-[#E8F5ED] px-4 py-3 text-xs font-medium text-[#0B6335]">
              Semua baris yang diuji telah ditandai dikuasai di tabel kana kamu.
            </p>
          )}
          {config.kind === 'writing-test' && passed && (
            <p className="mt-5 rounded-xl bg-[#E8F5ED] px-4 py-3 text-xs font-medium text-[#0B6335]">
              Bagus sekali! Tulisan tanganmu sudah makin rapi dan tepat.
            </p>
          )}

          {/* Missed letters list for fast review */}
          {missedItems.length > 0 && (
            <div className="mt-7 text-left">
              <p className="mb-3 text-xs font-semibold text-[#5D665F]">
                Huruf yang perlu dimantapkan ({missedItems.length})
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {missedItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      speakJapanese(item.char, { enabled: soundEnabled })
                    }
                    className="btn-tactile flex items-center justify-between rounded-xl border border-[#EAE5DA] bg-white px-3 py-2.5 hover:border-[#0B733E]"
                  >
                    <span className="flex items-baseline gap-2">
                      <span className="font-jp text-2xl font-medium text-[#1D231F]">
                        {item.char}
                      </span>
                      <span className="text-xs font-semibold text-[#5D665F]">
                        {item.romaji}
                      </span>
                    </span>
                    <Volume2 className="h-3.5 w-3.5 text-[#0B733E]" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="mt-8 flex flex-col gap-3">
            {onNextLesson && passed && (
              <button
                type="button"
                onClick={onNextLesson}
                className="btn-primary-tactile inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0B733E] py-3.5 text-base font-bold text-white"
              >
                {nextLessonLabel || 'Lanjut pelajaran berikutnya'}
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            {missedItems.length > 0 && (
              <button
                type="button"
                onClick={() => onRetryMissed(missedItems)}
                className={`btn-tactile inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold ${
                  onNextLesson && passed
                    ? 'border border-[#0B733E] bg-[#E8F5ED] text-[#0B6335]'
                    : 'btn-primary-tactile bg-[#0B733E] text-white'
                }`}
              >
                <RotateCcw className="h-4 w-4" />
                Ulangi huruf yang salah ({missedItems.length})
              </button>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onReplay}
                className="btn-tactile rounded-2xl border border-[#EAE5DA] bg-white py-3 text-sm font-semibold text-[#1D231F] hover:bg-[#FAF8F3]"
              >
                Latih lagi
              </button>
              <button
                type="button"
                onClick={onBackHome}
                className="btn-tactile rounded-2xl border border-[#EAE5DA] bg-white py-3 text-sm font-semibold text-[#1D231F] hover:bg-[#FAF8F3]"
              >
                Kembali
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
