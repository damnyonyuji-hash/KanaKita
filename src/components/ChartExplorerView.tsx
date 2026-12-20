import { useState } from 'react';
import { Check, PenTool, Play, Volume2, X } from 'lucide-react';
import {
  BASIC_ROW_ORDER_SEQ,
  DAKUTEN_ROW_ORDER_SEQ,
  ROW_META,
  YOON_ROW_ORDER_SEQ,
  getKanaByRow,
  getRowOrderForGroup,
} from '../data/kana';
import { KanaDeliveryMode, KanaGroup, KanaItem, KanaScript, UserProgress } from '../types';
import { playTapSound, speakJapanese } from '../utils/audio';
import { getRowAccuracy } from '../utils/storage';
import { WritingPracticeModal } from './WritingPracticeModal';
import { KANA_MODE_OPTIONS, ModeSelector } from './ModeSelector';

interface ChartExplorerViewProps {
  progress: UserProgress;
  onSelectScript: (script: KanaScript) => void;
  onToggleKanaMode: (mode: KanaDeliveryMode) => void;
  onStartCustomDrill: (script: KanaScript, rowIds: string[]) => void;
}

const GROUPS: { id: KanaGroup; label: string; count: string }[] = [
  { id: 'basic', label: 'Dasar', count: '46' },
  { id: 'dakuten', label: 'Dakuten', count: '25' },
  { id: 'yoon', label: 'Yōon', count: '33' },
];

export function ChartExplorerView({
  progress,
  onSelectScript,
  onToggleKanaMode,
  onStartCustomDrill,
}: ChartExplorerViewProps) {
  const [group, setGroup] = useState<KanaGroup>('basic');
  const [selectedRows, setSelectedRows] = useState<string[]>(['a', 'ka']);
  const [inspected, setInspected] = useState<KanaItem | null>(() =>
    getKanaByRow(progress.selectedScript, 'a')[0] || null
  );
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [writingModalOpen, setWritingModalOpen] = useState(false);

  const script = progress.selectedScript;
  const rowIds = getRowOrderForGroup(group);

  const toggleRow = (rowId: string) => {
    playTapSound(progress.soundEnabled);
    setSelectedRows((prev) =>
      prev.includes(rowId) ? prev.filter((r) => r !== rowId) : [...prev, rowId]
    );
  };

  const selectAllInGroup = () => {
    playTapSound(progress.soundEnabled);
    setSelectedRows((prev) => {
      const merged = new Set([...prev, ...rowIds]);
      return Array.from(merged);
    });
  };

  const clearSelection = () => {
    playTapSound(progress.soundEnabled);
    setSelectedRows([]);
  };

  const handleInspect = (item: KanaItem) => {
    setInspected(item);
    setMobileDrawerOpen(true);
    speakJapanese(item.char, { enabled: progress.soundEnabled });
  };

  const selectedCharCount = selectedRows.reduce(
    (sum, rid) => sum + getKanaByRow(script, rid).length,
    0
  );

  const inspectedStat = inspected
    ? progress.charStats[`${inspected.script}:${inspected.char}`]
    : undefined;
  const inspectedTotal = inspectedStat
    ? inspectedStat.correct + inspectedStat.wrong
    : 0;
  const inspectedAcc =
    inspectedTotal > 0
      ? Math.round(((inspectedStat?.correct || 0) / inspectedTotal) * 100)
      : null;

  const renderInspectorContent = (isDrawer = false) => {
    if (!inspected) return null;
    return (
      <>
        <div className="flex items-start justify-between gap-2">
          <span className="text-xs font-semibold text-[#7A827C]">
            {inspected.script === 'hiragana' ? 'Hiragana' : 'Katakana'} ·{' '}
            {ROW_META[inspected.rowId]?.title}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                speakJapanese(inspected.char, {
                  enabled: progress.soundEnabled,
                })
              }
              aria-label="Putar pelafalan huruf"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E8F5ED] text-[#0B6335] transition-colors hover:bg-[#D4ECDE] sm:h-10 sm:w-10"
            >
              <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            {isDrawer && (
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Tutup detail huruf"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#EAE5DA] bg-white text-[#5D665F]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className={isDrawer ? 'my-3 flex items-center gap-5' : 'my-6 flex flex-col items-center'}>
          <span
            className={`font-jp font-medium leading-none text-[#1D231F] ${
              isDrawer ? 'text-6xl' : 'text-8xl'
            }`}
          >
            {inspected.char}
          </span>
          <div className={isDrawer ? '' : 'mt-3 text-center'}>
            <span className="text-2xl font-extrabold text-[#0B733E]">
              {inspected.romaji}
            </span>
            {isDrawer && (
              <p className="mt-1 text-xs leading-relaxed text-[#3B433E]">
                {inspected.tip}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-3.5 border-t border-[#EFECE3] pt-4 text-sm sm:space-y-4 sm:pt-5">
          {!isDrawer && (
            <div>
              <p className="text-xs font-semibold text-[#7A827C]">Cara mengingat</p>
              <p className="mt-1 leading-relaxed text-[#3B433E]">
                {inspected.tip}
              </p>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#FAF8F3] px-4 py-3">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#7A827C]">Contoh kata</p>
              <p className="font-jp mt-0.5 truncate text-lg font-semibold text-[#1D231F]">
                {inspected.exampleWord}
              </p>
              <p className="truncate text-xs text-[#5D665F]">
                {inspected.exampleReading} · {inspected.exampleMeaning}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                speakJapanese(inspected.exampleWord, {
                  enabled: progress.soundEnabled,
                })
              }
              aria-label="Dengar contoh kata"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#0B733E] shadow-sm hover:bg-[#E8F5ED]"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>

          {inspectedAcc !== null && (
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="text-[#7A827C]">Statistik huruf ini</span>
              <span className="font-bold text-[#1D231F]">
                {inspectedAcc}% tepat ({inspectedStat?.correct}/{inspectedTotal})
              </span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                playTapSound(progress.soundEnabled);
                setMobileDrawerOpen(false);
                setWritingModalOpen(true);
              }}
              className="btn-tactile inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#0B733E] bg-[#E8F5ED] py-3 text-xs font-bold text-[#0B6335] sm:text-sm"
            >
              <PenTool className="h-3.5 w-3.5" />
              Latih tulis
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileDrawerOpen(false);
                onStartCustomDrill(script, [inspected.rowId]);
              }}
              className="btn-primary-tactile rounded-xl bg-[#0B733E] py-3 text-xs font-bold text-white sm:text-sm"
            >
              Latih baris
            </button>
          </div>
        </div>
      </>
    );
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-3.5 pb-28 pt-5 sm:px-6 sm:pt-9 lg:px-8 lg:pb-24">
      <div className="flex flex-col gap-4 border-b border-[#EAE5DA] pb-4 lg:flex-row lg:items-end lg:justify-between lg:pb-5">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#1D231F] sm:text-3xl">
            Tabel Kana Interaktif
          </h1>
          <p className="mt-1 text-xs text-[#5D665F] sm:text-sm">
            Ketuk huruf untuk mendengar pelafalan, atau centang beberapa baris untuk latihan khusus.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3">
          {/* Script switch */}
          <div className="grid grid-cols-2 rounded-xl bg-[#EFECE3] p-1 sm:inline-flex">
            {(['hiragana', 'katakana'] as KanaScript[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  playTapSound(progress.soundEnabled);
                  onSelectScript(s);
                  setInspected(getKanaByRow(s, rowIds[0])[0] || null);
                }}
                className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  script === s
                    ? 'bg-white text-[#0B733E] shadow-sm'
                    : 'text-[#5D665F] hover:text-[#1D231F]'
                }`}
              >
                {s === 'hiragana' ? 'Hiragana' : 'Katakana'}
              </button>
            ))}
          </div>

          {/* Group switch */}
          <div className="grid grid-cols-3 rounded-xl bg-[#EFECE3] p-1 sm:inline-flex">
            {GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  playTapSound(progress.soundEnabled);
                  setGroup(g.id);
                  const firstRow =
                    g.id === 'basic'
                      ? BASIC_ROW_ORDER_SEQ[0]
                      : g.id === 'dakuten'
                      ? DAKUTEN_ROW_ORDER_SEQ[0]
                      : YOON_ROW_ORDER_SEQ[0];
                  setInspected(getKanaByRow(script, firstRow)[0] || null);
                }}
                className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-all sm:px-3 sm:text-xs ${
                  group === g.id
                    ? 'bg-white text-[#1D231F] shadow-sm'
                    : 'text-[#5D665F] hover:text-[#1D231F]'
                }`}
              >
                {g.label} <span className="text-[#8C928B]">{g.count}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Quick selection actions */}
      <div className="mt-4 flex flex-col gap-3 sm:mt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
          <button
            type="button"
            onClick={selectAllInGroup}
            className="text-[#0B733E] hover:underline"
          >
            Pilih semua {GROUPS.find((g) => g.id === group)?.label.toLowerCase()}
          </button>
          {selectedRows.length > 0 && (
            <>
              <span aria-hidden="true" className="text-[#CFC7B7]">
                ·
              </span>
              <button
                type="button"
                onClick={clearSelection}
                className="inline-flex items-center gap-1 text-[#5D665F] hover:text-[#1D231F]"
              >
                <X className="h-3.5 w-3.5" />
                Bersihkan ({selectedRows.length} baris)
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          disabled={selectedRows.length === 0}
          onClick={() => onStartCustomDrill(script, selectedRows)}
          className="btn-primary-tactile inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B733E] px-5 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none sm:w-auto"
        >
          <Play className="h-4 w-4 fill-current" />
          Latih pilihan ({selectedCharCount} huruf)
        </button>
      </div>

      <div className="mt-3.5 max-w-xl">
        <ModeSelector
          options={KANA_MODE_OPTIONS}
          selected={progress.kanaDeliveryModes}
          onToggle={onToggleKanaMode}
          soundEnabled={progress.soundEnabled}
          label="Cara penyampaian latihan pilihan"
        />
      </div>

      {/* Main layout: rows table on left, sticky inspector on desktop */}
      <div className="mt-5 grid grid-cols-1 items-start gap-7 lg:mt-6 lg:grid-cols-12">
        <div className="space-y-2.5 lg:col-span-8">
          {rowIds.map((rid) => {
            const meta = ROW_META[rid];
            const items = getKanaByRow(script, rid);
            const isSelected = selectedRows.includes(rid);
            const isMastered = !!progress.masteredRows[`${script}:${rid}`];
            const acc = getRowAccuracy(
              progress,
              script,
              items.map((k) => k.char)
            );

            return (
              <div
                key={rid}
                className={`flex flex-col gap-2.5 rounded-2xl border bg-white p-3 transition-colors sm:flex-row sm:items-center sm:gap-3 sm:p-4 ${
                  isSelected
                    ? 'border-[#0B733E] bg-[#F6FCF8]'
                    : 'border-[#EAE5DA] hover:border-[#D5CEBF]'
                }`}
              >
                {/* Row checkbox selector */}
                <button
                  type="button"
                  onClick={() => toggleRow(rid)}
                  className="flex shrink-0 items-center gap-2.5 text-left sm:w-36 sm:gap-3"
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      isSelected
                        ? 'border-[#0B733E] bg-[#0B733E] text-white'
                        : 'border-[#CFC7B7] bg-white'
                    }`}
                  >
                    {isSelected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                  <div className="flex min-w-0 flex-1 items-baseline justify-between gap-2 sm:block">
                    <p className="truncate text-sm font-bold text-[#1D231F]">
                      {meta.title}
                    </p>
                    <p className="shrink-0 whitespace-nowrap text-[11px] tabular-nums text-[#7A827C]">
                      {isMastered
                        ? 'Dikuasai'
                        : acc !== null
                        ? `Akurasi ${acc}%`
                        : `${items.length} huruf`}
                    </p>
                  </div>
                </button>

                {/* Kana tiles */}
                <div
                  className={`grid flex-1 gap-1.5 sm:gap-2 ${
                    items.length === 3 ? 'grid-cols-3' : 'grid-cols-5'
                  }`}
                >
                  {items.map((item) => {
                    const active = inspected?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleInspect(item)}
                        className={`flex min-w-0 flex-col items-center justify-center rounded-xl border py-2 transition-all active:scale-95 sm:py-2.5 ${
                          active
                            ? 'border-[#0B733E] bg-[#0B733E] text-white'
                            : 'border-[#EAE5DA] bg-[#FAF8F3] text-[#1D231F] hover:border-[#0B733E]/50 hover:bg-white'
                        }`}
                      >
                        <span className="font-jp text-lg font-medium leading-none sm:text-2xl">
                          {item.char}
                        </span>
                        <span
                          className={`mt-1 text-[10px] font-medium sm:text-[11px] ${
                            active ? 'text-white/90' : 'text-[#5D665F]'
                          }`}
                        >
                          {item.romaji}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Sticky character detail inspector (desktop) */}
        <aside className="hidden lg:sticky lg:top-20 lg:col-span-4 lg:block">
          {inspected ? (
            <div className="rounded-3xl border border-[#EAE5DA] bg-white p-6">
              {renderInspectorContent(false)}
            </div>
          ) : null}
        </aside>
      </div>

      {/* Mobile slide-up detail drawer when tapping a character */}
      {mobileDrawerOpen && inspected && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-black/35 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="animate-sheet-up pb-safe-lg w-full rounded-t-[26px] border-t-4 border-[#0B733E] bg-white px-4 pt-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderInspectorContent(true)}
          </div>
        </div>
      )}

      {writingModalOpen && inspected && (
        <WritingPracticeModal
          items={getKanaByRow(inspected.script, inspected.rowId)}
          initialIndex={Math.max(
            0,
            getKanaByRow(inspected.script, inspected.rowId).findIndex(
              (k) => k.id === inspected.id
            )
          )}
          soundEnabled={progress.soundEnabled}
          onClose={() => setWritingModalOpen(false)}
        />
      )}
    </main>
  );
}
