import {
  ALL_KANA,
  CONFUSABLE_ROMAJI,
  getKanaByGroup,
  getKanaByRow,
  getKanaByScript,
} from '../data/kana';
import {
  ActiveDrillConfig,
  DrillMode,
  DrillQuestion,
  KanaDeliveryMode,
  KanaGroup,
  KanaItem,
  KanaScript,
  LessonDef,
  TimerLimit,
} from '../types';

const DEFAULT_KANA_DELIVERY: KanaDeliveryMode[] = [
  'choice',
  'listening',
  'typing',
  'writing',
];

function resolveDrillModes(deliveryModes?: KanaDeliveryMode[]): DrillMode[] {
  const chosen =
    deliveryModes && deliveryModes.length > 0
      ? deliveryModes
      : DEFAULT_KANA_DELIVERY;
  const result: DrillMode[] = [];
  if (chosen.includes('choice')) result.push('reading');
  if (chosen.includes('listening')) result.push('listening');
  if (chosen.includes('typing')) result.push('typing');
  if (chosen.includes('writing')) result.push('writing');
  if (chosen.includes('choice')) result.push('reverse');
  return result.length > 0 ? result : ['reading', 'reverse'];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildOptions(target: KanaItem, pool: KanaItem[]): KanaItem[] {
  const chosen: KanaItem[] = [target];
  const usedRomaji = new Set<string>([target.romaji]);
  const usedChar = new Set<string>([target.char]);

  const tryAdd = (candidate: KanaItem) => {
    if (chosen.length >= 4) return;
    if (usedRomaji.has(candidate.romaji) || usedChar.has(candidate.char)) return;
    chosen.push(candidate);
    usedRomaji.add(candidate.romaji);
    usedChar.add(candidate.char);
  };

  // 1. Prefer same row characters (matches Screenshot 2: か with ke, ka, ku, ko!)
  const sameRow = shuffle(
    pool.filter(
      (k) =>
        k.script === target.script &&
        k.rowId === target.rowId &&
        k.romaji !== target.romaji
    )
  );
  sameRow.forEach(tryAdd);

  // 2. Visually/phonetically confusable kana from same script
  if (chosen.length < 4) {
    const confusableList = CONFUSABLE_ROMAJI[target.romaji] || [];
    const confusableItems = shuffle(
      ALL_KANA.filter(
        (k) =>
          k.script === target.script &&
          k.group === target.group &&
          confusableList.includes(k.romaji)
      )
    );
    confusableItems.forEach(tryAdd);
  }

  // 3. Random from same script & group
  if (chosen.length < 4) {
    const groupPool = shuffle(
      ALL_KANA.filter((k) => k.script === target.script && k.group === target.group)
    );
    groupPool.forEach(tryAdd);
  }

  // 4. Fallback: any same script
  if (chosen.length < 4) {
    const scriptPool = shuffle(getKanaByScript(target.script));
    scriptPool.forEach(tryAdd);
  }

  return shuffle(chosen);
}

function makeQuestion(
  target: KanaItem,
  mode: DrillMode,
  pool: KanaItem[],
  idx: number,
  isReview = false
): DrillQuestion {
  return {
    id: `${target.id}-${mode}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
    target,
    mode,
    options: buildOptions(target, pool),
    isReview,
  };
}

export function createLessonDrill(
  lesson: LessonDef,
  questionCount: number,
  timerLimit: TimerLimit,
  masteredRows: Record<string, boolean>,
  deliveryModes?: KanaDeliveryMode[]
): ActiveDrillConfig {
  const rowChars = getKanaByRow(lesson.script, lesson.rowId);

  // Pull a light dose of previously mastered rows for spaced recall
  const reviewCandidates = getKanaByScript(lesson.script).filter(
    (k) =>
      k.rowId !== lesson.rowId &&
      masteredRows[`${lesson.script}:${k.rowId}`]
  );

  const pool = [...rowChars, ...reviewCandidates];
  const questions: DrillQuestion[] = [];

  // Build sequence strictly from the user's selected delivery modes
  const modesPattern = resolveDrillModes(deliveryModes);

  // Ensure every single character in today's lesson appears at least twice
  const targetQueue: { item: KanaItem; isReview: boolean }[] = [];
  const shuffledRow = shuffle(rowChars);
  shuffledRow.forEach((item) => targetQueue.push({ item, isReview: false }));

  // Mix in up to 2–3 review questions if user already mastered earlier rows
  const reviewCount =
    reviewCandidates.length > 0 && questionCount >= 12
      ? Math.min(3, Math.floor(questionCount * 0.2))
      : 0;

  for (let i = 0; i < reviewCount; i++) {
    const rev = reviewCandidates[Math.floor(Math.random() * reviewCandidates.length)];
    targetQueue.push({ item: rev, isReview: true });
  }

  // Fill remaining slots from today's lesson characters evenly
  let fillIdx = 0;
  const reshuffled = shuffle(rowChars);
  while (targetQueue.length < questionCount) {
    targetQueue.push({
      item: reshuffled[fillIdx % reshuffled.length],
      isReview: false,
    });
    fillIdx++;
  }

  const finalQueue = targetQueue.slice(0, questionCount);
  // Keep first 3 questions focused purely on the new lesson letters
  const head = finalQueue.slice(0, Math.min(3, finalQueue.length));
  const tail = shuffle(finalQueue.slice(Math.min(3, finalQueue.length)));
  const ordered = [...head, ...tail];

  ordered.forEach((entry, idx) => {
    const mode = modesPattern[idx % modesPattern.length];
    questions.push(makeQuestion(entry.item, mode, pool, idx, entry.isReview));
  });

  const scriptLabel = lesson.script === 'hiragana' ? 'Hiragana' : 'Katakana';
  return {
    id: `drill-${lesson.id}-${Date.now()}`,
    title: lesson.title,
    subtitle: `${scriptLabel} · Pelajaran ${lesson.order}`,
    kind: 'lesson',
    script: lesson.script,
    rowKeys: [`${lesson.script}:${lesson.rowId}`],
    lessonId: lesson.id,
    questions,
    timerLimit,
    introItems: rowChars,
  };
}

export function createCustomRowDrill(
  script: KanaScript,
  rowIds: string[],
  questionCount: number,
  timerLimit: TimerLimit,
  deliveryModes?: KanaDeliveryMode[]
): ActiveDrillConfig {
  const uniqueRows = Array.from(new Set(rowIds));
  const targetChars = uniqueRows.flatMap((rid) => getKanaByRow(script, rid));
  const shuffled = shuffle(targetChars);
  const questions: DrillQuestion[] = [];
  const modes = resolveDrillModes(deliveryModes);

  for (let i = 0; i < questionCount; i++) {
    const item = shuffled[i % shuffled.length];
    const mode = modes[i % modes.length];
    questions.push(makeQuestion(item, mode, targetChars, i, false));
  }

  const scriptLabel = script === 'hiragana' ? 'Hiragana' : 'Katakana';
  const rowPreview = uniqueRows.slice(0, 4).join(', ');
  const suffix = uniqueRows.length > 4 ? ` +${uniqueRows.length - 4}` : '';

  return {
    id: `custom-${script}-${Date.now()}`,
    title: `Latihan Pilihan (${rowPreview}${suffix})`,
    subtitle: `${scriptLabel} · ${uniqueRows.length} baris dipilih`,
    kind: 'custom',
    script,
    rowKeys: uniqueRows.map((rid) => `${script}:${rid}`),
    questions,
    timerLimit,
    introItems: targetChars.slice(0, 12),
  };
}

export function createTestOutDrill(
  scope: 'hiragana-basic' | 'katakana-basic' | 'hiragana-all' | 'katakana-all' | 'mixed',
  timerLimit: TimerLimit,
  deliveryModes?: KanaDeliveryMode[]
): ActiveDrillConfig {
  let pool: KanaItem[] = [];
  let title = '';
  let subtitle = '';
  let script: KanaScript | 'mixed' = 'hiragana';
  let rowKeys: string[] = [];

  if (scope === 'hiragana-basic') {
    pool = getKanaByGroup('hiragana', 'basic');
    title = 'Tes Langsung Hiragana Dasar';
    subtitle = '46 huruf dasar · Lulus 80%';
    script = 'hiragana';
    rowKeys = Array.from(new Set(pool.map((k) => `hiragana:${k.rowId}`)));
  } else if (scope === 'katakana-basic') {
    pool = getKanaByGroup('katakana', 'basic');
    title = 'Tes Langsung Katakana Dasar';
    subtitle = '46 huruf dasar · Lulus 80%';
    script = 'katakana';
    rowKeys = Array.from(new Set(pool.map((k) => `katakana:${k.rowId}`)));
  } else if (scope === 'hiragana-all') {
    pool = getKanaByScript('hiragana');
    title = 'Tes Lengkap Hiragana';
    subtitle = 'Dasar, Dakuten & Yōon · Lulus 80%';
    script = 'hiragana';
    rowKeys = Array.from(new Set(pool.map((k) => `hiragana:${k.rowId}`)));
  } else if (scope === 'katakana-all') {
    pool = getKanaByScript('katakana');
    title = 'Tes Lengkap Katakana';
    subtitle = 'Dasar, Dakuten & Yōon · Lulus 80%';
    script = 'katakana';
    rowKeys = Array.from(new Set(pool.map((k) => `katakana:${k.rowId}`)));
  } else {
    pool = [
      ...getKanaByGroup('hiragana', 'basic'),
      ...getKanaByGroup('katakana', 'basic'),
    ];
    title = 'Tes Campuran Hiragana & Katakana';
    subtitle = 'Tantangan cepat 20 soal · Lulus 80%';
    script = 'mixed';
    rowKeys = Array.from(new Set(pool.map((k) => `${k.script}:${k.rowId}`)));
  }

  const picked = shuffle(pool).slice(0, 20);
  const modes = resolveDrillModes(deliveryModes);
  const questions = picked.map((item, idx) =>
    makeQuestion(item, modes[idx % modes.length], pool, idx, false)
  );

  return {
    id: `testout-${scope}-${Date.now()}`,
    title,
    subtitle,
    kind: 'testout',
    script,
    rowKeys,
    questions,
    timerLimit,
    passThreshold: 0.8,
    scope,
  };
}

export function createRetryDrill(
  missedItems: KanaItem[],
  timerLimit: TimerLimit,
  deliveryModes?: KanaDeliveryMode[]
): ActiveDrillConfig {
  const uniqueMap = new Map<string, KanaItem>();
  missedItems.forEach((item) => uniqueMap.set(item.id, item));
  const unique = Array.from(uniqueMap.values());
  const modes = resolveDrillModes(deliveryModes);

  const questions: DrillQuestion[] = [];
  unique.forEach((item, idx) => {
    const pool = getKanaByGroup(item.script, item.group as KanaGroup);
    questions.push(makeQuestion(item, modes[idx % modes.length], pool, idx, true));
  });

  // If fewer than 4 missed items, do a second pass with alternate mode for reinforcement
  if (unique.length < 4) {
    unique.forEach((item, idx) => {
      const pool = getKanaByGroup(item.script, item.group as KanaGroup);
      questions.push(
        makeQuestion(
          item,
          modes[(idx + 1) % modes.length],
          pool,
          unique.length + idx,
          true
        )
      );
    });
  }

  return {
    id: `retry-${Date.now()}`,
    title: 'Ulangi Huruf yang Terlewat',
    subtitle: `${unique.length} huruf untuk dimantapkan`,
    kind: 'retry',
    script: unique[0]?.script || 'hiragana',
    questions,
    timerLimit,
  };
}

export function createWritingTestDrill(
  scope: 'hiragana-basic' | 'katakana-basic' | 'dakuten-yoon' | 'mixed',
  hideGuide: boolean
): ActiveDrillConfig {
  let pool: KanaItem[] = [];
  let title = '';
  let subtitle = '';
  let script: KanaScript | 'mixed' = 'hiragana';
  let rowKeys: string[] = [];

  if (scope === 'hiragana-basic') {
    pool = getKanaByGroup('hiragana', 'basic');
    title = 'Tes Menulis Hiragana Dasar';
    script = 'hiragana';
    rowKeys = Array.from(new Set(pool.map((k) => `hiragana:${k.rowId}`)));
  } else if (scope === 'katakana-basic') {
    pool = getKanaByGroup('katakana', 'basic');
    title = 'Tes Menulis Katakana Dasar';
    script = 'katakana';
    rowKeys = Array.from(new Set(pool.map((k) => `katakana:${k.rowId}`)));
  } else if (scope === 'dakuten-yoon') {
    pool = ALL_KANA.filter((k) => k.group === 'dakuten' || k.group === 'yoon');
    title = 'Tes Menulis Dakuten & Yōon';
    script = 'mixed';
    rowKeys = Array.from(new Set(pool.map((k) => `${k.script}:${k.rowId}`)));
  } else {
    pool = [
      ...getKanaByGroup('hiragana', 'basic'),
      ...getKanaByGroup('katakana', 'basic'),
    ];
    title = 'Tes Menulis Campuran';
    script = 'mixed';
    rowKeys = Array.from(new Set(pool.map((k) => `${k.script}:${k.rowId}`)));
  }

  const picked = shuffle(pool).slice(0, 10);
  subtitle = `${picked.length} huruf · ${hideGuide ? 'Tanpa panduan' : 'Dengan panduan'}`;

  const questions: DrillQuestion[] = picked.map((item, idx) => ({
    id: `writing-${item.id}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    target: item,
    mode: 'writing',
    options: [],
    hideGuide,
  }));

  return {
    id: `writing-test-${scope}-${Date.now()}`,
    title,
    subtitle,
    kind: 'writing-test',
    script,
    rowKeys,
    questions,
    timerLimit: 0,
    passThreshold: 0.7,
    scope: `${scope}:${hideGuide ? 'blind' : 'guided'}`,
  };
}
