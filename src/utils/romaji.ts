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
