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
