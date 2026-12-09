import { FIGHTERS } from './fighters';
import {
  FighterRecord,
  MatchHistoryEntry,
  MatchSettings,
  PowerUpType,
} from './types';

const RECORDS_KEY = 'jejc_ball_brawls_records_v1';
const HISTORY_KEY = 'jejc_ball_brawls_history_v1';
const SETTINGS_KEY = 'jejc_ball_brawls_settings_v1';
const MUTE_KEY = 'jejc_ball_brawls_muted_v1';

const ALL_POWERUPS: PowerUpType[] = [
  'MEDKIT',
  'OVERPOWER',
  'TURBO',
  'SHIELD',
  'TITAN',
  'COOLDOWN_RESET',
  'SHOCKWAVE',
];

export const DEFAULT_SETTINGS: MatchSettings = {
  mode: '1P_DUEL',
  arenaId: 'CLASSIC_RING',
  powerUpRate: 'NORMAL',
  enabledPowerUps: ALL_POWERUPS,
  roundsToWin: 2,
  aiDifficulty: 'PRO',
  autoAim: true,
  autoAttack: true,
};

export function loadSettings(): MatchSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<MatchSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      autoAim: typeof parsed.autoAim === 'boolean' ? parsed.autoAim : true,
      autoAttack: typeof parsed.autoAttack === 'boolean' ? parsed.autoAttack : true,
      enabledPowerUps:
        Array.isArray(parsed.enabledPowerUps) && parsed.enabledPowerUps.length > 0
          ? parsed.enabledPowerUps
          : ALL_POWERUPS,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: MatchSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function loadMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, muted ? 'true' : 'false');
  } catch {
    // ignore
  }
}

export function loadFighterRecords(): Record<string, FighterRecord> {
  const base: Record<string, FighterRecord> = {};
  for (const f of FIGHTERS) {
    base[f.id] = { wins: 0, losses: 0, kos: 0, damageDealt: 0 };
  }
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Record<string, FighterRecord>;
    for (const key of Object.keys(parsed)) {
      if (base[key]) {
        base[key] = { ...base[key], ...parsed[key] };
      }
    }
  } catch {
    // ignore
  }
  return base;
}

export function saveMatchOutcome(
  winnerFighterId: string,
  participantStats: { fighterId: string; kos: number; damageDealt: number; won: boolean }[],
  historyEntry: MatchHistoryEntry
): { records: Record<string, FighterRecord>; history: MatchHistoryEntry[] } {
  const records = loadFighterRecords();
  for (const p of participantStats) {
    const rec = records[p.fighterId] || { wins: 0, losses: 0, kos: 0, damageDealt: 0 };
    if (p.won || p.fighterId === winnerFighterId) {
      rec.wins += 1;
    } else {
      rec.losses += 1;
    }
    rec.kos += p.kos;
    rec.damageDealt += Math.round(p.damageDealt);
    records[p.fighterId] = rec;
  }

  const history = loadMatchHistory();
  const nextHistory = [historyEntry, ...history].slice(0, 25);

  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
    localStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
  } catch {
    // ignore
  }
  return { records, history: nextHistory };
}

export function loadMatchHistory(): MatchHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function clearAllRecords(): {
  records: Record<string, FighterRecord>;
  history: MatchHistoryEntry[];
} {
  try {
    localStorage.removeItem(RECORDS_KEY);
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore
  }
  return {
    records: loadFighterRecords(),
    history: [],
  };
}
