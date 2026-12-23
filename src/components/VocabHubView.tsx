import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Layers,
  List,
  Play,
  RotateCw,
  Search,
  Volume2,
  X,
} from 'lucide-react';
import {
  ALL_VOCAB_N5,
  VOCAB_CATEGORIES,
  getCategoryById,
  getVocabByCategory,
} from '../data/vocabN5';
import { UserProgress, VocabDeliveryMode, VocabItem } from '../types';
import { playCorrectSound, playTapSound, speakJapanese } from '../utils/audio';
import { ModeSelector, VOCAB_MODE_OPTIONS } from './ModeSelector';

interface VocabHubViewProps {
  progress: UserProgress;
  onToggleMastered: (vocabId: string, mastered: boolean) => void;
  onToggleRomaji: () => void;
  onToggleKanji: () => void;
  onToggleVocabMode: (mode: VocabDeliveryMode) => void;
  onStartQuiz: (title: string, subtitle: string, items: VocabItem[], count?: number) => void;
  onSwitchTab?: (tab: 'vocab' | 'grammar') => void;
}

export function VocabHubView({
  progress,
  onToggleMastered,
  onToggleRomaji,
  onToggleKanji,
  onToggleVocabMode,
  onStartQuiz,
  onSwitchTab,
}: VocabHubViewProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [studyMode, setStudyMode] = useState<'list' | 'flashcard'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'learning' | 'mastered'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Flashcard state
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);

  const masteredSet = useMemo(
    () => new Set(progress.masteredVocab || []),
    [progress.masteredVocab]
  );

  const totalMastered = masteredSet.size;
  const totalWords = ALL_VOCAB_N5.length;
  const overallPercent = Math.round((totalMastered / Math.max(totalWords, 1)) * 100);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!normalizedQuery) return [];
    return ALL_VOCAB_N5.filter(
      (item) =>
        item.kana.toLowerCase().includes(normalizedQuery) ||
        (item.kanji && item.kanji.includes(normalizedQuery)) ||
        item.romaji.toLowerCase().includes(normalizedQuery) ||
        item.meaning.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const activeCategory = selectedCategoryId
    ? getCategoryById(selectedCategoryId)
    : undefined;

  const categoryItems = useMemo(() => {
    const base = activeCategory ? getVocabByCategory(activeCategory.id) : searchResults;
    if (filterMode === 'mastered') return base.filter((v) => masteredSet.has(v.id));
    if (filterMode === 'learning') return base.filter((v) => !masteredSet.has(v.id));
    return base;
  }, [activeCategory, searchResults, filterMode, masteredSet]);

  const renderPrimaryJp = (item: VocabItem) => {
    if (progress.showVocabKanji && item.kanji) {
      return item.kanji;
    }
    return item.kana;
  };

  const handleOpenCategory = (catId: string) => {
    playTapSound(progress.soundEnabled);
    setSelectedCategoryId(catId);
    setStudyMode('list');
    setFilterMode('all');
    setExpandedId(null);
    setCardIndex(0);
    setCardFlipped(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToCategories = () => {
    playTapSound(progress.soundEnabled);
    setSelectedCategoryId(null);
    setSearchQuery('');
    setExpandedId(null);
  };

  // Safe flashcard active item
  const safeCardIdx =
    categoryItems.length > 0 ? Math.min(cardIndex, categoryItems.length - 1) : 0;
  const activeCard = categoryItems[safeCardIdx];

  const handleMarkFlashcard = (mastered: boolean) => {
    if (!activeCard) return;
    onToggleMastered(activeCard.id, mastered);
    if (mastered) {
      playCorrectSound(2, progress.soundEnabled);
    } else {
      playTapSound(progress.soundEnabled);
    }
    setCardFlipped(false);
    if (safeCardIdx + 1 < categoryItems.length) {
      window.setTimeout(() => setCardIndex(safeCardIdx + 1), 120);
    } else {
      window.setTimeout(() => setCardIndex(0), 120);
    }
  };

  // Inside a category or active search
  if (activeCategory || normalizedQuery) {
    const baseItems = activeCategory
      ? getVocabByCategory(activeCategory.id)
      : searchResults;
    const catMasteredCount = baseItems.filter((v) => masteredSet.has(v.id)).length;

    return (
      <main className="mx-auto w-full max-w-4xl px-3.5 pb-24 pt-5 sm:px-6 sm:pt-8 lg:px-8 lg:pb-24">
        {/* Header bar */}
        <div className="flex flex-col gap-3 border-b border-[#EAE5DA] pb-4">
          <button
            type="button"
            onClick={handleBackToCategories}
            className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-[#5D665F] transition-colors hover:text-[#0B733E] sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Semua kategori N5
          </button>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#1D231F] sm:text-3xl">
                {activeCategory
                  ? `${activeCategory.order}. ${activeCategory.title}`
                  : `Hasil pencarian "${searchQuery}"`}
              </h1>
              <p className="mt-0.5 text-xs tabular-nums text-[#5D665F] sm:text-sm">
                {activeCategory ? activeCategory.subtitle : `${baseItems.length} kata ditemukan`}
                {activeCategory && ` · ${catMasteredCount}/${baseItems.length} hafal`}
              </p>
            </div>

            {baseItems.length >= 4 && (
              <button
                type="button"
                onClick={() =>
                  onStartQuiz(
                    activeCategory
                      ? `Kuis: ${activeCategory.title}`
                      : 'Kuis Hasil Pencarian',
                    `${Math.min(12, baseItems.length)} kosakata N5`,
                    baseItems,
                    Math.min(12, baseItems.length)
                  )
                }
                className="btn-primary-tactile inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B733E] px-5 py-2.5 text-sm font-bold text-white sm:w-auto"
              >
                <Play className="h-4 w-4 fill-current" />
                Kuis bab ini
              </button>
            )}
          </div>

          {baseItems.length >= 4 && (
            <div className="mt-1">
              <ModeSelector
                options={VOCAB_MODE_OPTIONS}
                selected={progress.vocabDeliveryModes}
                onToggle={onToggleVocabMode}
                soundEnabled={progress.soundEnabled}
                label="Cara penyampaian kuis"
              />
            </div>
          )}

          {/* Controls row: View mode + filter + display toggles */}
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2.5">
            <div className="inline-flex rounded-xl bg-[#EFECE3] p-1">
              <button
                type="button"
                onClick={() => {
                  playTapSound(progress.soundEnabled);
                  setStudyMode('list');
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  studyMode === 'list'
                    ? 'bg-white text-[#0B733E] shadow-sm'
                    : 'text-[#5D665F] hover:text-[#1D231F]'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                Daftar
              </button>
              <button
                type="button"
                onClick={() => {
                  playTapSound(progress.soundEnabled);
                  setStudyMode('flashcard');
                  setCardIndex(0);
                  setCardFlipped(false);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  studyMode === 'flashcard'
                    ? 'bg-white text-[#0B733E] shadow-sm'
                    : 'text-[#5D665F] hover:text-[#1D231F]'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Flashcard
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playTapSound(progress.soundEnabled);
                  onToggleKanji();
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                  progress.showVocabKanji
                    ? 'border-[#0B733E]/40 bg-[#E8F5ED] text-[#0B6335]'
                    : 'border-[#EAE5DA] bg-white text-[#7A827C]'
                }`}
              >
                Kanji {progress.showVocabKanji ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => {
                  playTapSound(progress.soundEnabled);
                  onToggleRomaji();
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                  progress.showVocabRomaji
                    ? 'border-[#0B733E]/40 bg-[#E8F5ED] text-[#0B6335]'
                    : 'border-[#EAE5DA] bg-white text-[#7A827C]'
                }`}
              >
                Romaji {progress.showVocabRomaji ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {/* Filter status tabs */}
          <div className="flex items-center gap-4 text-xs font-semibold">
            {(
              [
                { id: 'all', label: `Semua (${baseItems.length})` },
                {
                  id: 'learning',
                  label: `Belum hafal (${baseItems.length - catMasteredCount})`,
                },
                { id: 'mastered', label: `Hafal (${catMasteredCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playTapSound(progress.soundEnabled);
                  setFilterMode(tab.id);
                  setCardIndex(0);
                  setCardFlipped(false);
                }}
                className={`border-b-2 pb-1 transition-colors ${
                  filterMode === tab.id
                    ? 'border-[#0B733E] text-[#0B733E]'
                    : 'border-transparent text-[#7A827C] hover:text-[#1D231F]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Empty filter state */}
        {categoryItems.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-[#DFD9CC] bg-white px-6 py-12 text-center">
            <p className="text-sm font-bold text-[#1D231F]">
              Tidak ada kosakata di filter ini
            </p>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className="mt-3 text-xs font-semibold text-[#0B733E] underline underline-offset-4"
            >
              Tampilkan semua kata
            </button>
          </div>
        ) : studyMode === 'flashcard' && activeCard ? (
          /* Interactive Flashcard Mode */
          <div className="mx-auto mt-6 max-w-md">
            <div className="mb-3 flex items-center justify-between text-xs font-semibold tabular-nums text-[#7A827C]">
              <span>
                Kartu {safeCardIdx + 1} / {categoryItems.length}
              </span>
              <span className="text-[#0B733E]">
                {masteredSet.has(activeCard.id) ? 'Sudah hafal' : 'Belum hafal'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                playTapSound(progress.soundEnabled);
                if (!cardFlipped) {
                  speakJapanese(activeCard.kana, { enabled: progress.soundEnabled });
                }
                setCardFlipped((prev) => !prev);
              }}
              className="btn-tactile flex min-h-[280px] w-full flex-col items-center justify-center rounded-[28px] border border-[#EAE5DA] bg-white px-6 py-8 text-center sm:min-h-[320px]"
            >
              {!cardFlipped ? (
                <div className="animate-card-enter flex flex-col items-center">
                  <span className="rounded-full bg-[#E8F5ED] px-3.5 py-1 text-[11px] font-semibold text-[#0B6335]">
                    {activeCard.pos} · Ketuk untuk lihat arti
                  </span>
                  <span className="font-jp mt-7 text-4xl font-bold leading-tight text-[#1D231F] sm:text-5xl">
                    {renderPrimaryJp(activeCard)}
                  </span>
                  {progress.showVocabKanji && activeCard.kanji && (
                    <span className="font-jp mt-2 text-lg font-medium text-[#5D665F]">
                      {activeCard.kana}
                    </span>
                  )}
                  {progress.showVocabRomaji && (
                    <span className="mt-2 text-sm font-semibold text-[#0B733E]">
                      {activeCard.romaji}
                    </span>
                  )}
                </div>
              ) : (
                <div className="animate-card-enter flex flex-col items-center">
                  <span className="rounded-full bg-[#FAF8F3] px-3 py-1 text-[11px] font-semibold text-[#7A827C]">
                    Arti bahasa Indonesia
                  </span>
                  <p className="mt-5 text-2xl font-extrabold text-[#1D231F] sm:text-3xl">
                    {activeCard.meaning}
                  </p>
                  <p className="font-jp mt-3 text-base font-semibold text-[#5D665F]">
                    {activeCard.kanji ? `${activeCard.kanji} · ` : ''}
                    {activeCard.kana}
                    {progress.showVocabRomaji ? ` (${activeCard.romaji})` : ''}
                  </p>
                  <div className="mt-5 w-full rounded-2xl bg-[#FAF8F3] px-4 py-3 text-xs leading-relaxed">
                    <p className="font-jp font-semibold text-[#1D231F]">
                      {activeCard.exampleJp}
                    </p>
                    <p className="mt-1 text-[#5D665F]">{activeCard.exampleId}</p>
                  </div>
                </div>
              )}

              <span className="mt-6 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#8C928B]">
                <RotateCw className="h-3.5 w-3.5" />
                {cardFlipped ? 'Ketuk untuk kembali ke kata Jepang' : 'Ketuk kartu untuk membalik'}
              </span>
            </button>

            {/* Quick audio + prev/next + mastery actions */}
            <div className="mt-4 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setCardFlipped(false);
                  setCardIndex((prev) =>
                    prev === 0 ? categoryItems.length - 1 : prev - 1
                  );
                }}
                className="btn-tactile flex h-11 w-11 items-center justify-center rounded-xl border border-[#EAE5DA] bg-white text-[#5D665F]"
                aria-label="Kartu sebelumnya"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() =>
                  speakJapanese(activeCard.kana, { enabled: progress.soundEnabled })
                }
                className="btn-tactile inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[#EAE5DA] bg-white text-xs font-bold text-[#0B733E]"
              >
                <Volume2 className="h-4 w-4" />
                Dengar kata
              </button>

              <button
                type="button"
                onClick={() => {
                  setCardFlipped(false);
                  setCardIndex((prev) => (prev + 1) % categoryItems.length);
                }}
                className="btn-tactile flex h-11 w-11 items-center justify-center rounded-xl border border-[#EAE5DA] bg-white text-[#5D665F]"
                aria-label="Kartu berikutnya"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleMarkFlashcard(false)}
                className="btn-tactile rounded-2xl border border-[#EAE5DA] bg-white py-3 text-sm font-bold text-[#5D665F] hover:text-[#1D231F]"
              >
                Belum hafal
              </button>
              <button
                type="button"
                onClick={() => handleMarkFlashcard(true)}
                className="btn-primary-tactile inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#0B733E] py-3 text-sm font-bold text-white"
              >
                <Check className="h-4 w-4" strokeWidth={3} />
                Sudah hafal
              </button>
            </div>
          </div>
        ) : (
          /* Word List View */
          <div className="mt-5 divide-y divide-[#EAE5DA] overflow-hidden rounded-2xl border border-[#EAE5DA] bg-white">
            {categoryItems.map((item) => {
              const isMastered = masteredSet.has(item.id);
              const isExpanded = expandedId === item.id;
              return (
                <div key={item.id} className={isMastered ? 'bg-[#F8FCF9]' : ''}>
                  <div className="flex items-center gap-2.5 px-3.5 py-3 sm:gap-4 sm:px-5 sm:py-3.5">
                    {/* Bookmark / Mastered toggle */}
                    <button
                      type="button"
                      onClick={() => {
                        if (!isMastered) {
                          playCorrectSound(1, progress.soundEnabled);
                        } else {
                          playTapSound(progress.soundEnabled);
                        }
                        onToggleMastered(item.id, !isMastered);
                      }}
                      aria-label={
                        isMastered
                          ? `Tandai ${item.kana} belum hafal`
                          : `Tandai ${item.kana} sudah hafal`
                      }
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        isMastered
                          ? 'border-[#0B733E] bg-[#0B733E] text-white'
                          : 'border-[#CFC7B7] bg-white text-transparent hover:border-[#0B733E]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={3} />
                    </button>

                    {/* Word details */}
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId((prev) => (prev === item.id ? null : item.id))
                      }
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <span className="font-jp text-lg font-bold text-[#1D231F] sm:text-xl">
                          {renderPrimaryJp(item)}
                        </span>
                        {progress.showVocabKanji && item.kanji && (
                          <span className="font-jp text-xs font-medium text-[#5D665F] sm:text-sm">
                            {item.kana}
                          </span>
                        )}
                        {progress.showVocabRomaji && (
                          <span className="text-xs font-medium text-[#0B733E]">
                            {item.romaji}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-[#3B433E] sm:text-sm">
                        {item.meaning}
                        <span className="ml-2 text-[11px] font-normal text-[#8C928B]">
                          · {item.pos}
                        </span>
                      </p>
                    </button>

                    {/* Audio + expand */}
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          speakJapanese(item.kana, { enabled: progress.soundEnabled })
                        }
                        aria-label={`Dengar ${item.kana}`}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E8F5ED] text-[#0B6335] transition-colors hover:bg-[#D5ECDF]"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId((prev) => (prev === item.id ? null : item.id))
                        }
                        aria-label="Lihat contoh kalimat"
                        className="flex h-8 w-8 items-center justify-center rounded-full text-[#8C928B] hover:bg-[#EFECE3]"
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Expandable example sentence */}
                  {isExpanded && (
                    <div className="animate-card-enter flex items-center justify-between gap-3 border-t border-[#EFECE3] bg-[#FAF8F3] px-4 py-3 sm:px-5">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-[#7A827C]">
                          Contoh kalimat
                        </p>
                        <p className="font-jp mt-0.5 text-sm font-semibold text-[#1D231F]">
                          {item.exampleJp}
                        </p>
                        <p className="mt-0.5 text-xs text-[#5D665F]">
                          {item.exampleId}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          speakJapanese(item.exampleJp, {
                            enabled: progress.soundEnabled,
                          })
                        }
                        aria-label="Dengar contoh kalimat"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#0B733E] shadow-sm hover:bg-[#E8F5ED]"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    );
  }

  // Main N5 Vocabulary Categories Hub
  return (
    <main className="mx-auto w-full max-w-6xl px-3.5 pb-24 pt-5 sm:px-6 sm:pt-9 lg:px-8 lg:pb-24">
      {onSwitchTab && (
        <div className="mb-5 flex w-full max-w-sm rounded-2xl bg-[#EFECE3] p-1">
          <button
            type="button"
            onClick={() => playTapSound(progress.soundEnabled)}
            className="flex-1 rounded-xl bg-white py-2 text-xs font-bold text-[#0B733E] shadow-sm transition-all sm:text-sm"
          >
            Kotoba N5
          </button>
          <button
            type="button"
            onClick={() => {
              playTapSound(progress.soundEnabled);
              onSwitchTab('grammar');
            }}
            className="flex-1 rounded-xl py-2 text-xs font-bold text-[#5D665F] transition-all hover:text-[#1D231F] sm:text-sm"
          >
            Bunpō N5
          </button>
        </div>
      )}

      <div className="flex flex-col gap-4 border-b border-[#EAE5DA] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#1D231F] sm:text-3xl">
            Kosakata Wajib JLPT N5
          </h1>
          <p className="mt-1 text-xs text-[#5D665F] sm:text-sm">
            {totalWords} kosakata inti dalam 12 tema lengkap dengan audio, contoh kalimat, flashcard, dan kuis.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onStartQuiz(
              'Kuis Campuran Kosakata N5',
              '15 kata acak dari semua tema',
              ALL_VOCAB_N5,
              15
            )
          }
          className="btn-primary-tactile inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B733E] px-5 py-2.5 text-sm font-bold text-white lg:w-auto"
        >
          <Play className="h-4 w-4 fill-current" />
          Kuis acak N5
        </button>
      </div>

      {/* Progress summary + search bar */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#EAE5DA] bg-white p-4 lg:col-span-5">
          <div className="flex items-baseline justify-between text-xs font-semibold">
            <span className="text-[#5D665F]">Progres hafalan N5</span>
            <span className="tabular-nums text-[#0B733E]">
              {totalMastered} / {totalWords} kata · {overallPercent}%
            </span>
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#ECE7DC]">
            <div
              className="h-full rounded-full bg-[#0B733E] transition-all duration-300"
              style={{ width: `${overallPercent}%` }}
            />
          </div>
        </div>

        <div className="relative flex items-center lg:col-span-7">
          <Search className="pointer-events-none absolute left-4 h-4 w-4 text-[#8C928B]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari arti Indonesia, romaji, kana, atau kanji..."
            className="w-full rounded-2xl border border-[#EAE5DA] bg-white py-3.5 pl-11 pr-10 text-sm text-[#1D231F] placeholder:text-[#8C928B] focus:border-[#0B733E] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian"
              className="absolute right-3 flex h-7 w-7 items-center justify-center rounded-full text-[#8C928B] hover:bg-[#EFECE3]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="mt-4">
        <ModeSelector
          options={VOCAB_MODE_OPTIONS}
          selected={progress.vocabDeliveryModes}
          onToggle={onToggleVocabMode}
          soundEnabled={progress.soundEnabled}
          label="Cara penyampaian kuis kosakata"
        />
      </div>

      {/* 12 Thematic Categories Grid */}
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
        {VOCAB_CATEGORIES.map((cat) => {
          const items = getVocabByCategory(cat.id);
          const masteredCount = items.filter((v) => masteredSet.has(v.id)).length;
          const pct = Math.round((masteredCount / Math.max(items.length, 1)) * 100);
          const done = masteredCount === items.length && items.length > 0;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleOpenCategory(cat.id)}
              className={`btn-tactile group flex flex-col justify-between rounded-2xl border bg-white p-4 text-left transition-colors sm:p-5 ${
                done
                  ? 'border-[#C6E6D4] bg-[#F8FCF9]'
                  : 'border-[#EAE5DA] hover:border-[#0B733E]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="font-jp rounded-xl bg-[#E8F5ED] px-3 py-1.5 text-sm font-bold text-[#0B733E]">
                    {cat.sampleJp}
                  </span>
                  {done && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0B733E]" />
                  )}
                </div>

                <h2 className="mt-3.5 text-base font-extrabold text-[#1D231F] group-hover:text-[#0B733E]">
                  {cat.order}. {cat.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#5D665F]">
                  {cat.subtitle}
                </p>
              </div>

              <div className="mt-4 pt-2">
                <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums text-[#7A827C]">
                  <span>{items.length} kata</span>
                  <span className={masteredCount > 0 ? 'text-[#0B733E]' : ''}>
                    {masteredCount}/{items.length} hafal
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ECE7DC]">
                  <div
                    className="h-full rounded-full bg-[#0B733E] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </main>
  );
}
