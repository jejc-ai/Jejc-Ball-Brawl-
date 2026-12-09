export type GameView = 'ROSTER' | 'ARENA_SETUP' | 'POWERUPS' | 'RECORDS';

export type GameState =
  | 'MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'ROUND_SUMMARY'
  | 'GAME_OVER';

export type GameMode = '1P_DUEL' | '2P_LOCAL' | '4P_BRAWL' | 'AI_SPECTATE';

export type ArenaMapId = 'CLASSIC_RING' | 'BUMPER_PILLARS' | 'LAVA_CROSS';

export type PowerUpRate = 'OFF' | 'NORMAL' | 'MAYHEM';

export type FighterClass = 'Brawler' | 'Assassin' | 'Ranged' | 'Tank' | 'Tactician';

export type WeaponArchetype =
  | 'ORBIT_SWORD'
  | 'TWIN_DAGGERS'
  | 'WAR_HAMMER'
  | 'ARC_COIL'
  | 'FLAME_JET'
  | 'CRYO_LANCE'
  | 'SOUL_SCYTHE'
  | 'RAIL_RIFLE'
  | 'BUZZSAW_RIM'
  | 'GRENADE_LAUNCHER'
  | 'TOWER_SHIELD'
  | 'DARK_ORBS'
  | 'GHOST_KATANA'
  | 'CHAKRAM_DISC'
  | 'THORN_WHIP'
  | 'HOMING_DARTS'
  | 'GAUSS_HAMMERS'
  | 'TWIN_AXES'
  | 'CLOCK_HALBERD'
  | 'PLASMA_CANNON';

export type AbilityId =
  | 'WHIRLWIND_SURGE'
  | 'VENOM_DASH'
  | 'SEISMIC_SLAM'
  | 'THUNDER_BLINK'
  | 'INFERNO_NOVA'
  | 'ABSOLUTE_ZERO'
  | 'SOUL_HARVEST'
  | 'ORBITAL_LOCK'
  | 'OVERDRIVE_RIP'
  | 'CLUSTER_BARRAGE'
  | 'FORTRESS_DOME'
  | 'BLACK_HOLE'
  | 'PHASE_SHIFT'
  | 'DISC_STORM'
  | 'HEALING_GROVE'
  | 'DEPLOY_SENTRY'
  | 'REPULSE_PULSE'
  | 'BLOODLUST'
  | 'TIME_WARP'
  | 'SUPERNOVA';

export type PowerUpType =
  | 'MEDKIT'
  | 'OVERPOWER'
  | 'TURBO'
  | 'SHIELD'
  | 'TITAN'
  | 'COOLDOWN_RESET'
  | 'SHOCKWAVE';

export interface BallFighterDef {
  id: string;
  index: number;
  name: string;
  epithet: string;
  fighterClass: FighterClass;
  color: string;
  accentColor: string;
  maxHp: number;
  speed: number;
  radius: number;
  weaponName: string;
  weaponArchetype: WeaponArchetype;
  weaponDescription: string;
  weaponDamage: number;
  weaponRange: number;
  attackCooldown: number;
  abilityName: string;
  abilityId: AbilityId;
  abilityCooldown: number;
  abilityDescription: string;
  passiveName: string;
  passiveDescription: string;
  domainName: string;
  domainTint: string;
  domainDescription: string;
}

export interface PowerUpDef {
  type: PowerUpType;
  name: string;
  shortLabel: string;
  color: string;
  duration: number;
  description: string;
}

export interface ArenaObstacle {
  type: 'PILLAR' | 'BUMPER' | 'LAVA_STRIP' | 'SURGE_PAD';
  x: number;
  y: number;
  w?: number;
  h?: number;
  r?: number;
}

export interface ArenaMapDef {
  id: ArenaMapId;
  name: string;
  subtitle: string;
  floorColor: string;
  gridColor: string;
  borderColor: string;
  obstacles: ArenaObstacle[];
}

export interface MatchSettings {
  mode: GameMode;
  arenaId: ArenaMapId;
  powerUpRate: PowerUpRate;
  enabledPowerUps: PowerUpType[];
  roundsToWin: number;
  aiDifficulty: 'CASUAL' | 'PRO' | 'NIGHTMARE';
  autoAim: boolean;
  autoAttack: boolean;
}

export interface FighterRecord {
  wins: number;
  losses: number;
  kos: number;
  damageDealt: number;
}

export type RankTier =
  | 'Unranked'
  | 'Bronze'
  | 'Silver'
  | 'Gold'
  | 'Platinum'
  | 'Diamond'
  | 'Champion';

export interface FighterRankInfo {
  fighterId: string;
  rankPosition: number;
  rating: number;
  tier: RankTier;
  tierColor: string;
  wins: number;
  losses: number;
  games: number;
  winRate: number;
  kos: number;
  damageDealt: number;
}

export interface MatchHistoryEntry {
  id: string;
  timestamp: number;
  mode: GameMode;
  arenaId: ArenaMapId;
  winnerId: string;
  winnerName: string;
  participants: string[];
  durationSec: number;
}

export interface HudBallSnapshot {
  slot: number;
  fighterId: string;
  name: string;
  color: string;
  isHuman: boolean;
  controlLabel: string;
  hp: number;
  maxHp: number;
  shield: number;
  abilityCooldown: number;
  abilityMaxCooldown: number;
  alive: boolean;
  kos: number;
  damageDealt: number;
  activeBuffs: { type: PowerUpType; remaining: number }[];
}
