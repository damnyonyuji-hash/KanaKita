import { UserProgress } from '../types';

const STORAGE_KEY = 'kanakita_progress_v1';

export function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function getDefaultProgress(): UserProgress {
  return {
    xp: 0,
    dailyXp: 0,
    streak: 0,
    bestStreak: 0,
    lastPracticeDate: null,
    masteredRows: {},
    completedLessons: [],
    charStats: {},
    selectedScript: 'hiragana',
    activeLessonId: 'hiragana:basic:a',
    soundEnabled: true,
    timerLimit: 0,
    questionCountPref: 17,
    bestKpm: 0,
    masteredVocab: [],
    showVocabRomaji: true,
    showVocabKanji: true,
    kanaDeliveryModes: ['choice', 'listening', 'typing', 'writing'],
    vocabDeliveryModes: ['choice', 'listening', 'typing'],
  };
}

export function loadProgress(): UserProgress {
  if (typeof window === 'undefined') return getDefaultProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    const defaults = getDefaultProgress();
    const today = getTodayKey();
    const dailyXp = parsed.lastPracticeDate === today ? parsed.dailyXp ?? 0 : 0;

    return {
      ...defaults,
      ...parsed,
      dailyXp,
      masteredRows: parsed.masteredRows ?? {},
      completedLessons: Array.isArray(parsed.completedLessons)
        ? parsed.completedLessons
        : [],
      masteredVocab: Array.isArray(parsed.masteredVocab)
        ? parsed.masteredVocab
        : [],
      kanaDeliveryModes:
        Array.isArray(parsed.kanaDeliveryModes) && parsed.kanaDeliveryModes.length > 0
          ? parsed.kanaDeliveryModes
          : defaults.kanaDeliveryModes,
      vocabDeliveryModes:
        Array.isArray(parsed.vocabDeliveryModes) && parsed.vocabDeliveryModes.length > 0
          ? parsed.vocabDeliveryModes
          : defaults.vocabDeliveryModes,
      charStats: parsed.charStats ?? {},
    };
  } catch {
    return getDefaultProgress();
  }
}

export function saveProgress(progress: UserProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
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
