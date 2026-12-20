import { Check, Headphones, Keyboard, ListChecks, PenTool } from 'lucide-react';
import { KanaDeliveryMode, VocabDeliveryMode } from '../types';
import { playTapSound } from '../utils/audio';

interface ModeOption<T extends string> {
  id: T;
  label: string;
  icon: typeof ListChecks;
}

export const KANA_MODE_OPTIONS: ModeOption<KanaDeliveryMode>[] = [
  { id: 'choice', label: 'Memilih', icon: ListChecks },
  { id: 'listening', label: 'Mendengar', icon: Headphones },
  { id: 'typing', label: 'Mengetik', icon: Keyboard },
  { id: 'writing', label: 'Menggambar', icon: PenTool },
];

export const VOCAB_MODE_OPTIONS: ModeOption<VocabDeliveryMode>[] = [
  { id: 'choice', label: 'Memilih', icon: ListChecks },
  { id: 'listening', label: 'Mendengar', icon: Headphones },
  { id: 'typing', label: 'Mengetik', icon: Keyboard },
];

interface ModeSelectorProps<T extends string> {
  options: ModeOption<T>[];
  selected: T[];
  onToggle: (mode: T) => void;
  soundEnabled: boolean;
  label?: string;
  compact?: boolean;
}

export function ModeSelector<T extends string>({
  options,
  selected,
  onToggle,
  soundEnabled,
  label = 'Cara penyampaian',
  compact = false,
}: ModeSelectorProps<T>) {
  return (
    <div className={compact ? '' : 'rounded-2xl border border-[#EAE5DA] bg-white p-3 sm:p-3.5'}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[#5D665F]">{label}</span>
        <span className="text-[10px] font-medium text-[#8C928B]">
          {selected.length} aktif · min. 1
        </span>
      </div>
      <div
        className={`grid gap-1.5 ${
          options.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'
        }`}
      >
        {options.map((opt) => {
          const Icon = opt.icon;
          const active = selected.includes(opt.id);
          const isOnlyOne = active && selected.length === 1;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                playTapSound(soundEnabled);
                onToggle(opt.id);
              }}
              title={
                isOnlyOne
                  ? 'Minimal 1 cara penyampaian harus aktif'
                  : active
                  ? `Nonaktifkan ${opt.label.toLowerCase()}`
                  : `Aktifkan ${opt.label.toLowerCase()}`
              }
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B733E] sm:text-xs ${
                active
                  ? 'border-[#0B733E] bg-[#E8F5ED] text-[#0B6335]'
                  : 'border-[#EAE5DA] bg-[#FAF8F3] text-[#7A827C] hover:border-[#CFC7B7] hover:text-[#1D231F]'
              }`}
            >
              {active ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-[#0B733E]" strokeWidth={2.75} />
              ) : (
                <Icon className="h-3.5 w-3.5 shrink-0 opacity-75" />
              )}
              <span className="whitespace-nowrap">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
