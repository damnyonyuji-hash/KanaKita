import { ArrowRight, Clock, Trophy } from 'lucide-react';
import { TimerLimit } from '../types';
import { playTapSound } from '../utils/audio';

export type TestScope =
  | 'hiragana-basic'
  | 'katakana-basic'
  | 'hiragana-all'
  | 'katakana-all'
  | 'mixed';

interface TestOutViewProps {
  timerLimit: TimerLimit;
  soundEnabled: boolean;
  onSelectTimer: (limit: TimerLimit) => void;
  onStartTest: (scope: TestScope) => void;
}

const TEST_OPTIONS: {
  id: TestScope;
  glyph: string;
  title: string;
  description: string;
  meta: string;
}[] = [
  {
    id: 'hiragana-basic',
    glyph: 'あ',
    title: 'Tes Langsung Hiragana Dasar',
    description: 'Uji seluruh 46 huruf dasar Hiragana sekaligus. Skor 80% ke atas menandai semua baris dasar dikuasai.',
    meta: '20 soal · Target 80%',
  },
  {
    id: 'katakana-basic',
    glyph: 'ア',
    title: 'Tes Langsung Katakana Dasar',
    description: 'Cocok kalau kamu sudah hafal Katakana dan ingin langsung lanjut ke dakuten atau campuran.',
    meta: '20 soal · Target 80%',
  },
  {
    id: 'hiragana-all',
    glyph: 'ぎゃ',
    title: 'Tes Lengkap Hiragana',
    description: 'Termasuk huruf dasar, dakuten (が–ぱ), dan gabungan yōon (きゃ–ぴょ).',
    meta: '20 soal · Target 80%',
  },
  {
    id: 'katakana-all',
    glyph: 'キャ',
    title: 'Tes Lengkap Katakana',
    description: 'Uji seluruh 104 kombinasi Katakana untuk memastikan bacaan kata serapan makin lancar.',
    meta: '20 soal · Target 80%',
  },
  {
    id: 'mixed',
    glyph: 'あア',
    title: 'Tantangan Campuran',
    description: 'Gabungan acak Hiragana dan Katakana dengan mode membaca, mendengar, dan tebak huruf.',
    meta: '20 soal · Target 80%',
  },
];

const TIMER_CHOICES: { value: TimerLimit; label: string; shortLabel: string }[] = [
  { value: 0, label: 'Tanpa batas', shortLabel: 'Tanpa batas' },
  { value: 10, label: '10 detik / soal', shortLabel: '10 dtk' },
  { value: 5, label: '5 detik / soal', shortLabel: '5 dtk' },
];

export function TestOutView({
  timerLimit,
  soundEnabled,
  onSelectTimer,
  onStartTest,
}: TestOutViewProps) {
  return (
    <main className="mx-auto w-full max-w-4xl px-3.5 pb-24 pt-5 sm:px-6 sm:pt-9 lg:px-8 lg:pb-14">
      <div className="border-b border-[#EAE5DA] pb-4 sm:pb-5">
        <h1 className="text-xl font-extrabold tracking-tight text-[#1D231F] sm:text-3xl">
          Tes Langsung
        </h1>
        <p className="mt-1 text-xs text-[#5D665F] sm:text-sm">
          Uji kemampuan Hiragana dan Katakana secara cepat untuk membuka status dikuasai sekaligus.
        </p>

        {/* Timer selector */}
        <div className="mt-4 flex flex-col gap-2 sm:mt-5 sm:flex-row sm:items-center sm:gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5D665F]">
            <Clock className="h-3.5 w-3.5" />
            Batas waktu:
          </span>
          <div className="grid w-full grid-cols-3 rounded-xl bg-[#EFECE3] p-1 sm:inline-flex sm:w-auto">
            {TIMER_CHOICES.map((choice) => (
              <button
                key={choice.value}
                type="button"
                onClick={() => {
                  playTapSound(soundEnabled);
                  onSelectTimer(choice.value);
                }}
                className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-all sm:px-3 sm:text-xs ${
                  timerLimit === choice.value
                    ? 'bg-white text-[#0B733E] shadow-sm'
                    : 'text-[#5D665F] hover:text-[#1D231F]'
                }`}
              >
                <span className="sm:hidden">{choice.shortLabel}</span>
                <span className="hidden sm:inline">{choice.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:mt-6 sm:grid-cols-2 sm:gap-4">
        {TEST_OPTIONS.map((opt, idx) => {
          const isWide = idx === TEST_OPTIONS.length - 1;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onStartTest(opt.id)}
              className={`btn-tactile group flex flex-col justify-between rounded-2xl border border-[#EAE5DA] bg-white p-4 text-left transition-colors hover:border-[#0B733E] sm:rounded-3xl sm:p-6 ${
                isWide ? 'sm:col-span-2 sm:flex-row sm:items-center sm:gap-6' : ''
              }`}
            >
              <div className="flex items-start gap-3 sm:gap-4">
                <span className="font-jp flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E8F5ED] text-lg font-bold text-[#0B733E] sm:h-14 sm:w-14 sm:text-xl">
                  {opt.glyph}
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-extrabold text-[#1D231F] group-hover:text-[#0B733E] sm:text-base">
                    {opt.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#5D665F]">
                    {opt.description}
                  </p>
                  <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#7A827C] sm:mt-2.5 sm:text-xs">
                    <Trophy className="h-3.5 w-3.5 shrink-0 text-[#A66200]" />
                    {opt.meta}
                  </p>
                </div>
              </div>

              <span
                className={`mt-3.5 inline-flex items-center gap-1.5 text-xs font-bold text-[#0B733E] sm:mt-4 sm:text-sm ${
                  isWide ? 'sm:mt-0 sm:shrink-0' : ''
                }`}
              >
                Mulai tes
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </button>
          );
        })}
      </div>
    </main>
  );
}
