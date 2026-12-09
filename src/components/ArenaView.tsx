import {
  Crosshair,
  Crown,
  Flame,
  FlipVertical2,
  Gamepad2,
  PackagePlus,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Swords,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { MobileControls } from './MobileControls';
import {
  ArenaEngine,
  ArenaTelemetry,
  InputState,
  RoundEndResult,
} from '../game/engine';
import { FIGHTER_BY_ID } from '../game/fighters';
import {
  ARENA_HEIGHT,
  ARENA_MAP_BY_ID,
  ARENA_WIDTH,
  POWER_UP_MAP,
} from '../game/powerups';
import { sound } from '../game/sound';
import {
  FighterRankInfo,
  GameState,
  HudBallSnapshot,
  MatchSettings,
} from '../game/types';

interface ArenaViewProps {
  fighterIds: string[];
  settings: MatchSettings;
  rankings: Record<string, FighterRankInfo>;
  muted: boolean;
  onToggleMute: () => void;
  onUpdateSettings: (next: MatchSettings) => void;
  onExitToRoster: () => void;
  onMatchFinished: (
    winnerFighterId: string,
    winnerName: string,
    durationSec: number,
    stats: { fighterId: string; kos: number; damageDealt: number; won: boolean }[]
  ) => void;
}

export function ArenaView({
  fighterIds,
  settings,
  rankings,
  muted,
  onToggleMute,
  onUpdateSettings,
  onExitToRoster,
  onMatchFinished,
}: ArenaViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ArenaEngine | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const inputRef = useRef<InputState>({
    keys: new Set(),
    mouseX: ARENA_WIDTH / 2,
    mouseY: ARENA_HEIGHT / 2,
    mouseDown: false,
    rightDown: false,
    mouseActive: false,
    touchMoveX: 0,
    touchMoveY: 0,
    touchAimAngle: null,
    touchAttack: false,
    touchAbility: false,
    p2TouchMoveX: 0,
    p2TouchMoveY: 0,
    p2TouchAimAngle: null,
    p2TouchAttack: false,
    p2TouchAbility: false,
  });

  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const coarse =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;
    return window.innerWidth < 1024 || coarse || 'ontouchstart' in window;
  });
  const [flipP2Pad, setFlipP2Pad] = useState(false);

  const [gameState, setGameState] = useState<GameState>('PLAYING');
  const [roundNumber, setRoundNumber] = useState(1);
  const [slotScores, setSlotScores] = useState<number[]>(() =>
    fighterIds.map(() => 0)
  );
  const [hudBalls, setHudBalls] = useState<HudBallSnapshot[]>([]);
  const [telemetry, setTelemetry] = useState<ArenaTelemetry>({
    clashes: 0,
    latestEvent: 'Fight Started — Watch for Surge Pads & Power-Ups',
    overdriveActive: false,
    domainName: null,
    domainHolderName: null,
    domainColor: null,
    domainDescription: null,
  });
  const [matchClock, setMatchClock] = useState(0);
  const [lastRoundResult, setLastRoundResult] = useState<RoundEndResult | null>(
    null
  );
  const [matchWinnerSlot, setMatchWinnerSlot] = useState<number | null>(null);
  const [totalStatsBySlot, setTotalStatsBySlot] = useState<
    { fighterId: string; name: string; kos: number; damageDealt: number }[]
  >(() =>
    fighterIds.map((id) => ({
      fighterId: id,
      name: FIGHTER_BY_ID[id]?.name || id,
      kos: 0,
      damageDealt: 0,
    }))
  );

  const startRound = useCallback(
    (resetMatch = false) => {
      const eng = new ArenaEngine(fighterIds, settingsRef.current);
      engineRef.current = eng;
      setHudBalls(eng.getHudSnapshots());
      setTelemetry(eng.getTelemetry());
      setMatchClock(0);
      setLastRoundResult(null);
      if (resetMatch) {
        setRoundNumber(1);
        setSlotScores(fighterIds.map(() => 0));
        setMatchWinnerSlot(null);
        setTotalStatsBySlot(
          fighterIds.map((id) => ({
            fighterId: id,
            name: FIGHTER_BY_ID[id]?.name || id,
            kos: 0,
            damageDealt: 0,
          }))
        );
      }
      setGameState('PLAYING');
    },
    [fighterIds]
  );

  useEffect(() => {
    startRound(true);
    void sound.preloadDomainVoice();
  }, [startRound]);

  useEffect(() => {
    engineRef.current?.setAssistOptions(settings.autoAim, settings.autoAttack);
  }, [settings.autoAim, settings.autoAttack]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(
          e.code
        )
      ) {
        e.preventDefault();
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        setGameState((prev) =>
          prev === 'PLAYING' ? 'PAUSED' : prev === 'PAUSED' ? 'PLAYING' : prev
        );
        return;
      }
      inputRef.current.keys.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      inputRef.current.keys.delete(e.code);
    };

    const onBlur = () => {
      inputRef.current.keys.clear();
      inputRef.current.mouseDown = false;
      inputRef.current.rightDown = false;
      inputRef.current.touchMoveX = 0;
      inputRef.current.touchMoveY = 0;
      inputRef.current.touchAimAngle = null;
      inputRef.current.touchAttack = false;
      inputRef.current.touchAbility = false;
      inputRef.current.p2TouchMoveX = 0;
      inputRef.current.p2TouchMoveY = 0;
      inputRef.current.p2TouchAimAngle = null;
      inputRef.current.p2TouchAttack = false;
      inputRef.current.p2TouchAbility = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncTimer = 0;

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const engine = engineRef.current;
      const canvas = canvasRef.current;

      if (engine && canvas) {
        if (gameState === 'PLAYING') {
          const roundResult = engine.update(dt, inputRef.current);
          hudSyncTimer += dt;
          if (hudSyncTimer >= 0.06) {
            hudSyncTimer = 0;
            setHudBalls(engine.getHudSnapshots());
            setTelemetry(engine.getTelemetry());
            setMatchClock(Math.floor(engine.elapsed));
          }

          if (roundResult) {
            setHudBalls(engine.getHudSnapshots());
            setTelemetry(engine.getTelemetry());
            setLastRoundResult(roundResult);

            const updatedTotals = totalStatsBySlot.map((prev, idx) => {
              const s = roundResult.stats.find((r) => r.slot === idx);
              return {
                ...prev,
                kos: prev.kos + (s ? s.kos : 0),
                damageDealt: prev.damageDealt + (s ? s.damageDealt : 0),
              };
            });
            setTotalStatsBySlot(updatedTotals);

            const nextScores = [...slotScores];
            nextScores[roundResult.winnerSlot] =
              (nextScores[roundResult.winnerSlot] || 0) + 1;
            setSlotScores(nextScores);

            const isHumanDefeat =
              (settings.mode === '1P_DUEL' || settings.mode === '4P_BRAWL') &&
              roundResult.winnerSlot !== 0;

            if (nextScores[roundResult.winnerSlot] >= settings.roundsToWin) {
              setMatchWinnerSlot(roundResult.winnerSlot);
              setGameState('GAME_OVER');
              if (isHumanDefeat) {
                sound.playDefeat();
              } else {
                sound.playVictory();
              }
              onMatchFinished(
                roundResult.winnerFighterId,
                roundResult.winnerName,
                roundResult.durationSec,
                updatedTotals.map((t, idx) => ({
                  fighterId: t.fighterId,
                  kos: t.kos,
                  damageDealt: t.damageDealt,
                  won: idx === roundResult.winnerSlot,
                }))
              );
            } else {
              if (isHumanDefeat) {
                sound.playDefeat();
              } else {
                sound.playVictory();
              }
              setGameState('ROUND_SUMMARY');
            }
          }
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          engine.render(ctx);
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [
    gameState,
    slotScores,
    settings.roundsToWin,
    totalStatsBySlot,
    onMatchFinished,
  ]);

  const updateMousePos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = ARENA_WIDTH / rect.width;
    const scaleY = ARENA_HEIGHT / rect.height;
    inputRef.current.mouseX = (e.clientX - rect.left) * scaleX;
    inputRef.current.mouseY = (e.clientY - rect.top) * scaleY;
    inputRef.current.mouseActive = true;
  };

  const handleNextRound = () => {
    setRoundNumber((r) => r + 1);
    startRound(false);
  };

  const handleTogglePause = () => {
    sound.playClash();
    setGameState((prev) =>
      prev === 'PLAYING' ? 'PAUSED' : prev === 'PAUSED' ? 'PLAYING' : prev
    );
  };

  const arenaName = ARENA_MAP_BY_ID[settings.arenaId]?.name || 'Arena';
  const primaryFighterDef = FIGHTER_BY_ID[fighterIds[0]];
  const p1Snap = hudBalls[0];
  const p2Snap = hudBalls[1];
  const is2PLocal = settings.mode === '2P_LOCAL';

  const handleTouchMove = useCallback(
    (vx: number, vy: number, aimAngle: number | null) => {
      inputRef.current.touchMoveX = vx;
      inputRef.current.touchMoveY = vy;
      inputRef.current.touchAimAngle = aimAngle;
    },
    []
  );

  const handleTouchAttack = useCallback((pressed: boolean) => {
    inputRef.current.touchAttack = pressed;
  }, []);

  const handleTouchAbility = useCallback((pressed: boolean) => {
    inputRef.current.touchAbility = pressed;
  }, []);

  const handleManualTouchAttackTap = useCallback(() => {
    engineRef.current?.triggerManualAttack(0);
  }, []);

  const handleManualTouchAbilityTap = useCallback(() => {
    engineRef.current?.triggerManualAbility(0);
  }, []);

  const handleP2TouchMove = useCallback(
    (vx: number, vy: number, aimAngle: number | null) => {
      inputRef.current.p2TouchMoveX = vx;
      inputRef.current.p2TouchMoveY = vy;
      inputRef.current.p2TouchAimAngle = aimAngle;
    },
    []
  );

  const handleP2TouchAttack = useCallback((pressed: boolean) => {
    inputRef.current.p2TouchAttack = pressed;
  }, []);

  const handleP2TouchAbility = useCallback((pressed: boolean) => {
    inputRef.current.p2TouchAbility = pressed;
  }, []);

  const handleManualP2AttackTap = useCallback(() => {
    engineRef.current?.triggerManualAttack(1);
  }, []);

  const handleManualP2AbilityTap = useCallback(() => {
    engineRef.current?.triggerManualAbility(1);
  }, []);

  const touchPadActive =
    showTouchControls && settings.mode !== 'AI_SPECTATE';

  return (
    <div className="min-h-[100dvh] bg-[#06110C] flex flex-col">
      <header className="border-b border-amber-500/25 bg-[#081711] px-3 py-2 sm:px-4 sm:py-2.5">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <span className="inline-flex items-center gap-1.5 sm:gap-2 font-display text-base sm:text-xl font-extrabold tracking-wide text-amber-100 whitespace-nowrap">
              <Shield className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
              JEJC BALL BRAWLS
            </span>
            <span className="text-[11px] sm:text-xs text-emerald-200/75 font-mono-num whitespace-nowrap truncate">
              R{roundNumber} · <span className="hidden sm:inline">{arenaName} · </span>
              {Math.floor(matchClock / 60)}:
              {String(matchClock % 60).padStart(2, '0')}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/25 bg-[#0B1C14] px-2.5 py-1.5 text-xs font-medium text-amber-100 hover:bg-emerald-900/50"
            >
              {muted ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-amber-300" />
              )}
              <span className="hidden sm:inline">{muted ? 'Muted' : 'Audio'}</span>
            </button>
            <button
              type="button"
              onClick={handleTogglePause}
              aria-label={gameState === 'PAUSED' ? 'Resume' : 'Pause'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/25 bg-[#0B1C14] px-2.5 py-1.5 text-xs font-medium text-amber-100 hover:bg-emerald-900/50"
            >
              {gameState === 'PAUSED' ? (
                <>
                  <Play className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="hidden sm:inline">Resume</span>
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5 text-amber-300" />
                  <span className="hidden sm:inline">Pause</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onExitToRoster}
              aria-label="Exit to Roster"
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/25 bg-[#0B1C14] px-2.5 py-1.5 text-xs font-medium text-emerald-200 hover:border-rose-500/60 hover:text-rose-200"
            >
              <X className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Exit</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1160px] px-2.5 sm:px-4 pt-2 sm:pt-3">
        <div
          className={`grid gap-1.5 sm:gap-3 ${
            hudBalls.length <= 2
              ? 'grid-cols-2'
              : 'grid-cols-2 lg:grid-cols-4'
          }`}
        >
          {hudBalls.map((b) => {
            const hpPct = Math.max(0, Math.min(100, (b.hp / b.maxHp) * 100));
            const abReady = b.abilityCooldown <= 0.05;
            const abPct = Math.max(
              0,
              Math.min(
                100,
                (1 - b.abilityCooldown / b.abilityMaxCooldown) * 100
              )
            );
            const roundsWon = slotScores[b.slot] || 0;
            const rankInfo = rankings[b.fighterId];
            const holdsDomain =
              telemetry.domainHolderName === b.name && b.alive;

            return (
              <div
                key={b.slot}
                className={`rounded-lg border px-2.5 py-1.5 sm:px-3.5 sm:py-2.5 transition-all ${
                  !b.alive
                    ? 'border-emerald-950 bg-[#07120D] opacity-55'
                    : holdsDomain
                    ? 'border-amber-400/70 bg-[#0D2118]'
                    : 'border-amber-500/20 bg-[#0A1A13]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 sm:gap-2">
                  <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                    <span
                      className="h-2 w-2 sm:h-2.5 sm:w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: b.color }}
                      aria-hidden="true"
                    />
                    <span className="font-display text-sm sm:text-lg font-bold text-amber-50 truncate">
                      {b.name}
                    </span>
                    {holdsDomain && (
                      <Crown
                        className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 text-amber-400"
                        aria-label="Holds Arena Domain"
                      />
                    )}
                    <span className="text-[10px] sm:text-[11px] font-semibold text-emerald-300/80 shrink-0">
                      {b.controlLabel}
                    </span>
                    {rankInfo && (
                      <span className="hidden md:inline text-[10px] font-mono-num text-emerald-200/55 truncate">
                        #{rankInfo.rankPosition} ({rankInfo.wins}W-{rankInfo.losses}L)
                      </span>
                    )}
                  </div>
                  <div className="font-mono-num text-[11px] sm:text-xs text-amber-300 shrink-0">
                    {roundsWon}/{settings.roundsToWin}
                  </div>
                </div>

                <div className="mt-1 sm:mt-1.5 flex items-center justify-between text-[10px] sm:text-[11px] font-mono-num">
                  <span className="text-emerald-100/90">
                    {b.hp}/{b.maxHp}
                    {b.shield > 0 ? ` +${b.shield}` : ''}
                  </span>
                  <span
                    className={
                      abReady
                        ? 'text-lime-400 font-semibold'
                        : 'text-emerald-200/60'
                    }
                  >
                    {abReady
                      ? 'Ready'
                      : `${b.abilityCooldown.toFixed(1)}s`}
                  </span>
                </div>
                <div className="mt-1 h-1.5 sm:h-2 w-full overflow-hidden rounded-full bg-emerald-950">
                  <div
                    className="h-full transition-all duration-100"
                    style={{
                      width: `${hpPct}%`,
                      backgroundColor: hpPct > 35 ? b.color : '#EF4444',
                    }}
                  />
                </div>

                <div className="mt-1 sm:mt-1.5 flex items-center justify-between gap-2">
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-emerald-950">
                    <div
                      className="h-full bg-emerald-400 transition-all duration-100"
                      style={{ width: `${abPct}%` }}
                    />
                  </div>
                  {b.activeBuffs.length > 0 && (
                    <div className="flex items-center gap-1.5 sm:gap-2 text-[9px] sm:text-[10px] font-mono-num">
                      {b.activeBuffs.map((buff) => {
                        const def = POWER_UP_MAP[buff.type];
                        return (
                          <span key={buff.type} style={{ color: def.color }}>
                            {def.shortLabel.split(' ')[0]}{' '}
                            {buff.remaining.toFixed(0)}s
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Interactive Battle Telemetry, Domain Status & Arena Controls */}
        <div className="mt-2 flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between rounded-lg border border-amber-500/25 bg-[#0A1A13] px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[11px] sm:text-xs">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 overflow-x-auto">
            <span className="inline-flex items-center gap-1 font-semibold shrink-0">
              <Crown
                className="h-3.5 w-3.5"
                style={{ color: telemetry.domainColor || '#FBBF24' }}
                aria-hidden="true"
              />
              {telemetry.domainName ? (
                <>
                  <span style={{ color: telemetry.domainColor || '#FCD34D' }}>
                    {telemetry.domainName}
                  </span>
                  <span className="text-emerald-200/70">
                    ({telemetry.domainHolderName})
                  </span>
                  {telemetry.domainDescription && (
                    <span className="hidden lg:inline text-emerald-200/55">
                      · {telemetry.domainDescription}
                    </span>
                  )}
                </>
              ) : (
                <span className="text-amber-200/75">Domain: Contested</span>
              )}
            </span>

            <span className="text-amber-500/30 shrink-0" aria-hidden="true">
              |
            </span>

            <span className="font-mono-num font-bold text-emerald-400 shrink-0">
              Clashes: {telemetry.clashes}
            </span>

            <span className="hidden sm:inline text-amber-500/30" aria-hidden="true">
              |
            </span>

            <span className="hidden sm:inline text-emerald-100/85 truncate">
              {telemetry.latestEvent}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto shrink-0 pb-0.5 sm:pb-0">
            {settings.mode !== 'AI_SPECTATE' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      ...settings,
                      autoAim: !settings.autoAim,
                    })
                  }
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    settings.autoAim
                      ? 'border-amber-400/70 bg-emerald-500 text-emerald-950'
                      : 'border-amber-500/30 bg-[#0F271C] text-amber-100 hover:border-emerald-400'
                  }`}
                >
                  <Crosshair className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                  Auto-Aim
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      ...settings,
                      autoAttack: !settings.autoAttack,
                    })
                  }
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    settings.autoAttack
                      ? 'border-amber-400/70 bg-emerald-500 text-emerald-950'
                      : 'border-amber-500/30 bg-[#0F271C] text-amber-100 hover:border-emerald-400'
                  }`}
                >
                  <Swords className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                  Auto-Atk
                </button>
                <button
                  type="button"
                  onClick={() => setShowTouchControls((prev) => !prev)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    showTouchControls
                      ? 'border-amber-400/70 bg-emerald-700 text-amber-100'
                      : 'border-amber-500/30 bg-[#0F271C] text-amber-100 hover:border-emerald-400'
                  }`}
                >
                  <Gamepad2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                  Pad
                </button>
                {is2PLocal && showTouchControls && (
                  <button
                    type="button"
                    onClick={() => setFlipP2Pad((prev) => !prev)}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      flipP2Pad
                        ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                        : 'border-amber-500/30 bg-[#0F271C] text-amber-100 hover:border-emerald-400'
                    }`}
                  >
                    <FlipVertical2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                    Flip P2
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => engineRef.current?.triggerArenaDrop()}
              disabled={settings.enabledPowerUps.length === 0}
              className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-[#0F271C] px-2 py-1 text-[11px] sm:text-xs font-semibold text-amber-100 transition-colors hover:border-emerald-400 hover:text-white disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <PackagePlus className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-amber-300" aria-hidden="true" />
              Drop
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.toggleOverdrive()}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                telemetry.overdriveActive
                  ? 'border-amber-400 bg-emerald-500 text-emerald-950'
                  : 'border-amber-500/30 bg-[#0F271C] text-amber-100 hover:border-emerald-400'
              }`}
            >
              <Flame className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
              {telemetry.overdriveActive ? 'Overdrive ON' : 'Overdrive'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Arena Canvas Container */}
      <div className="relative mx-auto flex w-full max-w-[1160px] flex-1 flex-col items-center justify-start sm:justify-center px-2 sm:px-4 py-1.5 sm:py-3">
        {/* Player 2 Mobile Touch Controller (2P Local Mode) */}
        {touchPadActive && is2PLocal && p2Snap && (
          <div className="mb-1.5 w-full max-w-[960px] rounded-xl border border-amber-500/20 bg-[#081711]/90">
            <MobileControls
              abilityCooldown={p2Snap.abilityCooldown}
              abilityMaxCooldown={p2Snap.abilityMaxCooldown}
              alive={p2Snap.alive}
              fighterColor={p2Snap.color}
              playerLabel="P2"
              compact={true}
              flipped={flipP2Pad}
              onMoveChange={handleP2TouchMove}
              onAttackChange={handleP2TouchAttack}
              onAbilityChange={handleP2TouchAbility}
              onAttackTap={handleManualP2AttackTap}
              onAbilityTap={handleManualP2AbilityTap}
            />
          </div>
        )}

        <div
          className={`relative w-full max-w-[960px] overflow-hidden rounded-xl border bg-[#06110C] shadow-2xl transition-colors ${
            telemetry.overdriveActive
              ? 'border-emerald-400'
              : 'border-amber-500/30'
          }`}
          style={
            !telemetry.overdriveActive && telemetry.domainColor
              ? { borderColor: `${telemetry.domainColor}66` }
              : undefined
          }
        >
          <canvas
            ref={canvasRef}
            width={ARENA_WIDTH}
            height={ARENA_HEIGHT}
            onMouseMove={updateMousePos}
            onMouseDown={(e) => {
              updateMousePos(e);
              if (e.button === 0) inputRef.current.mouseDown = true;
              if (e.button === 2) inputRef.current.rightDown = true;
            }}
            onMouseUp={(e) => {
              if (e.button === 0) inputRef.current.mouseDown = false;
              if (e.button === 2) inputRef.current.rightDown = false;
            }}
            onContextMenu={(e) => e.preventDefault()}
            className={`block w-full h-auto object-contain cursor-crosshair select-none touch-none ${
              touchPadActive && is2PLocal
                ? 'max-h-[34dvh] sm:max-h-[44dvh] lg:max-h-none'
                : 'max-h-[42dvh] sm:max-h-[58dvh] lg:max-h-none'
            }`}
          />

          {gameState === 'PAUSED' && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#040B08]/80 backdrop-blur-xs p-3">
              <div className="w-full max-w-sm max-h-[85dvh] overflow-y-auto rounded-xl border border-amber-500/35 bg-[#0A1A13] p-4 sm:p-6 text-center">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-amber-50">
                  Match Paused
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-emerald-200/70">
                  Press Esc or tap Resume to continue the brawl.
                </p>
                <div className="mt-4 sm:mt-5 flex flex-col gap-2 sm:gap-2.5">
                  <button
                    type="button"
                    onClick={() => setGameState('PLAYING')}
                    className="rounded-lg border border-amber-400/50 bg-emerald-500 px-4 py-2 sm:py-2.5 text-sm font-bold text-emerald-950 hover:bg-emerald-400"
                  >
                    Resume Fight
                  </button>
                  <button
                    type="button"
                    onClick={() => startRound(true)}
                    className="rounded-lg border border-amber-500/25 bg-[#07130D] px-4 py-2 sm:py-2.5 text-sm font-semibold text-amber-100 hover:bg-emerald-900/50"
                  >
                    Restart Match
                  </button>
                  <button
                    type="button"
                    onClick={onExitToRoster}
                    className="rounded-lg border border-amber-500/25 bg-[#07130D] px-4 py-2 sm:py-2.5 text-sm font-semibold text-emerald-200 hover:text-rose-300"
                  >
                    Back to Roster
                  </button>
                </div>
              </div>
            </div>
          )}

          {gameState === 'ROUND_SUMMARY' && lastRoundResult && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#040B08]/80 backdrop-blur-xs p-3">
              <div className="w-full max-w-md max-h-[85dvh] overflow-y-auto rounded-xl border border-amber-500/40 bg-[#0A1A13] p-4 sm:p-6 text-center">
                <div className="text-xs font-semibold text-amber-300">
                  Round {roundNumber} Complete
                </div>
                <h2 className="mt-1 font-display text-2xl sm:text-4xl font-extrabold text-amber-50">
                  {lastRoundResult.winnerName} Wins the Round
                </h2>
                <p className="mt-1 font-mono-num text-xs text-emerald-200/70">
                  Round Duration: {lastRoundResult.durationSec}s
                </p>

                <div className="mt-3 sm:mt-4 divide-y divide-amber-500/15 rounded-lg border border-amber-500/25 bg-[#07130D] text-left text-xs">
                  {lastRoundResult.stats.map((s) => (
                    <div
                      key={s.slot}
                      className="flex items-center justify-between gap-2 px-3 py-2"
                    >
                      <span className="font-semibold text-amber-50 truncate">
                        {s.name}
                      </span>
                      <span className="font-mono-num text-emerald-200/70 shrink-0">
                        {s.kos} KO · {s.damageDealt} DMG
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleNextRound}
                  className="mt-4 sm:mt-5 w-full rounded-lg border border-amber-400/50 bg-emerald-500 px-5 py-2.5 text-sm font-bold text-emerald-950 hover:bg-emerald-400"
                >
                  Start Round {roundNumber + 1}
                </button>
              </div>
            </div>
          )}

          {gameState === 'GAME_OVER' && matchWinnerSlot !== null && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#040B08]/85 backdrop-blur-xs p-3">
              <div className="w-full max-w-md max-h-[85dvh] overflow-y-auto rounded-xl border border-amber-400/60 bg-[#0A1A13] p-4 sm:p-6 text-center">
                <div
                  className={`text-xs font-semibold ${
                    (settings.mode === '1P_DUEL' ||
                      settings.mode === '4P_BRAWL') &&
                    matchWinnerSlot !== 0
                      ? 'text-rose-400'
                      : 'text-amber-300'
                  }`}
                >
                  {(settings.mode === '1P_DUEL' ||
                    settings.mode === '4P_BRAWL') &&
                  matchWinnerSlot !== 0
                    ? 'Defeat'
                    : 'Victory · Match Champion'}
                </div>
                <h2 className="mt-1 font-display text-2xl sm:text-4xl font-extrabold text-amber-50">
                  {totalStatsBySlot[matchWinnerSlot]?.name} Wins!
                </h2>
                <p className="mt-1 font-mono-num text-xs text-emerald-200/70">
                  Final Score: {slotScores.join(' - ')} · Rankings Updated
                </p>

                <div className="mt-4 divide-y divide-amber-500/15 rounded-lg border border-amber-500/25 bg-[#07130D] text-left text-xs">
                  {totalStatsBySlot.map((s, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-3.5 py-2.5"
                    >
                      <span
                        className={`font-semibold ${
                          idx === matchWinnerSlot
                            ? 'text-amber-300'
                            : 'text-emerald-100'
                        }`}
                      >
                        {s.name}
                      </span>
                      <span className="font-mono-num text-emerald-200/70">
                        {slotScores[idx]} Wins · {s.kos} KOs · {s.damageDealt} DMG
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex gap-3">
                  <button
                    type="button"
                    onClick={() => startRound(true)}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-amber-400/50 bg-emerald-500 px-4 py-2.5 text-sm font-bold text-emerald-950 hover:bg-emerald-400 whitespace-nowrap"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Play Again
                  </button>
                  <button
                    type="button"
                    onClick={onExitToRoster}
                    className="flex-1 rounded-lg border border-amber-500/30 bg-[#07130D] px-4 py-2.5 text-sm font-semibold text-amber-100 hover:bg-emerald-900/50 whitespace-nowrap"
                  >
                    Back to Roster
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Player 1 Mobile Touch Controller (auto-shown on phones/tablets, toggleable via Pad) */}
        {touchPadActive && p1Snap && (
          <div
            className={
              is2PLocal
                ? 'mt-1.5 w-full max-w-[960px] rounded-xl border border-amber-500/20 bg-[#081711]/90'
                : 'w-full'
            }
          >
            <MobileControls
              abilityCooldown={p1Snap.abilityCooldown}
              abilityMaxCooldown={p1Snap.abilityMaxCooldown}
              alive={p1Snap.alive}
              fighterColor={p1Snap.color}
              playerLabel={is2PLocal ? 'P1' : undefined}
              compact={is2PLocal}
              onMoveChange={handleTouchMove}
              onAttackChange={handleTouchAttack}
              onAbilityChange={handleTouchAbility}
              onAttackTap={handleManualTouchAttackTap}
              onAbilityTap={handleManualTouchAbilityTap}
            />
          </div>
        )}

        {/* Interactive Skill, Ability & Domain Bar during Battle */}
        {primaryFighterDef && (
          <div className="mt-3 grid w-full max-w-[960px] grid-cols-1 gap-2.5 sm:gap-3 md:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => engineRef.current?.triggerManualAttack(0)}
              disabled={settings.mode === 'AI_SPECTATE' || !p1Snap?.alive}
              className="rounded-lg border border-amber-500/25 bg-[#0A1A13] p-3 text-left transition-colors hover:border-emerald-500 disabled:opacity-60"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-400">
                <span className="inline-flex items-center gap-1.5">
                  <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                  {primaryFighterDef.weaponName}
                </span>
                <span className="hidden lg:inline font-mono-num text-emerald-200/70">
                  Space
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-emerald-100/75">
                {primaryFighterDef.weaponDescription}
              </p>
            </button>

            <button
              type="button"
              onClick={() => engineRef.current?.triggerManualAbility(0)}
              disabled={
                settings.mode === 'AI_SPECTATE' ||
                !p1Snap?.alive ||
                (p1Snap?.abilityCooldown ?? 0) > 0.05
              }
              className="rounded-lg border border-amber-500/25 bg-[#0A1A13] p-3 text-left transition-colors hover:border-emerald-400 disabled:opacity-60"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-lime-400">
                <span className="inline-flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  {primaryFighterDef.abilityName}
                </span>
                <span className="font-mono-num">
                  {(p1Snap?.abilityCooldown ?? 0) <= 0.05
                    ? 'Ready'
                    : `${p1Snap?.abilityCooldown.toFixed(1)}s`}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-emerald-100/75">
                {primaryFighterDef.abilityDescription}
              </p>
            </button>

            <div className="rounded-lg border border-amber-500/25 bg-[#0A1A13] p-3 text-left">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-300">
                <span>Passive · {primaryFighterDef.passiveName}</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-emerald-100/75">
                {primaryFighterDef.passiveDescription}
              </p>
            </div>

            <div className="rounded-lg border border-amber-500/25 bg-[#0A1A13] p-3 text-left">
              <div className="flex items-center justify-between text-xs font-semibold text-amber-300">
                <span className="inline-flex items-center gap-1.5">
                  <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                  {primaryFighterDef.domainName}
                </span>
                <span className="text-[11px] text-emerald-200/65">Domain</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-emerald-100/75">
                {primaryFighterDef.domainDescription}
              </p>
            </div>
          </div>
        )}

        <div className="mt-2.5 hidden sm:block text-center text-xs text-emerald-200/60 font-mono-num">
          {settings.mode === '2P_LOCAL'
            ? 'P1: WASD Move · F Attack · G Ability   |   P2: Arrows Move · K Attack · L Ability   |   Esc: Pause'
            : settings.mode === 'AI_SPECTATE'
            ? 'Spectating AI Brawl · Use Drop Power-Up or Arena Overdrive above   |   Esc: Pause'
            : 'WASD / Arrows: Move · Mouse: Aim · Left Click / Space: Attack · Right Click / E / Shift: Special Ability · Esc: Pause'}
        </div>
      </div>
    </div>
  );
}
