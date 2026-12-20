import { KanaItem } from '../types';

// Accepted alternative romanizations (Hepburn, Kunrei-shiki, common IME shortcuts)
const ROMAJI_ALIASES: Record<string, string[]> = {
  shi: ['shi', 'si'],
  chi: ['chi', 'ti'],
  tsu: ['tsu', 'tu'],
  fu: ['fu', 'hu'],
  ji: ['ji', 'zi'],
  zu: ['zu'],
  di: ['di', 'ji', 'zi'],
  du: ['du', 'zu'],
  wo: ['wo', 'o'],
  n: ['n'],
  sha: ['sha', 'sya'],
  shu: ['shu', 'syu'],
  sho: ['sho', 'syo'],
  cha: ['cha', 'tya', 'cya'],
  chu: ['chu', 'tyu', 'cyu'],
  cho: ['cho', 'tyo', 'cyo'],
  ja: ['ja', 'jya', 'zya'],
  ju: ['ju', 'jyu', 'zyu'],
  jo: ['jo', 'jyo', 'zyo'],
};

export function getAcceptedRomaji(item: KanaItem): string[] {
  const base = item.romaji.toLowerCase();
  const list = ROMAJI_ALIASES[base];
  if (!list) return [base];
  return list.includes(base) ? list : [base, ...list];
}

export function evaluateTypingInput(
  rawInput: string,
  item: KanaItem
): 'exact' | 'prefix' | 'wrong' {
  const cleaned = rawInput.trim().toLowerCase();
  if (!cleaned) return 'prefix';
  const accepted = getAcceptedRomaji(item);

  if (accepted.includes(cleaned)) {
    return 'exact';
  }
  if (accepted.some((a) => a.startsWith(cleaned))) {
    return 'prefix';
  }
  return 'wrong';
}

function normalizeVocabRomaji(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’\-_\s·.,!?()]/g, '')
    .replace(/ā/g, 'aa')
    .replace(/ī/g, 'ii')
    .replace(/ū/g, 'uu')
    .replace(/ē/g, 'ei')
    .replace(/ō/g, 'ou');
}

function collapseLongVowels(input: string): string {
  return input
    .replace(/aa/g, 'a')
    .replace(/ii/g, 'i')
    .replace(/uu/g, 'u')
    .replace(/ee/g, 'e')
    .replace(/ei/g, 'e')
    .replace(/oo/g, 'o')
    .replace(/ou/g, 'o');
}

export function evaluateVocabTyping(
  rawInput: string,
  item: { romaji: string; kana: string; kanji?: string }
): boolean {
  const cleaned = rawInput.trim();
  if (!cleaned) return false;

  const jpClean = cleaned.replace(/[\s・]/g, '');
  if (jpClean === item.kana.replace(/[\s・]/g, '')) return true;
  if (item.kanji && jpClean === item.kanji.replace(/[\s・]/g, '')) return true;

  // Support slash-separated variants if present (e.g. "watashi / boku")
  const targets = item.romaji.split('/').map((s) => s.trim());
  const normUser = normalizeVocabRomaji(cleaned);
  const shortUser = collapseLongVowels(normUser);

  for (const target of targets) {
    const normTarget = normalizeVocabRomaji(target);
    const shortTarget = collapseLongVowels(normTarget);
    if (normUser === normTarget || shortUser === shortTarget) {
      return true;
    }
    // Also accept simple Hepburn/Kunrei swaps
    const altUser = normUser
      .replace(/si/g, 'shi')
      .replace(/ti/g, 'chi')
      .replace(/tu/g, 'tsu')
      .replace(/hu/g, 'fu')
      .replace(/zi/g, 'ji');
    const altTarget = normTarget
      .replace(/si/g, 'shi')
      .replace(/ti/g, 'chi')
      .replace(/tu/g, 'tsu')
      .replace(/hu/g, 'fu')
      .replace(/zi/g, 'ji');
    if (collapseLongVowels(altUser) === collapseLongVowels(altTarget)) {
      return true;
    }
  }
  return false;
}

function buildVocabRomajiCandidates(rawRomaji: string): string[] {
  const candidates = new Set<string>();
  const parts = rawRomaji.split('/').map((s) => s.trim());

  const toHepburn = (s: string) =>
    s
      .replace(/si/g, 'shi')
      .replace(/ti/g, 'chi')
      .replace(/tu/g, 'tsu')
      .replace(/hu/g, 'fu')
      .replace(/zi/g, 'ji');

  for (const part of parts) {
    const rawLower = part.toLowerCase().replace(/['’\-_\s·.,!?()]/g, '');
    if (!rawLower) continue;
    const forms = [
      rawLower
        .replace(/ā/g, 'aa')
        .replace(/ī/g, 'ii')
        .replace(/ū/g, 'uu')
        .replace(/ē/g, 'ei')
        .replace(/ō/g, 'ou'),
      rawLower
        .replace(/ā/g, 'aa')
        .replace(/ī/g, 'ii')
        .replace(/ū/g, 'uu')
        .replace(/ē/g, 'ee')
        .replace(/ō/g, 'oo'),
      rawLower
        .replace(/ā/g, 'a')
        .replace(/ī/g, 'i')
        .replace(/ū/g, 'u')
        .replace(/ē/g, 'e')
        .replace(/ō/g, 'o'),
    ];
    for (const f of forms) {
      candidates.add(f);
      candidates.add(toHepburn(f));
    }
  }

  return Array.from(candidates);
}

export function evaluateVocabTypingPrefix(
  rawInput: string,
  item: { romaji: string; kana: string; kanji?: string }
): 'exact' | 'prefix' | 'wrong' {
  const cleaned = rawInput.trim();
  if (!cleaned) return 'prefix';

  // Direct Japanese IME input (kana / kanji)
  const jpClean = cleaned.replace(/[\s・]/g, '');
  if (/[^\x00-\x7FāīūēōĀĪŪĒŌ'’\-_\s]/.test(jpClean)) {
    const kanaClean = item.kana.replace(/[\s・]/g, '');
    const kanjiClean = item.kanji ? item.kanji.replace(/[\s・]/g, '') : '';
    if (jpClean === kanaClean || (kanjiClean && jpClean === kanjiClean)) {
      return 'exact';
    }
    if (kanaClean.startsWith(jpClean) || (kanjiClean && kanjiClean.startsWith(jpClean))) {
      return 'prefix';
    }
    return 'wrong';
  }

  const normUser = normalizeVocabRomaji(cleaned);
  if (!normUser) return 'prefix';

  const toHepburn = (s: string) =>
    s
      .replace(/si/g, 'shi')
      .replace(/ti/g, 'chi')
      .replace(/tu/g, 'tsu')
      .replace(/hu/g, 'fu')
      .replace(/zi/g, 'ji');

  const userForms = [normUser, toHepburn(normUser)];
  const targets = buildVocabRomajiCandidates(item.romaji);

  for (const uf of userForms) {
    if (targets.includes(uf)) return 'exact';
  }
  for (const uf of userForms) {
    if (targets.some((t) => t.startsWith(uf))) return 'prefix';
  }
  return 'wrong';
}
