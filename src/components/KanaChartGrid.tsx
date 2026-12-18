import { BASIC_ROW_ORDER_RTL, getKanaByRow } from '../data/kana';
import { KanaItem, KanaScript } from '../types';
import { speakJapanese, playTapSound } from '../utils/audio';

interface KanaChartGridProps {
  script: KanaScript;
  activeRowId: string;
  selectedRowIds?: string[]; // Optional multi-select mode
  masteredRows: Record<string, boolean>;
  soundEnabled: boolean;
  onSelectRow: (rowId: string) => void;
  onInspectChar?: (item: KanaItem) => void;
  compact?: boolean;
}

const VOWEL_SLOT_INDEX = 5; // 5 rows: a, i, u, e, o

export function KanaChartGrid({
  script,
  activeRowId,
  selectedRowIds,
  masteredRows,
  soundEnabled,
  onSelectRow,
  onInspectChar,
  compact = false,
}: KanaChartGridProps) {
  // Build map from RTL column key -> 5 vowel slots
  const getColumnSlots = (colKey: string): (KanaItem | null)[] => {
    if (colKey === 'n') {
      const nItem = getKanaByRow(script, 'wa').find((k) => k.romaji === 'n') || null;
      return [nItem, null, null, null, null];
    }
    const items = getKanaByRow(script, colKey);
    const slots: (KanaItem | null)[] = Array(VOWEL_SLOT_INDEX).fill(null);
    items.forEach((item) => {
      if (colKey === 'wa' && item.romaji === 'n') return;
      if (colKey === 'wa' && item.romaji === 'wo') {
        slots[4] = item; // traditional position at bottom of wa column
        return;
      }
      if (item.colIndex >= 0 && item.colIndex < VOWEL_SLOT_INDEX) {
        slots[item.colIndex] = item;
      }
    });
    return slots;
  };

  const resolveRowId = (colKey: string) => (colKey === 'n' ? 'wa' : colKey);

  return (
    <div className="w-full">
      <div
        className={`grid w-full grid-cols-11 ${
          compact ? 'gap-x-[3px] gap-y-1 sm:gap-x-1 sm:gap-y-1.5' : 'gap-x-1 gap-y-1.5 sm:gap-x-1.5 sm:gap-y-2'
        }`}
      >
        {/* Column headers (traditional right-to-left: n ... ka a) */}
        {BASIC_ROW_ORDER_RTL.map((colKey) => {
          const rowId = resolveRowId(colKey);
          const isSelected = selectedRowIds
            ? selectedRowIds.includes(rowId)
            : activeRowId === rowId;
          const isMastered = !!masteredRows[`${script}:${rowId}`];

          return (
            <button
              key={`header-${colKey}`}
              type="button"
              onClick={() => {
                playTapSound(soundEnabled);
                onSelectRow(rowId);
              }}
              title={`Pilih baris ${colKey}`}
              className={`flex min-w-0 items-center justify-center rounded-md py-1 text-[9.5px] font-semibold leading-none tracking-tight transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B733E] sm:text-[11px] ${
                isSelected
                  ? 'font-bold text-[#0B733E]'
                  : isMastered
                  ? 'text-[#2D7A51] hover:bg-[#E8F5ED]'
                  : 'text-[#8C928B] hover:bg-[#EFECE4] hover:text-[#1D231F]'
              }`}
            >
              {colKey}
            </button>
          );
        })}

        {/* 5 rows for a, i, u, e, o */}
        {Array.from({ length: VOWEL_SLOT_INDEX }).map((_, slotIdx) =>
          BASIC_ROW_ORDER_RTL.map((colKey) => {
            const slots = getColumnSlots(colKey);
            const item = slots[slotIdx];
            const rowId = resolveRowId(colKey);
            const isSelected = selectedRowIds
              ? selectedRowIds.includes(rowId)
              : activeRowId === rowId;
            const isMastered = !!masteredRows[`${script}:${rowId}`];

            if (!item) {
              return (
                <div
                  key={`empty-${colKey}-${slotIdx}`}
                  className={compact ? 'aspect-square w-full max-h-9' : 'h-10 sm:h-11'}
                  aria-hidden="true"
                />
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  speakJapanese(item.char, { enabled: soundEnabled });
                  onSelectRow(rowId);
                  onInspectChar?.(item);
                }}
                aria-label={`${item.char} (${item.romaji})`}
                className={`font-jp flex min-w-0 items-center justify-center rounded-md font-medium leading-none transition-all duration-100 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B733E] focus-visible:ring-offset-1 sm:rounded-lg ${
                  compact
                    ? 'aspect-square w-full max-h-9 text-[clamp(13px,4vw,17px)]'
                    : 'h-10 text-[18px] sm:h-11 sm:text-[20px]'
                } ${
                  isSelected
                    ? 'bg-[#0B733E] text-white shadow-[0_2px_0_#074F2A] hover:bg-[#096637]'
                    : isMastered
                    ? 'bg-[#E5F4EC] text-[#0B6335] hover:bg-[#D3ECDE]'
                    : 'bg-transparent text-[#8F968F] hover:bg-[#EFECE3] hover:text-[#1D231F]'
                }`}
              >
                {item.char}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
