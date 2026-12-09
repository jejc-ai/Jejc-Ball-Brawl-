import { ArenaMapDef, ArenaMapId, PowerUpDef, PowerUpType } from './types';

export const POWER_UPS: PowerUpDef[] = [
  {
    type: 'MEDKIT',
    name: 'Repair Medkit',
    shortLabel: '+35 HP',
    color: '#10B981',
    duration: 0,
    description: 'Instantly restores 35 HP and clears poison or burn effects.',
  },
  {
    type: 'OVERPOWER',
    name: 'Overpower Core',
    shortLabel: '1.75x DMG',
    color: '#EF4444',
    duration: 6.5,
    description: 'Boosts all weapon and ability damage by 75% for 6.5 seconds.',
  },
  {
    type: 'TURBO',
    name: 'Turbo Thrusters',
    shortLabel: '+45% SPD',
    color: '#38BDF8',
    duration: 6.5,
    description: 'Increases movement speed, dash force, and weapon swing tempo by 45%.',
  },
  {
    type: 'SHIELD',
    name: 'Aegis Barrier',
    shortLabel: '+40 SHD',
    color: '#34D399',
    duration: 10,
    description: 'Grants a 40-point energy shield that absorbs incoming damage.',
  },
  {
    type: 'TITAN',
    name: 'Titan Serum',
    shortLabel: '+SIZE/KB',
    color: '#A855F7',
    duration: 7,
    description: 'Expands ball size by 35%, adding heavy collision knockback and +20% damage.',
  },
  {
    type: 'COOLDOWN_RESET',
    name: 'Chrono Cell',
    shortLabel: 'RESET CD',
    color: '#06B6D4',
    duration: 5,
    description: 'Instantly refreshes your Special Ability and speeds cooldowns by 40% for 5s.',
  },
  {
    type: 'SHOCKWAVE',
    name: 'Pulse Mine',
    shortLabel: 'BLAST',
    color: '#FB7185',
    duration: 0,
    description: 'Triggers an immediate shockwave ring knocking nearby rivals away and dealing 16 damage.',
  },
];

export const POWER_UP_MAP: Record<PowerUpType, PowerUpDef> = POWER_UPS.reduce(
  (acc, item) => {
    acc[item.type] = item;
    return acc;
  },
  {} as Record<PowerUpType, PowerUpDef>
);

export const ARENA_WIDTH = 960;
export const ARENA_HEIGHT = 600;

export const ARENA_MAPS: ArenaMapDef[] = [
  {
    id: 'CLASSIC_RING',
    name: 'Emerald Grounds',
    subtitle: 'Interactive emerald turf with twin speed surge pads and clean rebound walls.',
    floorColor: '#0A1912',
    gridColor: 'rgba(16, 185, 129, 0.09)',
    borderColor: '#10B981',
    obstacles: [
      { type: 'SURGE_PAD', x: 480, y: 145, r: 28 },
      { type: 'SURGE_PAD', x: 480, y: 455, r: 28 },
    ],
  },
  {
    id: 'BUMPER_PILLARS',
    name: 'Kinetic Bumpers',
    subtitle: 'Four energized pinball bumpers and center surge core for high-velocity ricochets.',
    floorColor: '#091A14',
    gridColor: 'rgba(52, 211, 153, 0.09)',
    borderColor: '#059669',
    obstacles: [
      { type: 'BUMPER', x: 260, y: 185, r: 34 },
      { type: 'BUMPER', x: 700, y: 185, r: 34 },
      { type: 'BUMPER', x: 260, y: 415, r: 34 },
      { type: 'BUMPER', x: 700, y: 415, r: 34 },
      { type: 'SURGE_PAD', x: 480, y: 300, r: 30 },
    ],
  },
  {
    id: 'LAVA_CROSS',
    name: 'Reactor Pit',
    subtitle: 'Twin central thermal vents, steel pillars, and side surge pads.',
    floorColor: '#0F1813',
    gridColor: 'rgba(16, 185, 129, 0.08)',
    borderColor: '#34D399',
    obstacles: [
      { type: 'LAVA_STRIP', x: 430, y: 115, w: 100, h: 70 },
      { type: 'LAVA_STRIP', x: 430, y: 415, w: 100, h: 70 },
      { type: 'PILLAR', x: 310, y: 300, r: 26 },
      { type: 'PILLAR', x: 650, y: 300, r: 26 },
      { type: 'SURGE_PAD', x: 480, y: 300, r: 26 },
    ],
  },
];

export const ARENA_MAP_BY_ID: Record<ArenaMapId, ArenaMapDef> = ARENA_MAPS.reduce(
  (acc, map) => {
    acc[map.id] = map;
    return acc;
  },
  {} as Record<ArenaMapId, ArenaMapDef>
);
