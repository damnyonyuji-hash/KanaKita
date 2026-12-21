import { useState } from 'react';
import { ArrowRight, Clock, Eye, EyeOff, Keyboard, PenTool, Trophy, Volume2 } from 'lucide-react';
import {
  KanaDeliveryMode,
  SpeedTypingConfig,
  SpeedTypingDuration,
  SpeedTypingScope,
  TestBestRecord,
  TimerLimit,
} from '../types';
import { playTapSound } from '../utils/audio';
import { KANA_MODE_OPTIONS, ModeSelector } from './ModeSelector';

export type TestScope =
  | 'hiragana-basic'
  | 'katakana-basic'
  | 'hiragana-all'
  | 'katakana-all'
  | 'mixed';

export type WritingTestScope =
  | 'hiragana-basic'
  | 'katakana-basic'
  | 'dakuten-yoon'
  | 'mixed';

interface TestOutViewProps {
  timerLimit: TimerLimit;
  soundEnabled: boolean;
  bestKpm: number;
  testRecords: Record<string, TestBestRecord>;
  kanaDeliveryModes: KanaDeliveryMode[];
  onToggleKanaMode: (mode: KanaDeliveryMode) => void;
  onSelectTimer: (limit: TimerLimit) => void;
  onStartTest: (scope: TestScope) => void;
  onStartSpeedTyping: (config: SpeedTypingConfig) => void;
  onStartWritingTest: (scope: WritingTestScope, hideGuide: boolean) => void;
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
    description:
      'Uji seluruh 46 huruf dasar Hiragana sekaligus. Skor 80% ke atas menandai semua baris dasar dikuasai.',
    meta: '20 soal · Target 80%',
  },
  {
    id: 'katakana-basic',
    glyph: 'ア',
    title: 'Tes Langsung Katakana Dasar',
    description:
      'Cocok kalau kamu sudah hafal Katakana dan ingin langsung lanjut ke dakuten atau campuran.',
    meta: '20 soal · Target 80%',
  },
  {
    id: 'hiragana-all',
    glyph: 'ぎゃ',
    title: 'Tes Lengkap Hiragana',
    description:
      'Termasuk huruf dasar, dakuten (が–ぱ), dan gabungan yōon (きゃ–ぴょ).',
    meta: '20 soal · Target 80%',
  },
  {
    id: 'katakana-all',
    glyph: 'キャ',
    title: 'Tes Lengkap Katakana',
    description:
      'Uji seluruh 104 kombinasi Katakana untuk memastikan bacaan kata serapan makin lancar.',
    meta: '20 soal · Target 80%',
  },
  {
    id: 'mixed',
    glyph: 'あア',
    title: 'Tantangan Campuran',
    description:
      'Gabungan acak Hiragana dan Katakana dengan mode membaca, mendengar, dan tebak huruf.',
    meta: '20 soal · Target 80%',
  },
];

const TIMER_CHOICES: { value: TimerLimit; label: string; shortLabel: string }[] = [
  { value: 0, label: 'Tanpa batas', shortLabel: 'Tanpa batas' },
  { value: 10, label: '10 detik / soal', shortLabel: '10 dtk' },
  { value: 5, label: '5 detik / soal', shortLabel: '5 dtk' },
];

const SPEED_SCOPES: { id: SpeedTypingScope; label: string }[] = [
  { id: 'hiragana-basic', label: 'Hiragana' },
  { id: 'katakana-basic', label: 'Katakana' },
  { id: 'dakuten-yoon', label: 'Dakuten & Yōon' },
  { id: 'mixed', label: 'Campuran' },
];

const SPEED_DURATIONS: { value: SpeedTypingDuration; label: string }[] = [
  { value: 30, label: '30 dtk' },
  { value: 60, label: '60 dtk' },
  { value: 90, label: '90 dtk' },
  { value: 0, label: 'Santai' },
];

const WRITING_SCOPES: { id: WritingTestScope; label: string }[] = [
  { id: 'hiragana-basic', label: 'Hiragana' },
  { id: 'katakana-basic', label: 'Katakana' },
  { id: 'dakuten-yoon', label: 'Dakuten & Yōon' },
  { id: 'mixed', label: 'Campuran' },
];

export function TestOutView({
  timerLimit,
  soundEnabled,
  bestKpm,
  testRecords,
  kanaDeliveryModes,
  onToggleKanaMode,
  onSelectTimer,
  onStartTest,
  onStartSpeedTyping,
  onStartWritingTest,
}: TestOutViewProps) {
  const [speedScope, setSpeedScope] = useState<SpeedTypingScope>('hiragana-basic');
  const [speedDuration, setSpeedDuration] = useState<SpeedTypingDuration>(60);
  const [speakOnCorrect, setSpeakOnCorrect] = useState(true);
  const [writingScope, setWritingScope] = useState<WritingTestScope>('hiragana-basic');
  const [hideWritingGuide, setHideWritingGuide] = useState(false);

  const activeSpeedRecord =
    testRecords[`speed-typing:${speedScope}:${speedDuration}`];
  const activeWritingRecord =
    testRecords[`writing-test:${writingScope}:${hideWritingGuide ? 'blind' : 'guided'}`];

  return (
    <main className="mx-auto w-full max-w-4xl px-3.5 pb-24 pt-5 sm:px-6 sm:pt-9 lg:px-8 lg:pb-24">
      <div className="border-b border-[#EAE5DA] pb-4 sm:pb-5">
        <h1 className="text-xl font-extrabold tracking-tight text-[#1D231F] sm:text-3xl">
          Tes &amp; Tantangan Cepat
        </h1>
        <p className="mt-1 text-xs text-[#5D665F] sm:text-sm">
          Adu cepat mengetik romaji atau uji hafalan Hiragana &amp; Katakana sekaligus.
        </p>
      </div>

      {/* Featured Speed Typing Card */}
      <section className="mt-5 rounded-[24px] border border-[#0B733E]/30 bg-white p-4 sm:mt-6 sm:rounded-[28px] sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0B733E] text-white sm:h-14 sm:w-14">
              <Keyboard className="h-6 w-6 sm:h-7 sm:w-7" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#1D231F] sm:text-xl">
                Tes Ketik Cepat
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#5D665F] sm:text-sm">
                Huruf berjalan berurutan. Ketik romaji langsung tanpa tekan Enter — tekan Spasi untuk melewati.
              </p>
              {(activeSpeedRecord?.bestKpm || bestKpm > 0) && (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-bold tabular-nums text-[#A66200]">
                  <Trophy className="h-3.5 w-3.5" />
                  {activeSpeedRecord?.bestKpm
                    ? `Rekor mode ini: ${activeSpeedRecord.bestKpm} h/m (${activeSpeedRecord.attempts}x)`
                    : `Rekor terbaik: ${bestKpm} huruf/menit`}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playTapSound(soundEnabled);
              setSpeakOnCorrect((prev) => !prev);
            }}
            className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              speakOnCorrect
                ? 'border-[#0B733E]/40 bg-[#E8F5ED] text-[#0B6335]'
                : 'border-[#EAE5DA] bg-[#FAF8F3] text-[#7A827C]'
            }`}
          >
            <Volume2 className="h-3.5 w-3.5" />
            {speakOnCorrect ? 'Suara huruf aktif' : 'Hanya efek suara'}
          </button>
        </div>

        {/* Scope & Duration pickers */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-[11px] font-semibold text-[#5D665F]">
              Pilihan huruf
            </p>
            <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
              {SPEED_SCOPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    playTapSound(soundEnabled);
                    setSpeedScope(s.id);
                  }}
                  className={`whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                    speedScope === s.id
                      ? 'bg-[#0B733E] text-white'
                      : 'bg-[#F3F0E8] text-[#5D665F] hover:bg-[#E8E3D9] hover:text-[#1D231F]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[11px] font-semibold text-[#5D665F]">
              Durasi
            </p>
            <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-[#F3F0E8] p-1">
              {SPEED_DURATIONS.map((d) => (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => {
                    playTapSound(soundEnabled);
                    setSpeedDuration(d.value);
                  }}
                  className={`whitespace-nowrap rounded-lg py-1.5 text-[11px] font-semibold transition-all sm:text-xs ${
                    speedDuration === d.value
                      ? 'bg-white text-[#0B733E] shadow-sm'
                      : 'text-[#5D665F] hover:text-[#1D231F]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            onStartSpeedTyping({
              scope: speedScope,
              duration: speedDuration,
              speakOnCorrect,
            })
          }
          className="btn-primary-tactile mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0B733E] py-3.5 text-sm font-bold text-white sm:text-base"
        >
          Mulai ketik cepat
          <ArrowRight className="h-4 w-4" />
        </button>
      </section>

      {/* Featured Writing / Tracing Test Card */}
      <section className="mt-5 rounded-[24px] border border-[#EAE5DA] bg-white p-4 sm:mt-6 sm:rounded-[28px] sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E8F5ED] text-[#0B733E] sm:h-14 sm:w-14">
              <PenTool className="h-6 w-6 sm:h-7 sm:w-7" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#1D231F] sm:text-xl">
                Tes Menulis Kana
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#5D665F] sm:text-sm">
                Uji 10 huruf acak dengan menggambar langsung di atas kotak 4 kuadran. Pilih mode jiplak atau tantangan dari ingatan.
              </p>
              {activeWritingRecord && (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-bold tabular-nums text-[#0B733E]">
                  <Trophy className="h-3.5 w-3.5 text-[#A66200]" />
                  Rekor mode ini: {activeWritingRecord.bestAccuracy}% ({activeWritingRecord.bestScore}/{activeWritingRecord.total})
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playTapSound(soundEnabled);
              setHideWritingGuide((prev) => !prev);
            }}
            className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              hideWritingGuide
                ? 'border-[#A66200]/40 bg-[#FEF3DC] text-[#A66200]'
                : 'border-[#0B733E]/40 bg-[#E8F5ED] text-[#0B6335]'
            }`}
          >
            {hideWritingGuide ? (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                Tanpa panduan
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                Dengan panduan
              </>
            )}
          </button>
        </div>

        <div className="mt-4">
          <p className="mb-2 text-[11px] font-semibold text-[#5D665F]">
            Pilihan huruf
          </p>
          <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
            {WRITING_SCOPES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  playTapSound(soundEnabled);
                  setWritingScope(s.id);
                }}
                className={`whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                  writingScope === s.id
                    ? 'bg-[#0B733E] text-white'
                    : 'bg-[#F3F0E8] text-[#5D665F] hover:bg-[#E8E3D9] hover:text-[#1D231F]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onStartWritingTest(writingScope, hideWritingGuide)}
          className="btn-tactile mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#0B733E] bg-white py-3.5 text-sm font-bold text-[#0B733E] transition-colors hover:bg-[#F2FBF5] sm:text-base"
        >
          Mulai tes menulis (10 huruf)
          <ArrowRight className="h-4 w-4" />
        </button>
      </section>

      {/* Multiple-choice Test-Out Exams */}
      <div className="mt-8 border-t border-[#EAE5DA] pt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-[#1D231F]">
              Tes Gabungan &amp; Pilihan Ganda
            </h2>
            <p className="mt-0.5 text-xs text-[#5D665F]">
              Pilih cara penyampaian di bawah. Skor 80%+ otomatis menandai baris dikuasai di tabel kana.
            </p>
          </div>

          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5D665F]">
              <Clock className="h-3.5 w-3.5" />
              Per soal:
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

        <div className="mt-4">
          <ModeSelector
            options={KANA_MODE_OPTIONS}
            selected={kanaDeliveryModes}
            onToggle={onToggleKanaMode}
            soundEnabled={soundEnabled}
            label="Cara penyampaian tes gabungan"
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
          {TEST_OPTIONS.map((opt, idx) => {
            const isWide = idx === TEST_OPTIONS.length - 1;
            const rec = testRecords[`testout:${opt.id}`];
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onStartTest(opt.id)}
                className={`btn-tactile group flex flex-col justify-between rounded-2xl border border-[#EAE5DA] bg-white p-4 text-left transition-colors hover:border-[#0B733E] sm:rounded-3xl sm:p-5 ${
                  isWide ? 'sm:col-span-2 sm:flex-row sm:items-center sm:gap-6' : ''
                }`}
              >
                <div className="flex items-start gap-3 sm:gap-4">
                  <span className="font-jp flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#E8F5ED] text-lg font-bold text-[#0B733E] sm:h-13 sm:w-13 sm:text-xl">
                    {opt.glyph}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-[#1D231F] group-hover:text-[#0B733E] sm:text-base">
                      {opt.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#5D665F]">
                      {opt.description}
                    </p>
                    <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold text-[#7A827C]">
                      <span className="inline-flex items-center gap-1">
                        <Trophy className="h-3.5 w-3.5 shrink-0 text-[#A66200]" />
                        {opt.meta}
                      </span>
                      {rec && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                            rec.passedCount > 0
                              ? 'bg-[#E8F5ED] text-[#0B6335]'
                              : 'bg-[#FEF3DC] text-[#A66200]'
                          }`}
                        >
                          Rekor {rec.bestAccuracy}%{rec.passedCount > 0 ? ' · Lulus' : ''}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <span
                  className={`mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#0B733E] sm:mt-4 sm:text-sm ${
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
      </div>
    </main>
  );
}
