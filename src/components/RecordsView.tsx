import { Trash2 } from 'lucide-react';
import { FIGHTERS, FIGHTER_BY_ID } from '../game/fighters';
import { ARENA_MAP_BY_ID } from '../game/powerups';
import { FighterRankInfo, MatchHistoryEntry } from '../game/types';
import { FighterPortraitCanvas } from './FighterPortraitCanvas';

interface RecordsViewProps {
  rankings: Record<string, FighterRankInfo>;
  history: MatchHistoryEntry[];
  onClearRecords: () => void;
}

export function RecordsView({
  rankings,
  history,
  onClearRecords,
}: RecordsViewProps) {
  const rankedFighters = [...FIGHTERS].sort((a, b) => {
    const ra = rankings[a.id];
    const rb = rankings[b.id];
    return (ra?.rankPosition ?? 99) - (rb?.rankPosition ?? 99);
  });

  const totalMatches = history.length;

  return (
    <main className="mx-auto max-w-[1320px] px-3 sm:px-6 py-5 sm:py-8">
      <div className="mb-6 sm:mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-amber-500/20 pb-4 sm:pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-amber-50">
            Hall of Champions & Win-Loss Rankings
          </h1>
          <p className="mt-1 text-sm text-emerald-200/75">
            <span>20 Fighters Ranked by Rating, Win-Loss Record & KOs</span>
            <span className="mx-2 text-amber-500/50" aria-hidden="true">
              ·
            </span>
            <span className="font-mono-num">{totalMatches} Completed Matches</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onClearRecords}
          className="inline-flex items-center gap-2 rounded-lg border border-amber-500/30 bg-[#0B1C14] px-4 py-2 text-xs font-semibold text-amber-100 transition-colors hover:border-rose-500/60 hover:text-rose-300"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Rankings
        </button>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <section className="lg:col-span-8 rounded-xl border border-amber-500/25 bg-[#0A1A13] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="border-b border-amber-500/20 bg-[#07130D] text-xs font-semibold text-amber-200/75">
                <tr>
                  <th className="px-3 sm:px-4 py-3">Rank</th>
                  <th className="px-3 sm:px-4 py-3">Fighter</th>
                  <th className="px-3 sm:px-4 py-3">Tier</th>
                  <th className="px-3 sm:px-4 py-3 text-right">Rating</th>
                  <th className="px-3 sm:px-4 py-3 text-right">W - L</th>
                  <th className="px-3 sm:px-4 py-3 text-right">Win %</th>
                  <th className="px-3 sm:px-4 py-3 text-right">KOs</th>
                  <th className="px-3 sm:px-4 py-3 text-right">Damage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-900/50">
                {rankedFighters.map((fighter) => {
                  const r = rankings[fighter.id];
                  return (
                    <tr
                      key={fighter.id}
                      className="hover:bg-[#0F241B] transition-colors"
                    >
                      <td className="px-3 sm:px-4 py-2.5 font-mono-num text-xs font-bold text-amber-300">
                        #{r.rankPosition}
                      </td>
                      <td className="px-3 sm:px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <FighterPortraitCanvas fighter={fighter} size={32} />
                          <div>
                            <div className="font-semibold text-amber-50">
                              {fighter.name}
                            </div>
                            <div className="text-[11px] text-emerald-200/60">
                              {fighter.weaponName}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td
                        className="px-3 sm:px-4 py-2.5 text-xs font-semibold"
                        style={{ color: r.tierColor }}
                      >
                        {r.tier}
                      </td>
                      <td className="px-3 sm:px-4 py-2.5 text-right font-mono-num font-semibold text-emerald-100">
                        {r.rating}
                      </td>
                      <td className="px-3 sm:px-4 py-2.5 text-right font-mono-num text-emerald-200/90">
                        {r.wins} - {r.losses}
                      </td>
                      <td className="px-3 sm:px-4 py-2.5 text-right font-mono-num text-emerald-300">
                        {r.winRate}%
                      </td>
                      <td className="px-3 sm:px-4 py-2.5 text-right font-mono-num text-lime-400">
                        {r.kos}
                      </td>
                      <td className="px-3 sm:px-4 py-2.5 text-right font-mono-num text-emerald-200/75">
                        {r.damageDealt.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="lg:col-span-4 rounded-xl border border-amber-500/25 bg-[#0A1A13] p-5">
          <h2 className="font-display text-xl font-bold text-amber-100">
            Recent Match History
          </h2>
          <p className="mt-1 text-xs text-emerald-200/60">
            Rating starts at 1000 (+28 Win · -16 Loss · +4 KO)
          </p>
          {history.length === 0 ? (
            <p className="mt-4 text-sm text-emerald-200/70">
              No matches finished yet. Enter the arena to record your first win and climb the ranks.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {history.slice(0, 10).map((entry) => {
                const winner = FIGHTER_BY_ID[entry.winnerId];
                const arenaName =
                  ARENA_MAP_BY_ID[entry.arenaId]?.name || entry.arenaId;
                return (
                  <div
                    key={entry.id}
                    className="rounded-lg border border-amber-500/20 bg-[#07130D] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-amber-300">
                        {winner ? winner.name : entry.winnerName} Won
                      </span>
                      <span className="font-mono-num text-xs text-emerald-200/65">
                        {entry.durationSec}s
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-emerald-200/70">
                      <span>{arenaName}</span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span>
                        {entry.participants
                          .map((pid) => FIGHTER_BY_ID[pid]?.name || pid)
                          .join(' vs ')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
