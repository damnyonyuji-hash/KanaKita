import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookA,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  Keyboard,
  PenTool,
  RotateCcw,
  Target,
  Trash2,
  Trophy,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { ALL_KANA, getKanaByGroup } from '../data/kana';
import { ALL_VOCAB_N5, VOCAB_CATEGORIES, getVocabByCategory } from '../data/vocabN5';
import { ALL_GRAMMAR_N5, GRAMMAR_CATEGORIES, getGrammarByCategory } from '../data/grammarN5';
import {
  AppView,
  KanaItem,
  SessionKind,
  SpeedTypingConfig,
  TestBestRecord,
  UserProgress,
} from '../types';
import { playTapSound, speakJapanese } from '../utils/audio';
import {
  getLevelInfo,
  getRecentDayKeys,
  getTodayKey,
  getWeakKanaItems,
} from '../utils/storage';
import { TestScope, WritingTestScope } from './TestOutView';

interface ProgressViewProps {
  progress: UserProgress;
  onNavigate: (view: AppView) => void;
  onOpenN5Tab?: (tab: 'vocab' | 'grammar') => void;
  onStartTest: (scope: TestScope) => void;
  onStartSpeedTyping: (config: SpeedTypingConfig) => void;
  onStartWritingTest: (scope: WritingTestScope, hideGuide: boolean) => void;
  onRetryWeakKana: (items: KanaItem[]) => void;
  onResetProgress: () => void;
}

type RecordFilter =
  | 'all'
  | 'testout'
  | 'speed-typing'
  | 'writing-test'
  | 'vocab-quiz'
  | 'grammar-quiz';

const FILTER_TABS: { id: RecordFilter; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'testout', label: 'Tes Pilihan' },
  { id: 'speed-typing', label: 'Ketik Cepat' },
  { id: 'writing-test', label: 'Menulis' },
  { id: 'vocab-quiz', label: 'Kotoba N5' },
  { id: 'grammar-quiz', label: 'Bunpō N5' },
];

const SHORT_DAYS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const SHORT_MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function formatDuration(ms: number): string {
  if (!ms || ms <= 0) return '—';
  const totalSec = Math.max(1, Math.round(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins === 0) return `${secs} dtk`;
  return `${mins}m ${String(secs).padStart(2, '0')}d`;
}

function formatDayLabel(dayKey: string): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  return `${SHORT_DAYS_ID[date.getDay()]}, ${d} ${SHORT_MONTHS_ID[(m || 1) - 1]}`;
}

function formatRelativeTime(ts: number): string {
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const d = new Date(ts);
  return `${d.getDate()} ${SHORT_MONTHS_ID[d.getMonth()]} · ${String(
    d.getHours()
  ).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function getKindMeta(kind: SessionKind): {
  label: string;
  icon: typeof BookOpen;
  badgeClass: string;
} {
  switch (kind) {
    case 'testout':
      return {
        label: 'Tes Pilihan',
        icon: Trophy,
        badgeClass: 'bg-[#FEF3DC] text-[#A66200]',
      };
    case 'speed-typing':
      return {
        label: 'Ketik Cepat',
        icon: Keyboard,
        badgeClass: 'bg-[#E8F5ED] text-[#0B6335]',
      };
    case 'writing-test':
      return {
        label: 'Tes Menulis',
        icon: PenTool,
        badgeClass: 'bg-[#EEF2FF] text-[#3730A3]',
      };
    case 'vocab-quiz':
      return {
        label: 'Kotoba N5',
        icon: BookA,
        badgeClass: 'bg-[#FCE7F3] text-[#9D174D]',
      };
    case 'grammar-quiz':
      return {
        label: 'Bunpō N5',
        icon: BookOpen,
        badgeClass: 'bg-[#E0F2FE] text-[#075985]',
      };
    case 'retry':
      return {
        label: 'Ulangi',
        icon: RotateCcw,
        badgeClass: 'bg-[#FDECE9] text-[#A5281F]',
      };
    case 'custom':
      return {
        label: 'Tabel Kana',
        icon: Target,
        badgeClass: 'bg-[#E8F5ED] text-[#0B6335]',
      };
    default:
      return {
        label: 'Materi',
        icon: BookOpen,
        badgeClass: 'bg-[#F3F0E8] text-[#5D665F]',
      };
  }
}

export function ProgressView({
  progress,
  onNavigate,
  onOpenN5Tab,
  onStartTest,
  onStartSpeedTyping,
  onStartWritingTest,
  onRetryWeakKana,
  onResetProgress,
}: ProgressViewProps) {
  const [recordFilter, setRecordFilter] = useState<RecordFilter>('all');
  const [selectedDay, setSelectedDay] = useState<string>(() => getTodayKey());
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const today = getTodayKey();
  const levelInfo = getLevelInfo(progress.xp);

  // Aggregate overall accuracy across Kana, N5 Vocab, and N5 Grammar
  const overallStats = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    Object.values(progress.charStats || {}).forEach((s) => {
      correct += s.correct;
      wrong += s.wrong;
    });
    Object.values(progress.vocabStats || {}).forEach((s) => {
      correct += s.correct;
      wrong += s.wrong;
    });
    Object.values(progress.grammarStats || {}).forEach((s) => {
      correct += s.correct;
      wrong += s.wrong;
    });
    const total = correct + wrong;
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : null;
    return { correct, wrong, total, accuracy };
  }, [progress.charStats, progress.vocabStats, progress.grammarStats]);

  // Script & N5 mastery breakdowns
  const masteryBreakdown = useMemo(() => {
    const countMastered = (script: 'hiragana' | 'katakana', group: 'basic' | 'dakuten' | 'yoon') => {
      const items = getKanaByGroup(script, group);
      const done = items.filter((item) => progress.masteredRows[`${script}:${item.rowId}`]).length;
      return { done, total: items.length, pct: Math.round((done / Math.max(items.length, 1)) * 100) };
    };

    const hiraBasic = countMastered('hiragana', 'basic');
    const hiraDakuten = countMastered('hiragana', 'dakuten');
    const hiraYoon = countMastered('hiragana', 'yoon');

    const kataBasic = countMastered('katakana', 'basic');
    const kataDakuten = countMastered('katakana', 'dakuten');
    const kataYoon = countMastered('katakana', 'yoon');

    const hiraAllDone = hiraBasic.done + hiraDakuten.done + hiraYoon.done;
    const hiraAllTotal = hiraBasic.total + hiraDakuten.total + hiraYoon.total;
    const kataAllDone = kataBasic.done + kataDakuten.done + kataYoon.done;
    const kataAllTotal = kataBasic.total + kataDakuten.total + kataYoon.total;

    const masteredVocabSet = new Set(progress.masteredVocab || []);
    const vocabDone = ALL_VOCAB_N5.filter((w) => masteredVocabSet.has(w.id)).length;
    const vocabTotal = ALL_VOCAB_N5.length;
    const categoriesCompleted = VOCAB_CATEGORIES.filter((cat) => {
      const words = getVocabByCategory(cat.id);
      return words.length > 0 && words.every((w) => masteredVocabSet.has(w.id));
    }).length;

    const masteredGrammarSet = new Set(progress.masteredGrammar || []);
    const grammarDone = ALL_GRAMMAR_N5.filter((g) => masteredGrammarSet.has(g.id)).length;
    const grammarTotal = ALL_GRAMMAR_N5.length;
    const grammarCategoriesCompleted = GRAMMAR_CATEGORIES.filter((cat) => {
      const patterns = getGrammarByCategory(cat.id);
      return patterns.length > 0 && patterns.every((p) => masteredGrammarSet.has(p.id));
    }).length;

    return {
      hira: {
        allDone: hiraAllDone,
        allTotal: hiraAllTotal,
        allPct: Math.round((hiraAllDone / Math.max(hiraAllTotal, 1)) * 100),
        groups: [
          { label: 'Dasar', ...hiraBasic },
          { label: 'Dakuten', ...hiraDakuten },
          { label: 'Yōon', ...hiraYoon },
        ],
      },
      kata: {
        allDone: kataAllDone,
        allTotal: kataAllTotal,
        allPct: Math.round((kataAllDone / Math.max(kataAllTotal, 1)) * 100),
        groups: [
          { label: 'Dasar', ...kataBasic },
          { label: 'Dakuten', ...kataDakuten },
          { label: 'Yōon', ...kataYoon },
        ],
      },
      vocab: {
        done: vocabDone,
        total: vocabTotal,
        pct: Math.round((vocabDone / Math.max(vocabTotal, 1)) * 100),
        categoriesCompleted,
        categoriesTotal: VOCAB_CATEGORIES.length,
      },
      grammar: {
        done: grammarDone,
        total: grammarTotal,
        pct: Math.round((grammarDone / Math.max(grammarTotal, 1)) * 100),
        categoriesCompleted: grammarCategoriesCompleted,
        categoriesTotal: GRAMMAR_CATEGORIES.length,
      },
    };
  }, [progress.masteredRows, progress.masteredVocab, progress.masteredGrammar]);

  // Last 14 days activity data
  const recentDays = useMemo(() => {
    const keys = getRecentDayKeys(14);
    const items = keys.map((key) => {
      const data = progress.dailyHistory?.[key] || {
        xp: 0,
        answers: 0,
        correct: 0,
        sessions: 0,
      };
      const [, , dd] = key.split('-');
      const d = new Date(`${key}T12:00:00`);
      return {
        key,
        dayNum: Number(dd),
        dayShort: SHORT_DAYS_ID[d.getDay()][0],
        ...data,
        accuracy: data.answers > 0 ? Math.round((data.correct / data.answers) * 100) : null,
      };
    });
    const maxXp = Math.max(50, ...items.map((i) => i.xp));
    const activeDays = items.filter((i) => i.xp > 0 || i.answers > 0).length;
    const totalSessions14 = items.reduce((acc, i) => acc + i.sessions, 0);
    return { items, maxXp, activeDays, totalSessions14 };
  }, [progress.dailyHistory]);

  const activeDayInfo =
    recentDays.items.find((d) => d.key === selectedDay) ||
    recentDays.items[recentDays.items.length - 1];

  // Saved test records list
  const testRecordList = useMemo(() => {
    const all = Object.values(progress.testRecords || {}) as TestBestRecord[];
    const filtered =
      recordFilter === 'all' ? all : all.filter((r) => r.kind === recordFilter);
    return filtered.sort((a, b) => b.lastTimestamp - a.lastTimestamp);
  }, [progress.testRecords, recordFilter]);

  const weakKana = useMemo(
    () => getWeakKanaItems(progress, ALL_KANA, 10),
    [progress]
  );

  const historyList = progress.sessionHistory || [];
  const visibleHistory = showAllHistory ? historyList : historyList.slice(0, 8);

  const totalMasteredAll =
    masteryBreakdown.hira.allDone + masteryBreakdown.kata.allDone;
  const totalKanaAll =
    masteryBreakdown.hira.allTotal + masteryBreakdown.kata.allTotal;

  // Quick starter challenges for untried exams
  const quickChallenges = useMemo(() => {
    const recs = progress.testRecords || {};
    const list: {
      id: string;
      title: string;
      meta: string;
      icon: typeof Trophy;
      action: () => void;
    }[] = [];
    if (!recs['testout:hiragana-basic']) {
      list.push({
        id: 'tc-hira',
        title: 'Tes Hiragana Dasar',
        meta: '20 soal · Target 80%',
        icon: Trophy,
        action: () => onStartTest('hiragana-basic'),
      });
    }
    if (!recs['speed-typing:hiragana-basic:60']) {
      list.push({
        id: 'tc-speed',
        title: 'Tes Ketik Cepat 60 dtk',
        meta: 'Cetak rekor huruf/menit',
        icon: Keyboard,
        action: () =>
          onStartSpeedTyping({
            scope: 'hiragana-basic',
            duration: 60,
            speakOnCorrect: true,
          }),
      });
    }
    if (!recs['writing-test:hiragana-basic:guided']) {
      list.push({
        id: 'tc-write',
        title: 'Tes Menulis Hiragana',
        meta: '10 huruf dengan panduan',
        icon: PenTool,
        action: () => onStartWritingTest('hiragana-basic', false),
      });
    }
    return list;
  }, [progress.testRecords, onStartTest, onStartSpeedTyping, onStartWritingTest]);

  return (
    <main className="mx-auto w-full max-w-5xl px-3.5 pb-24 pt-5 sm:px-6 sm:pt-9 lg:px-8 lg:pb-24">
      {/* Header & Level Summary */}
      <div className="flex flex-col gap-4 border-b border-[#EAE5DA] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#1D231F] sm:text-3xl">
            Progres &amp; Rekor
          </h1>
          <p className="mt-1 text-xs text-[#5D665F] sm:text-sm">
            Pantau perkembangan belajarmu, konsistensi harian, dan rekor tes terbaik.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-[#EAE5DA] bg-white px-4 py-3 sm:min-w-[270px]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B733E] text-sm font-extrabold tabular-nums text-white">
            Lv.{levelInfo.level}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <p className="truncate text-xs font-extrabold text-[#1D231F]">
                {levelInfo.title}
              </p>
              <span className="shrink-0 text-[10px] font-semibold tabular-nums text-[#7A827C]">
                {levelInfo.currentXp}/{levelInfo.nextLevelXp} XP
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EFECE3]">
              <div
                className="h-full rounded-full bg-[#0B733E] transition-all duration-300"
                style={{ width: `${levelInfo.pct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 4 Compact KPI Tiles */}
      <section className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-6 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#EAE5DA] bg-white p-3.5 sm:p-5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-[#7A827C]">Total XP</p>
            <Zap className="h-4 w-4 text-[#A66200]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-[#1D231F] sm:text-3xl">
            {progress.xp.toLocaleString('id-ID')}
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#0B733E]">
            +{progress.dailyXp} XP hari ini
          </p>
        </div>

        <div className="rounded-2xl border border-[#EAE5DA] bg-white p-3.5 sm:p-5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-[#7A827C]">Streak Harian</p>
            <Flame className="h-4 w-4 text-[#C9372C]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-[#1D231F] sm:text-3xl">
            {progress.dayStreak || 0}{' '}
            <span className="text-xs font-bold text-[#7A827C] sm:text-sm">hari</span>
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#5D665F]">
            Rekor terbaik: {progress.bestDayStreak || 0} hari
          </p>
        </div>

        <div className="rounded-2xl border border-[#EAE5DA] bg-white p-3.5 sm:p-5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-[#7A827C]">Akurasi Total</p>
            <Target className="h-4 w-4 text-[#0B733E]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-[#1D231F] sm:text-3xl">
            {overallStats.accuracy !== null ? `${overallStats.accuracy}%` : '—'}
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#5D665F]">
            {overallStats.total > 0
              ? `${overallStats.correct}/${overallStats.total} benar`
              : 'Belum ada jawaban'}
          </p>
        </div>

        <div className="rounded-2xl border border-[#EAE5DA] bg-white p-3.5 sm:p-5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-[#7A827C]">Rekor Ketik</p>
            <Trophy className="h-4 w-4 text-[#A66200]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-[#1D231F] sm:text-3xl">
            {progress.bestKpm > 0 ? progress.bestKpm : '—'}{' '}
            {progress.bestKpm > 0 && (
              <span className="text-xs font-bold text-[#7A827C] sm:text-sm">h/m</span>
            )}
          </p>
          <button
            type="button"
            onClick={() =>
              onStartSpeedTyping({
                scope: 'hiragana-basic',
                duration: 60,
                speakOnCorrect: true,
              })
            }
            className="mt-1 text-[11px] font-semibold text-[#0B733E] hover:underline"
          >
            {progress.bestKpm > 0 ? 'Pecahkan rekor →' : 'Mulai tes ketik →'}
          </button>
        </div>
      </section>

      {/* Mastery Breakdown */}
      <section className="mt-5 rounded-[24px] border border-[#EAE5DA] bg-white p-4 sm:mt-6 sm:rounded-[28px] sm:p-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 className="text-base font-extrabold text-[#1D231F] sm:text-lg">
            Penguasaan Materi
          </h2>
          <p className="text-xs font-medium text-[#7A827C] tabular-nums">
            {totalMasteredAll}/{totalKanaAll} kana · {masteryBreakdown.vocab.done}/
            {masteryBreakdown.vocab.total} kotoba · {masteryBreakdown.grammar.done}/
            {masteryBreakdown.grammar.total} bunpō
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Hiragana */}
          <div className="rounded-2xl border border-[#EFECE3] bg-[#FAF8F3] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-jp flex h-8 w-8 items-center justify-center rounded-lg bg-[#E8F5ED] text-base font-bold text-[#0B733E]">
                  あ
                </span>
                <p className="text-sm font-extrabold text-[#1D231F]">Hiragana</p>
              </div>
              <span className="text-sm font-extrabold tabular-nums text-[#0B733E]">
                {masteryBreakdown.hira.allPct}%
              </span>
            </div>
            <div className="mt-3 space-y-2">
              {masteryBreakdown.hira.groups.map((g) => (
                <div key={g.label}>
                  <div className="flex justify-between text-[11px] font-medium text-[#5D665F] tabular-nums">
                    <span>{g.label}</span>
                    <span>
                      {g.done}/{g.total}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#E8E3D9]">
                    <div
                      className="h-full rounded-full bg-[#0B733E] transition-all duration-300"
                      style={{ width: `${g.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Katakana */}
          <div className="rounded-2xl border border-[#EFECE3] bg-[#FAF8F3] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-jp flex h-8 w-8 items-center justify-center rounded-lg bg-[#E8F5ED] text-base font-bold text-[#0B733E]">
                  ア
                </span>
                <p className="text-sm font-extrabold text-[#1D231F]">Katakana</p>
              </div>
              <span className="text-sm font-extrabold tabular-nums text-[#0B733E]">
                {masteryBreakdown.kata.allPct}%
              </span>
            </div>
            <div className="mt-3 space-y-2">
              {masteryBreakdown.kata.groups.map((g) => (
                <div key={g.label}>
                  <div className="flex justify-between text-[11px] font-medium text-[#5D665F] tabular-nums">
                    <span>{g.label}</span>
                    <span>
                      {g.done}/{g.total}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#E8E3D9]">
                    <div
                      className="h-full rounded-full bg-[#0B733E] transition-all duration-300"
                      style={{ width: `${g.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Kosakata N5 */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#EFECE3] bg-[#FAF8F3] p-4">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF3DC] text-[#A66200]">
                    <BookA className="h-4 w-4" />
                  </span>
                  <p className="text-sm font-extrabold text-[#1D231F]">Kosakata N5</p>
                </div>
                <span className="text-sm font-extrabold tabular-nums text-[#A66200]">
                  {masteryBreakdown.vocab.pct}%
                </span>
              </div>
              <div className="mt-3">
                <div className="flex justify-between text-[11px] font-medium text-[#5D665F] tabular-nums">
                  <span>Kata dikuasai</span>
                  <span>
                    {masteryBreakdown.vocab.done}/{masteryBreakdown.vocab.total}
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#E8E3D9]">
                  <div
                    className="h-full rounded-full bg-[#F59E0B] transition-all duration-300"
                    style={{ width: `${masteryBreakdown.vocab.pct}%` }}
                  />
                </div>
                <p className="mt-2.5 text-[11px] text-[#5D665F]">
                  {masteryBreakdown.vocab.categoriesCompleted} dari{' '}
                  {masteryBreakdown.vocab.categoriesTotal} tema selesai penuh.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onOpenN5Tab ? onOpenN5Tab('vocab') : onNavigate('vocab')
              }
              className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#0B733E] hover:underline"
            >
              Buka kotoba N5
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Bunpo N5 */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#EFECE3] bg-[#FAF8F3] p-4">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E0F2FE] text-[#075985]">
                    <BookOpen className="h-4 w-4" />
                  </span>
                  <p className="text-sm font-extrabold text-[#1D231F]">Bunpō N5</p>
                </div>
                <span className="text-sm font-extrabold tabular-nums text-[#075985]">
                  {masteryBreakdown.grammar.pct}%
                </span>
              </div>
              <div className="mt-3">
                <div className="flex justify-between text-[11px] font-medium text-[#5D665F] tabular-nums">
                  <span>Pola dikuasai</span>
                  <span>
                    {masteryBreakdown.grammar.done}/{masteryBreakdown.grammar.total}
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#E8E3D9]">
                  <div
                    className="h-full rounded-full bg-[#0284C7] transition-all duration-300"
                    style={{ width: `${masteryBreakdown.grammar.pct}%` }}
                  />
                </div>
                <p className="mt-2.5 text-[11px] text-[#5D665F]">
                  {masteryBreakdown.grammar.categoriesCompleted} dari{' '}
                  {masteryBreakdown.grammar.categoriesTotal} topik selesai penuh.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onOpenN5Tab ? onOpenN5Tab('grammar') : onNavigate('vocab')
              }
              className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#0B733E] hover:underline"
            >
              Buka bunpō N5
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 14-Day Activity Chart */}
      <section className="mt-5 rounded-[24px] border border-[#EAE5DA] bg-white p-4 sm:mt-6 sm:rounded-[28px] sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#1D231F] sm:text-lg">
              <Calendar className="h-4 w-4 text-[#0B733E]" />
              Aktivitas 14 Hari Terakhir
            </h2>
            <p className="mt-0.5 text-xs text-[#7A827C]">
              {recentDays.activeDays} hari aktif · {recentDays.totalSessions14} sesi selesai
            </p>
          </div>

          {activeDayInfo && (
            <div className="rounded-xl bg-[#FAF8F3] px-3 py-2 text-xs tabular-nums">
              <span className="font-bold text-[#1D231F]">
                {activeDayInfo.key === today ? 'Hari ini' : formatDayLabel(activeDayInfo.key)}
              </span>
              <span className="mx-1.5 text-[#C5BEB0]">·</span>
              <span className="font-bold text-[#0B733E]">{activeDayInfo.xp} XP</span>
              {activeDayInfo.answers > 0 && (
                <>
                  <span className="mx-1.5 text-[#C5BEB0]">·</span>
                  <span className="text-[#5D665F]">
                    {activeDayInfo.answers} soal ({activeDayInfo.accuracy}%)
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        <div className="mt-5 grid h-32 grid-cols-[repeat(14,minmax(0,1fr))] items-end gap-1 sm:gap-2">
          {recentDays.items.map((day) => {
            const isSelected = day.key === activeDayInfo?.key;
            const isToday = day.key === today;
            const heightPct =
              day.xp > 0 ? Math.max(14, Math.round((day.xp / recentDays.maxXp) * 100)) : 6;
            return (
              <button
                key={day.key}
                type="button"
                onClick={() => {
                  playTapSound(progress.soundEnabled);
                  setSelectedDay(day.key);
                }}
                aria-label={`${formatDayLabel(day.key)}: ${day.xp} XP`}
                className="group flex h-full flex-col items-center justify-end gap-1.5 focus:outline-none"
              >
                <div className="flex w-full flex-1 items-end justify-center">
                  <span
                    className={`w-full max-w-[26px] rounded-t-md transition-all duration-200 ${
                      day.xp > 0
                        ? isToday
                          ? 'bg-[#0B733E]'
                          : isSelected
                          ? 'bg-[#08582F]'
                          : 'bg-[#5CB383] group-hover:bg-[#0B733E]'
                        : isSelected
                        ? 'bg-[#D6CFC0]'
                        : 'bg-[#EFECE3] group-hover:bg-[#E2DDD2]'
                    } ${isSelected ? 'ring-2 ring-[#0B733E]/30 ring-offset-1' : ''}`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span
                  className={`text-[9.5px] font-semibold tabular-nums sm:text-[10px] ${
                    isToday
                      ? 'font-extrabold text-[#0B733E]'
                      : isSelected
                      ? 'text-[#1D231F]'
                      : 'text-[#8C928B]'
                  }`}
                >
                  {day.dayNum}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Best Test Records */}
      <section className="mt-5 rounded-[24px] border border-[#EAE5DA] bg-white p-4 sm:mt-6 sm:rounded-[28px] sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#1D231F] sm:text-lg">
              <Trophy className="h-4 w-4 text-[#A66200]" />
              Rekor Terbaik per Tes
            </h2>
            <p className="mt-0.5 text-xs text-[#7A827C]">
              Skor tertinggimu untuk setiap jenis tes dan kuis N5.
            </p>
          </div>
          <span className="text-xs font-semibold tabular-nums text-[#5D665F]">
            Combo benar terbaik: {progress.bestStreak}x
          </span>
        </div>

        {/* Filter pills */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                playTapSound(progress.soundEnabled);
                setRecordFilter(tab.id);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                recordFilter === tab.id
                  ? 'bg-[#0B733E] text-white'
                  : 'bg-[#F3F0E8] text-[#5D665F] hover:bg-[#E8E3D9] hover:text-[#1D231F]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {testRecordList.length > 0 ? (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {testRecordList.map((rec) => {
              const meta = getKindMeta(rec.kind);
              const Icon = meta.icon;
              return (
                <div
                  key={rec.key}
                  className="rounded-2xl border border-[#EFECE3] bg-[#FAF8F3] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.badgeClass}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold text-[#1D231F]">
                          {rec.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#7A827C]">
                          {meta.label} · {rec.attempts}x dicoba
                        </p>
                      </div>
                    </div>
                    {rec.passedCount > 0 && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E8F5ED] px-2 py-0.5 text-[10px] font-bold text-[#0B6335]">
                        <CheckCircle2 className="h-3 w-3" />
                        Lulus
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#E8E3D9] pt-2.5 text-xs tabular-nums">
                    {rec.kind === 'speed-typing' ? (
                      <>
                        <span className="font-extrabold text-[#0B733E]">
                          {rec.bestKpm ?? 0} huruf/mnt
                        </span>
                        <span className="text-[#5D665F]">
                          Terbaik {rec.bestScore} benar
                        </span>
                        <span className="text-[#5D665F]">
                          Akurasi {rec.bestAccuracy}%
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="font-extrabold text-[#0B733E]">
                          Akurasi {rec.bestAccuracy}%
                        </span>
                        <span className="text-[#5D665F]">
                          Skor {rec.bestScore}/{rec.total}
                        </span>
                        {rec.bestAvgWritingScore !== undefined && (
                          <span className="text-[#3730A3] font-semibold">
                            Kemiripan {rec.bestAvgWritingScore}%
                          </span>
                        )}
                        {rec.bestDurationMs && (
                          <span className="inline-flex items-center gap-1 text-[#7A827C]">
                            <Clock className="h-3 w-3" />
                            {formatDuration(rec.bestDurationMs)}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-[#DFD8CA] bg-[#FAF8F3] px-4 py-6 text-center">
            <p className="text-sm font-bold text-[#1D231F]">
              Belum ada rekor untuk kategori ini
            </p>
            <p className="mt-1 text-xs text-[#7A827C]">
              Selesaikan satu tes untuk mulai menyimpan rekor terbaikmu di sini.
            </p>
          </div>
        )}

        {/* Quick starter tests not taken yet */}
        {recordFilter === 'all' && quickChallenges.length > 0 && (
          <div className="mt-4 border-t border-[#EFECE3] pt-4">
            <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[#7A827C]">
              Belum dicoba
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {quickChallenges.map((ch) => {
                const Icon = ch.icon;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={ch.action}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#EAE5DA] bg-white px-3 py-2.5 text-left transition-colors hover:border-[#0B733E]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0 text-[#0B733E]" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#1D231F]">
                          {ch.title}
                        </p>
                        <p className="truncate text-[10px] text-[#7A827C]">{ch.meta}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#0B733E]" />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Weak Kana Practice */}
      {weakKana.length > 0 && (
        <section className="mt-5 rounded-[24px] border border-[#EAE5DA] bg-white p-4 sm:mt-6 sm:rounded-[28px] sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[#1D231F] sm:text-lg">
                Huruf yang Perlu Dilatih
              </h2>
              <p className="mt-0.5 text-xs text-[#7A827C]">
                Ketuk huruf untuk mendengar pelafalannya, atau ulangi semuanya sekaligus.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRetryWeakKana(weakKana.map((w) => w.item))}
              className="btn-primary-tactile inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0B733E] px-4 py-2 text-xs font-bold text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Latih {weakKana.length} huruf ini
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-2.5">
            {weakKana.map(({ item, correct, wrong, accuracy }) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  speakJapanese(item.char, { enabled: progress.soundEnabled, rate: 0.85 })
                }
                className="flex items-center justify-between gap-2 rounded-2xl border border-[#F5D6D2] bg-[#FFF9F8] px-3 py-2.5 text-left transition-colors hover:border-[#D1382D]"
              >
                <div>
                  <p className="font-jp text-2xl font-medium leading-none text-[#1D231F]">
                    {item.char}
                  </p>
                  <p className="mt-1 text-[11px] font-bold text-[#5D665F]">
                    {item.romaji}
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-xs font-extrabold text-[#C9372C]">{accuracy}%</p>
                  <p className="text-[10px] text-[#7A827C]">
                    {correct}✓ {wrong}✗
                  </p>
                  <Volume2 className="ml-auto mt-0.5 h-3 w-3 text-[#7A827C]" />
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Session History */}
      <section className="mt-5 rounded-[24px] border border-[#EAE5DA] bg-white p-4 sm:mt-6 sm:rounded-[28px] sm:p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-[#1D231F] sm:text-lg">
              Riwayat Sesi Terbaru
            </h2>
            <p className="mt-0.5 text-xs text-[#7A827C]">
              {historyList.length > 0
                ? `${historyList.length} sesi tersimpan di perangkat ini`
                : 'Setiap latihan dan tes yang selesai akan tercatat otomatis.'}
            </p>
          </div>
        </div>

        {visibleHistory.length > 0 ? (
          <div className="mt-4 divide-y divide-[#EFECE3]">
            {visibleHistory.map((item) => {
              const meta = getKindMeta(item.kind);
              const Icon = meta.icon;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.badgeClass}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#1D231F]">
                        {item.title}
                      </p>
                      <p className="truncate text-[11px] text-[#7A827C]">
                        {meta.label} · {formatRelativeTime(item.timestamp)}
                        {item.durationMs > 0 ? ` · ${formatDuration(item.durationMs)}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right tabular-nums">
                    <p
                      className={`text-xs font-extrabold sm:text-sm ${
                        item.passed ? 'text-[#0B733E]' : 'text-[#C9372C]'
                      }`}
                    >
                      {item.kind === 'speed-typing'
                        ? `${item.kpm ?? 0} h/m`
                        : `${item.accuracy}%`}
                    </p>
                    <p className="text-[10px] font-medium text-[#7A827C] sm:text-[11px]">
                      {item.score}/{item.total}
                      {item.xpEarned > 0 ? ` · +${item.xpEarned} XP` : ''}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-[#DFD8CA] bg-[#FAF8F3] px-4 py-7 text-center">
            <p className="text-sm font-bold text-[#1D231F]">Riwayat masih kosong</p>
            <p className="mt-1 text-xs text-[#7A827C]">
              Mulai materi pertama atau tes singkat untuk melihat catatan belajarmu di sini.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('learn')}
              className="btn-primary-tactile mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0B733E] px-4 py-2 text-xs font-bold text-white"
            >
              Mulai belajar
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {historyList.length > 8 && (
          <button
            type="button"
            onClick={() => {
              playTapSound(progress.soundEnabled);
              setShowAllHistory((prev) => !prev);
            }}
            className="mt-3 w-full rounded-xl border border-[#EAE5DA] bg-[#FAF8F3] py-2 text-xs font-semibold text-[#5D665F] transition-colors hover:border-[#CFC7B7] hover:text-[#1D231F]"
          >
            {showAllHistory
              ? 'Tampilkan lebih sedikit'
              : `Lihat semua (${historyList.length} sesi)`}
          </button>
        )}
      </section>

      {/* Subtle data management footer */}
      <div className="mt-6 flex flex-col items-start justify-between gap-2 rounded-2xl border border-[#EAE5DA] bg-[#FAF8F3] px-4 py-3 sm:flex-row sm:items-center">
        <p className="text-[11px] text-[#7A827C]">
          Semua progres dan rekor disimpan otomatis di browser perangkat ini.
        </p>
        <button
          type="button"
          onClick={() => {
            playTapSound(progress.soundEnabled);
            setConfirmResetOpen(true);
          }}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#C9372C] transition-colors hover:bg-[#FDECE9]"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Reset progres
        </button>
      </div>

      {/* In-app reset confirmation modal (no window.confirm) */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-modal-title"
        >
          <div className="animate-card-enter w-full max-w-sm rounded-[24px] border border-[#EAE5DA] bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FDECE9] text-[#C9372C]">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                aria-label="Tutup"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#7A827C] hover:bg-[#F3F0E8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <h3 id="reset-modal-title" className="mt-3 text-base font-extrabold text-[#1D231F]">
              Reset semua progres?
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5D665F]">
              XP, streak harian, penguasaan huruf, kosakata N5, riwayat sesi, dan seluruh rekor tes di perangkat ini akan dihapus permanen.
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="flex-1 rounded-xl border border-[#E2DDD2] bg-white py-2.5 text-xs font-bold text-[#5D665F] hover:bg-[#FAF8F3]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmResetOpen(false);
                }}
                className="btn-wrong-tactile flex-1 rounded-xl bg-[#D1382D] py-2.5 text-xs font-bold text-white"
              >
                Ya, reset
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
