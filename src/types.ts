export type KanaScript = 'hiragana' | 'katakana';

export type KanaGroup = 'basic' | 'dakuten' | 'yoon';

export interface KanaItem {
  id: string; // e.g., 'hiragana:a', 'katakana:ka'
  char: string;
  romaji: string;
  script: KanaScript;
  group: KanaGroup;
  rowId: string; // e.g., 'a', 'ka', 'ga', 'kya'
  colIndex: number; // position within row (0..4)
  exampleWord: string;
  exampleReading: string;
  exampleMeaning: string;
  tip: string;
}

export interface KanaRow {
  rowId: string;
  label: string; // e.g., 'a', 'ka', 'sa'
  title: string; // e.g., 'Vokal (a–o)', 'Baris ka'
  group: KanaGroup;
  note: string; // Helpful Indonesian comparison tip like screenshot 1
  chars: (string | null)[]; // length 5 for basic/dakuten grid, 3 for yoon
}

export interface LessonDef {
  id: string; // e.g., 'hiragana:basic:a'
  script: KanaScript;
  group: KanaGroup;
  rowId: string;
  order: number;
  title: string;
  shortLabel: string;
  questionCount: number;
  note: string;
}

export type DrillMode = 'reading' | 'listening' | 'reverse' | 'writing';

export interface DrillQuestion {
  id: string;
  target: KanaItem;
  mode: DrillMode;
  options: KanaItem[];
  isReview?: boolean;
  isRetry?: boolean;
  hideGuide?: boolean; // true for memory-based writing test
}

export interface DrillAnswerRecord {
  question: DrillQuestion;
  selectedId: string;
  correct: boolean;
  xpEarned: number;
  timeMs: number;
  writingScore?: number;
}

export type TimerLimit = 0 | 10 | 5;

export interface ActiveDrillConfig {
  id: string;
  title: string;
  subtitle: string;
  kind: 'lesson' | 'custom' | 'testout' | 'retry' | 'writing-test';
  script: KanaScript | 'mixed';
  rowKeys?: string[]; // e.g., ['hiragana:a']
  lessonId?: string;
  questions: DrillQuestion[];
  timerLimit: TimerLimit;
  passThreshold?: number; // e.g. 0.8 for test-out
}

export interface CharStat {
  correct: number;
  wrong: number;
}

export interface UserProgress {
  xp: number;
  dailyXp: number;
  streak: number;
  bestStreak: number;
  lastPracticeDate: string | null;
  masteredRows: Record<string, boolean>; // key: `${script}:${rowId}`
  completedLessons: string[];
  charStats: Record<string, CharStat>; // key: `${script}:${char}`
  selectedScript: KanaScript;
  activeLessonId: string;
  soundEnabled: boolean;
  timerLimit: TimerLimit;
  questionCountPref: 10 | 17 | 25;
  bestKpm: number;
}

export type AppView = 'learn' | 'chart' | 'path' | 'testout';

export type SpeedTypingScope =
  | 'hiragana-basic'
  | 'katakana-basic'
  | 'dakuten-yoon'
  | 'hiragana-all'
  | 'katakana-all'
  | 'mixed';

export type SpeedTypingDuration = 30 | 60 | 90 | 0; // 0 = no limit (count up)

export interface SpeedTypingConfig {
  scope: SpeedTypingScope;
  duration: SpeedTypingDuration;
  speakOnCorrect: boolean;
  customItems?: KanaItem[];
}

