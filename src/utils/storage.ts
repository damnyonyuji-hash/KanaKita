import { DailyActivity, KanaItem, SessionRecord, TestBestRecord, UserProgress } from '../types';

export const STORAGE_KEY = 'kanakita_progress_v1';
const MAX_SESSION_HISTORY = 100;

export function getDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

export function getTodayKey(): string {
  return getDateKey(new Date());
}

export function getYesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getDateKey(d);
}

export function getRecentDayKeys(count = 14): string[] {
  const keys: string[] = [];
  const base = new Date();
  base.setHours(12, 0, 0, 0);
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    keys.push(getDateKey(d));
  }
  return keys;
}

export function getDefaultProgress(): UserProgress {
  return {
    xp: 0,
    dailyXp: 0,
    streak: 0,
    bestStreak: 0,
    dayStreak: 0,
    bestDayStreak: 0,
    lastPracticeDate: null,
    masteredRows: {},
    completedLessons: [],
    charStats: {},
    vocabStats: {},
    grammarStats: {},
    dailyHistory: {},
    sessionHistory: [],
    testRecords: {},
    selectedScript: 'hiragana',
    activeLessonId: 'hiragana:basic:a',
    soundEnabled: true,
    timerLimit: 0,
    questionCountPref: 17,
    bestKpm: 0,
    masteredVocab: [],
    masteredGrammar: [],
    showVocabRomaji: true,
    showVocabKanji: true,
    kanaDeliveryModes: ['choice', 'listening', 'typing', 'writing'],
    vocabDeliveryModes: ['choice', 'listening', 'typing'],
  };
}

export function normalizeProgress(parsed: Partial<UserProgress>): UserProgress {
  const defaults = getDefaultProgress();
  const today = getTodayKey();
  const yesterday = getYesterdayKey();
  const dailyXp =
    parsed.lastPracticeDate === today && typeof parsed.dailyXp === 'number'
      ? parsed.dailyXp
      : 0;

  // Infer initial dayStreak for returning users before this update
  let dayStreak = typeof parsed.dayStreak === 'number' ? parsed.dayStreak : 0;
  if (
    parsed.lastPracticeDate === today ||
    parsed.lastPracticeDate === yesterday
  ) {
    dayStreak = Math.max(dayStreak, 1);
  } else if (parsed.lastPracticeDate) {
    dayStreak = 0;
  }
  const bestDayStreak = Math.max(
    typeof parsed.bestDayStreak === 'number' ? parsed.bestDayStreak : 0,
    dayStreak
  );

  const dailyHistory: Record<string, DailyActivity> =
    parsed.dailyHistory && typeof parsed.dailyHistory === 'object'
      ? parsed.dailyHistory
      : {};

  // Seed today's entry from existing dailyXp if returning user has no dailyHistory yet
  if (
    parsed.lastPracticeDate === today &&
    dailyXp > 0 &&
    !dailyHistory[today]
  ) {
    dailyHistory[today] = { xp: dailyXp, answers: 0, correct: 0, sessions: 0 };
  }

  return {
    ...defaults,
    ...parsed,
    xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? Math.max(0, parsed.xp) : 0,
    streak:
      typeof parsed.streak === 'number' && Number.isFinite(parsed.streak)
        ? Math.max(0, parsed.streak)
        : 0,
    bestStreak:
      typeof parsed.bestStreak === 'number' && Number.isFinite(parsed.bestStreak)
        ? Math.max(0, parsed.bestStreak)
        : 0,
    bestKpm:
      typeof parsed.bestKpm === 'number' && Number.isFinite(parsed.bestKpm)
        ? Math.max(0, parsed.bestKpm)
        : 0,
    selectedScript:
      parsed.selectedScript === 'katakana' ? 'katakana' : 'hiragana',
    activeLessonId:
      typeof parsed.activeLessonId === 'string' && parsed.activeLessonId.length > 0
        ? parsed.activeLessonId
        : defaults.activeLessonId,
    dailyXp,
    dayStreak,
    bestDayStreak,
    masteredRows:
      parsed.masteredRows && typeof parsed.masteredRows === 'object'
        ? parsed.masteredRows
        : {},
    completedLessons: Array.isArray(parsed.completedLessons)
      ? parsed.completedLessons
      : [],
    masteredVocab: Array.isArray(parsed.masteredVocab)
      ? parsed.masteredVocab
      : [],
    masteredGrammar: Array.isArray(parsed.masteredGrammar)
      ? parsed.masteredGrammar
      : [],
    kanaDeliveryModes:
      Array.isArray(parsed.kanaDeliveryModes) && parsed.kanaDeliveryModes.length > 0
        ? parsed.kanaDeliveryModes
        : defaults.kanaDeliveryModes,
    vocabDeliveryModes:
      Array.isArray(parsed.vocabDeliveryModes) && parsed.vocabDeliveryModes.length > 0
        ? parsed.vocabDeliveryModes
        : defaults.vocabDeliveryModes,
    charStats:
      parsed.charStats && typeof parsed.charStats === 'object'
        ? parsed.charStats
        : {},
    vocabStats:
      parsed.vocabStats && typeof parsed.vocabStats === 'object'
        ? parsed.vocabStats
        : {},
    grammarStats:
      parsed.grammarStats && typeof parsed.grammarStats === 'object'
        ? parsed.grammarStats
        : {},
    dailyHistory,
    sessionHistory: Array.isArray(parsed.sessionHistory)
      ? parsed.sessionHistory.slice(0, MAX_SESSION_HISTORY)
      : [],
    testRecords:
      parsed.testRecords && typeof parsed.testRecords === 'object'
        ? parsed.testRecords
        : {},
  };
}

export function loadProgress(): UserProgress {
  if (typeof window === 'undefined') return getDefaultProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return getDefaultProgress();
    }
    return normalizeProgress(parsed);
  } catch {
    return getDefaultProgress();
  }
}

export interface BackupEnvelope {
  app: 'kanakita';
  version: 1;
  exportedAt: string;
  progress: UserProgress;
}

export function exportProgressJson(progress: UserProgress): string {
  const payload: BackupEnvelope = {
    app: 'kanakita',
    version: 1,
    exportedAt: new Date().toISOString(),
    progress,
  };
  return JSON.stringify(payload, null, 2);
}

const PROGRESS_INDICATOR_KEYS = [
  'xp',
  'masteredRows',
  'completedLessons',
  'charStats',
  'selectedScript',
  'activeLessonId',
  'masteredVocab',
  'masteredGrammar',
  'dailyHistory',
  'sessionHistory',
  'testRecords',
] as const;

export function parseImportPayload(
  rawText: string
):
  | { ok: true; progress: UserProgress; format: 'backup' | 'raw' }
  | { ok: false; error: string } {
  let trimmed = rawText.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Data masih kosong. Pilih file backup atau tempel kode JSON terlebih dahulu.',
    };
  }

  // Handle quoted string output (e.g. if copied directly from console without JSON.parse)
  if (
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    try {
      const inner = trimmed.startsWith("'")
        ? trimmed.slice(1, -1).replace(/\\'/g, "'")
        : JSON.parse(trimmed);
      if (typeof inner === 'string') {
        trimmed = inner.trim();
      }
    } catch {
      // Fall through to regular JSON.parse
    }
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
    // Double-encoded JSON string safety net
    if (typeof parsed === 'string') {
      parsed = JSON.parse(parsed);
    }
  } catch {
    return {
      ok: false,
      error:
        'Format JSON tidak valid. Pastikan seluruh teks backup disalin lengkap tanpa terpotong.',
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      error: 'Format data tidak dikenali sebagai progres KanaKita.',
    };
  }

  const obj = parsed as Record<string, unknown>;

  if (
    obj.app === 'kanakita' &&
    obj.progress &&
    typeof obj.progress === 'object' &&
    !Array.isArray(obj.progress)
  ) {
    return {
      ok: true,
      progress: normalizeProgress(obj.progress as Partial<UserProgress>),
      format: 'backup',
    };
  }

  const hasProgressKeys = PROGRESS_INDICATOR_KEYS.some((key) => key in obj);
  if (hasProgressKeys) {
    return {
      ok: true,
      progress: normalizeProgress(obj as Partial<UserProgress>),
      format: 'raw',
    };
  }

  return {
    ok: false,
    error:
      'File atau teks ini tidak berisi data progres KanaKita (tidak ada XP, huruf, atau riwayat belajar).',
  };
}

export function saveProgress(progress: UserProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetProgressStorage(): UserProgress {
  const fresh = getDefaultProgress();
  saveProgress(fresh);
  return fresh;
}

export function computeDayStreakUpdate(
  prev: UserProgress,
  today: string
): { dayStreak: number; bestDayStreak: number } {
  const yesterday = getYesterdayKey();
  let dayStreak = prev.dayStreak || 0;
  if (prev.lastPracticeDate === today) {
    dayStreak = Math.max(dayStreak, 1);
  } else if (prev.lastPracticeDate === yesterday) {
    dayStreak = Math.max(dayStreak, 0) + 1;
  } else {
    dayStreak = 1;
  }
  const bestDayStreak = Math.max(prev.bestDayStreak || 0, dayStreak);
  return { dayStreak, bestDayStreak };
}

export function updateDailyHistory(
  prevHistory: Record<string, DailyActivity>,
  today: string,
  delta: Partial<DailyActivity>
): Record<string, DailyActivity> {
  const existing = prevHistory[today] || {
    xp: 0,
    answers: 0,
    correct: 0,
    sessions: 0,
  };
  return {
    ...prevHistory,
    [today]: {
      xp: existing.xp + (delta.xp ?? 0),
      answers: existing.answers + (delta.answers ?? 0),
      correct: existing.correct + (delta.correct ?? 0),
      sessions: existing.sessions + (delta.sessions ?? 0),
    },
  };
}

export function appendSessionAndRecord(
  prev: UserProgress,
  record: SessionRecord
): {
  sessionHistory: SessionRecord[];
  testRecords: Record<string, TestBestRecord>;
} {
  const sessionHistory = [record, ...(prev.sessionHistory || [])].slice(
    0,
    MAX_SESSION_HISTORY
  );

  const testRecords: Record<string, TestBestRecord> = {
    ...(prev.testRecords || {}),
  };

  // Track best records for structured exams, speed typing, writing tests, N5 vocab & grammar quizzes
  const trackable =
    record.kind === 'testout' ||
    record.kind === 'writing-test' ||
    record.kind === 'speed-typing' ||
    record.kind === 'vocab-quiz' ||
    record.kind === 'grammar-quiz';

  if (trackable && record.scope) {
    const key = `${record.kind}:${record.scope}`;
    const existing = testRecords[key];
    if (!existing) {
      testRecords[key] = {
        key,
        kind: record.kind,
        scope: record.scope,
        title: record.title,
        bestAccuracy: record.accuracy,
        bestScore: record.score,
        total: record.total,
        bestKpm: record.kpm,
        bestAvgWritingScore: record.avgWritingScore,
        bestDurationMs:
          record.passed && record.durationMs > 0 ? record.durationMs : undefined,
        attempts: 1,
        passedCount: record.passed ? 1 : 0,
        lastTimestamp: record.timestamp,
      };
    } else {
      const isBetterScore =
        record.kind === 'speed-typing'
          ? (record.kpm ?? 0) > (existing.bestKpm ?? 0)
          : record.accuracy > existing.bestAccuracy ||
            (record.accuracy === existing.bestAccuracy &&
              record.score > existing.bestScore);

      const bestDurationMs =
        record.passed && record.durationMs > 0
          ? existing.bestDurationMs
            ? Math.min(existing.bestDurationMs, record.durationMs)
            : record.durationMs
          : existing.bestDurationMs;

      testRecords[key] = {
        ...existing,
        title: record.title,
        bestAccuracy: Math.max(existing.bestAccuracy, record.accuracy),
        bestScore: isBetterScore ? record.score : existing.bestScore,
        total: isBetterScore ? record.total : existing.total,
        bestKpm:
          record.kpm !== undefined
            ? Math.max(existing.bestKpm ?? 0, record.kpm)
            : existing.bestKpm,
        bestAvgWritingScore:
          record.avgWritingScore !== undefined
            ? Math.max(existing.bestAvgWritingScore ?? 0, record.avgWritingScore)
            : existing.bestAvgWritingScore,
        bestDurationMs,
        attempts: existing.attempts + 1,
        passedCount: existing.passedCount + (record.passed ? 1 : 0),
        lastTimestamp: record.timestamp,
      };
    }
  }

  return { sessionHistory, testRecords };
}

export function getRowAccuracy(
  progress: UserProgress,
  script: string,
  chars: string[]
): number | null {
  let correct = 0;
  let total = 0;
  chars.forEach((ch) => {
    const stat = progress.charStats[`${script}:${ch}`];
    if (stat) {
      correct += stat.correct;
      total += stat.correct + stat.wrong;
    }
  });
  if (total === 0) return null;
  return Math.round((correct / total) * 100);
}

export function getWeakKanaItems(
  progress: UserProgress,
  allKana: KanaItem[],
  limit = 12
): { item: KanaItem; correct: number; wrong: number; accuracy: number }[] {
  const list: { item: KanaItem; correct: number; wrong: number; accuracy: number }[] = [];
  for (const item of allKana) {
    const stat = progress.charStats[`${item.script}:${item.char}`];
    if (!stat || stat.wrong === 0) continue;
    const total = stat.correct + stat.wrong;
    const accuracy = Math.round((stat.correct / total) * 100);
    if (accuracy < 88) {
      list.push({ item, correct: stat.correct, wrong: stat.wrong, accuracy });
    }
  }
  return list
    .sort((a, b) => a.accuracy - b.accuracy || b.wrong - a.wrong)
    .slice(0, limit);
}

export function getLevelInfo(xp: number): {
  level: number;
  title: string;
  currentXp: number;
  nextLevelXp: number;
  pct: number;
} {
  const XP_PER_LEVEL = 250;
  const level = Math.floor(Math.max(0, xp) / XP_PER_LEVEL) + 1;
  const currentXp = Math.max(0, xp) % XP_PER_LEVEL;
  const titles = [
    'Pemula Kana',
    'Penjelajah Huruf',
    'Pembaca Pemula',
    'Pengenal Kata',
    'Pengguna N5',
    'Pendekar Kana',
    'Master Kosakata',
  ];
  const title = titles[Math.min(level - 1, titles.length - 1)];
  return {
    level,
    title,
    currentXp,
    nextLevelXp: XP_PER_LEVEL,
    pct: Math.round((currentXp / XP_PER_LEVEL) * 100),
  };
}
