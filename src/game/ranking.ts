import { FIGHTERS } from './fighters';
import { FighterRankInfo, FighterRecord, RankTier } from './types';

export function calculateFighterRating(rec: FighterRecord): number {
  const games = rec.wins + rec.losses;
  if (games === 0) return 1000;
  // Base 1000 + 28 per win - 16 per loss + 4 per KO (floor at 600)
  return Math.max(600, Math.round(1000 + rec.wins * 28 - rec.losses * 16 + rec.kos * 4));
}

export function getRankTier(rec: FighterRecord, rating: number): {
  tier: RankTier;
  color: string;
} {
  const games = rec.wins + rec.losses;
  if (games === 0) {
    return { tier: 'Unranked', color: '#64748B' };
  }
  if (rating >= 1220) return { tier: 'Champion', color: '#34D399' };
  if (rating >= 1150) return { tier: 'Diamond', color: '#38BDF8' };
  if (rating >= 1090) return { tier: 'Platinum', color: '#2DD4BF' };
  if (rating >= 1040) return { tier: 'Gold', color: '#FBBF24' };
  if (rating >= 980) return { tier: 'Silver', color: '#CBD5E1' };
  return { tier: 'Bronze', color: '#D97706' };
}

export function computeAllFighterRankings(
  records: Record<string, FighterRecord>
): Record<string, FighterRankInfo> {
  const list: Omit<FighterRankInfo, 'rankPosition'>[] = FIGHTERS.map((f) => {
    const rec = records[f.id] || { wins: 0, losses: 0, kos: 0, damageDealt: 0 };
    const games = rec.wins + rec.losses;
    const winRate = games > 0 ? Math.round((rec.wins / games) * 100) : 0;
    const rating = calculateFighterRating(rec);
    const { tier, color } = getRankTier(rec, rating);
    return {
      fighterId: f.id,
      rating,
      tier,
      tierColor: color,
      wins: rec.wins,
      losses: rec.losses,
      games,
      winRate,
      kos: rec.kos,
      damageDealt: rec.damageDealt,
    };
  });

  // Sort: played fighters above unranked, then rating, then wins, then winRate, then KOs
  list.sort((a, b) => {
    if ((a.games > 0) !== (b.games > 0)) return a.games > 0 ? -1 : 1;
    if (b.rating !== a.rating) return b.rating - a.rating;
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.winRate !== a.winRate) return b.winRate - a.winRate;
    return b.kos - a.kos;
  });

  const result: Record<string, FighterRankInfo> = {};
  list.forEach((item, idx) => {
    result[item.fighterId] = {
      ...item,
      rankPosition: idx + 1,
    };
  });
  return result;
}
