import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Play,
  Search,
  Volume2,
  X,
} from 'lucide-react';
import {
  ALL_GRAMMAR_N5,
  GRAMMAR_CATEGORIES,
  getGrammarByCategory,
  getGrammarCategoryById,
} from '../data/grammarN5';
import { GrammarItem, UserProgress } from '../types';
import { playCorrectSound, playTapSound, speakJapanese } from '../utils/audio';

interface GrammarHubViewProps {
  progress: UserProgress;
  onToggleMastered: (grammarId: string, mastered: boolean) => void;
  onToggleRomaji: () => void;
  onToggleKanji: () => void;
  onStartQuiz: (
    title: string,
    subtitle: string,
    items: GrammarItem[],
    count?: number
  ) => void;
  onSwitchTab?: (tab: 'vocab' | 'grammar') => void;
}

export function GrammarHubView({
  progress,
  onToggleMastered,
  onToggleRomaji,
  onToggleKanji,
  onStartQuiz,
  onSwitchTab,
}: GrammarHubViewProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const masteredSet = useMemo(
    () => new Set(progress.masteredGrammar || []),
    [progress.masteredGrammar]
  );

  const totalMastered = ALL_GRAMMAR_N5.filter((g) => masteredSet.has(g.id)).length;
  const totalPatterns = ALL_GRAMMAR_N5.length;
  const overallPercent = Math.round((totalMastered / Math.max(totalPatterns, 1)) * 100);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!normalizedQuery) return [];
    return ALL_GRAMMAR_N5.filter(
      (item) =>
        item.pattern.toLowerCase().includes(normalizedQuery) ||
        item.badge.toLowerCase().includes(normalizedQuery) ||
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.summary.toLowerCase().includes(normalizedQuery) ||
        item.explanation.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const activeCategory = selectedCategoryId
    ? getGrammarCategoryById(selectedCategoryId)
    : undefined;

  const displayItems = activeCategory
    ? getGrammarByCategory(activeCategory.id)
    : searchResults;

  const handleOpenCategory = (catId: string) => {
    playTapSound(progress.soundEnabled);
    setSelectedCategoryId(catId);
    const items = getGrammarByCategory(catId);
    setExpandedId(items[0]?.id ?? null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToCategories = () => {
    playTapSound(progress.soundEnabled);
    setSelectedCategoryId(null);
    setSearchQuery('');
    setExpandedId(null);
  };

  const handleToggleItemMastered = (item: GrammarItem) => {
    const next = !masteredSet.has(item.id);
    onToggleMastered(item.id, next);
    if (next) playCorrectSound(2, progress.soundEnabled);
    else playTapSound(progress.soundEnabled);
  };

  // Category detail or search results
  if (activeCategory || normalizedQuery) {
    const catMasteredCount = displayItems.filter((g) => masteredSet.has(g.id)).length;

    return (
      <main className="mx-auto w-full max-w-4xl px-3.5 pb-24 pt-5 sm:px-6 sm:pt-8 lg:px-8 lg:pb-24">
        <div className="flex flex-col gap-3 border-b border-[#EAE5DA] pb-4">
          <button
            type="button"
            onClick={handleBackToCategories}
            className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-[#5D665F] transition-colors hover:text-[#0B733E] sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Semua topik Bunpō N5
          </button>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#1D231F] sm:text-3xl">
                {activeCategory
                  ? `${activeCategory.order}. ${activeCategory.title}`
                  : `Hasil pencarian "${searchQuery}"`}
              </h1>
              <p className="mt-0.5 text-xs tabular-nums text-[#5D665F] sm:text-sm">
                {activeCategory
                  ? `${activeCategory.subtitle} · ${catMasteredCount}/${displayItems.length} hafal`
                  : `${displayItems.length} pola ditemukan`}
              </p>
            </div>

            {displayItems.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  onStartQuiz(
                    activeCategory
                      ? `Bunpō: ${activeCategory.title}`
                      : 'Kuis Bunpō Pencarian',
                    `${displayItems.length} pola · ${Math.min(8, displayItems.length * 2)} soal`,
                    displayItems,
                    Math.min(8, displayItems.length * 2)
                  )
                }
                className="btn-primary-tactile inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B733E] px-5 py-2.5 text-sm font-bold text-white sm:w-auto"
              >
                <Play className="h-4 w-4 fill-current" />
                Kuis topik ini
              </button>
            )}
          </div>

          {/* Display toggles */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                playTapSound(progress.soundEnabled);
                onToggleKanji();
              }}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                progress.showVocabKanji
                  ? 'border-[#0B733E]/40 bg-[#E8F5ED] text-[#0B6335]'
                  : 'border-[#EAE5DA] bg-white text-[#7A827C]'
              }`}
            >
              Kanji: {progress.showVocabKanji ? 'Tampil' : 'Kana saja'}
            </button>
            <button
              type="button"
              onClick={() => {
                playTapSound(progress.soundEnabled);
                onToggleRomaji();
              }}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                progress.showVocabRomaji
                  ? 'border-[#0B733E]/40 bg-[#E8F5ED] text-[#0B6335]'
                  : 'border-[#EAE5DA] bg-white text-[#7A827C]'
              }`}
            >
              Romaji: {progress.showVocabRomaji ? 'Tampil' : 'Sembunyi'}
            </button>
          </div>
        </div>

        {/* Grammar pattern cards */}
        {displayItems.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-[#DFD8CA] bg-white p-8 text-center">
            <p className="text-sm font-bold text-[#1D231F]">Pola tidak ditemukan</p>
            <p className="mt-1 text-xs text-[#7A827C]">
              Coba kata kunci lain seperti は, を, たい, atau ください.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {displayItems.map((item) => {
              const isExpanded = expandedId === item.id;
              const isMastered = masteredSet.has(item.id);
              const stat = (progress.grammarStats || {})[item.id];
              const acc =
                stat && stat.correct + stat.wrong > 0
                  ? Math.round((stat.correct / (stat.correct + stat.wrong)) * 100)
                  : null;

              return (
                <article
                  key={item.id}
                  className={`overflow-hidden rounded-2xl border bg-white transition-colors ${
                    isMastered ? 'border-[#BFE3CE]' : 'border-[#EAE5DA]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      playTapSound(progress.soundEnabled);
                      setExpandedId(isExpanded ? null : item.id);
                    }}
                    className="flex w-full items-start justify-between gap-3 px-4 py-4 text-left hover:bg-[#FCFBF8] sm:px-5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-jp rounded-lg bg-[#E8F5ED] px-2.5 py-0.5 text-xs font-bold text-[#0B6335]">
                          {item.pattern}
                        </span>
                        {isMastered && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F5ED] px-2 py-0.5 text-[10px] font-bold text-[#0B733E]">
                            <CheckCircle2 className="h-3 w-3" />
                            Hafal
                          </span>
                        )}
                        {acc !== null && (
                          <span className="text-[11px] font-semibold tabular-nums text-[#7A827C]">
                            Akurasi {acc}%
                          </span>
                        )}
                      </div>
                      <h2 className="mt-2 text-sm font-extrabold text-[#1D231F] sm:text-base">
                        {item.title}
                      </h2>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#5D665F]">
                        {item.summary}
                      </p>
                    </div>
                    <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F5F2EB] text-[#5D665F]">
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-[#EFECE3] bg-[#FCFBF8] px-4 py-4 sm:px-5">
                      {/* Formula */}
                      <div className="rounded-xl border border-[#EAE5DA] bg-white px-3.5 py-2.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A827C]">
                          Rumus pola
                        </p>
                        <p className="font-jp mt-1 text-sm font-bold text-[#0B733E]">
                          {item.structure}
                        </p>
                      </div>

                      {/* Explanation */}
                      <p className="mt-3 text-xs leading-relaxed text-[#3B423D] sm:text-sm">
                        {item.explanation}
                      </p>

                      {/* Common mistake tip */}
                      <div className="mt-3 rounded-xl border border-[#F5DFA8] bg-[#FFFBEB] px-3.5 py-2.5">
                        <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#8A5200]">
                          <Lightbulb className="h-3.5 w-3.5 shrink-0" />
                          Catatan penting
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#5D5337]">
                          {item.tip}
                        </p>
                      </div>

                      {/* Examples */}
                      <div className="mt-4 space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A827C]">
                          Contoh kalimat (ketuk untuk dengar)
                        </p>
                        {item.examples.map((ex, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              speakJapanese(ex.kana.replace(/\s+/g, ''), {
                                enabled: progress.soundEnabled,
                                rate: 0.88,
                              })
                            }
                            className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#EAE5DA] bg-white px-3.5 py-3 text-left transition-colors hover:border-[#0B733E]"
                          >
                            <div className="min-w-0">
                              <p className="font-jp text-sm font-bold text-[#1D231F] sm:text-base">
                                {progress.showVocabKanji ? ex.jp : ex.kana}
                              </p>
                              {progress.showVocabKanji && (
                                <p className="font-jp mt-0.5 text-xs text-[#5D665F]">
                                  {ex.kana}
                                </p>
                              )}
                              {progress.showVocabRomaji && (
                                <p className="mt-0.5 text-xs font-semibold text-[#0B733E]">
                                  {ex.romaji}
                                </p>
                              )}
                              <p className="mt-0.5 text-xs text-[#5D665F]">{ex.id}</p>
                            </div>
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8F5ED] text-[#0B6335]">
                              <Volume2 className="h-4 w-4" />
                            </span>
                          </button>
                        ))}
                      </div>

                      {/* Actions */}
                      <div className="mt-4 flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleToggleItemMastered(item)}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                            isMastered
                              ? 'border-[#0B733E] bg-[#0B733E] text-white'
                              : 'border-[#E2DDD2] bg-white text-[#1D231F] hover:border-[#0B733E] hover:text-[#0B733E]'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                          {isMastered ? 'Sudah dikuasai' : 'Tandai hafal'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onStartQuiz(
                              `Latihan: ${item.badge}`,
                              item.title,
                              [item],
                              item.quizzes.length
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#0B733E]/40 bg-[#E8F5ED] px-3.5 py-2 text-xs font-bold text-[#0B6335] hover:bg-[#D7EEE0]"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                          Latih pola ini
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    );
  }

  // Main Bunpo N5 Hub
  return (
    <main className="mx-auto w-full max-w-5xl px-3.5 pb-24 pt-5 sm:px-6 sm:pt-9 lg:px-8 lg:pb-24">
      {onSwitchTab && (
        <div className="mb-5 flex w-full max-w-sm rounded-2xl bg-[#EFECE3] p-1">
          <button
            type="button"
            onClick={() => {
              playTapSound(progress.soundEnabled);
              onSwitchTab('vocab');
            }}
            className="flex-1 rounded-xl py-2 text-xs font-bold text-[#5D665F] transition-all hover:text-[#1D231F] sm:text-sm"
          >
            Kotoba N5
          </button>
          <button
            type="button"
            onClick={() => playTapSound(progress.soundEnabled)}
            className="flex-1 rounded-xl bg-white py-2 text-xs font-bold text-[#0B733E] shadow-sm transition-all sm:text-sm"
          >
            Bunpō N5
          </button>
        </div>
      )}

      {/* Header + CTA */}
      <div className="flex flex-col gap-4 border-b border-[#EAE5DA] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#1D231F] sm:text-3xl">
            Bunpō &amp; Pola Kalimat N5
          </h1>
          <p className="mt-1 text-xs text-[#5D665F] sm:text-sm">
            {totalPatterns} pola tata bahasa dan partikel inti dalam {GRAMMAR_CATEGORIES.length} topik, lengkap dengan contoh audio &amp; kuis isi rumpang.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onStartQuiz(
              'Kuis Campuran Bunpō N5',
              '12 soal acak dari seluruh topik N5',
              ALL_GRAMMAR_N5,
              12
            )
          }
          className="btn-primary-tactile inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0B733E] px-5 py-2.5 text-sm font-bold text-white sm:w-auto"
        >
          <Play className="h-4 w-4 fill-current" />
          Kuis Campuran N5
        </button>
      </div>

      {/* Overall progress bar */}
      <div className="mt-5 rounded-2xl border border-[#EAE5DA] bg-white p-4 sm:flex sm:items-center sm:justify-between sm:gap-6">
        <div className="flex-1">
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="font-bold text-[#1D231F]">Progres penguasaan Bunpō N5</span>
            <span className="font-extrabold tabular-nums text-[#0B733E]">
              {totalMastered}/{totalPatterns} pola ({overallPercent}%)
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#EFECE3]">
            <div
              className="h-full rounded-full bg-[#0B733E] transition-all duration-300"
              style={{ width: `${overallPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Search bar */}
      <div className="relative mt-4">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C928B]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari partikel atau pola (mis. は, を, たい, ください)..."
          className="w-full rounded-2xl border border-[#E2DDD2] bg-white py-3 pl-10 pr-10 text-sm text-[#1D231F] placeholder:text-[#9BA29C] focus:border-[#0B733E] focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Hapus pencarian"
            className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#7A827C] hover:bg-[#F3F0E8]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Category cards */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {GRAMMAR_CATEGORIES.map((cat) => {
          const items = getGrammarByCategory(cat.id);
          const done = items.filter((g) => masteredSet.has(g.id)).length;
          const pct = Math.round((done / Math.max(items.length, 1)) * 100);
          const complete = done === items.length && items.length > 0;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleOpenCategory(cat.id)}
              className={`btn-tactile group flex h-full flex-col justify-between rounded-2xl border bg-white p-4 text-left transition-colors sm:rounded-3xl sm:p-5 ${
                complete
                  ? 'border-[#BFE3CE] bg-[#F5FBF7]'
                  : 'border-[#EAE5DA] hover:border-[#0B733E]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="font-jp rounded-xl bg-[#E8F5ED] px-2.5 py-1 text-xs font-bold text-[#0B6335]">
                    {cat.sampleJp}
                  </span>
                  <span className="text-[11px] font-bold tabular-nums text-[#7A827C]">
                    {done}/{items.length}
                  </span>
                </div>
                <h2 className="mt-3 text-sm font-extrabold text-[#1D231F] group-hover:text-[#0B733E] sm:text-base">
                  {cat.order}. {cat.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#5D665F]">
                  {cat.subtitle}
                </p>
              </div>

              <div className="mt-4">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE3]">
                  <div
                    className="h-full rounded-full bg-[#0B733E] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-2.5 flex items-center justify-between text-xs font-bold text-[#0B733E]">
                  <span>{complete ? 'Selesai · Tinjau' : 'Pelajari pola'}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </main>
  );
}
