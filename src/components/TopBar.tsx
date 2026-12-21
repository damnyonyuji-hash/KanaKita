import { BarChart3, BookA, BookOpen, Grid3X3, Map, Zap } from 'lucide-react';
import { AppView } from '../types';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

const NAV_ITEMS: { id: AppView; label: string; shortLabel: string; icon: typeof BookOpen }[] = [
  { id: 'learn', label: 'Belajar', shortLabel: 'Belajar', icon: BookOpen },
  { id: 'vocab', label: 'Kosakata N5', shortLabel: 'Kata', icon: BookA },
  { id: 'chart', label: 'Tabel Kana', shortLabel: 'Tabel', icon: Grid3X3 },
  { id: 'path', label: 'Jalur', shortLabel: 'Jalur', icon: Map },
  { id: 'progress', label: 'Progres', shortLabel: 'Progres', icon: BarChart3 },
];

export function TopBar({ activeView, onNavigate }: TopBarProps) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#EAE5DA] bg-[#FAF8F3]/95 backdrop-blur-md">
        <div className="mx-auto flex h-12 max-w-6xl items-center justify-between gap-3 px-4 sm:h-14 sm:gap-8 sm:px-6 lg:px-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('learn')}
            className="shrink-0 whitespace-nowrap rounded-md text-base font-extrabold tracking-tight text-[#1D231F] transition-colors hover:text-[#0B733E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B733E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F3] sm:text-lg"
          >
            KanaKita
          </button>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-6 text-sm font-medium md:flex lg:gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative shrink-0 whitespace-nowrap rounded-sm py-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B733E] ${
                    isActive
                      ? 'font-semibold text-[#0B733E]'
                      : 'text-[#5D665F] hover:text-[#1D231F]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[17px] h-0.5 rounded-full bg-[#0B733E]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => onNavigate('testout')}
              className={`shrink-0 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B733E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F3] sm:px-4 sm:py-2 ${
                activeView === 'testout'
                  ? 'bg-[#08582F] text-white'
                  : 'bg-[#0B733E] text-white hover:bg-[#096637]'
              }`}
            >
              Tes Langsung
            </button>
          </div>
        </div>

        {/* Mobile navigation row inside sticky header so floating bottom badges never cover tabs */}
        <nav
          aria-label="Navigasi seluler"
          className="grid h-12 grid-cols-6 items-center border-t border-[#EAE5DA] bg-white/95 md:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative flex h-full min-h-[44px] flex-col items-center justify-center gap-0.5 text-[9.5px] font-semibold transition-colors sm:text-[10px] ${
                  isActive ? 'text-[#0B733E]' : 'text-[#7A827C]'
                }`}
              >
                <Icon className="h-[16px] w-[16px]" strokeWidth={isActive ? 2.4 : 1.9} />
                <span className="whitespace-nowrap">{item.shortLabel}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-[#0B733E]"
                  />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onNavigate('testout')}
            className={`relative flex h-full min-h-[44px] flex-col items-center justify-center gap-0.5 text-[9.5px] font-semibold transition-colors sm:text-[10px] ${
              activeView === 'testout' ? 'text-[#0B733E]' : 'text-[#7A827C]'
            }`}
          >
            <Zap className="h-[16px] w-[16px]" strokeWidth={activeView === 'testout' ? 2.4 : 1.9} />
            <span className="whitespace-nowrap">Tes</span>
            {activeView === 'testout' && (
              <span
                aria-hidden="true"
                className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-[#0B733E]"
              />
            )}
          </button>
        </nav>
      </header>
    </>
  );
}
