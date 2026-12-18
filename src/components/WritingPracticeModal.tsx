import { useEffect, useState } from 'react';
import { ArrowRight, Check, Volume2, X } from 'lucide-react';
import { KanaItem } from '../types';
import {
  playCorrectSound,
  playTapSound,
  playWrongSound,
  speakJapanese,
} from '../utils/audio';
import { KanaTracingPad, TraceResult } from './KanaTracingPad';

interface WritingPracticeModalProps {
  items: KanaItem[];
  initialIndex?: number;
  soundEnabled: boolean;
  onClose: () => void;
}

export function WritingPracticeModal({
  items,
  initialIndex = 0,
  soundEnabled,
  onClose,
}: WritingPracticeModalProps) {
  const [idx, setIdx] = useState(initialIndex);
  const [result, setResult] = useState<TraceResult | null>(null);

  const item = items[idx] || items[0];

  useEffect(() => {
    setResult(null);
    if (item) {
      speakJapanese(item.char, { enabled: soundEnabled });
    }
  }, [idx, item, soundEnabled]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!item) return null;

  const handleGraded = (res: TraceResult) => {
    setResult(res);
    if (res.passed) {
      playCorrectSound(2, soundEnabled);
    } else {
      playWrongSound(soundEnabled);
    }
  };

  const hasNext = idx + 1 < items.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-[1px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up pb-safe-lg w-full max-w-md rounded-t-[28px] bg-[#FAF8F3] px-5 pt-4 shadow-2xl sm:rounded-[28px] sm:px-6 sm:pb-6 sm:pt-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.12em] text-[#7A827C]">
              LATIHAN MENULIS · {idx + 1}/{items.length}
            </p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="font-klee text-2xl font-semibold text-[#1D231F]">
                {item.char}
              </span>
              <span className="text-sm font-bold text-[#0B733E]">
                {item.romaji}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup latihan menulis"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#EAE5DA] bg-white text-[#5D665F] hover:text-[#1D231F]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Instruction chip matching Screenshot */}
        <div className="mt-4 flex justify-center">
          <span className="rounded-full bg-[#E8F5ED] px-4 py-1 text-xs font-semibold text-[#0B6335]">
            Ikuti garis hurufnya
          </span>
        </div>

        <div className="mt-4 flex justify-center">
          <KanaTracingPad
            char={item.char}
            romaji={item.romaji}
            initialShowGuide
            allowToggleGuide
            soundEnabled={soundEnabled}
            resultStatus={result ? (result.passed ? 'correct' : 'wrong') : 'none'}
            resultScore={result?.score ?? null}
            submitLabel="Selesai"
            onSubmit={handleGraded}
            compact
          />
        </div>

        {/* Inline tip or grade actions */}
        {result ? (
          <div className="mt-4 rounded-2xl border border-[#EAE5DA] bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                  result.passed ? 'text-[#0B733E]' : 'text-[#C9372C]'
                }`}
              >
                {result.passed ? (
                  <>
                    <Check className="h-4 w-4" strokeWidth={3} />
                    Rapi sekali! ({result.score}%)
                  </>
                ) : (
                  <>Hampir tepat ({result.score}%), coba ulangi</>
                )}
              </span>

              <button
                type="button"
                onClick={() =>
                  speakJapanese(item.exampleWord, { enabled: soundEnabled })
                }
                className="font-jp inline-flex items-center gap-1 text-xs font-semibold text-[#0B733E]"
              >
                {item.exampleWord}
                <Volume2 className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playTapSound(soundEnabled);
                  setResult(null);
                }}
                className="btn-tactile rounded-xl border border-[#EAE5DA] bg-[#FAF8F3] py-2.5 text-xs font-bold text-[#1D231F]"
              >
                Tulis ulang
              </button>
              <button
                type="button"
                onClick={() => {
                  playTapSound(soundEnabled);
                  if (hasNext) {
                    setIdx((prev) => prev + 1);
                  } else {
                    onClose();
                  }
                }}
                className="btn-primary-tactile inline-flex items-center justify-center gap-1 rounded-xl bg-[#0B733E] py-2.5 text-xs font-bold text-white"
              >
                {hasNext ? (
                  <>
                    Huruf berikutnya
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                ) : (
                  'Selesai'
                )}
              </button>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-center text-xs text-[#5D665F]">
            Tips: {item.tip}
          </p>
        )}
      </div>
    </div>
  );
}
