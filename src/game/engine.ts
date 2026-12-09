import { FIGHTER_BY_ID } from './fighters';
import {
  ARENA_HEIGHT,
  ARENA_MAP_BY_ID,
  ARENA_WIDTH,
  POWER_UP_MAP,
} from './powerups';
import { sound } from './sound';
import {
  BallFighterDef,
  HudBallSnapshot,
  MatchSettings,
  PowerUpType,
} from './types';
import { drawFighterBall } from './weaponRenderer';

interface ActiveBall {
  slot: number;
  def: BallFighterDef;
  isHuman: boolean;
  controlScheme: 'P1' | 'P2' | 'AI';
  controlLabel: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  shield: number;
  alive: boolean;
  aimAngle: number;
  weaponAngle: number;
  attackTimer: number;
  attackAnim: number;
  abilityCooldown: number;
  hitFlash: number;
  kos: number;
  damageDealt: number;
  buffs: Partial<Record<PowerUpType, number>>;
  poisonTimer: number;
  poisonTick: number;
  burnTimer: number;
  burnTick: number;
  chillTimer: number;
  stunTimer: number;
  freezeTimer: number;
  phaseTimer: number;
  phaseCritReady: boolean;
  fortressTimer: number;
  whirlwindTimer: number;
  overdriveTimer: number;
  bloodlustTimer: number;
  timeWarpActiveTimer: number;
  surgeBoostTimer: number;
  spinStacks: number;
  arcHits: number;
  outOfCombatTimer: number;
  lavaTick: number;
  trailTimer: number;
  aiThinkTimer: number;
  aiStrafeDir: number;
}

interface Projectile {
  id: number;
  ownerSlot: number;
  kind:
    | 'ARC_BOLT'
    | 'FLAME'
    | 'RAIL_SLUG'
    | 'GRENADE'
    | 'CHAKRAM'
    | 'DART'
    | 'PLASMA'
    | 'FIREBALL'
    | 'TIME_WAVE'
    | 'SOLAR_BEAM';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  ttl: number;
  maxTtl: number;
  bouncesLeft: number;
  piercing: boolean;
  homing: boolean;
  hitSlots: Set<number>;
  originX: number;
  originY: number;
  bounceCount: number;
}

interface ArenaZone {
  kind: 'BLACK_HOLE' | 'HEAL_GROVE' | 'VENOM_CLOUD' | 'SENTRY';
  ownerSlot: number;
  x: number;
  y: number;
  radius: number;
  ttl: number;
  maxTtl: number;
  tickTimer: number;
  color: string;
}

interface SpawnedPowerUp {
  id: number;
  type: PowerUpType;
  x: number;
  y: number;
  radius: number;
  bobPhase: number;
  ttl: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  ttl: number;
  maxTtl: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  ttl: number;
  maxTtl: number;
  scale: number;
}

interface RingEffect {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  ttl: number;
  maxTtl: number;
  lineWidth?: number;
}

interface BeamEffect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
  ttl: number;
  maxTtl: number;
}

interface SlashArcEffect {
  x: number;
  y: number;
  radius: number;
  startAngle: number;
  endAngle: number;
  color: string;
  ttl: number;
  maxTtl: number;
  lineWidth: number;
}

interface AfterImage {
  x: number;
  y: number;
  radius: number;
  color: string;
  ttl: number;
  maxTtl: number;
}

interface FloorMark {
  x: number;
  y: number;
  radius: number;
  color: string;
  ttl: number;
  maxTtl: number;
}

interface StarBurst {
  x: number;
  y: number;
  size: number;
  color: string;
  ttl: number;
  maxTtl: number;
  angle: number;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
}

export interface InputState {
  keys: Set<string>;
  mouseX: number;
  mouseY: number;
  mouseDown: boolean;
  rightDown: boolean;
  mouseActive: boolean;
  touchMoveX?: number;
  touchMoveY?: number;
  touchAimAngle?: number | null;
  touchAttack?: boolean;
  touchAbility?: boolean;
  p2TouchMoveX?: number;
  p2TouchMoveY?: number;
  p2TouchAimAngle?: number | null;
  p2TouchAttack?: boolean;
  p2TouchAbility?: boolean;
}

export interface RoundEndResult {
  winnerSlot: number;
  winnerFighterId: string;
  winnerName: string;
  durationSec: number;
  stats: {
    slot: number;
    fighterId: string;
    name: string;
    kos: number;
    damageDealt: number;
    alive: boolean;
  }[];
}

export interface ArenaTelemetry {
  clashes: number;
  latestEvent: string;
  overdriveActive: boolean;
  domainName: string | null;
  domainHolderName: string | null;
  domainColor: string | null;
  domainDescription: string | null;
}

export class ArenaEngine {
  settings: MatchSettings;
  balls: ActiveBall[] = [];
  projectiles: Projectile[] = [];
  zones: ArenaZone[] = [];
  powerUps: SpawnedPowerUp[] = [];
  particles: Particle[] = [];
  texts: FloatingText[] = [];
  rings: RingEffect[] = [];
  beams: BeamEffect[] = [];
  slashArcs: SlashArcEffect[] = [];
  afterImages: AfterImage[] = [];
  floorMarks: FloorMark[] = [];
  starBursts: StarBurst[] = [];
  ambientMotes: AmbientMote[] = [];

  surgePadCooldowns = new Map<number, number>();
  bumperFlash = new Map<number, number>();
  pendingManualAttack = new Set<number>();
  pendingManualAbility = new Set<number>();

  elapsed = 0;
  powerUpSpawnTimer = 3.5;
  nextEntityId = 1;
  roundOver = false;
  roundOverDelay = 0;
  hitstopTimer = 0;
  shakeIntensity = 0;
  screenFlashAlpha = 0;
  screenFlashColor = '#10B981';
  clashCount = 0;
  latestEvent = 'Tournament Round Begun — Claim Dominance to Unleash Your Domain';
  overdriveActive = false;

  dominantSlot: number | null = null;
  domainBannerTimer = 0;
  domainActivationTimer = 0;
  domainOriginX = ARENA_WIDTH / 2;
  domainOriginY = ARENA_HEIGHT / 2;

  contactCooldowns = new Map<string, number>();
  weaponClashCooldowns = new Map<string, number>();

  constructor(fighterIds: string[], settings: MatchSettings) {
    this.settings = settings;
    this.initBalls(fighterIds);
    this.initAmbientMotes();
    sound.playRoundStart();
  }

  private initAmbientMotes() {
    this.ambientMotes = Array.from({ length: 40 }, () => ({
      x: 24 + Math.random() * (ARENA_WIDTH - 48),
      y: 24 + Math.random() * (ARENA_HEIGHT - 48),
      vx: (Math.random() - 0.5) * 34,
      vy: -16 - Math.random() * 28,
      size: 1.8 + Math.random() * 2.8,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  private initBalls(fighterIds: string[]) {
    const spawns =
      fighterIds.length <= 2
        ? [
            { x: 180, y: ARENA_HEIGHT / 2, aim: 0 },
            { x: ARENA_WIDTH - 180, y: ARENA_HEIGHT / 2, aim: Math.PI },
          ]
        : [
            { x: 170, y: 155, aim: Math.PI * 0.25 },
            { x: ARENA_WIDTH - 170, y: 155, aim: Math.PI * 0.75 },
            { x: 170, y: ARENA_HEIGHT - 155, aim: -Math.PI * 0.25 },
            { x: ARENA_WIDTH - 170, y: ARENA_HEIGHT - 155, aim: -Math.PI * 0.75 },
          ];

    this.balls = fighterIds.map((fid, idx) => {
      const def = FIGHTER_BY_ID[fid] || FIGHTER_BY_ID['blade'];
      const sp = spawns[idx % spawns.length];
      let isHuman = false;
      let controlScheme: 'P1' | 'P2' | 'AI' = 'AI';
      let controlLabel = 'AI';

      if (this.settings.mode === '1P_DUEL' && idx === 0) {
        isHuman = true;
        controlScheme = 'P1';
        controlLabel = 'P1';
      } else if (this.settings.mode === '2P_LOCAL') {
        if (idx === 0) {
          isHuman = true;
          controlScheme = 'P1';
          controlLabel = 'P1';
        } else if (idx === 1) {
          isHuman = true;
          controlScheme = 'P2';
          controlLabel = 'P2';
        }
      } else if (this.settings.mode === '4P_BRAWL' && idx === 0) {
        isHuman = true;
        controlScheme = 'P1';
        controlLabel = 'P1';
      }

      return {
        slot: idx,
        def,
        isHuman,
        controlScheme,
        controlLabel,
        x: sp.x,
        y: sp.y,
        vx: 0,
        vy: 0,
        radius: def.radius,
        hp: def.maxHp,
        maxHp: def.maxHp,
        shield: 0,
        alive: true,
        aimAngle: sp.aim,
        weaponAngle: sp.aim,
        attackTimer: 0.25,
        attackAnim: 0,
        abilityCooldown: 1.5,
        hitFlash: 0,
        kos: 0,
        damageDealt: 0,
        buffs: {},
        poisonTimer: 0,
        poisonTick: 0,
        burnTimer: 0,
        burnTick: 0,
        chillTimer: 0,
        stunTimer: 0,
        freezeTimer: 0,
        phaseTimer: 0,
        phaseCritReady: false,
        fortressTimer: 0,
        whirlwindTimer: 0,
        overdriveTimer: 0,
        bloodlustTimer: 0,
        timeWarpActiveTimer: 0,
        surgeBoostTimer: 0,
        spinStacks: 0,
        arcHits: 0,
        outOfCombatTimer: 0,
        lavaTick: 0,
        trailTimer: 0,
        aiThinkTimer: 0,
        aiStrafeDir: idx % 2 === 0 ? 1 : -1,
      };
    });

    this.powerUpSpawnTimer = this.settings.powerUpRate === 'MAYHEM' ? 1.5 : 3.2;
  }

  triggerManualAttack(slot: number) {
    this.pendingManualAttack.add(slot);
  }

  triggerManualAbility(slot: number) {
    this.pendingManualAbility.add(slot);
  }

  triggerArenaDrop() {
    if (this.settings.enabledPowerUps.length === 0) return;
    this.spawnRandomPowerUp();
    this.latestEvent = 'Royal Relic Dropped Into the Arena';
    sound.playPowerUp();
  }

  toggleOverdrive() {
    this.overdriveActive = !this.overdriveActive;
    this.latestEvent = this.overdriveActive
      ? 'Arena Overdrive Active (+35% Tempo & Damage)'
      : 'Arena Overdrive Disabled';
    this.screenFlashColor = '#10B981';
    this.screenFlashAlpha = 0.22;
    sound.playAbility('shield');
  }

  setAssistOptions(autoAim: boolean, autoAttack: boolean) {
    this.settings = {
      ...this.settings,
      autoAim,
      autoAttack,
    };
  }

  getTelemetry(): ArenaTelemetry {
    const domBall =
      this.dominantSlot !== null ? this.balls[this.dominantSlot] : null;
    return {
      clashes: this.clashCount,
      latestEvent: this.latestEvent,
      overdriveActive: this.overdriveActive,
      domainName: domBall ? domBall.def.domainName : null,
      domainHolderName: domBall ? domBall.def.name : null,
      domainColor: domBall ? domBall.def.color : null,
      domainDescription: domBall ? domBall.def.domainDescription : null,
    };
  }

  getHudSnapshots(): HudBallSnapshot[] {
    return this.balls.map((b) => ({
      slot: b.slot,
      fighterId: b.def.id,
      name: b.def.name,
      color: b.def.color,
      isHuman: b.isHuman,
      controlLabel: b.controlLabel,
      hp: Math.max(0, Math.ceil(b.hp)),
      maxHp: b.maxHp,
      shield: Math.ceil(b.shield),
      abilityCooldown: Math.max(0, b.abilityCooldown),
      abilityMaxCooldown: b.def.abilityCooldown,
      alive: b.alive,
      kos: b.kos,
      damageDealt: Math.round(b.damageDealt),
      activeBuffs: (Object.entries(b.buffs) as [PowerUpType, number][])
        .filter(([, rem]) => rem > 0)
        .map(([type, remaining]) => ({ type, remaining })),
    }));
  }

  update(dt: number, input: InputState): RoundEndResult | null {
    const clampedDt = Math.min(dt, 0.05);
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= clampedDt;
      this.updateVisualEffects(clampedDt);
      return null;
    }

    this.elapsed += clampedDt;
    this.shakeIntensity = Math.max(0, this.shakeIntensity - clampedDt * 30);
    this.screenFlashAlpha = Math.max(0, this.screenFlashAlpha - clampedDt * 1.6);
    this.domainBannerTimer = Math.max(0, this.domainBannerTimer - clampedDt);
    this.domainActivationTimer = Math.max(0, this.domainActivationTimer - clampedDt);

    for (const [k, v] of this.contactCooldowns.entries()) {
      if (v - clampedDt <= 0) this.contactCooldowns.delete(k);
      else this.contactCooldowns.set(k, v - clampedDt);
    }
    for (const [k, v] of this.weaponClashCooldowns.entries()) {
      if (v - clampedDt <= 0) this.weaponClashCooldowns.delete(k);
      else this.weaponClashCooldowns.set(k, v - clampedDt);
    }
    for (const [idx, rem] of this.surgePadCooldowns.entries()) {
      if (rem - clampedDt <= 0) this.surgePadCooldowns.delete(idx);
      else this.surgePadCooldowns.set(idx, rem - clampedDt);
    }
    for (const [idx, rem] of this.bumperFlash.entries()) {
      if (rem - clampedDt <= 0) this.bumperFlash.delete(idx);
      else this.bumperFlash.set(idx, rem - clampedDt);
    }

    if (
      this.settings.powerUpRate !== 'OFF' &&
      this.settings.enabledPowerUps.length > 0 &&
      !this.roundOver
    ) {
      this.powerUpSpawnTimer -= clampedDt;
      const maxOnFloor = this.settings.powerUpRate === 'MAYHEM' ? 4 : 2;
      if (this.powerUpSpawnTimer <= 0 && this.powerUps.length < maxOnFloor) {
        this.spawnRandomPowerUp();
        this.powerUpSpawnTimer = this.settings.powerUpRate === 'MAYHEM' ? 4.2 : 7.5;
      }
    }

    // Evaluate Dominant Ball & Arena Domain
    this.evaluateDominance();

    const timeWarpOwner = this.balls.find((b) => b.alive && b.timeWarpActiveTimer > 0);

    for (const ball of this.balls) {
      if (!ball.alive) continue;
      const isSlowedByTimeWarp = timeWarpOwner && timeWarpOwner.slot !== ball.slot;
      const bDt = isSlowedByTimeWarp ? clampedDt * 0.45 : clampedDt;
      this.updateBall(ball, bDt, input);
    }

    this.resolveBallCollisions();
    this.resolveWeaponClashes();
    this.updateZones(clampedDt);
    this.updateProjectiles(clampedDt, timeWarpOwner ? timeWarpOwner.slot : -1);
    this.updatePowerUps(clampedDt);
    this.updateVisualEffects(clampedDt);

    const aliveBalls = this.balls.filter((b) => b.alive);
    if (aliveBalls.length <= 1 && !this.roundOver) {
      this.roundOver = true;
      this.roundOverDelay = 1.25;
      this.screenFlashColor = aliveBalls[0]?.def.color || '#10B981';
      this.screenFlashAlpha = 0.28;
      sound.playKO();
    }

    if (this.roundOver) {
      this.roundOverDelay -= clampedDt;
      if (this.roundOverDelay <= 0) {
        const winner = aliveBalls[0] || this.balls[0];
        return {
          winnerSlot: winner.slot,
          winnerFighterId: winner.def.id,
          winnerName: winner.def.name,
          durationSec: Math.round(this.elapsed),
          stats: this.balls.map((b) => ({
            slot: b.slot,
            fighterId: b.def.id,
            name: b.def.name,
            kos: b.kos,
            damageDealt: Math.round(b.damageDealt),
            alive: b.alive,
          })),
        };
      }
    }

    return null;
  }

  private evaluateDominance() {
    const alive = this.balls.filter((b) => b.alive);
    if (alive.length === 0) return;

    const scored = alive
      .map((b) => ({
        slot: b.slot,
        ball: b,
        score: b.kos * 65 + b.damageDealt + (b.hp / b.maxHp) * 28,
      }))
      .sort((a, b) => b.score - a.score);

    const leader = scored[0];
    const runnerUp = scored[1];
    const leadMargin = runnerUp ? leader.score - runnerUp.score : 99;

    // Leader claims domain once combat is underway (12+ damage or a KO) and leads clearly
    if (
      (leader.ball.damageDealt >= 12 || leader.ball.kos > 0) &&
      leadMargin >= 12 &&
      this.dominantSlot !== leader.slot
    ) {
      this.dominantSlot = leader.slot;
      this.domainBannerTimer = 3.0;
      this.domainActivationTimer = 1.4;
      this.domainOriginX = leader.ball.x;
      this.domainOriginY = leader.ball.y;
      this.screenFlashColor = leader.ball.def.color;
      this.screenFlashAlpha = 0.24;
      this.hitstopTimer = 0.05;
      this.shakeIntensity = Math.max(this.shakeIntensity, 9);
      sound.playDomainExpansion();

      this.rings.push(
        {
          x: leader.ball.x,
          y: leader.ball.y,
          radius: leader.ball.radius,
          maxRadius: 480,
          color: leader.ball.def.color,
          ttl: 0.75,
          maxTtl: 0.75,
          lineWidth: 5,
        },
        {
          x: leader.ball.x,
          y: leader.ball.y,
          radius: leader.ball.radius * 0.6,
          maxRadius: 340,
          color: leader.ball.def.accentColor,
          ttl: 0.55,
          maxTtl: 0.55,
          lineWidth: 3,
        },
        {
          x: ARENA_WIDTH / 2,
          y: ARENA_HEIGHT / 2,
          radius: 25,
          maxRadius: 380,
          color: '#FDE68A',
          ttl: 0.65,
          maxTtl: 0.65,
          lineWidth: 2.5,
        }
      );

      this.spawnParticles(leader.ball.x, leader.ball.y, leader.ball.def.color, 26);
      this.spawnParticles(leader.ball.x, leader.ball.y, '#FDE68A', 12);
      this.spawnFloatingText(
        leader.ball.x,
        leader.ball.y - leader.ball.radius - 22,
        'DOMAIN EXPANSION!',
        '#FDE68A',
        1.25
      );
      this.latestEvent = `Domain Expansion: ${leader.ball.def.domainName} (${leader.ball.def.name})`;
    }
  }

  private getEffectiveRadius(b: ActiveBall): number {
    return b.buffs.TITAN && b.buffs.TITAN > 0 ? b.def.radius * 1.35 : b.def.radius;
  }

  private updateBall(b: ActiveBall, dt: number, input: InputState) {
    const holdsDomain = this.dominantSlot === b.slot;
    b.radius = this.getEffectiveRadius(b);
    b.hitFlash = Math.max(0, b.hitFlash - dt * 5);
    b.outOfCombatTimer += dt;

    for (const key of Object.keys(b.buffs) as PowerUpType[]) {
      const rem = b.buffs[key];
      if (rem && rem > 0) {
        b.buffs[key] = rem - dt;
        if (b.buffs[key]! <= 0) delete b.buffs[key];
      }
    }

    b.stunTimer = Math.max(0, b.stunTimer - dt);
    b.freezeTimer = Math.max(0, b.freezeTimer - dt);
    b.chillTimer = Math.max(0, b.chillTimer - dt);
    b.phaseTimer = Math.max(0, b.phaseTimer - dt);
    b.fortressTimer = Math.max(0, b.fortressTimer - dt);
    b.whirlwindTimer = Math.max(0, b.whirlwindTimer - dt);
    b.overdriveTimer = Math.max(0, b.overdriveTimer - dt);
    b.bloodlustTimer = Math.max(0, b.bloodlustTimer - dt);
    b.timeWarpActiveTimer = Math.max(0, b.timeWarpActiveTimer - dt);
    b.surgeBoostTimer = Math.max(0, b.surgeBoostTimer - dt);

    // Passive & Domain regeneration
    if (b.def.id === 'aegis' && b.outOfCombatTimer > 2.5 && b.hp < b.maxHp) {
      b.hp = Math.min(b.maxHp, b.hp + (holdsDomain ? 2.6 : 1.8) * dt);
    } else if (holdsDomain && (b.def.id === 'bio' || b.def.id === 'reaper') && b.hp < b.maxHp) {
      b.hp = Math.min(b.maxHp, b.hp + 1.1 * dt);
    }

    if (b.poisonTimer > 0) {
      b.poisonTimer -= dt;
      b.poisonTick -= dt;
      if (b.poisonTick <= 0) {
        b.poisonTick = 0.5;
        this.applyDamage(b, 2.2, -1, false, '#4ADE80');
      }
    }
    if (b.burnTimer > 0) {
      b.burnTimer -= dt;
      b.burnTick -= dt;
      if (b.burnTick <= 0) {
        b.burnTick = 0.5;
        this.applyDamage(b, 2.5, -1, false, '#FB923C');
      }
    }

    let cdRate = 1;
    if (b.def.id === 'chrono') cdRate *= 1.2;
    if (b.buffs.COOLDOWN_RESET && b.buffs.COOLDOWN_RESET > 0) cdRate *= 1.4;
    if (this.overdriveActive) cdRate *= 1.35;
    if (holdsDomain && (b.def.id === 'volt' || b.def.id === 'chrono')) cdRate *= 1.15;
    b.abilityCooldown = Math.max(0, b.abilityCooldown - dt * cdRate);
    b.attackTimer = Math.max(0, b.attackTimer - dt);
    b.attackAnim = Math.max(0, b.attackAnim - dt * 3.5);

    let spinMult = 1 + b.spinStacks * 0.07;
    if (b.whirlwindTimer > 0) spinMult *= 2.8;
    if (b.buffs.TURBO && b.buffs.TURBO > 0) spinMult *= 1.4;
    if (b.bloodlustTimer > 0) spinMult *= 1.65;
    if (this.overdriveActive) spinMult *= 1.25;
    if (holdsDomain && b.def.id === 'blade') spinMult *= 1.15;
    b.weaponAngle += dt * 4.2 * spinMult;

    let moveX = 0;
    let moveY = 0;
    let wantAttack = this.pendingManualAttack.has(b.slot);
    let wantAbility = this.pendingManualAbility.has(b.slot);
    this.pendingManualAttack.delete(b.slot);
    this.pendingManualAbility.delete(b.slot);

    const immobilized = b.freezeTimer > 0 || b.stunTimer > 0;

    if (!immobilized) {
      if (b.isHuman) {
        const res = this.readHumanInput(b, input);
        moveX = res.moveX;
        moveY = res.moveY;
        wantAttack = wantAttack || res.wantAttack;
        wantAbility = wantAbility || res.wantAbility;
      } else {
        const res = this.computeAiInput(b, dt);
        moveX = res.moveX;
        moveY = res.moveY;
        wantAttack = wantAttack || res.wantAttack;
        wantAbility = wantAbility || res.wantAbility;
      }
    }

    const len = Math.hypot(moveX, moveY);
    if (len > 1) {
      moveX /= len;
      moveY /= len;
    }

    let speedMult = 1;
    if (b.chillTimer > 0) speedMult *= 0.68;
    if (b.buffs.TURBO && b.buffs.TURBO > 0) speedMult *= 1.45;
    if (b.whirlwindTimer > 0) speedMult *= 1.35;
    if (b.bloodlustTimer > 0) speedMult *= 1.4;
    if (b.phaseTimer > 0) speedMult *= 1.3;
    if (b.surgeBoostTimer > 0) speedMult *= 1.45;
    if (this.overdriveActive) speedMult *= 1.2;
    if (holdsDomain && (b.def.id === 'viper' || b.def.id === 'phantom')) speedMult *= 1.1;

    const targetVx = moveX * b.def.speed * speedMult;
    const targetVy = moveY * b.def.speed * speedMult;

    const accel = immobilized ? 2.5 : 8.5;
    b.vx += (targetVx - b.vx) * Math.min(1, dt * accel);
    b.vy += (targetVy - b.vy) * Math.min(1, dt * accel);

    b.x += b.vx * dt;
    b.y += b.vy * dt;

    const currentSpd = Math.hypot(b.vx, b.vy);
    b.trailTimer -= dt;
    if (
      b.trailTimer <= 0 &&
      (currentSpd > 330 ||
        b.whirlwindTimer > 0 ||
        b.phaseTimer > 0 ||
        b.bloodlustTimer > 0 ||
        b.overdriveTimer > 0 ||
        b.surgeBoostTimer > 0)
    ) {
      b.trailTimer = 0.045;
      this.afterImages.push({
        x: b.x,
        y: b.y,
        radius: b.radius * 0.9,
        color: b.def.color,
        ttl: 0.2,
        maxTtl: 0.2,
      });
    }

    if (b.x - b.radius < 14) {
      b.x = 14 + b.radius;
      if (Math.abs(b.vx) > 180) this.spawnParticles(14, b.y, '#34D399', 5);
      b.vx = Math.abs(b.vx) * 0.78;
    } else if (b.x + b.radius > ARENA_WIDTH - 14) {
      b.x = ARENA_WIDTH - 14 - b.radius;
      if (Math.abs(b.vx) > 180) this.spawnParticles(ARENA_WIDTH - 14, b.y, '#34D399', 5);
      b.vx = -Math.abs(b.vx) * 0.78;
    }
    if (b.y - b.radius < 14) {
      b.y = 14 + b.radius;
      if (Math.abs(b.vy) > 180) this.spawnParticles(b.x, 14, '#34D399', 5);
      b.vy = Math.abs(b.vy) * 0.78;
    } else if (b.y + b.radius > ARENA_HEIGHT - 14) {
      b.y = ARENA_HEIGHT - 14 - b.radius;
      if (Math.abs(b.vy) > 180) this.spawnParticles(b.x, ARENA_HEIGHT - 14, '#34D399', 5);
      b.vy = -Math.abs(b.vy) * 0.78;
    }

    this.resolveObstacles(b, dt);
    this.processContinuousWeapons(b);

    if (wantAttack && b.attackTimer <= 0 && !immobilized) {
      this.performWeaponAttack(b);
    }
    if (wantAbility && b.abilityCooldown <= 0 && !immobilized) {
      this.performAbility(b);
    }
  }

  private readHumanInput(b: ActiveBall, input: InputState) {
    let moveX = 0;
    let moveY = 0;
    let wantAttack = false;
    let wantAbility = false;
    const k = input.keys;
    const nearest = this.findNearestEnemy(b);

    if (b.controlScheme === 'P1') {
      if (k.has('KeyW') || (this.settings.mode !== '2P_LOCAL' && k.has('ArrowUp'))) moveY -= 1;
      if (k.has('KeyS') || (this.settings.mode !== '2P_LOCAL' && k.has('ArrowDown'))) moveY += 1;
      if (k.has('KeyA') || (this.settings.mode !== '2P_LOCAL' && k.has('ArrowLeft'))) moveX -= 1;
      if (k.has('KeyD') || (this.settings.mode !== '2P_LOCAL' && k.has('ArrowRight'))) moveX += 1;

      if (input.touchMoveX) moveX += input.touchMoveX;
      if (input.touchMoveY) moveY += input.touchMoveY;

      if (this.settings.autoAim && nearest) {
        b.aimAngle = Math.atan2(nearest.y - b.y, nearest.x - b.x);
      } else if (
        input.touchAimAngle !== null &&
        input.touchAimAngle !== undefined
      ) {
        b.aimAngle = input.touchAimAngle;
      } else if (this.settings.mode !== '2P_LOCAL' && input.mouseActive) {
        b.aimAngle = Math.atan2(input.mouseY - b.y, input.mouseX - b.x);
      } else if (nearest) {
        b.aimAngle = Math.atan2(nearest.y - b.y, nearest.x - b.x);
      }

      wantAttack =
        k.has('Space') ||
        k.has('KeyF') ||
        Boolean(input.touchAttack) ||
        (this.settings.mode !== '2P_LOCAL' && input.mouseDown);
      wantAbility =
        k.has('KeyE') ||
        k.has('KeyG') ||
        k.has('ShiftLeft') ||
        Boolean(input.touchAbility) ||
        (this.settings.mode !== '2P_LOCAL' && input.rightDown);
    } else if (b.controlScheme === 'P2') {
      if (k.has('ArrowUp')) moveY -= 1;
      if (k.has('ArrowDown')) moveY += 1;
      if (k.has('ArrowLeft')) moveX -= 1;
      if (k.has('ArrowRight')) moveX += 1;

      if (input.p2TouchMoveX) moveX += input.p2TouchMoveX;
      if (input.p2TouchMoveY) moveY += input.p2TouchMoveY;

      if (this.settings.autoAim && nearest) {
        b.aimAngle = Math.atan2(nearest.y - b.y, nearest.x - b.x);
      } else if (
        input.p2TouchAimAngle !== null &&
        input.p2TouchAimAngle !== undefined
      ) {
        b.aimAngle = input.p2TouchAimAngle;
      } else if (nearest) {
        b.aimAngle = Math.atan2(nearest.y - b.y, nearest.x - b.x);
      } else if (moveX !== 0 || moveY !== 0) {
        b.aimAngle = Math.atan2(moveY, moveX);
      }

      wantAttack =
        k.has('KeyK') ||
        k.has('Slash') ||
        Boolean(input.p2TouchAttack);
      wantAbility =
        k.has('KeyL') ||
        k.has('Period') ||
        k.has('ShiftRight') ||
        Boolean(input.p2TouchAbility);
    }

    if (this.settings.autoAttack && nearest && b.attackTimer <= 0) {
      const dist = Math.hypot(nearest.x - b.x, nearest.y - b.y);
      const triggerRange =
        b.def.fighterClass === 'Ranged'
          ? b.def.weaponRange + 65
          : b.def.weaponRange + 42;
      if (dist <= triggerRange) {
        wantAttack = true;
      }
    }

    return { moveX, moveY, wantAttack, wantAbility };
  }

  private computeAiInput(b: ActiveBall, dt: number) {
    const nearest = this.findNearestEnemy(b);
    if (!nearest) return { moveX: 0, moveY: 0, wantAttack: false, wantAbility: false };

    b.aiThinkTimer -= dt;
    if (b.aiThinkTimer <= 0) {
      b.aiThinkTimer = 0.55 + Math.random() * 0.65;
      if (Math.random() < 0.45) b.aiStrafeDir *= -1;
    }

    const diff = this.settings.aiDifficulty;
    const dx = nearest.x - b.x;
    const dy = nearest.y - b.y;
    const dist = Math.hypot(dx, dy) || 1;
    const angleToEnemy = Math.atan2(dy, dx);

    const aimSpeed = diff === 'NIGHTMARE' ? 14 : diff === 'PRO' ? 9 : 5;
    let angleDiff = angleToEnemy - b.aimAngle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    b.aimAngle += angleDiff * Math.min(1, dt * aimSpeed);

    let moveX = 0;
    let moveY = 0;

    const seekRange = b.hp < b.maxHp * 0.55 ? 420 : 210;
    const nearPu = this.powerUps.find((p) => Math.hypot(p.x - b.x, p.y - b.y) < seekRange);
    if (nearPu && diff !== 'CASUAL') {
      moveX = nearPu.x - b.x;
      moveY = nearPu.y - b.y;
    } else {
      const preferredDist =
        b.def.fighterClass === 'Ranged'
          ? 210
          : b.def.fighterClass === 'Tactician'
          ? 120
          : 44;

      if (dist > preferredDist + 30) {
        moveX = dx / dist;
        moveY = dy / dist;
      } else if (dist < preferredDist - 35) {
        moveX = -dx / dist;
        moveY = -dy / dist;
      }
      moveX += (-dy / dist) * 0.65 * b.aiStrafeDir;
      moveY += (dx / dist) * 0.65 * b.aiStrafeDir;
    }

    const map = ARENA_MAP_BY_ID[this.settings.arenaId];
    for (const obs of map.obstacles) {
      if (obs.type === 'LAVA_STRIP' && obs.w && obs.h) {
        const cx = obs.x + obs.w / 2;
        const cy = obs.y + obs.h / 2;
        const lDist = Math.hypot(b.x - cx, b.y - cy);
        if (lDist < 95) {
          moveX += ((b.x - cx) / (lDist || 1)) * 1.8;
          moveY += ((b.y - cy) / (lDist || 1)) * 1.8;
        }
      }
    }

    const attackChance = diff === 'CASUAL' ? 0.55 : diff === 'PRO' ? 0.85 : 1.0;
    const inAttackDist =
      b.def.fighterClass === 'Ranged'
        ? dist < b.def.weaponRange + 60
        : dist < b.def.weaponRange + 42;
    const wantAttack = inAttackDist && Math.random() < attackChance;

    const abilityRange = b.def.fighterClass === 'Ranged' ? 350 : 185;
    const wantAbility =
      b.abilityCooldown <= 0 &&
      dist < abilityRange &&
      Math.random() < (diff === 'CASUAL' ? 0.04 : diff === 'PRO' ? 0.14 : 0.35);

    return { moveX, moveY, wantAttack, wantAbility };
  }

  private resolveObstacles(b: ActiveBall, dt: number) {
    const map = ARENA_MAP_BY_ID[this.settings.arenaId];
    map.obstacles.forEach((obs, obsIdx) => {
      if ((obs.type === 'PILLAR' || obs.type === 'BUMPER') && obs.r) {
        const dx = b.x - obs.x;
        const dy = b.y - obs.y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const minDist = b.radius + obs.r;
        if (dist < minDist) {
          const nx = dx / dist;
          const ny = dy / dist;
          b.x = obs.x + nx * minDist;
          b.y = obs.y + ny * minDist;
          const dot = b.vx * nx + b.vy * ny;
          if (dot < 0) {
            const bounce = obs.type === 'BUMPER' ? 1.55 : 1.1;
            b.vx -= (1 + bounce) * dot * nx;
            b.vy -= (1 + bounce) * dot * ny;
          }
          if (obs.type === 'BUMPER') {
            b.vx += nx * 260;
            b.vy += ny * 260;
            this.bumperFlash.set(obsIdx, 0.28);
            this.rings.push({
              x: obs.x,
              y: obs.y,
              radius: obs.r,
              maxRadius: obs.r + 48,
              color: '#34D399',
              ttl: 0.25,
              maxTtl: 0.25,
            });
            sound.playBumper();
            this.spawnParticles(obs.x + nx * obs.r, obs.y + ny * obs.r, '#34D399', 8);
          }
        }
      } else if (obs.type === 'SURGE_PAD' && obs.r) {
        const cd = this.surgePadCooldowns.get(obsIdx) || 0;
        if (cd <= 0 && Math.hypot(b.x - obs.x, b.y - obs.y) <= b.radius + obs.r * 0.85) {
          this.surgePadCooldowns.set(obsIdx, 3.8);
          b.surgeBoostTimer = 2.4;
          b.abilityCooldown = Math.max(0, b.abilityCooldown - 1.2);
          b.vx += Math.cos(b.aimAngle) * 180;
          b.vy += Math.sin(b.aimAngle) * 180;
          sound.playSurgePad();
          this.rings.push({
            x: obs.x,
            y: obs.y,
            radius: obs.r * 0.5,
            maxRadius: 95,
            color: '#10B981',
            ttl: 0.4,
            maxTtl: 0.4,
          });
          this.spawnFloatingText(b.x, b.y - b.radius - 14, 'SURGE!', '#34D399', 1.1);
          this.latestEvent = `${b.def.name} triggered an Arena Surge Pad`;
        }
      } else if (obs.type === 'LAVA_STRIP' && obs.w && obs.h) {
        if (
          b.x + b.radius * 0.5 > obs.x &&
          b.x - b.radius * 0.5 < obs.x + obs.w &&
          b.y + b.radius * 0.5 > obs.y &&
          b.y - b.radius * 0.5 < obs.y + obs.h
        ) {
          b.lavaTick -= dt;
          if (b.lavaTick <= 0 && b.phaseTimer <= 0 && b.fortressTimer <= 0) {
            b.lavaTick = 0.4;
            this.applyDamage(b, 5, -1, false, '#F97316');
          }
        }
      }
    });
  }

  private resolveBallCollisions() {
    for (let i = 0; i < this.balls.length; i++) {
      const a = this.balls[i];
      if (!a.alive || a.phaseTimer > 0) continue;
      for (let j = i + 1; j < this.balls.length; j++) {
        const b = this.balls[j];
        if (!b.alive || b.phaseTimer > 0) continue;

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const minDist = a.radius + b.radius;

        if (dist < minDist) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minDist - dist;
          const totalMass = a.radius + b.radius;
          a.x -= nx * overlap * (b.radius / totalMass);
          a.y -= ny * overlap * (b.radius / totalMass);
          b.x += nx * overlap * (a.radius / totalMass);
          b.y += ny * overlap * (a.radius / totalMass);

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const velAlongNormal = rvx * nx + rvy * ny;
          if (velAlongNormal < 0) {
            const impactSpeed = Math.abs(velAlongNormal);
            const restitution = 0.94;
            const impulse = (-(1 + restitution) * velAlongNormal) / (1 / a.radius + 1 / b.radius);
            const ix = impulse * nx;
            const iy = impulse * ny;
            a.vx -= ix / a.radius;
            a.vy -= iy / a.radius;
            b.vx += ix / b.radius;
            b.vy += iy / b.radius;

            const cx = (a.x + b.x) / 2;
            const cy = (a.y + b.y) / 2;
            if (impactSpeed > 140) {
              this.spawnParticles(cx, cy, '#ECFDF5', 8);
              this.rings.push({
                x: cx,
                y: cy,
                radius: 4,
                maxRadius: Math.min(62, impactSpeed * 0.16),
                color: '#34D399',
                ttl: 0.22,
                maxTtl: 0.22,
              });
              if (impactSpeed > 320) {
                this.shakeIntensity = Math.max(this.shakeIntensity, 5);
                this.starBursts.push({
                  x: cx,
                  y: cy,
                  size: 16,
                  color: '#FDE68A',
                  ttl: 0.18,
                  maxTtl: 0.18,
                  angle: Math.random() * Math.PI,
                });
              }
            }
            sound.playHit(Math.min(1.4, impactSpeed / 260));
          }
        }
      }
    }
  }

  private resolveWeaponClashes() {
    for (let i = 0; i < this.balls.length; i++) {
      const a = this.balls[i];
      if (!a.alive || a.phaseTimer > 0) continue;
      if (a.def.fighterClass === 'Ranged' && a.attackAnim <= 0.1) continue;

      for (let j = i + 1; j < this.balls.length; j++) {
        const b = this.balls[j];
        if (!b.alive || b.phaseTimer > 0) continue;
        if (b.def.fighterClass === 'Ranged' && b.attackAnim <= 0.1) continue;

        const key = `${a.slot}_${b.slot}`;
        if (this.weaponClashCooldowns.has(key)) continue;

        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        const clashDist =
          Math.min(a.def.weaponRange, 74) + Math.min(b.def.weaponRange, 74) - 24;

        const aSwinging =
          a.attackAnim > 0.2 ||
          a.def.weaponArchetype === 'ORBIT_SWORD' ||
          a.def.weaponArchetype === 'BUZZSAW_RIM' ||
          a.def.weaponArchetype === 'DARK_ORBS' ||
          a.def.weaponArchetype === 'GAUSS_HAMMERS' ||
          a.def.weaponArchetype === 'TWIN_AXES' ||
          a.def.weaponArchetype === 'CLOCK_HALBERD';
        const bSwinging =
          b.attackAnim > 0.2 ||
          b.def.weaponArchetype === 'ORBIT_SWORD' ||
          b.def.weaponArchetype === 'BUZZSAW_RIM' ||
          b.def.weaponArchetype === 'DARK_ORBS' ||
          b.def.weaponArchetype === 'GAUSS_HAMMERS' ||
          b.def.weaponArchetype === 'TWIN_AXES' ||
          b.def.weaponArchetype === 'CLOCK_HALBERD';

        if (aSwinging && bSwinging && dist <= clashDist && dist > a.radius + b.radius - 4) {
          this.weaponClashCooldowns.set(key, 0.55);
          this.clashCount += 1;
          const cx = (a.x + b.x) / 2;
          const cy = (a.y + b.y) / 2;

          sound.playClash();
          this.hitstopTimer = 0.032;
          this.shakeIntensity = Math.max(this.shakeIntensity, 5.5);
          this.starBursts.push({
            x: cx,
            y: cy,
            size: 26,
            color: '#FDE047',
            ttl: 0.22,
            maxTtl: 0.22,
            angle: Math.random() * Math.PI,
          });
          this.rings.push(
            { x: cx, y: cy, radius: 6, maxRadius: 56, color: '#FDE047', ttl: 0.28, maxTtl: 0.28, lineWidth: 3 },
            { x: cx, y: cy, radius: 4, maxRadius: 38, color: '#FFFFFF', ttl: 0.2, maxTtl: 0.2, lineWidth: 2 }
          );
          this.spawnParticles(cx, cy, '#FDE047', 12);
          this.spawnFloatingText(cx, cy - 16, 'CLANG!', '#FDE047', 1.1);
          this.applyKnockback(cx, cy, a, 165);
          this.applyKnockback(cx, cy, b, 165);
          this.latestEvent = `${a.def.name} & ${b.def.name} Weapon Clash!`;
        }
      }
    }
  }

  private processContinuousWeapons(b: ActiveBall) {
    const arch = b.def.weaponArchetype;
    if (
      arch !== 'ORBIT_SWORD' &&
      arch !== 'BUZZSAW_RIM' &&
      arch !== 'DARK_ORBS' &&
      arch !== 'GAUSS_HAMMERS' &&
      arch !== 'TWIN_AXES' &&
      arch !== 'CLOCK_HALBERD'
    ) {
      return;
    }

    for (const target of this.balls) {
      if (!target.alive || target.slot === b.slot || target.phaseTimer > 0) continue;
      const key = `${b.slot}_${target.slot}`;
      if (this.contactCooldowns.has(key)) continue;

      let hit = false;
      const dx = target.x - b.x;
      const dy = target.y - b.y;
      const dist = Math.hypot(dx, dy);

      if (arch === 'BUZZSAW_RIM') {
        const mult = b.overdriveTimer > 0 ? 1.45 : 1;
        const reach = (b.radius + 16) * mult + target.radius;
        if (dist <= reach) hit = true;
      } else if (arch === 'DARK_ORBS') {
        const orbitR = b.radius + 22;
        for (let i = 0; i < 3; i++) {
          const a = b.weaponAngle + (i * Math.PI * 2) / 3;
          const ox = b.x + Math.cos(a) * orbitR;
          const oy = b.y + Math.sin(a) * orbitR;
          if (Math.hypot(target.x - ox, target.y - oy) <= target.radius + 9) {
            hit = true;
            break;
          }
        }
      } else if (arch === 'GAUSS_HAMMERS') {
        const orbitR = b.radius + 24;
        for (const dir of [0, Math.PI]) {
          const a = b.weaponAngle + dir;
          const ox = b.x + Math.cos(a) * orbitR;
          const oy = b.y + Math.sin(a) * orbitR;
          if (Math.hypot(target.x - ox, target.y - oy) <= target.radius + 10) {
            hit = true;
            break;
          }
        }
      } else if (arch === 'TWIN_AXES') {
        for (const side of [-1, 1]) {
          const a = b.weaponAngle * side + (side === 1 ? 0 : Math.PI);
          const ox = b.x + Math.cos(a) * (b.radius + 24);
          const oy = b.y + Math.sin(a) * (b.radius + 24);
          if (Math.hypot(target.x - ox, target.y - oy) <= target.radius + 14) {
            hit = true;
            break;
          }
        }
      } else {
        const tipX = b.x + Math.cos(b.weaponAngle) * b.def.weaponRange;
        const tipY = b.y + Math.sin(b.weaponAngle) * b.def.weaponRange;
        if (this.pointToSegmentDist(target.x, target.y, b.x, b.y, tipX, tipY) <= target.radius + 6) {
          hit = true;
        }
      }

      if (hit) {
        const cd =
          arch === 'BUZZSAW_RIM'
            ? 0.16
            : b.whirlwindTimer > 0 || b.bloodlustTimer > 0
            ? 0.22
            : b.def.attackCooldown;
        this.contactCooldowns.set(key, cd);

        const dmg = this.computeDamage(b, b.def.weaponDamage, target);
        this.applyDamage(target, dmg, b.slot, true, b.def.color);
        this.applyKnockback(b.x, b.y, target, arch === 'BUZZSAW_RIM' ? 140 : 280);
        sound.playClash();

        const strikeAngle = Math.atan2(target.y - b.y, target.x - b.x);
        this.slashArcs.push({
          x: b.x,
          y: b.y,
          radius: b.def.weaponRange * 0.85,
          startAngle: strikeAngle - 0.7,
          endAngle: strikeAngle + 0.7,
          color: b.def.accentColor,
          ttl: 0.16,
          maxTtl: 0.16,
          lineWidth: 4,
        });
        this.starBursts.push({
          x: (b.x + target.x) / 2,
          y: (b.y + target.y) / 2,
          size: 14,
          color: b.def.accentColor,
          ttl: 0.14,
          maxTtl: 0.14,
          angle: strikeAngle,
        });

        if (b.def.id === 'blade') {
          b.spinStacks = Math.min(8, b.spinStacks + 1);
        }
        if (arch === 'CLOCK_HALBERD') {
          target.chillTimer = Math.max(target.chillTimer, 1.4);
        }
      }
    }
  }

  private performWeaponAttack(b: ActiveBall) {
    let cdMult = 1;
    if (b.buffs.TURBO && b.buffs.TURBO > 0) cdMult *= 0.68;
    if (b.bloodlustTimer > 0) cdMult *= 0.58;
    if (this.overdriveActive) cdMult *= 0.78;
    b.attackTimer = b.def.attackCooldown * cdMult;
    b.attackAnim = 1;

    const arch = b.def.weaponArchetype;

    if (arch === 'ARC_COIL') {
      sound.playShoot(720, 'zap');
      this.spawnProjectile(b, 'ARC_BOLT', 540, 8, b.def.weaponDamage, '#38BDF8', 0, false, false);
      return;
    }
    if (arch === 'FLAME_JET') {
      sound.playShoot(220, 'flame');
      const spread = (Math.random() - 0.5) * 0.25;
      this.spawnProjectile(
        b,
        'FLAME',
        360,
        10,
        b.def.weaponDamage,
        '#F97316',
        0,
        true,
        false,
        b.aimAngle + spread,
        0.42
      );
      return;
    }
    if (arch === 'RAIL_RIFLE') {
      sound.playShoot(980, 'rail');
      b.vx -= Math.cos(b.aimAngle) * 140;
      b.vy -= Math.sin(b.aimAngle) * 140;
      this.fireRailBeam(b, b.def.weaponDamage);
      return;
    }
    if (arch === 'GRENADE_LAUNCHER') {
      sound.playShoot(240, 'thump');
      this.spawnProjectile(
        b,
        'GRENADE',
        360,
        9,
        b.def.weaponDamage,
        '#FB7185',
        2,
        false,
        false,
        b.aimAngle,
        1.15
      );
      return;
    }
    if (arch === 'CHAKRAM_DISC') {
      sound.playShoot(620, 'whirr');
      this.spawnProjectile(
        b,
        'CHAKRAM',
        450,
        10,
        b.def.weaponDamage,
        '#F59E0B',
        4,
        false,
        false,
        b.aimAngle,
        2.2
      );
      return;
    }
    if (arch === 'HOMING_DARTS') {
      sound.playShoot(780, 'zap');
      this.spawnProjectile(
        b,
        'DART',
        420,
        5,
        b.def.weaponDamage,
        '#EF4444',
        0,
        false,
        true,
        b.aimAngle,
        1.4
      );
      return;
    }
    if (arch === 'PLASMA_CANNON') {
      sound.playShoot(590, 'zap');
      this.spawnProjectile(
        b,
        'PLASMA',
        480,
        7,
        b.def.weaponDamage,
        '#FBBF24',
        1,
        false,
        false,
        b.aimAngle,
        1.3
      );
      return;
    }

    if (
      arch === 'TWIN_DAGGERS' ||
      arch === 'WAR_HAMMER' ||
      arch === 'CRYO_LANCE' ||
      arch === 'SOUL_SCYTHE' ||
      arch === 'TOWER_SHIELD' ||
      arch === 'GHOST_KATANA' ||
      arch === 'THORN_WHIP'
    ) {
      b.vx += Math.cos(b.aimAngle) * (arch === 'GHOST_KATANA' ? 210 : 110);
      b.vy += Math.sin(b.aimAngle) * (arch === 'GHOST_KATANA' ? 210 : 110);
      sound.playSwing(arch === 'WAR_HAMMER' || arch === 'SOUL_SCYTHE');

      this.slashArcs.push({
        x: b.x,
        y: b.y,
        radius: b.def.weaponRange * 0.9,
        startAngle: b.aimAngle - 0.85,
        endAngle: b.aimAngle + 0.85,
        color: b.def.accentColor,
        ttl: 0.18,
        maxTtl: 0.18,
        lineWidth: arch === 'WAR_HAMMER' ? 7 : 4.5,
      });

      for (const target of this.balls) {
        if (!target.alive || target.slot === b.slot || target.phaseTimer > 0) continue;
        const dx = target.x - b.x;
        const dy = target.y - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist > b.def.weaponRange + target.radius + 10) continue;

        const angleToTarget = Math.atan2(dy, dx);
        let diff = Math.abs(angleToTarget - b.aimAngle);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;

        const maxArc =
          arch === 'SOUL_SCYTHE'
            ? 1.45
            : arch === 'WAR_HAMMER'
            ? 1.25
            : arch === 'CRYO_LANCE' || arch === 'THORN_WHIP'
            ? 0.55
            : 0.95;

        if (diff <= maxArc) {
          let baseDmg = b.def.weaponDamage;
          if (b.phaseCritReady) {
            baseDmg *= 1.6;
            b.phaseCritReady = false;
            this.spawnFloatingText(target.x, target.y - 24, 'CRIT!', '#F8FAFC', 1.25);
          }
          const dmg = this.computeDamage(b, baseDmg, target);
          this.applyDamage(target, dmg, b.slot, true, b.def.color);
          sound.playClash();
          this.starBursts.push({
            x: (b.x + target.x) / 2,
            y: (b.y + target.y) / 2,
            size: 18,
            color: b.def.accentColor,
            ttl: 0.16,
            maxTtl: 0.16,
            angle: angleToTarget,
          });

          if (arch === 'TWIN_DAGGERS') {
            target.poisonTimer = 3.0;
          } else if (arch === 'WAR_HAMMER') {
            this.applyKnockback(b.x, b.y, target, 460);
            target.stunTimer = Math.max(target.stunTimer, 0.35);
            this.shakeIntensity = Math.max(this.shakeIntensity, 7);
            this.rings.push({
              x: target.x,
              y: target.y,
              radius: 8,
              maxRadius: 68,
              color: '#F59E0B',
              ttl: 0.25,
              maxTtl: 0.25,
            });
          } else if (arch === 'CRYO_LANCE') {
            target.chillTimer = this.dominantSlot === b.slot ? 2.6 : 2.0;
            this.applyKnockback(b.x, b.y, target, 240);
          } else if (arch === 'SOUL_SCYTHE') {
            const heal = dmg * 0.3;
            b.hp = Math.min(b.maxHp, b.hp + heal);
            sound.playHeal();
            this.spawnFloatingText(b.x, b.y - 20, `+${Math.round(heal)}`, '#4ADE80', 0.95);
          } else if (arch === 'THORN_WHIP') {
            target.vx -= Math.cos(angleToTarget) * 190;
            target.vy -= Math.sin(angleToTarget) * 190;
            b.hp = Math.min(b.maxHp, b.hp + 3);
            sound.playHeal();
          } else {
            this.applyKnockback(b.x, b.y, target, 250);
          }
        }
      }
    }
  }

  private performAbility(b: ActiveBall) {
    b.abilityCooldown = b.def.abilityCooldown;
    const sndKind =
      b.def.abilityId === 'ABSOLUTE_ZERO' || b.def.abilityId === 'TIME_WARP'
        ? 'freeze'
        : b.def.abilityId === 'BLACK_HOLE' || b.def.abilityId === 'PHASE_SHIFT'
        ? 'void'
        : b.def.abilityId === 'FORTRESS_DOME' || b.def.abilityId === 'HEALING_GROVE'
        ? 'shield'
        : b.def.abilityId === 'THUNDER_BLINK' || b.def.abilityId === 'ORBITAL_LOCK'
        ? 'thunder'
        : 'standard';
    sound.playAbility(sndKind);
    this.spawnFloatingText(
      b.x,
      b.y - b.radius - 14,
      b.def.abilityName.toUpperCase(),
      b.def.accentColor,
      1.08
    );
    this.latestEvent = `${b.def.name} cast ${b.def.abilityName}!`;

    switch (b.def.abilityId) {
      case 'WHIRLWIND_SURGE': {
        b.whirlwindTimer = 3.0;
        b.vx += Math.cos(b.aimAngle) * 260;
        b.vy += Math.sin(b.aimAngle) * 260;
        this.rings.push({ x: b.x, y: b.y, radius: b.radius, maxRadius: 95, color: b.def.color, ttl: 0.35, maxTtl: 0.35, lineWidth: 4 });
        break;
      }
      case 'VENOM_DASH': {
        b.vx = Math.cos(b.aimAngle) * 650;
        b.vy = Math.sin(b.aimAngle) * 650;
        this.floorMarks.push({ x: b.x, y: b.y, radius: 65, color: 'rgba(34, 197, 94, 0.18)', ttl: 3.5, maxTtl: 3.5 });
        this.zones.push({
          kind: 'VENOM_CLOUD',
          ownerSlot: b.slot,
          x: b.x,
          y: b.y,
          radius: 75,
          ttl: 4.0,
          maxTtl: 4.0,
          tickTimer: 0.1,
          color: '#22C55E',
        });
        for (const t of this.balls) {
          if (t.alive && t.slot !== b.slot && Math.hypot(t.x - b.x, t.y - b.y) < 110) {
            this.applyDamage(t, this.computeDamage(b, 16, t), b.slot, true, '#22C55E');
            t.poisonTimer = 3.5;
          }
        }
        break;
      }
      case 'SEISMIC_SLAM': {
        this.shakeIntensity = 13;
        this.screenFlashColor = '#F59E0B';
        this.screenFlashAlpha = 0.18;
        sound.playExplosion();
        this.floorMarks.push({ x: b.x, y: b.y, radius: 130, color: 'rgba(245, 158, 11, 0.16)', ttl: 4.0, maxTtl: 4.0 });
        this.rings.push(
          { x: b.x, y: b.y, radius: b.radius, maxRadius: 175, color: '#F59E0B', ttl: 0.45, maxTtl: 0.45, lineWidth: 4.5 },
          { x: b.x, y: b.y, radius: b.radius, maxRadius: 120, color: '#FDE68A', ttl: 0.3, maxTtl: 0.3, lineWidth: 2 }
        );
        for (const t of this.balls) {
          if (t.alive && t.slot !== b.slot && Math.hypot(t.x - b.x, t.y - b.y) <= 175 + t.radius) {
            this.applyDamage(t, this.computeDamage(b, 20, t), b.slot, true, '#F59E0B');
            t.stunTimer = Math.max(t.stunTimer, 1.0);
            this.applyKnockback(b.x, b.y, t, 540);
          }
        }
        break;
      }
      case 'THUNDER_BLINK': {
        const destX = Math.max(40, Math.min(ARENA_WIDTH - 40, b.x + Math.cos(b.aimAngle) * 165));
        const destY = Math.max(40, Math.min(ARENA_HEIGHT - 40, b.y + Math.sin(b.aimAngle) * 165));
        this.beams.push({ x1: b.x, y1: b.y, x2: destX, y2: destY, color: '#38BDF8', width: 7, ttl: 0.28, maxTtl: 0.28 });
        b.x = destX;
        b.y = destY;
        this.rings.push({ x: b.x, y: b.y, radius: 15, maxRadius: 125, color: '#38BDF8', ttl: 0.35, maxTtl: 0.35, lineWidth: 4 });
        this.spawnParticles(b.x, b.y, '#BAE6FD', 16);
        for (const t of this.balls) {
          if (t.alive && t.slot !== b.slot && Math.hypot(t.x - b.x, t.y - b.y) <= 120 + t.radius) {
            this.applyDamage(t, this.computeDamage(b, 20, t), b.slot, true, '#38BDF8');
            t.stunTimer = Math.max(t.stunTimer, 0.5);
          }
        }
        break;
      }
      case 'INFERNO_NOVA': {
        sound.playExplosion();
        this.floorMarks.push({ x: b.x, y: b.y, radius: 85, color: 'rgba(249, 115, 22, 0.18)', ttl: 3.5, maxTtl: 3.5 });
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI * 2) / 12;
          this.spawnProjectile(b, 'FIREBALL', 340, 8, 12, '#F97316', 0, false, false, a, 1.0);
        }
        break;
      }
      case 'ABSOLUTE_ZERO': {
        this.floorMarks.push({ x: b.x, y: b.y, radius: 145, color: 'rgba(96, 165, 250, 0.16)', ttl: 3.5, maxTtl: 3.5 });
        this.rings.push({ x: b.x, y: b.y, radius: 15, maxRadius: 165, color: '#60A5FA', ttl: 0.45, maxTtl: 0.45, lineWidth: 4 });
        for (const t of this.balls) {
          if (t.alive && t.slot !== b.slot && Math.hypot(t.x - b.x, t.y - b.y) <= 165 + t.radius) {
            this.applyDamage(t, this.computeDamage(b, 14, t), b.slot, true, '#93C5FD');
            t.freezeTimer = Math.max(t.freezeTimer, 1.45);
          }
        }
        break;
      }
      case 'SOUL_HARVEST': {
        const target = this.findNearestEnemy(b);
        if (target) {
          const a = Math.atan2(target.y - b.y, target.x - b.x);
          const behindX = Math.max(40, Math.min(ARENA_WIDTH - 40, target.x + Math.cos(a) * (target.radius + b.radius + 14)));
          const behindY = Math.max(40, Math.min(ARENA_HEIGHT - 40, target.y + Math.sin(a) * (target.radius + b.radius + 14)));
          this.beams.push({ x1: b.x, y1: b.y, x2: behindX, y2: behindY, color: '#A855F7', width: 6, ttl: 0.25, maxTtl: 0.25 });
          b.x = behindX;
          b.y = behindY;
          b.aimAngle = Math.atan2(target.y - b.y, target.x - b.x);
          const dmg = this.computeDamage(b, 24, target);
          this.applyDamage(target, dmg, b.slot, true, '#A855F7');
          this.slashArcs.push({
            x: b.x,
            y: b.y,
            radius: 64,
            startAngle: b.aimAngle - 1.1,
            endAngle: b.aimAngle + 1.1,
            color: '#E9D5FF',
            ttl: 0.22,
            maxTtl: 0.22,
            lineWidth: 6,
          });
          b.hp = Math.min(b.maxHp, b.hp + dmg * 0.35);
          sound.playHeal();
        }
        break;
      }
      case 'ORBITAL_LOCK': {
        for (let i = -1; i <= 1; i++) {
          this.fireRailBeam(b, 14, b.aimAngle + i * 0.08);
        }
        break;
      }
      case 'OVERDRIVE_RIP': {
        b.overdriveTimer = 3.2;
        b.vx = Math.cos(b.aimAngle) * 520;
        b.vy = Math.sin(b.aimAngle) * 520;
        break;
      }
      case 'CLUSTER_BARRAGE': {
        for (let i = 0; i < 5; i++) {
          const spread = (i - 2) * 0.32;
          this.spawnProjectile(b, 'GRENADE', 310, 8, 15, '#FB7185', 2, false, false, b.aimAngle + spread, 1.35);
        }
        break;
      }
      case 'FORTRESS_DOME': {
        b.fortressTimer = 2.2;
        b.shield = Math.max(b.shield, 25);
        this.rings.push({ x: b.x, y: b.y, radius: b.radius, maxRadius: 72, color: '#34D399', ttl: 0.35, maxTtl: 0.35 });
        break;
      }
      case 'BLACK_HOLE': {
        const bx = Math.max(90, Math.min(ARENA_WIDTH - 90, b.x + Math.cos(b.aimAngle) * 150));
        const by = Math.max(90, Math.min(ARENA_HEIGHT - 90, b.y + Math.sin(b.aimAngle) * 150));
        this.zones.push({
          kind: 'BLACK_HOLE',
          ownerSlot: b.slot,
          x: bx,
          y: by,
          radius: 145,
          ttl: 2.3,
          maxTtl: 2.3,
          tickTimer: 0.2,
          color: '#8B5CF6',
        });
        break;
      }
      case 'PHASE_SHIFT': {
        b.phaseTimer = 1.65;
        b.phaseCritReady = true;
        b.vx = Math.cos(b.aimAngle) * 420;
        b.vy = Math.sin(b.aimAngle) * 420;
        break;
      }
      case 'DISC_STORM': {
        for (let i = 0; i < 4; i++) {
          const a = b.aimAngle + (i * Math.PI) / 2;
          this.spawnProjectile(b, 'CHAKRAM', 430, 10, 13, '#F59E0B', 5, false, false, a, 2.5);
        }
        break;
      }
      case 'HEALING_GROVE': {
        this.zones.push({
          kind: 'HEAL_GROVE',
          ownerSlot: b.slot,
          x: b.x,
          y: b.y,
          radius: 95,
          ttl: 4.5,
          maxTtl: 4.5,
          tickTimer: 0.45,
          color: '#84CC16',
        });
        break;
      }
      case 'DEPLOY_SENTRY': {
        this.zones.push({
          kind: 'SENTRY',
          ownerSlot: b.slot,
          x: b.x + Math.cos(b.aimAngle) * 42,
          y: b.y + Math.sin(b.aimAngle) * 42,
          radius: 16,
          ttl: 7.5,
          maxTtl: 7.5,
          tickTimer: 0.5,
          color: '#DC2626',
        });
        break;
      }
      case 'REPULSE_PULSE': {
        this.rings.push({ x: b.x, y: b.y, radius: 15, maxRadius: 210, color: '#14B8A6', ttl: 0.4, maxTtl: 0.4, lineWidth: 4 });
        for (const t of this.balls) {
          if (t.alive && t.slot !== b.slot && Math.hypot(t.x - b.x, t.y - b.y) <= 210) {
            this.applyDamage(t, this.computeDamage(b, 14, t), b.slot, true, '#14B8A6');
            this.applyKnockback(b.x, b.y, t, 680);
          }
        }
        for (const p of this.projectiles) {
          if (p.ownerSlot !== b.slot && Math.hypot(p.x - b.x, p.y - b.y) <= 210) {
            p.vx *= -1.3;
            p.vy *= -1.3;
            p.ownerSlot = b.slot;
          }
        }
        break;
      }
      case 'BLOODLUST': {
        b.bloodlustTimer = 3.5;
        this.rings.push({ x: b.x, y: b.y, radius: b.radius, maxRadius: 85, color: '#EF4444', ttl: 0.35, maxTtl: 0.35, lineWidth: 3.5 });
        break;
      }
      case 'TIME_WARP': {
        b.timeWarpActiveTimer = 2.8;
        this.screenFlashColor = '#06B6D4';
        this.screenFlashAlpha = 0.2;
        this.rings.push({ x: b.x, y: b.y, radius: 15, maxRadius: 360, color: '#06B6D4', ttl: 0.55, maxTtl: 0.55, lineWidth: 3.5 });
        break;
      }
      case 'SUPERNOVA': {
        b.shield += 15;
        sound.playExplosion();
        this.shakeIntensity = 12;
        this.screenFlashColor = '#FBBF24';
        this.screenFlashAlpha = 0.22;
        this.fireRailBeam(b, 28, b.aimAngle, '#FBBF24', 18);
        break;
      }
    }
  }

  private fireRailBeam(
    b: ActiveBall,
    baseDmg: number,
    angleOverride?: number,
    colorOverride?: string,
    beamWidth = 7
  ) {
    const angle = angleOverride ?? b.aimAngle;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const maxLen = 950;
    const endX = b.x + dx * maxLen;
    const endY = b.y + dy * maxLen;

    this.beams.push({
      x1: b.x + dx * b.radius,
      y1: b.y + dy * b.radius,
      x2: endX,
      y2: endY,
      color: colorOverride || '#38BDF8',
      width: beamWidth,
      ttl: 0.24,
      maxTtl: 0.24,
    });

    for (const target of this.balls) {
      if (!target.alive || target.slot === b.slot || target.phaseTimer > 0) continue;
      const d = this.pointToSegmentDist(target.x, target.y, b.x, b.y, endX, endY);
      if (d <= target.radius + beamWidth * 0.6) {
        const distFromShooter = Math.hypot(target.x - b.x, target.y - b.y);
        const longShotMult =
          b.def.id === 'railgun' ? 1 + Math.min(0.35, (distFromShooter / 500) * 0.35) : 1;
        const dmg = this.computeDamage(b, baseDmg * longShotMult, target);
        this.applyDamage(target, dmg, b.slot, true, colorOverride || '#38BDF8');
        this.applyKnockback(b.x, b.y, target, 240);
      }
    }
  }

  private spawnProjectile(
    owner: ActiveBall,
    kind: Projectile['kind'],
    speed: number,
    radius: number,
    damage: number,
    color: string,
    bouncesLeft: number,
    piercing: boolean,
    homing: boolean,
    angleOverride?: number,
    ttl = 1.6
  ) {
    const a = angleOverride ?? owner.aimAngle;
    const sx = owner.x + Math.cos(a) * (owner.radius + radius + 3);
    const sy = owner.y + Math.sin(a) * (owner.radius + radius + 3);
    this.projectiles.push({
      id: this.nextEntityId++,
      ownerSlot: owner.slot,
      kind,
      x: sx,
      y: sy,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      radius,
      damage,
      color,
      ttl,
      maxTtl: ttl,
      bouncesLeft,
      piercing,
      homing,
      hitSlots: new Set(),
      originX: sx,
      originY: sy,
      bounceCount: 0,
    });
  }

  private updateProjectiles(dt: number, timeWarpOwnerSlot: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const pDt = timeWarpOwnerSlot !== -1 && p.ownerSlot !== timeWarpOwnerSlot ? dt * 0.45 : dt;
      p.ttl -= pDt;

      if (p.homing) {
        const owner = this.balls[p.ownerSlot];
        const target = owner ? this.findNearestEnemyFromPoint(p.x, p.y, p.ownerSlot) : null;
        if (target) {
          const desired = Math.atan2(target.y - p.y, target.x - p.x);
          const spd = Math.hypot(p.vx, p.vy);
          const cur = Math.atan2(p.vy, p.vx);
          let diff = desired - cur;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const nextA = cur + diff * Math.min(1, pDt * 5.2);
          p.vx = Math.cos(nextA) * spd;
          p.vy = Math.sin(nextA) * spd;
        }
      }

      p.x += p.vx * pDt;
      p.y += p.vy * pDt;

      let hitWall = false;
      if (p.x - p.radius < 14) {
        p.x = 14 + p.radius;
        p.vx = Math.abs(p.vx);
        hitWall = true;
      } else if (p.x + p.radius > ARENA_WIDTH - 14) {
        p.x = ARENA_WIDTH - 14 - p.radius;
        p.vx = -Math.abs(p.vx);
        hitWall = true;
      }
      if (p.y - p.radius < 14) {
        p.y = 14 + p.radius;
        p.vy = Math.abs(p.vy);
        hitWall = true;
      } else if (p.y + p.radius > ARENA_HEIGHT - 14) {
        p.y = ARENA_HEIGHT - 14 - p.radius;
        p.vy = -Math.abs(p.vy);
        hitWall = true;
      }

      if (hitWall) {
        if (p.bouncesLeft > 0) {
          p.bouncesLeft--;
          p.bounceCount++;
          sound.playClash();
          this.spawnParticles(p.x, p.y, p.color, 4);
        } else {
          if (p.kind === 'GRENADE') this.detonateGrenade(p);
          this.spawnParticles(p.x, p.y, p.color, 5);
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      const map = ARENA_MAP_BY_ID[this.settings.arenaId];
      let removedByObstacle = false;
      for (const obs of map.obstacles) {
        if ((obs.type === 'PILLAR' || obs.type === 'BUMPER') && obs.r) {
          const dx = p.x - obs.x;
          const dy = p.y - obs.y;
          const dist = Math.hypot(dx, dy);
          if (dist < p.radius + obs.r) {
            if (p.bouncesLeft > 0) {
              const nx = dx / (dist || 1);
              const ny = dy / (dist || 1);
              p.x = obs.x + nx * (p.radius + obs.r + 1);
              p.y = obs.y + ny * (p.radius + obs.r + 1);
              const dot = p.vx * nx + p.vy * ny;
              p.vx -= 2 * dot * nx;
              p.vy -= 2 * dot * ny;
              p.bouncesLeft--;
              p.bounceCount++;
            } else {
              if (p.kind === 'GRENADE') this.detonateGrenade(p);
              this.projectiles.splice(i, 1);
              removedByObstacle = true;
              break;
            }
          }
        }
      }
      if (removedByObstacle) continue;

      let consumed = false;
      for (const target of this.balls) {
        if (!target.alive || target.slot === p.ownerSlot || target.phaseTimer > 0) continue;
        if (p.hitSlots.has(target.slot)) continue;
        if (Math.hypot(target.x - p.x, target.y - p.y) <= target.radius + p.radius) {
          if (target.fortressTimer > 0) {
            p.vx *= -1.1;
            p.vy *= -1.1;
            p.ownerSlot = target.slot;
            sound.playClash();
            this.spawnParticles(p.x, p.y, '#34D399', 8);
            this.spawnFloatingText(target.x, target.y - 24, 'REFLECT!', '#34D399', 0.95);
            continue;
          }

          let shieldBlock = 1;
          if (target.def.id === 'aegis') {
            const incomingAngle = Math.atan2(p.y - target.y, p.x - target.x);
            let diff = Math.abs(incomingAngle - target.aimAngle);
            if (diff > Math.PI) diff = Math.PI * 2 - diff;
            if (diff < 0.95) {
              shieldBlock = 0.45;
              sound.playClash();
              this.spawnFloatingText(target.x, target.y - 24, 'BLOCKED', '#10B981', 0.85);
            }
          }

          const owner = this.balls[p.ownerSlot];
          let rawDmg = p.damage * shieldBlock;
          if (p.kind === 'CHAKRAM') {
            rawDmg *= 1 + p.bounceCount * 0.22;
          }
          const finalDmg = owner ? this.computeDamage(owner, rawDmg, target) : rawDmg;

          if (p.kind === 'GRENADE') {
            this.detonateGrenade(p);
            consumed = true;
            break;
          }

          this.applyDamage(target, finalDmg, p.ownerSlot, true, p.color);
          sound.playHit(0.8);
          this.applyKnockback(p.x - p.vx * 0.02, p.y - p.vy * 0.02, target, 140);
          this.starBursts.push({
            x: p.x,
            y: p.y,
            size: 13,
            color: p.color,
            ttl: 0.14,
            maxTtl: 0.14,
            angle: Math.random() * Math.PI,
          });

          if (p.kind === 'FLAME' || p.kind === 'FIREBALL') {
            target.burnTimer = 2.5;
          }
          if (p.kind === 'ARC_BOLT' && owner) {
            owner.arcHits++;
            if (owner.arcHits % 3 === 0) {
              target.stunTimer = Math.max(target.stunTimer, 0.45);
              this.spawnFloatingText(target.x, target.y - 24, 'ZAP!', '#38BDF8', 0.95);
            }
          }

          if (p.piercing) {
            p.hitSlots.add(target.slot);
          } else {
            consumed = true;
            break;
          }
        }
      }

      if (consumed) {
        this.projectiles.splice(i, 1);
      } else if (p.ttl <= 0) {
        if (p.kind === 'GRENADE') this.detonateGrenade(p);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private detonateGrenade(p: Projectile) {
    sound.playExplosion();
    this.shakeIntensity = Math.max(this.shakeIntensity, 8);
    const owner = this.balls[p.ownerSlot];
    const radius = owner && owner.def.id === 'boomer' ? 92 * 1.15 : 92;
    this.floorMarks.push({ x: p.x, y: p.y, radius: radius * 0.75, color: 'rgba(251, 113, 133, 0.16)', ttl: 3.5, maxTtl: 3.5 });
    this.rings.push(
      { x: p.x, y: p.y, radius: 10, maxRadius: radius, color: '#FB7185', ttl: 0.35, maxTtl: 0.35, lineWidth: 4 },
      { x: p.x, y: p.y, radius: 4, maxRadius: radius * 0.65, color: '#FDE68A', ttl: 0.25, maxTtl: 0.25, lineWidth: 2 }
    );
    this.spawnParticles(p.x, p.y, '#FB7185', 16);

    for (const target of this.balls) {
      if (!target.alive || target.phaseTimer > 0) continue;
      const d = Math.hypot(target.x - p.x, target.y - p.y);
      if (d <= radius + target.radius) {
        const selfMult = target.slot === p.ownerSlot && target.def.id === 'boomer' ? 0.35 : 1;
        const dmg = (owner ? this.computeDamage(owner, p.damage, target) : p.damage) * selfMult;
        this.applyDamage(target, dmg, p.ownerSlot, true, '#FB7185');
        this.applyKnockback(p.x, p.y, target, 380);
      }
    }
  }

  private updateZones(dt: number) {
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.ttl -= dt;
      z.tickTimer -= dt;

      if (z.kind === 'BLACK_HOLE') {
        for (const t of this.balls) {
          if (!t.alive || t.slot === z.ownerSlot) continue;
          const dx = z.x - t.x;
          const dy = z.y - t.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < z.radius * 1.4) {
            t.vx += (dx / d) * 620 * dt;
            t.vy += (dy / d) * 620 * dt;
          }
        }
        if (z.ttl <= 0) {
          sound.playExplosion();
          this.rings.push({ x: z.x, y: z.y, radius: 12, maxRadius: 150, color: '#8B5CF6', ttl: 0.4, maxTtl: 0.4, lineWidth: 4 });
          const owner = this.balls[z.ownerSlot];
          for (const t of this.balls) {
            if (t.alive && t.slot !== z.ownerSlot && Math.hypot(t.x - z.x, t.y - z.y) <= 150) {
              this.applyDamage(t, owner ? this.computeDamage(owner, 24, t) : 24, z.ownerSlot, true, '#A78BFA');
            }
          }
        }
      } else if (z.kind === 'HEAL_GROVE' && z.tickTimer <= 0) {
        z.tickTimer = 0.5;
        for (const t of this.balls) {
          if (!t.alive) continue;
          if (Math.hypot(t.x - z.x, t.y - z.y) <= z.radius + t.radius) {
            if (t.slot === z.ownerSlot) {
              t.hp = Math.min(t.maxHp, t.hp + 4);
              sound.playHeal();
              this.spawnFloatingText(t.x, t.y - 22, '+4', '#84CC16', 0.85);
            } else {
              this.applyDamage(t, 3.5, z.ownerSlot, false, '#84CC16');
            }
          }
        }
      } else if (z.kind === 'VENOM_CLOUD' && z.tickTimer <= 0) {
        z.tickTimer = 0.45;
        for (const t of this.balls) {
          if (t.alive && t.slot !== z.ownerSlot && Math.hypot(t.x - z.x, t.y - z.y) <= z.radius + t.radius) {
            this.applyDamage(t, 3, z.ownerSlot, false, '#22C55E');
            t.poisonTimer = Math.max(t.poisonTimer, 1.8);
          }
        }
      } else if (z.kind === 'SENTRY' && z.tickTimer <= 0) {
        z.tickTimer = 0.65;
        const target = this.findNearestEnemyFromPoint(z.x, z.y, z.ownerSlot);
        if (target) {
          const a = Math.atan2(target.y - z.y, target.x - z.x);
          this.projectiles.push({
            id: this.nextEntityId++,
            ownerSlot: z.ownerSlot,
            kind: 'DART',
            x: z.x + Math.cos(a) * 18,
            y: z.y + Math.sin(a) * 18,
            vx: Math.cos(a) * 400,
            vy: Math.sin(a) * 400,
            radius: 4.5,
            damage: 7,
            color: '#F87171',
            ttl: 1.2,
            maxTtl: 1.2,
            bouncesLeft: 0,
            piercing: false,
            homing: true,
            hitSlots: new Set(),
            originX: z.x,
            originY: z.y,
            bounceCount: 0,
          });
          sound.playShoot(820, 'zap');
        }
      }

      if (z.ttl <= 0) {
        this.zones.splice(i, 1);
      }
    }
  }

  private spawnRandomPowerUp() {
    const pool = this.settings.enabledPowerUps;
    if (pool.length === 0) return;
    const type = pool[Math.floor(Math.random() * pool.length)];

    let px = ARENA_WIDTH / 2;
    let py = ARENA_HEIGHT / 2;
    for (let attempt = 0; attempt < 12; attempt++) {
      px = 110 + Math.random() * (ARENA_WIDTH - 220);
      py = 100 + Math.random() * (ARENA_HEIGHT - 200);
      const map = ARENA_MAP_BY_ID[this.settings.arenaId];
      const blocked = map.obstacles.some((o) => {
        if (o.r) return Math.hypot(px - o.x, py - o.y) < o.r + 36;
        if (o.w && o.h) return px > o.x - 20 && px < o.x + o.w + 20 && py > o.y - 20 && py < o.y + o.h + 20;
        return false;
      });
      if (!blocked) break;
    }

    this.powerUps.push({
      id: this.nextEntityId++,
      type,
      x: px,
      y: py,
      radius: 17,
      bobPhase: Math.random() * Math.PI * 2,
      ttl: 18,
    });
    this.rings.push({
      x: px,
      y: py,
      radius: 4,
      maxRadius: 42,
      color: POWER_UP_MAP[type].color,
      ttl: 0.35,
      maxTtl: 0.35,
    });
  }

  private updatePowerUps(dt: number) {
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const pu = this.powerUps[i];
      pu.bobPhase += dt * 4;
      pu.ttl -= dt;
      if (pu.ttl <= 0) {
        this.powerUps.splice(i, 1);
        continue;
      }

      for (const b of this.balls) {
        if (b.alive && b.def.id === 'magnet') {
          const pullRadius = this.dominantSlot === b.slot ? 320 : 210;
          const d = Math.hypot(b.x - pu.x, b.y - pu.y);
          if (d < pullRadius && d > 5) {
            pu.x += ((b.x - pu.x) / d) * 205 * dt;
            pu.y += ((b.y - pu.y) / d) * 205 * dt;
          }
        }
      }

      for (const b of this.balls) {
        if (!b.alive) continue;
        if (Math.hypot(b.x - pu.x, b.y - pu.y) <= b.radius + pu.radius) {
          this.applyPowerUp(b, pu.type);
          this.powerUps.splice(i, 1);
          break;
        }
      }
    }
  }

  private applyPowerUp(b: ActiveBall, type: PowerUpType) {
    sound.playPowerUp();
    const def = POWER_UP_MAP[type];
    this.spawnFloatingText(b.x, b.y - b.radius - 16, def.shortLabel, def.color, 1.15);
    this.rings.push({ x: b.x, y: b.y, radius: b.radius, maxRadius: 72, color: def.color, ttl: 0.35, maxTtl: 0.35, lineWidth: 3 });
    this.latestEvent = `${b.def.name} claimed ${def.name}`;

    if (b.def.id === 'bio') {
      b.hp = Math.min(b.maxHp, b.hp + 14);
    }

    switch (type) {
      case 'MEDKIT':
        b.hp = Math.min(b.maxHp, b.hp + 35);
        b.poisonTimer = 0;
        b.burnTimer = 0;
        sound.playHeal();
        break;
      case 'OVERPOWER':
        b.buffs.OVERPOWER = def.duration;
        break;
      case 'TURBO':
        b.buffs.TURBO = def.duration;
        break;
      case 'SHIELD':
        b.shield = Math.min(75, b.shield + 40);
        b.buffs.SHIELD = def.duration;
        break;
      case 'TITAN':
        b.buffs.TITAN = def.duration;
        break;
      case 'COOLDOWN_RESET':
        b.abilityCooldown = 0;
        b.buffs.COOLDOWN_RESET = def.duration;
        break;
      case 'SHOCKWAVE':
        sound.playExplosion();
        this.rings.push({ x: b.x, y: b.y, radius: 14, maxRadius: 195, color: def.color, ttl: 0.45, maxTtl: 0.45 });
        for (const t of this.balls) {
          if (t.alive && t.slot !== b.slot && Math.hypot(t.x - b.x, t.y - b.y) <= 195) {
            this.applyDamage(t, 16, b.slot, true, def.color);
            this.applyKnockback(b.x, b.y, t, 520);
          }
        }
        break;
    }
  }

  private computeDamage(attacker: ActiveBall, base: number, target?: ActiveBall): number {
    let dmg = base;
    if (attacker.buffs.OVERPOWER && attacker.buffs.OVERPOWER > 0) dmg *= 1.75;
    if (attacker.buffs.TITAN && attacker.buffs.TITAN > 0) dmg *= 1.2;
    if (this.overdriveActive) dmg *= 1.35;
    if (this.dominantSlot === attacker.slot) dmg *= 1.08;
    if (attacker.chillTimer > 0) dmg *= 0.85;
    if (attacker.def.id === 'viper' && target && target.poisonTimer > 0) {
      dmg *= 1.15;
    }
    if (attacker.def.id === 'berserker') {
      const missingRatio = 1 - Math.max(0, attacker.hp) / attacker.maxHp;
      dmg *= 1 + missingRatio * 0.5;
    }
    return dmg;
  }

  private applyDamage(
    target: ActiveBall,
    amount: number,
    attackerSlot: number,
    showNumber: boolean,
    color: string
  ) {
    if (!target.alive || target.fortressTimer > 0) return;
    if (target.def.id === 'berserker' && target.bloodlustTimer > 0) {
      amount *= 1.1;
    }

    target.outOfCombatTimer = 0;
    target.hitFlash = 1;

    let remaining = amount;
    if (target.shield > 0) {
      const absorbed = Math.min(target.shield, remaining);
      target.shield -= absorbed;
      remaining -= absorbed;
    }

    target.hp -= remaining;

    if (attackerSlot >= 0 && this.balls[attackerSlot]) {
      this.balls[attackerSlot].damageDealt += amount;
    }

    if (showNumber && amount >= 2) {
      this.spawnFloatingText(
        target.x + (Math.random() - 0.5) * 16,
        target.y - target.radius - 8,
        `-${Math.round(amount)}`,
        color,
        amount >= 18 ? 1.25 : 1.0
      );
      this.spawnParticles(target.x, target.y, color, 8);
    }

    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      this.hitstopTimer = 0.09;
      this.shakeIntensity = 16;
      this.screenFlashColor = target.def.color;
      this.screenFlashAlpha = 0.24;
      this.spawnParticles(target.x, target.y, target.def.color, 32);
      this.floorMarks.push({
        x: target.x,
        y: target.y,
        radius: 65,
        color: `${target.def.color}33`,
        ttl: 5,
        maxTtl: 5,
      });
      this.rings.push(
        {
          x: target.x,
          y: target.y,
          radius: target.radius,
          maxRadius: 135,
          color: target.def.color,
          ttl: 0.5,
          maxTtl: 0.5,
          lineWidth: 4,
        },
        {
          x: target.x,
          y: target.y,
          radius: target.radius * 0.5,
          maxRadius: 85,
          color: '#FFFFFF',
          ttl: 0.32,
          maxTtl: 0.32,
          lineWidth: 2,
        }
      );
      this.spawnFloatingText(target.x, target.y - 16, 'KO!', '#EF4444', 1.55);
      if (attackerSlot >= 0 && this.balls[attackerSlot]) {
        this.balls[attackerSlot].kos += 1;
        this.latestEvent = `${this.balls[attackerSlot].def.name} knocked out ${target.def.name}!`;
      } else {
        this.latestEvent = `${target.def.name} was knocked out!`;
      }
    }
  }

  private applyKnockback(fromX: number, fromY: number, target: ActiveBall, force: number) {
    const dx = target.x - fromX;
    const dy = target.y - fromY;
    const d = Math.hypot(dx, dy) || 1;
    const resist = target.def.id === 'titan' ? 0.72 : 1;
    const domBoost = this.dominantSlot !== null && this.balls[this.dominantSlot]?.def.id === 'titan' ? 1.15 : 1;
    target.vx += (dx / d) * force * resist * domBoost;
    target.vy += (dy / d) * force * resist * domBoost;
  }

  private findNearestEnemy(b: ActiveBall): ActiveBall | null {
    let best: ActiveBall | null = null;
    let bestDist = Infinity;
    for (const other of this.balls) {
      if (!other.alive || other.slot === b.slot || other.phaseTimer > 0) continue;
      const d = Math.hypot(other.x - b.x, other.y - b.y);
      if (d < bestDist) {
        bestDist = d;
        best = other;
      }
    }
    return best;
  }

  private findNearestEnemyFromPoint(x: number, y: number, ownerSlot: number): ActiveBall | null {
    let best: ActiveBall | null = null;
    let bestDist = Infinity;
    for (const other of this.balls) {
      if (!other.alive || other.slot === ownerSlot || other.phaseTimer > 0) continue;
      const d = Math.hypot(other.x - x, other.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = other;
      }
    }
    return best;
  }

  private pointToSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
    const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
  }

  private spawnParticles(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 210;
      const ttl = 0.25 + Math.random() * 0.28;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: 2 + Math.random() * 3.2,
        color,
        alpha: 1,
        ttl,
        maxTtl: ttl,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, scale = 1) {
    this.texts.push({
      x,
      y,
      vy: -44,
      text,
      color,
      ttl: 0.78,
      maxTtl: 0.78,
      scale,
    });
  }

  private updateVisualEffects(dt: number) {
    for (const m of this.ambientMotes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < 18) m.y = ARENA_HEIGHT - 18;
      if (m.x < 18) m.x = ARENA_WIDTH - 18;
      if (m.x > ARENA_WIDTH - 18) m.x = 18;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.ttl -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = Math.max(0, p.ttl / p.maxTtl);
      if (p.ttl <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.ttl -= dt;
      t.y += t.vy * dt;
      if (t.ttl <= 0) this.texts.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.ttl -= dt;
      const progress = 1 - r.ttl / r.maxTtl;
      r.radius = r.maxRadius * progress;
      if (r.ttl <= 0) this.rings.splice(i, 1);
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].ttl -= dt;
      if (this.beams[i].ttl <= 0) this.beams.splice(i, 1);
    }
    for (let i = this.slashArcs.length - 1; i >= 0; i--) {
      this.slashArcs[i].ttl -= dt;
      if (this.slashArcs[i].ttl <= 0) this.slashArcs.splice(i, 1);
    }
    for (let i = this.afterImages.length - 1; i >= 0; i--) {
      this.afterImages[i].ttl -= dt;
      if (this.afterImages[i].ttl <= 0) this.afterImages.splice(i, 1);
    }
    for (let i = this.floorMarks.length - 1; i >= 0; i--) {
      this.floorMarks[i].ttl -= dt;
      if (this.floorMarks[i].ttl <= 0) this.floorMarks.splice(i, 1);
    }
    for (let i = this.starBursts.length - 1; i >= 0; i--) {
      this.starBursts[i].ttl -= dt;
      if (this.starBursts[i].ttl <= 0) this.starBursts.splice(i, 1);
    }
  }

  private renderDomainBackdrop(ctx: CanvasRenderingContext2D, domBall: ActiveBall) {
    const def = domBall.def;
    const cx = ARENA_WIDTH / 2;
    const cy = ARENA_HEIGHT / 2;
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 3.2);

    ctx.save();

    // Radial atmospheric domain wash
    const wash = ctx.createRadialGradient(cx, cy, 40, cx, cy, 560);
    wash.addColorStop(0, `${def.domainTint}4D`);
    wash.addColorStop(0.6, `${def.domainTint}26`);
    wash.addColorStop(1, 'rgba(6, 17, 12, 0.15)');
    ctx.fillStyle = wash;
    ctx.fillRect(14, 14, ARENA_WIDTH - 28, ARENA_HEIGHT - 28);

    // Subtle domain border aura vignette along edges
    const edgeGlow = ctx.createRadialGradient(cx, cy, 240, cx, cy, 620);
    edgeGlow.addColorStop(0, 'rgba(0,0,0,0)');
    edgeGlow.addColorStop(1, `${def.color}2A`);
    ctx.fillStyle = edgeGlow;
    ctx.fillRect(14, 14, ARENA_WIDTH - 28, ARENA_HEIGHT - 28);

    // Sweeping Domain Expansion Dome Wave on activation
    if (this.domainActivationTimer > 0) {
      const progress = 1 - this.domainActivationTimer / 1.4;
      const domeRadius = 28 + progress * 1050;
      const alpha = Math.max(0, 1 - progress);
      ctx.save();
      ctx.globalAlpha = alpha * 0.55;
      ctx.beginPath();
      ctx.arc(this.domainOriginX, this.domainOriginY, domeRadius, 0, Math.PI * 2);
      ctx.lineWidth = 10;
      ctx.strokeStyle = def.color;
      ctx.stroke();

      ctx.globalAlpha = alpha * 0.25;
      ctx.beginPath();
      ctx.arc(this.domainOriginX, this.domainOriginY, domeRadius * 0.85, 0, Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#FDE68A';
      ctx.stroke();
      ctx.restore();
    }

    // Energy ley-lines from arena center toward corner bastions
    ctx.save();
    ctx.strokeStyle = `${def.color}2E`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 10]);
    ctx.lineDashOffset = -this.elapsed * 28;
    const corners = [
      [26, 26],
      [ARENA_WIDTH - 26, 26],
      [26, ARENA_HEIGHT - 26],
      [ARENA_WIDTH - 26, ARENA_HEIGHT - 26],
    ];
    for (const [kx, ky] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(kx, ky);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();

    // Dual counter-rotating arcane runic rings at center
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.elapsed * 0.24);
    ctx.strokeStyle = `${def.color}55`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 190 + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const rx = Math.cos(a) * 190;
      const ry = Math.sin(a) * 190;
      ctx.fillStyle = i % 2 === 0 ? def.accentColor : '#FDE68A';
      ctx.beginPath();
      ctx.arc(rx, ry, i % 2 === 0 ? 3.5 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Custom geometric Domain sigil at center ring
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = `${def.color}55`;
    ctx.fillStyle = `${def.color}26`;
    ctx.lineWidth = 2;

    if (def.id === 'chrono') {
      ctx.beginPath();
      ctx.arc(0, 0, 155, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 138, Math.sin(a) * 138);
        ctx.lineTo(Math.cos(a) * 155, Math.sin(a) * 155);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(this.elapsed * 0.7) * 120, Math.sin(this.elapsed * 0.7) * 120);
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(this.elapsed * 0.15) * 80, Math.sin(this.elapsed * 0.15) * 80);
      ctx.stroke();
    } else if (def.id === 'nova') {
      ctx.rotate(this.elapsed * 0.15);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a - 0.09) * 340, Math.sin(a - 0.09) * 340);
        ctx.lineTo(Math.cos(a + 0.09) * 340, Math.sin(a + 0.09) * 340);
        ctx.closePath();
        ctx.fill();
      }
    } else if (def.id === 'frost') {
      ctx.rotate(this.elapsed * 0.12);
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -175, Math.sin(a) * -175);
        ctx.lineTo(Math.cos(a) * 175, Math.sin(a) * 175);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 118, 0, Math.PI * 2);
      ctx.stroke();
    } else if (def.id === 'gravity' || def.id === 'reaper') {
      ctx.rotate(this.elapsed * 0.25);
      ctx.beginPath();
      ctx.ellipse(0, 0, 195, 92, 0.35, 0, Math.PI * 2);
      ctx.ellipse(0, 0, 195, 92, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    } else if (def.id === 'sniper' || def.id === 'railgun') {
      ctx.beginPath();
      ctx.arc(0, 0, 165, 0, Math.PI * 2);
      ctx.arc(0, 0, 95, 0, Math.PI * 2);
      ctx.moveTo(-280, 0);
      ctx.lineTo(280, 0);
      ctx.moveTo(0, -220);
      ctx.lineTo(0, 220);
      ctx.stroke();
    } else if (def.id === 'aegis' || def.id === 'titan') {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        const px = Math.cos(a) * 150;
        const py = Math.sin(a) * 150;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
    } else {
      ctx.rotate(-this.elapsed * 0.2);
      ctx.beginPath();
      ctx.arc(0, 0, 145, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 65, Math.sin(a) * 65);
        ctx.lineTo(Math.cos(a) * 175, Math.sin(a) * 175);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Domain Holder sovereign aura sigil beneath the dominant ball
    if (domBall.alive) {
      ctx.save();
      ctx.translate(domBall.x, domBall.y);
      ctx.rotate(this.elapsed * 1.4);
      const auraR = domBall.radius + 20 + pulse * 4;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.strokeStyle = `${def.color}88`;
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * auraR, Math.sin(a) * auraR, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();

    // Thematic Ambient floating domain motes
    ctx.save();
    for (const m of this.ambientMotes) {
      ctx.globalAlpha = 0.28 + Math.sin(this.elapsed * 3.5 + m.phase) * 0.18;
      ctx.fillStyle = def.accentColor;
      if (def.id === 'frost') {
        // Diamond ice crystal mote
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(this.elapsed + m.phase);
        ctx.fillRect(-m.size, -m.size, m.size * 2, m.size * 2);
        ctx.restore();
      } else if (def.id === 'volt') {
        // Electric spark dash
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(m.x - 3, m.y - 3);
        ctx.lineTo(m.x + 3, m.y + 3);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private renderMedievalBorder(
    ctx: CanvasRenderingContext2D,
    borderTint: string,
    domBall: ActiveBall | null
  ) {
    const w = ARENA_WIDTH;
    const h = ARENA_HEIGHT;
    const trimColor = domBall ? domBall.def.color : borderTint;
    const goldColor = domBall ? domBall.def.accentColor : '#D4A843';

    ctx.save();

    // 1. Inner stone shadow & outer dark castle masonry rim
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.lineWidth = 10;
    ctx.strokeRect(17, 17, w - 34, h - 34);

    ctx.fillStyle = '#0D2118';
    ctx.fillRect(0, 0, w, 13);
    ctx.fillRect(0, h - 13, w, 13);
    ctx.fillRect(0, 0, 13, h);
    ctx.fillRect(w - 13, 0, 13, h);

    // 2. Battlement masonry blocks / crenellations along all 4 walls
    ctx.fillStyle = '#143124';
    ctx.strokeStyle = '#06110C';
    ctx.lineWidth = 1.5;
    const merlonW = 36;
    const gap = 12;
    for (let x = 36; x < w - 60; x += merlonW + gap) {
      ctx.fillRect(x, 1, merlonW, 10);
      ctx.strokeRect(x, 1, merlonW, 10);
      ctx.fillRect(x, h - 11, merlonW, 10);
      ctx.strokeRect(x, h - 11, merlonW, 10);
    }
    for (let y = 36; y < h - 60; y += merlonW + gap) {
      ctx.fillRect(1, y, 10, merlonW);
      ctx.strokeRect(1, y, 10, merlonW);
      ctx.fillRect(w - 11, y, 10, merlonW);
      ctx.strokeRect(w - 11, y, 10, merlonW);
    }

    // 3. Double antique gold & domain-tinted inner filigree rail
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(12, 12, w - 24, h - 24);

    ctx.strokeStyle = `${goldColor}AA`;
    ctx.lineWidth = 1.25;
    ctx.strokeRect(17, 17, w - 34, h - 34);

    // 4. Mid-wall Heraldic Shield Plaques
    const plaques = [
      { x: w / 2, y: 12 },
      { x: w / 2, y: h - 12 },
      { x: 12, y: h / 2 },
      { x: w - 12, y: h / 2 },
    ];
    for (const p of plaques) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(10, 0);
      ctx.lineTo(0, 9);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fillStyle = '#0B1C14';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = goldColor;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = domBall ? domBall.def.color : '#34D399';
      ctx.fill();
      ctx.restore();
    }

    // 5. Four Corner Medieval Bastion Turrets with Glowing Braziers
    const bastions = [
      { x: 16, y: 16 },
      { x: w - 16, y: 16 },
      { x: 16, y: h - 16 },
      { x: w - 16, y: h - 16 },
    ];
    bastions.forEach((c, idx) => {
      const flicker = 0.75 + 0.25 * Math.sin(this.elapsed * 9 + idx * 1.7);
      ctx.save();
      ctx.translate(c.x, c.y);

      // Octagonal stone turret cap
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        const px = Math.cos(a) * 16;
        const py = Math.sin(a) * 16;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = '#11291E';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = goldColor;
      ctx.stroke();

      // Brazier flame glow
      ctx.beginPath();
      ctx.arc(0, 0, 10 * flicker, 0, Math.PI * 2);
      ctx.fillStyle = domBall ? `${domBall.def.color}55` : 'rgba(16, 185, 129, 0.35)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = domBall ? domBall.def.accentColor : '#FDE68A';
      ctx.fill();
      ctx.restore();
    });

    ctx.restore();
  }

  render(ctx: CanvasRenderingContext2D) {
    const map = ARENA_MAP_BY_ID[this.settings.arenaId];
    const domBall =
      this.dominantSlot !== null && this.balls[this.dominantSlot]
        ? this.balls[this.dominantSlot]
        : null;

    ctx.save();
    if (this.shakeIntensity > 0.2) {
      const sx = (Math.random() - 0.5) * this.shakeIntensity;
      const sy = (Math.random() - 0.5) * this.shakeIntensity;
      ctx.translate(sx, sy);
    }

    ctx.fillStyle = map.floorColor;
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

    // Active Dominant Ball Domain Backdrop
    if (domBall) {
      this.renderDomainBackdrop(ctx, domBall);
    }

    // Center tournament ring
    ctx.beginPath();
    ctx.arc(ARENA_WIDTH / 2, ARENA_HEIGHT / 2, 115, 0, Math.PI * 2);
    ctx.strokeStyle = domBall
      ? `${domBall.def.color}55`
      : this.overdriveActive
      ? 'rgba(52, 211, 153, 0.35)'
      : map.gridColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Floor marks
    for (const m of this.floorMarks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, m.ttl / m.maxTtl);
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
      ctx.fillStyle = m.color;
      ctx.fill();
      ctx.restore();
    }

    // Obstacles & Interactive Pads
    map.obstacles.forEach((obs, idx) => {
      if (obs.type === 'LAVA_STRIP' && obs.w && obs.h) {
        ctx.fillStyle = 'rgba(234, 88, 12, 0.25)';
        ctx.strokeStyle = '#F97316';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 8);
        ctx.fill();
        ctx.stroke();
      } else if (obs.type === 'PILLAR' && obs.r) {
        ctx.beginPath();
        ctx.arc(obs.x, obs.y, obs.r, 0, Math.PI * 2);
        ctx.fillStyle = '#0F241B';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#C59B38';
        ctx.stroke();
      } else if (obs.type === 'BUMPER' && obs.r) {
        const flashing = (this.bumperFlash.get(idx) || 0) > 0;
        ctx.beginPath();
        ctx.arc(obs.x, obs.y, obs.r, 0, Math.PI * 2);
        ctx.fillStyle = flashing ? '#065F46' : '#082F23';
        ctx.fill();
        ctx.lineWidth = flashing ? 4 : 3;
        ctx.strokeStyle = flashing ? '#FDE68A' : '#10B981';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(obs.x, obs.y, obs.r * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = flashing ? '#FFFFFF' : '#34D399';
        ctx.fill();
      } else if (obs.type === 'SURGE_PAD' && obs.r) {
        const cd = this.surgePadCooldowns.get(idx) || 0;
        const ready = cd <= 0;
        const pulse = ready ? Math.sin(this.elapsed * 5) * 2.5 : 0;
        ctx.save();
        ctx.beginPath();
        ctx.arc(obs.x, obs.y, obs.r + pulse, 0, Math.PI * 2);
        ctx.fillStyle = ready ? 'rgba(16, 185, 129, 0.16)' : 'rgba(15, 36, 27, 0.5)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = ready ? '#34D399' : '#1E4032';
        if (!ready) ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = ready ? '#6EE7B7' : '#475569';
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ready ? 'SURGE' : `${cd.toFixed(1)}s`, obs.x, obs.y);
        ctx.restore();
      }
    });

    // Active Zones
    for (const z of this.zones) {
      const alpha = Math.min(1, z.ttl / 0.8);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (z.kind === 'SENTRY') {
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#0F241B';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = z.color;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(z.x, z.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#FCA5A5';
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
        ctx.fillStyle =
          z.kind === 'BLACK_HOLE'
            ? 'rgba(88, 28, 135, 0.38)'
            : z.kind === 'HEAL_GROVE'
            ? 'rgba(132, 204, 22, 0.18)'
            : 'rgba(34, 197, 94, 0.22)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = z.color;
        ctx.setLineDash([6, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    // Power-ups on arena floor
    for (const pu of this.powerUps) {
      const def = POWER_UP_MAP[pu.type];
      const py = pu.y + Math.sin(pu.bobPhase) * 3;
      ctx.save();
      ctx.beginPath();
      ctx.arc(pu.x, py, pu.radius + 5, 0, Math.PI * 2);
      ctx.fillStyle = `${def.color}26`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(pu.x, py, pu.radius, 0, Math.PI * 2);
      ctx.fillStyle = '#07140E';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = def.color;
      ctx.stroke();

      ctx.fillStyle = def.color;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(def.shortLabel.split(' ')[0], pu.x, py);
      ctx.restore();
    }

    // Afterimages
    for (const img of this.afterImages) {
      ctx.save();
      ctx.globalAlpha = (img.ttl / img.maxTtl) * 0.35;
      ctx.beginPath();
      ctx.arc(img.x, img.y, img.radius, 0, Math.PI * 2);
      ctx.fillStyle = img.color;
      ctx.fill();
      ctx.restore();
    }

    // Slash Arcs
    for (const sa of this.slashArcs) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sa.ttl / sa.maxTtl);
      ctx.beginPath();
      ctx.arc(sa.x, sa.y, sa.radius, sa.startAngle, sa.endAngle);
      ctx.lineWidth = sa.lineWidth;
      ctx.lineCap = 'round';
      ctx.strokeStyle = sa.color;
      ctx.stroke();
      ctx.restore();
    }

    // Ring effects
    for (const r of this.rings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.ttl / r.maxTtl);
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.lineWidth = r.lineWidth || 3;
      ctx.strokeStyle = r.color;
      ctx.stroke();
      ctx.restore();
    }

    // Beams
    for (const bm of this.beams) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, bm.ttl / bm.maxTtl);
      ctx.beginPath();
      ctx.moveTo(bm.x1, bm.y1);
      ctx.lineTo(bm.x2, bm.y2);
      ctx.lineWidth = bm.width;
      ctx.strokeStyle = bm.color;
      ctx.stroke();
      ctx.lineWidth = bm.width * 0.4;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.restore();
    }

    // Projectiles
    for (const p of this.projectiles) {
      ctx.save();
      ctx.beginPath();
      if (p.kind === 'CHAKRAM') {
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.lineWidth = 3;
        ctx.strokeStyle = p.color;
        ctx.stroke();
      } else {
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
      }
      ctx.restore();
    }

    // Balls
    for (const b of this.balls) {
      if (!b.alive) continue;
      drawFighterBall(ctx, b.def, {
        x: b.x,
        y: b.y,
        radius: b.radius,
        aimAngle: b.aimAngle,
        weaponAngle: b.weaponAngle,
        attackAnim: b.attackAnim,
        hitFlash: b.hitFlash,
        shield: b.shield,
        isPhased: b.phaseTimer > 0,
        isFrozen: b.freezeTimer > 0,
        isStunned: b.stunTimer > 0,
        isFortress: b.fortressTimer > 0,
        isOverdrive: b.overdriveTimer > 0,
        isBloodlust: b.bloodlustTimer > 0,
        isTitan: Boolean(b.buffs.TITAN && b.buffs.TITAN > 0),
        timeSlowed: false,
        spinSpeedBonus: b.spinStacks,
        time: this.elapsed,
      });

      const barW = 48;
      const barH = 5;
      const bx = b.x - barW / 2;
      const by = b.y - b.radius - 16;

      ctx.fillStyle = 'rgba(6, 17, 12, 0.9)';
      ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);

      const hpPct = Math.max(0, Math.min(1, b.hp / b.maxHp));
      ctx.fillStyle = hpPct > 0.4 ? b.def.color : '#EF4444';
      ctx.fillRect(bx, by, barW * hpPct, barH);

      if (b.shield > 0) {
        const shPct = Math.min(1, b.shield / b.maxHp);
        ctx.fillStyle = '#34D399';
        ctx.fillRect(bx, by - 2.5, barW * shPct, 2);
      }

      const crown = this.dominantSlot === b.slot ? '★ ' : '';
      ctx.fillStyle = this.dominantSlot === b.slot ? '#FDE68A' : '#ECFDF5';
      ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${crown}${b.controlLabel} · ${b.def.name}`, b.x, by - 5);
    }

    // Star bursts
    for (const sb of this.starBursts) {
      const progress = sb.ttl / sb.maxTtl;
      ctx.save();
      ctx.globalAlpha = progress;
      ctx.translate(sb.x, sb.y);
      ctx.rotate(sb.angle);
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const r = k % 2 === 0 ? sb.size * progress : sb.size * 0.3 * progress;
        if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = sb.color;
      ctx.fill();
      ctx.restore();
    }

    // Particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.restore();
    }

    // Floating Texts
    for (const t of this.texts) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (t.ttl / t.maxTtl) * 1.4);
      ctx.fillStyle = t.color;
      ctx.font = `700 ${Math.round(13 * t.scale)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }

    // Auto-aim targeting lock reticle for human fighters
    if (this.settings.autoAim) {
      for (const hb of this.balls) {
        if (!hb.alive || !hb.isHuman) continue;
        const lockTarget = this.findNearestEnemy(hb);
        if (!lockTarget) continue;
        ctx.save();
        ctx.translate(lockTarget.x, lockTarget.y);
        ctx.rotate(this.elapsed * 2.2);
        const rr = lockTarget.radius + 9;
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.arc(0, 0, rr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (rr - 3), Math.sin(a) * (rr - 3));
          ctx.lineTo(Math.cos(a) * (rr + 4), Math.sin(a) * (rr + 4));
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Domain Expansion Banner Overlay (fades smoothly after 3.0s)
    if (domBall && this.domainBannerTimer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.domainBannerTimer / 0.6);
      ctx.fillStyle = 'rgba(6, 17, 12, 0.9)';
      ctx.strokeStyle = domBall.def.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(ARENA_WIDTH / 2 - 210, 28, 420, 52, 6);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(ARENA_WIDTH / 2 - 205, 33, 410, 42, 4);
      ctx.stroke();

      ctx.fillStyle = domBall.def.accentColor;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('◆  DOMAIN EXPANSION  ◆', ARENA_WIDTH / 2, 47);

      ctx.fillStyle = '#FEF9C3';
      ctx.font = '700 17px "Cinzel", serif';
      ctx.fillText(
        `${domBall.def.domainName} · ${domBall.def.name}`,
        ARENA_WIDTH / 2,
        68
      );
      ctx.restore();
    }

    // Screen flash
    if (this.screenFlashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.screenFlashAlpha;
      ctx.fillStyle = this.screenFlashColor;
      ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
      ctx.restore();
    }

    // Medieval Tournament Battlement Borders & Bastions
    const borderTint = this.overdriveActive ? '#34D399' : map.borderColor;
    this.renderMedievalBorder(ctx, borderTint, domBall);

    ctx.restore();
  }
}
