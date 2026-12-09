import { Shield } from 'lucide-react';
import { GameView } from '../game/types';

interface TopBarProps {
  activeView: GameView;
  onNavigate: (view: GameView) => void;
  onStartFight: () => void;
}

const NAV_ITEMS: { id: GameView; label: string }[] = [
  { id: 'ROSTER', label: 'Fighter Select' },
  { id: 'ARENA_SETUP', label: 'Arena Setup' },
  { id: 'POWERUPS', label: 'Power-Ups' },
  { id: 'RECORDS', label: 'Rankings' },
];

export function TopBar({ activeView, onNavigate, onStartFight }: TopBarProps) {
  return (
    <header className="border-b border-amber-500/25 bg-[#081711]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-6 gap-y-2.5 px-4 py-3 sm:px-6 md:flex-nowrap md:py-4">
        <button
          type="button"
          onClick={() => onNavigate('ROSTER')}
          className="inline-flex items-center gap-2 font-display text-lg sm:text-2xl font-extrabold tracking-wide text-amber-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded"
        >
          <Shield className="h-4 w-4 sm:h-5 sm:w-5 text-amber-400" aria-hidden="true" />
          JEJC BALL BRAWLS
        </button>

        <div className="order-2 md:order-3 shrink-0">
          <button
            type="button"
            onClick={onStartFight}
            className="rounded-lg border border-amber-400/50 bg-emerald-500 px-3.5 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-bold text-emerald-950 transition-colors duration-150 hover:bg-emerald-400 active:bg-emerald-600 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            Start Fight
          </button>
        </div>

        <nav
          aria-label="Primary"
          className="order-3 md:order-2 flex w-full md:w-auto items-center gap-4 sm:gap-6 overflow-x-auto border-t border-amber-500/15 pt-2 md:border-t-0 md:pt-0 text-xs sm:text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded ${
                  active
                    ? 'text-amber-300'
                    : 'text-emerald-200/75 hover:text-amber-100'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 md:-bottom-[17px] h-0.5 bg-amber-400"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
