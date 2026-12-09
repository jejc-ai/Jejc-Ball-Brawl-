import { Shuffle, Swords } from 'lucide-react';
import { useState } from 'react';
import { FIGHTERS, FIGHTER_BY_ID } from '../game/fighters';
import { ARENA_MAP_BY_ID } from '../game/powerups';
import {
  FighterClass,
  FighterRankInfo,
  GameMode,
  MatchSettings,
} from '../game/types';
import { FighterPortraitCanvas } from './FighterPortraitCanvas';

interface FighterSelectProps {
  selectedSlots: string[];
  activeSlotIndex: number;
  settings: MatchSettings;
  rankings: Record<string, FighterRankInfo>;
  onSelectSlotIndex: (idx: number) => void;
  onAssignFighter: (fighterId: string) => void;
  onRandomize: () => void;
  onChangeMode: (mode: GameMode) => void;
  onStartFight: () => void;
}

const CLASS_FILTERS: ('All' | FighterClass)[] = [
  'All',
  'Brawler',
  'Assassin',
  'Ranged',
  'Tank',
  'Tactician',
];

const MODE_LABELS: { id: GameMode; label: string }[] = [
  { id: '1P_DUEL', label: '1P vs AI' },
  { id: '2P_LOCAL', label: '2P Local' },
  { id: '4P_BRAWL', label: '4-Ball Brawl' },
  { id: 'AI_SPECTATE', label: 'AI Spectate' },
];

type SortMode = 'INDEX' | 'RANK' | 'WINRATE';

export function FighterSelect({
  selectedSlots,
  activeSlotIndex,
  settings,
  rankings,
  onSelectSlotIndex,
  onAssignFighter,
  onRandomize,
  onChangeMode,
  onStartFight,
}: FighterSelectProps) {
  const [classFilter, setClassFilter] = useState<'All' | FighterClass>('All');
  const [sortMode, setSortMode] = useState<SortMode>('INDEX');
  const [inspectedId, setInspectedId] = useState<string>(
    selectedSlots[0] || 'blade'
  );

  const slotCount =
    settings.mode === '4P_BRAWL' || settings.mode === 'AI_SPECTATE' ? 4 : 2;

  const getSlotRoleLabel = (idx: number) => {
    if (settings.mode === '1P_DUEL') return idx === 0 ? 'Player 1' : 'AI Rival';
    if (settings.mode === '2P_LOCAL') return idx === 0 ? 'Player 1' : 'Player 2';
    if (settings.mode === '4P_BRAWL')
      return idx === 0 ? 'Player 1' : `AI Bot ${idx}`;
    return `AI Bot ${idx + 1}`;
  };

  const baseList =
    classFilter === 'All'
      ? FIGHTERS
      : FIGHTERS.filter((f) => f.fighterClass === classFilter);

  const filteredFighters = [...baseList].sort((a, b) => {
    if (sortMode === 'RANK') {
      return (
        (rankings[a.id]?.rankPosition ?? 99) -
        (rankings[b.id]?.rankPosition ?? 99)
      );
    }
    if (sortMode === 'WINRATE') {
      const ra = rankings[a.id];
      const rb = rankings[b.id];
      if ((rb?.winRate ?? 0) !== (ra?.winRate ?? 0)) {
        return (rb?.winRate ?? 0) - (ra?.winRate ?? 0);
      }
      return (rb?.wins ?? 0) - (ra?.wins ?? 0);
    }
    return a.index - b.index;
  });

  const inspectedFighter = FIGHTER_BY_ID[inspectedId] || FIGHTERS[0];
  const inspectedRank = rankings[inspectedFighter.id];
  const activeArena = ARENA_MAP_BY_ID[settings.arenaId];

  const handleCardClick = (fighterId: string) => {
    setInspectedId(fighterId);
    onAssignFighter(fighterId);
  };

  return (
    <main className="mx-auto max-w-[1440px] px-3 sm:px-6 py-4 sm:py-6">
      <div className="mb-4 sm:mb-6 flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-b border-amber-500/20 pb-4 sm:pb-5">
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-amber-50">
            Select Your Champions
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-emerald-200/75">
            <span>20 Combat Balls</span>
            <span className="mx-2 text-amber-500/50" aria-hidden="true">
              ·
            </span>
            <span>Arena: {activeArena.name}</span>
            <span className="mx-2 text-amber-500/50" aria-hidden="true">
              ·
            </span>
            <span>Relics: {settings.powerUpRate}</span>
          </p>
        </div>

        <div className="flex max-w-full flex-wrap items-center gap-2 sm:gap-3">
          <div
            role="group"
            aria-label="Game Mode"
            className="flex max-w-full overflow-x-auto items-center gap-1 rounded-lg border border-amber-500/25 bg-[#0B1C14] p-1"
          >
            {MODE_LABELS.map((m) => {
              const active = settings.mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeMode(m.id)}
                  className={`rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-emerald-500 text-emerald-950'
                      : 'text-emerald-200/80 hover:bg-emerald-900/50 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onRandomize}
            className="inline-flex items-center gap-1.5 sm:gap-2 rounded-lg border border-amber-500/30 bg-[#0B1C14] px-3 sm:px-4 py-2 text-xs font-semibold text-amber-100 transition-colors hover:border-amber-400 hover:bg-emerald-900/50 whitespace-nowrap shrink-0"
          >
            <Shuffle className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            Randomize
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-12 items-start">
        <section
          aria-label="20 Selectable Ball Fighters"
          className="order-2 lg:order-1 lg:col-span-8 min-w-0"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex max-w-full overflow-x-auto items-center gap-1 rounded-lg border border-amber-500/25 bg-[#0B1C14] p-1">
              {CLASS_FILTERS.map((cls) => {
                const active = classFilter === cls;
                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setClassFilter(cls)}
                    className={`rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-emerald-700 text-amber-100'
                        : 'text-emerald-200/70 hover:text-emerald-50'
                    }`}
                  >
                    {cls}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <div className="flex items-center gap-1 rounded-lg border border-amber-500/25 bg-[#0B1C14] p-1 text-xs">
                {(
                  [
                    { id: 'INDEX', label: 'Roster #' },
                    { id: 'RANK', label: 'By Rank' },
                    { id: 'WINRATE', label: 'Win %' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSortMode(s.id)}
                    className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap ${
                      sortMode === s.id
                        ? 'bg-emerald-700 text-amber-100'
                        : 'text-emerald-200/70 hover:text-emerald-50'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <div className="text-xs text-emerald-200/70">
                Assigning:{' '}
                <span className="font-semibold text-amber-300">
                  {getSlotRoleLabel(activeSlotIndex)}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
            {filteredFighters.map((fighter) => {
              const assignedSlotIndices = selectedSlots
                .slice(0, slotCount)
                .map((id, idx) => (id === fighter.id ? idx : -1))
                .filter((idx) => idx !== -1);
              const isInspected = inspectedId === fighter.id;
              const isAssignedToActive =
                selectedSlots[activeSlotIndex] === fighter.id;
              const rankInfo = rankings[fighter.id];

              return (
                <button
                  key={fighter.id}
                  type="button"
                  onClick={() => handleCardClick(fighter.id)}
                  onMouseEnter={() => setInspectedId(fighter.id)}
                  className={`group relative flex flex-col items-center rounded-xl border p-3 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    isAssignedToActive
                      ? 'border-amber-400 bg-[#122D21]'
                      : isInspected
                      ? 'border-emerald-600 bg-[#0F241B]'
                      : 'border-emerald-900/75 bg-[#0A1A13] hover:border-amber-500/40 hover:bg-[#0E2219]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between text-[11px] text-emerald-200/70">
                    <span className="font-mono-num">
                      #{String(fighter.index).padStart(2, '0')}
                    </span>
                    <span className="truncate">{fighter.fighterClass}</span>
                  </div>

                  <div className="my-1.5 flex items-center justify-center">
                    <FighterPortraitCanvas fighter={fighter} size={76} />
                  </div>

                  <div className="w-full text-center">
                    <div className="font-display text-lg font-bold leading-tight text-amber-50 truncate">
                      {fighter.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-emerald-200/70 truncate">
                      {fighter.weaponName}
                    </div>
                    {rankInfo && (
                      <div className="mt-1 text-[10px] font-mono-num text-emerald-300/80 truncate">
                        <span>Rank #{rankInfo.rankPosition}</span>
                        <span className="mx-1 text-emerald-700" aria-hidden="true">
                          ·
                        </span>
                        <span>
                          {rankInfo.wins}W-{rankInfo.losses}L
                        </span>
                      </div>
                    )}
                  </div>

                  {assignedSlotIndices.length > 0 && (
                    <div className="mt-2 w-full border-t border-amber-500/20 pt-1.5 text-center text-[11px] font-semibold text-amber-300 truncate">
                      {assignedSlotIndices
                        .map((s) =>
                          s === 0 && settings.mode !== 'AI_SPECTATE'
                            ? 'P1'
                            : settings.mode === '2P_LOCAL' && s === 1
                            ? 'P2'
                            : `CPU ${s + 1}`
                        )
                        .join(' · ')}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <aside className="order-1 lg:order-2 lg:col-span-4 space-y-4 sm:space-y-5 min-w-0">
          <div className="rounded-xl border border-amber-500/25 bg-[#0A1A13] p-3.5 sm:p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-amber-100">
                Tournament Lineup
              </h2>
              <span className="text-xs text-emerald-200/70 font-mono-num">
                First to {settings.roundsToWin}{' '}
                {settings.roundsToWin === 1 ? 'Win' : 'Wins'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {Array.from({ length: slotCount }).map((_, idx) => {
                const f = FIGHTER_BY_ID[selectedSlots[idx]] || FIGHTERS[0];
                const isSelectedSlot = activeSlotIndex === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      onSelectSlotIndex(idx);
                      setInspectedId(f.id);
                    }}
                    className={`flex items-center gap-2.5 rounded-lg border p-2.5 text-left transition-colors ${
                      isSelectedSlot
                        ? 'border-amber-400 bg-[#122D21]'
                        : 'border-emerald-900/70 bg-[#08140E] hover:border-amber-500/40'
                    }`}
                  >
                    <FighterPortraitCanvas fighter={f} size={46} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-semibold text-amber-300">
                        {getSlotRoleLabel(idx)}
                      </div>
                      <div className="font-display text-base font-bold text-amber-50 truncate">
                        {f.name}
                      </div>
                      <div className="text-[11px] text-emerald-200/65 truncate">
                        {f.weaponName}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onStartFight}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-amber-400/50 bg-emerald-500 px-4 py-3 text-sm font-bold text-emerald-950 transition-colors hover:bg-emerald-400"
            >
              <Swords className="h-4 w-4" aria-hidden="true" />
              Enter Arena Now
            </button>
          </div>

          <div className="rounded-xl border border-amber-500/25 bg-[#0A1A13] p-5">
            <div className="flex items-center gap-4 border-b border-amber-500/20 pb-4">
              <div className="rounded-xl border border-amber-500/30 bg-[#06110C] p-1">
                <FighterPortraitCanvas
                  fighter={inspectedFighter}
                  size={88}
                  animate={true}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs text-emerald-200/70">
                  <span>#{String(inspectedFighter.index).padStart(2, '0')}</span>
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span>{inspectedFighter.fighterClass}</span>
                </div>
                <h2 className="font-display text-3xl font-extrabold leading-none text-amber-50 mt-1">
                  {inspectedFighter.name}
                </h2>
                <p className="mt-1 text-sm text-emerald-200/80">
                  {inspectedFighter.epithet}
                </p>
                {inspectedRank && (
                  <div className="mt-1.5 text-xs font-mono-num">
                    <span
                      className="font-semibold"
                      style={{ color: inspectedRank.tierColor }}
                    >
                      Rank #{inspectedRank.rankPosition} · {inspectedRank.tier}
                    </span>
                    <span className="mx-1.5 text-emerald-700" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-emerald-200/80">
                      {inspectedRank.wins}W-{inspectedRank.losses}L ({inspectedRank.rating} pts)
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              <StatBar
                label="Health"
                value={inspectedFighter.maxHp}
                max={160}
                display={`${inspectedFighter.maxHp} HP`}
                color="#10B981"
              />
              <StatBar
                label="Speed"
                value={inspectedFighter.speed}
                max={320}
                display={`${inspectedFighter.speed}`}
                color="#34D399"
              />
              <StatBar
                label="Weapon Damage"
                value={inspectedFighter.weaponDamage}
                max={26}
                display={`${inspectedFighter.weaponDamage}`}
                color="#EF4444"
              />
              <StatBar
                label="Reach"
                value={inspectedFighter.weaponRange}
                max={450}
                display={`${inspectedFighter.weaponRange}`}
                color="#FBBF24"
              />
            </div>

            <div className="mt-5 space-y-3.5 border-t border-amber-500/20 pt-4 text-sm">
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-300/85">
                  <span>Primary Weapon</span>
                  <span className="font-mono-num">
                    {inspectedFighter.attackCooldown.toFixed(2)}s tempo
                  </span>
                </div>
                <div className="mt-0.5 font-semibold text-amber-50">
                  {inspectedFighter.weaponName}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-emerald-100/70">
                  {inspectedFighter.weaponDescription}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-400">
                  <span>Special Ability</span>
                  <span className="font-mono-num">
                    {inspectedFighter.abilityCooldown.toFixed(1)}s cooldown
                  </span>
                </div>
                <div className="mt-0.5 font-semibold text-amber-50">
                  {inspectedFighter.abilityName}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-emerald-100/70">
                  {inspectedFighter.abilityDescription}
                </p>
              </div>

              <div>
                <div className="text-xs font-semibold text-lime-400">
                  Passive Skill · {inspectedFighter.passiveName}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-emerald-100/70">
                  {inspectedFighter.passiveDescription}
                </p>
              </div>

              <div>
                <div className="text-xs font-semibold text-amber-300">
                  Arena Domain · {inspectedFighter.domainName}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-emerald-100/70">
                  {inspectedFighter.domainDescription}
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}

function StatBar({
  label,
  value,
  max,
  display,
  color,
}: {
  label: string;
  value: number;
  max: number;
  display: string;
  color: string;
}) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-emerald-200/70">{label}</span>
        <span className="font-mono-num font-semibold text-emerald-100">
          {display}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-emerald-950">
        <div
          className="h-full rounded-full transition-all duration-200"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
