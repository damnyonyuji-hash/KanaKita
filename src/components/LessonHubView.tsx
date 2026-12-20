import { useState } from 'react';
import { Flame, Volume2, VolumeX, Clock, CheckCircle2, PenTool } from 'lucide-react';
import {
  BASIC_ROW_ORDER_SEQ,
  DAKUTEN_ROW_ORDER_SEQ,
  ROW_META,
  YOON_ROW_ORDER_SEQ,
  getKanaByRow,
  getLessonById,
  getLessonsByScriptAndGroup,
} from '../data/kana';
import {
  KanaDeliveryMode,
  KanaItem,
  KanaScript,
  LessonDef,
  TimerLimit,
  UserProgress,
} from '../types';
import { playTapSound, speakJapanese } from '../utils/audio';
import { KanaChartGrid } from './KanaChartGrid';
import { WritingPracticeModal } from './WritingPracticeModal';
import { KANA_MODE_OPTIONS, ModeSelector } from './ModeSelector';

interface LessonHubViewProps {
  progress: UserProgress;
  onSelectScript: (script: KanaScript) => void;
  onSelectLesson: (lesson: LessonDef) => void;
  onCycleQuestionCount: () => void;
  onCycleTimerLimit: () => void;
  onToggleSound: () => void;
  onToggleKanaMode: (mode: KanaDeliveryMode) => void;
  onStartLesson: (lesson: LessonDef) => void;
  onOpenTestOut: () => void;
  onOpenFullChart: () => void;
}

const TIMER_LABELS: Record<TimerLimit, string> = {
  0: 'Tanpa batas',
  10: '10 detik',
  5: '5 detik',
};

export function LessonHubView({
  progress,
  onSelectScript,
  onSelectLesson,
  onCycleQuestionCount,
  onCycleTimerLimit,
  onToggleSound,
  onToggleKanaMode,
  onStartLesson,
  onOpenTestOut,
  onOpenFullChart,
}: LessonHubViewProps) {
  const [pulsingChar, setPulsingChar] = useState<string | null>(null);
  const [inspectedItem, setInspectedItem] = useState<KanaItem | null>(null);
  const [writingStartIdx, setWritingStartIdx] = useState<number | null>(null);

  const activeLesson = getLessonById(progress.activeLessonId);
  const currentScript = progress.selectedScript;
  const displayLesson =
    activeLesson.script === currentScript
      ? activeLesson
      : getLessonsByScriptAndGroup(currentScript, 'basic')[0];

  const todayLetters = getKanaByRow(currentScript, displayLesson.rowId);
  const isCurrentMastered =
    !!progress.masteredRows[`${currentScript}:${displayLesson.rowId}`];

  const basicMasteredCount = BASIC_ROW_ORDER_SEQ.filter(
    (rid) => progress.masteredRows[`${currentScript}:${rid}`]
  ).length;
  const scriptLabel = currentScript === 'hiragana' ? 'Hiragana' : 'Katakana';

  const handleTapLetter = (item: KanaItem) => {
    setPulsingChar(item.id);
    setInspectedItem(item);
    speakJapanese(item.char, { enabled: progress.soundEnabled });
    window.setTimeout(() => {
      setPulsingChar((prev) => (prev === item.id ? null : prev));
    }, 380);
  };

  const handleChartSelectRow = (rowId: string) => {
    const meta = ROW_META[rowId];
    if (!meta) return;
    const found = getLessonById(`${currentScript}:${meta.group}:${rowId}`);
    onSelectLesson(found);
    setInspectedItem(null);
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-3.5 pb-24 pt-4 sm:px-6 sm:pt-10 lg:px-8 lg:pb-24">
      {/* Clean top workspace strip: script toggle + quiet progress summary */}
      <div className="mb-5 flex flex-col gap-3 border-b border-[#EAE5DA] pb-3.5 sm:mb-6 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:pb-4 lg:mb-8">
        <div
          role="tablist"
          aria-label="Pilih aksara"
          className="grid w-full grid-cols-2 items-center gap-1 rounded-xl bg-[#EFECE3] p-1 sm:inline-flex sm:w-auto"
        >
          {(['hiragana', 'katakana'] as KanaScript[]).map((script) => {
            const active = currentScript === script;
            return (
              <button
                key={script}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  playTapSound(progress.soundEnabled);
                  onSelectScript(script);
                  setInspectedItem(null);
                }}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B733E] sm:px-4 sm:text-sm ${
                  active
                    ? 'bg-white text-[#0B733E] shadow-sm'
                    : 'text-[#5D665F] hover:text-[#1D231F]'
                }`}
              >
                {script === 'hiragana' ? 'Hiragana · あ' : 'Katakana · ア'}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 text-sm tabular-nums sm:justify-end sm:gap-4">
          <div className="flex items-center gap-2.5">
            {progress.streak > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFEAE6] px-2.5 py-0.5 text-xs font-bold text-[#C9372C]">
                <Flame className="h-3.5 w-3.5 fill-current" />
                {progress.streak}
              </span>
            )}
            <span className="whitespace-nowrap text-sm font-bold text-[#A66200]">
              {progress.xp} <span className="text-xs font-semibold">XP</span>
            </span>
            <span className="text-xs text-[#7A827C]">
              {basicMasteredCount}/10 baris
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onToggleSound();
            }}
            aria-label={progress.soundEnabled ? 'Bisukan suara' : 'Aktifkan suara'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#EAE5DA] bg-white text-[#5D665F] transition-colors hover:border-[#D8D1C2] hover:text-[#1D231F] sm:h-9 sm:w-9"
          >
            {progress.soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4 text-[#C9372C]" />
            )}
          </button>
        </div>
      </div>

      {/* Main 2-column layout on desktop, exact Screenshot 1 stack on mobile */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Left column: Today's Drill card matching Screenshot 1 */}
        <section className="flex flex-col items-center lg:col-span-5">
          <div className="w-full max-w-md">
            <div className="text-center">
              <p className="text-sm font-medium text-[#5D665F]">
                {scriptLabel}
                <span aria-hidden="true" className="mx-1.5">
                  ·
                </span>
                Pelajaran {displayLesson.order}
                {isCurrentMastered && (
                  <>
                    <span aria-hidden="true" className="mx-1.5">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#0B733E]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Dikuasai
                    </span>
                  </>
                )}
              </p>
              <h1
                className="mt-1.5 text-[26px] font-extrabold tracking-tight text-[#1D231F] sm:mt-2 sm:text-[34px]"
                style={{ textWrap: 'balance' }}
              >
                Latihan hari ini
              </h1>
            </div>

            {/* Split stats box: Questions | Per question (interactive!) */}
            <div className="mt-5 grid grid-cols-2 divide-x divide-[#EAE5DA] overflow-hidden rounded-2xl border border-[#EAE5DA] bg-white sm:mt-6">
              <button
                type="button"
                onClick={() => {
                  playTapSound(progress.soundEnabled);
                  onCycleQuestionCount();
                }}
                className="group flex flex-col items-center justify-center px-2.5 py-3.5 transition-colors hover:bg-[#FAF8F3] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0B733E] sm:px-4 sm:py-4"
                title="Ketuk untuk mengubah jumlah pertanyaan"
              >
                <span className="text-[11px] font-medium text-[#7A827C] sm:text-xs">Pertanyaan</span>
                <span className="mt-0.5 text-xl font-extrabold tabular-nums text-[#1D231F] transition-colors group-hover:text-[#0B733E] sm:mt-1 sm:text-2xl">
                  {progress.questionCountPref}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playTapSound(progress.soundEnabled);
                  onCycleTimerLimit();
                }}
                className="group flex flex-col items-center justify-center px-2.5 py-3.5 transition-colors hover:bg-[#FAF8F3] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0B733E] sm:px-4 sm:py-4"
                title="Ketuk untuk mengatur batas waktu per soal"
              >
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7A827C] sm:text-xs">
                  <Clock className="h-3 w-3" />
                  Per soal
                </span>
                <span className="mt-0.5 whitespace-nowrap text-base font-extrabold text-[#1D231F] transition-colors group-hover:text-[#0B733E] sm:mt-1 sm:text-xl">
                  {TIMER_LABELS[progress.timerLimit]}
                </span>
              </button>
            </div>

            {/* Today's letters — tap to hear (Screenshot 1 dashed box) */}
            <div className="mt-4 rounded-3xl border border-dashed border-[#DFD9CC] bg-[#FFFFFF]/80 px-2.5 py-4 sm:mt-5 sm:px-5 sm:py-5">
              <p className="text-center text-[11px] font-medium text-[#5D665F] sm:text-xs">
                Huruf {displayLesson.title.toLowerCase()} — ketuk untuk dengar
              </p>

              <div
                className={`mt-3.5 grid gap-1.5 sm:mt-4 sm:gap-2.5 ${
                  todayLetters.length === 5
                    ? 'grid-cols-5'
                    : todayLetters.length === 4
                    ? 'grid-cols-4'
                    : 'grid-cols-3'
                }`}
              >
                {todayLetters.map((item) => {
                  const isPulsing = pulsingChar === item.id;
                  const isActiveTip = inspectedItem?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleTapLetter(item)}
                      className={`btn-tactile relative flex min-w-0 flex-col items-center justify-center rounded-xl border bg-white py-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B733E] sm:rounded-2xl sm:py-3 ${
                        isActiveTip
                          ? 'border-[#0B733E] bg-[#F2FBF5]'
                          : 'border-[#EAE5DA] hover:border-[#C8C0B0]'
                      }`}
                    >
                      {isPulsing && (
                        <span
                          aria-hidden="true"
                          className="animate-ripple pointer-events-none absolute inset-0 rounded-xl border-2 border-[#0B733E] sm:rounded-2xl"
                        />
                      )}
                      <span className="font-jp text-[22px] font-medium leading-none text-[#1D231F] sm:text-[28px]">
                        {item.char}
                      </span>
                      <span className="mt-1.5 text-[11px] font-medium text-[#5D665F] sm:mt-2 sm:text-xs">
                        {item.romaji}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Helpful mnemonic tip or selected character detail */}
              <div className="mt-3.5 min-h-[38px] px-1 text-center text-[11px] leading-relaxed text-[#5D665F] sm:mt-4 sm:min-h-[42px] sm:text-xs">
                {inspectedItem ? (
                  <div className="animate-card-enter">
                    <span className="font-jp font-semibold text-[#1D231F]">
                      {inspectedItem.char}
                    </span>{' '}
                    ({inspectedItem.romaji}) — {inspectedItem.tip}
                    <div className="mt-1">
                      <button
                        type="button"
                        onClick={() =>
                          speakJapanese(inspectedItem.exampleWord, {
                            enabled: progress.soundEnabled,
                          })
                        }
                        className="inline-flex items-center gap-1 font-medium text-[#0B733E] underline decoration-[#0B733E]/40 underline-offset-2 hover:decoration-[#0B733E]"
                      >
                        Contoh: <span className="font-jp">{inspectedItem.exampleWord}</span> (
                        {inspectedItem.exampleMeaning})
                      </button>
                    </div>
                  </div>
                ) : (
                  <p>{displayLesson.note}</p>
                )}
              </div>

              {/* Direct writing practice trigger for today's letters */}
              <div className="mt-3 flex justify-center border-t border-[#EFECE3] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    playTapSound(progress.soundEnabled);
                    const startAt = inspectedItem
                      ? Math.max(0, todayLetters.findIndex((k) => k.id === inspectedItem.id))
                      : 0;
                    setWritingStartIdx(startAt);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F5ED] px-4 py-1.5 text-xs font-semibold text-[#0B6335] transition-colors hover:bg-[#D7EEE0]"
                >
                  <PenTool className="h-3.5 w-3.5" />
                  Latihan menulis baris ini
                </button>
              </div>
            </div>

            {/* Mobile-only chart placement right below letters, matching Screenshot 1 */}
            <div className="mt-5 lg:hidden">
              <div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
                <p className="text-[11px] font-medium text-[#5D665F] sm:text-xs">
                  Posisimu di tabel kana (hijau = hari ini)
                </p>
                <button
                  type="button"
                  onClick={onOpenFullChart}
                  className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-[#0B733E]"
                >
                  Dakuten/Yōon
                </button>
              </div>
              <KanaChartGrid
                script={currentScript}
                activeRowId={displayLesson.rowId}
                masteredRows={progress.masteredRows}
                soundEnabled={progress.soundEnabled}
                onSelectRow={handleChartSelectRow}
                onInspectChar={handleTapLetter}
                compact
              />
            </div>

            {/* Delivery mode picker + test-out link + big emerald Start CTA */}
            <div className="mt-5 flex flex-col items-stretch gap-3.5 sm:mt-6 sm:gap-4">
              <ModeSelector
                options={KANA_MODE_OPTIONS}
                selected={progress.kanaDeliveryModes}
                onToggle={onToggleKanaMode}
                soundEnabled={progress.soundEnabled}
                label="Cara penyampaian materi & latihan"
              />

              <button
                type="button"
                onClick={onOpenTestOut}
                className="self-center text-center text-xs font-semibold text-[#0B733E] underline decoration-[#0B733E]/60 underline-offset-4 transition-colors hover:text-[#08582F] sm:text-sm"
              >
                Sudah hafal {currentScript}? Ikut tes langsung
              </button>

              <button
                type="button"
                onClick={() => onStartLesson(displayLesson)}
                className="btn-primary-tactile w-full rounded-2xl bg-[#0B733E] py-3.5 text-base font-bold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B733E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F3] sm:py-4"
              >
                Mulai belajar
              </button>
              <p className="text-center text-[11px] text-[#7A827C]">
                Dimulai dari pengenalan huruf &amp; cara mengingat, lalu latihan sesuai opsi yang dipilih.
              </p>
            </div>
          </div>
        </section>

        {/* Right column (desktop): Interactive Kana Chart & Quick Row Picker */}
        <section className="hidden lg:col-span-7 lg:block">
          <div className="rounded-3xl border border-[#EAE5DA] bg-white p-6 xl:p-8">
            <div className="mb-5 flex items-baseline justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#1D231F]">
                  Posisimu di tabel {scriptLabel.toLowerCase()}
                </h2>
                <p className="mt-1 text-xs text-[#5D665F]">
                  Klik kolom atau huruf mana saja untuk langsung mendengar dan mengganti pelajaran.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenFullChart}
                className="shrink-0 whitespace-nowrap text-xs font-semibold text-[#0B733E] hover:underline"
              >
                Pilih banyak baris
              </button>
            </div>

            <KanaChartGrid
              script={currentScript}
              activeRowId={displayLesson.rowId}
              masteredRows={progress.masteredRows}
              soundEnabled={progress.soundEnabled}
              onSelectRow={handleChartSelectRow}
              onInspectChar={handleTapLetter}
            />

            {/* Legend */}
            <div className="mt-5 flex flex-wrap items-center gap-5 border-t border-[#F0ECE3] pt-4 text-xs text-[#5D665F]">
              <span className="inline-flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-[#0B733E]" />
                Sedang dipelajari
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-[#E5F4EC]" />
                Dikuasai
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-3 w-3 rounded border border-[#E0DACD] bg-transparent" />
                Belum dipelajari
              </span>
            </div>

            {/* Quick row jump for Dakuten & Yōon */}
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold text-[#5D665F]">
                  Dakuten &amp; Handakuten
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {DAKUTEN_ROW_ORDER_SEQ.map((rid) => {
                    const active = displayLesson.rowId === rid;
                    const mastered = !!progress.masteredRows[`${currentScript}:${rid}`];
                    return (
                      <button
                        key={rid}
                        type="button"
                        onClick={() => handleChartSelectRow(rid)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-[#0B733E] text-white'
                            : mastered
                            ? 'bg-[#E5F4EC] text-[#0B6335] hover:bg-[#D3ECDE]'
                            : 'bg-[#F4F1EA] text-[#5D665F] hover:bg-[#EAE5DA] hover:text-[#1D231F]'
                        }`}
                      >
                        {rid}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-[#5D665F]">
                  Gabungan (Yōon)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {YOON_ROW_ORDER_SEQ.slice(0, 7).map((rid) => {
                    const active = displayLesson.rowId === rid;
                    const mastered = !!progress.masteredRows[`${currentScript}:${rid}`];
                    return (
                      <button
                        key={rid}
                        type="button"
                        onClick={() => handleChartSelectRow(rid)}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-[#0B733E] text-white'
                            : mastered
                            ? 'bg-[#E5F4EC] text-[#0B6335] hover:bg-[#D3ECDE]'
                            : 'bg-[#F4F1EA] text-[#5D665F] hover:bg-[#EAE5DA] hover:text-[#1D231F]'
                        }`}
                      >
                        {rid}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={onOpenFullChart}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#0B733E] hover:bg-[#E8F5ED]"
                  >
                    +4 lagi
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {writingStartIdx !== null && (
        <WritingPracticeModal
          items={todayLetters}
          initialIndex={writingStartIdx}
          soundEnabled={progress.soundEnabled}
          onClose={() => setWritingStartIdx(null)}
        />
      )}
    </main>
  );
}
