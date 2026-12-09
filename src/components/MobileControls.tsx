import { Swords, Zap } from 'lucide-react';
import { useRef, useState } from 'react';

interface MobileControlsProps {
  abilityCooldown: number;
  abilityMaxCooldown: number;
  alive: boolean;
  fighterColor: string;
  playerLabel?: string;
  compact?: boolean;
  flipped?: boolean;
  onMoveChange: (vx: number, vy: number, aimAngle: number | null) => void;
  onAttackChange: (pressed: boolean) => void;
  onAbilityChange: (pressed: boolean) => void;
  onAttackTap: () => void;
  onAbilityTap: () => void;
}

const DEADZONE = 0.14;

export function MobileControls({
  abilityCooldown,
  abilityMaxCooldown,
  alive,
  fighterColor,
  playerLabel,
  compact = false,
  flipped = false,
  onMoveChange,
  onAttackChange,
  onAbilityChange,
  onAttackTap,
  onAbilityTap,
}: MobileControlsProps) {
  const stickBaseRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const attackPointerIdRef = useRef<number | null>(null);
  const abilityPointerIdRef = useRef<number | null>(null);

  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);
  const [attackHeld, setAttackHeld] = useState(false);
  const [abilityHeld, setAbilityHeld] = useState(false);

  const maxStickRadius = compact ? 32 : 42;

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const base = stickBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, maxStickRadius);
    const angle = Math.atan2(dy, dx);

    const ox = dist > 0 ? Math.cos(angle) * clampedDist : 0;
    const oy = dist > 0 ? Math.sin(angle) * clampedDist : 0;
    // Compensate for CSS rotate-180 so the visual knob stays directly under the player's finger
    setKnobOffset({
      x: flipped ? -ox : ox,
      y: flipped ? -oy : oy,
    });

    const norm = clampedDist / maxStickRadius;
    if (norm < DEADZONE) {
      onMoveChange(0, 0, null);
    } else {
      const scaled = (norm - DEADZONE) / (1 - DEADZONE);
      onMoveChange(
        Math.cos(angle) * scaled,
        Math.sin(angle) * scaled,
        angle
      );
    }
  };

  const resetStick = () => {
    stickPointerIdRef.current = null;
    setStickActive(false);
    setKnobOffset({ x: 0, y: 0 });
    onMoveChange(0, 0, null);
  };

  const abReady = abilityCooldown <= 0.05 && alive;
  const abPct = Math.max(
    0,
    Math.min(100, (1 - abilityCooldown / Math.max(0.1, abilityMaxCooldown)) * 100)
  );

  return (
    <div
      className={`mx-auto flex w-full max-w-[960px] items-center justify-between gap-3 select-none touch-none ${
        compact
          ? 'px-2.5 py-1.5'
          : 'px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]'
      } ${flipped ? 'rotate-180' : ''}`}
      aria-label={
        playerLabel
          ? `${playerLabel} Mobile Touch Controls`
          : 'Mobile Touch Controls'
      }
    >
      {/* Left: Virtual Analog Movement & Aim Joystick */}
      <div className="flex flex-col items-center">
        <div
          ref={stickBaseRef}
          onPointerDown={(e) => {
            if (stickPointerIdRef.current !== null) return;
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            stickPointerIdRef.current = e.pointerId;
            setStickActive(true);
            updateStickFromClient(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (stickPointerIdRef.current !== e.pointerId) return;
            e.preventDefault();
            updateStickFromClient(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (stickPointerIdRef.current !== e.pointerId) return;
            e.preventDefault();
            resetStick();
          }}
          onPointerCancel={(e) => {
            if (stickPointerIdRef.current !== e.pointerId) return;
            resetStick();
          }}
          className={`relative flex items-center justify-center rounded-full border-2 bg-[#091811]/90 shadow-inner transition-colors touch-none ${
            compact ? 'h-24 w-24' : 'h-32 w-32'
          } ${stickActive ? 'border-amber-400' : 'border-amber-500/35'}`}
        >
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute rounded-full border border-emerald-700/40 ${
              compact ? 'inset-2' : 'inset-3'
            }`}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1 text-[8px] font-bold text-amber-400/50"
          >
            ▲
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1 text-[8px] font-bold text-amber-400/50"
          >
            ▼
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1.5 text-[8px] font-bold text-amber-400/50"
          >
            ◀
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-1.5 text-[8px] font-bold text-amber-400/50"
          >
            ▶
          </span>

          {/* Draggable Knob */}
          <div
            className={`pointer-events-none flex items-center justify-center rounded-full border-2 border-amber-300/80 shadow-lg ${
              compact ? 'h-10 w-10' : 'h-13 w-13'
            }`}
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
              backgroundColor: stickActive ? fighterColor : '#123324',
            }}
          >
            <div
              className={`rounded-full bg-amber-100/80 ${
                compact ? 'h-3 w-3' : 'h-4 w-4'
              }`}
            />
          </div>
        </div>
        <span className="mt-1 text-[10px] font-mono-num font-semibold text-emerald-200/70">
          {playerLabel ? `${playerLabel} MOVE` : 'MOVE / AIM'}
        </span>
      </div>

      {/* Center Player Tag in Compact 2P Mode */}
      {playerLabel && (
        <div className="flex flex-col items-center justify-center text-center">
          <span
            className="font-display text-sm font-extrabold tracking-wide"
            style={{ color: fighterColor }}
          >
            {playerLabel}
          </span>
          <span className="text-[10px] font-mono-num text-emerald-200/60">
            {alive ? 'ACTIVE' : 'KO'}
          </span>
        </div>
      )}

      {/* Right: Ergonomic Action Buttons (Ability + Primary Attack) */}
      <div className={`flex items-end ${compact ? 'gap-2.5' : 'gap-3 sm:gap-4'}`}>
        {/* Special Ability Button with Cooldown Ring */}
        <div className="flex flex-col items-center">
          <button
            type="button"
            disabled={!alive}
            onPointerDown={(e) => {
              if (!alive) return;
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              abilityPointerIdRef.current = e.pointerId;
              setAbilityHeld(true);
              onAbilityChange(true);
              onAbilityTap();
            }}
            onPointerUp={(e) => {
              if (abilityPointerIdRef.current !== e.pointerId) return;
              e.preventDefault();
              abilityPointerIdRef.current = null;
              setAbilityHeld(false);
              onAbilityChange(false);
            }}
            onPointerCancel={() => {
              abilityPointerIdRef.current = null;
              setAbilityHeld(false);
              onAbilityChange(false);
            }}
            className={`relative flex items-center justify-center rounded-full border-2 transition-transform touch-none disabled:opacity-45 ${
              compact ? 'h-13 w-13' : 'h-16 w-16'
            } ${abilityHeld ? 'scale-92' : 'scale-100'} ${
              abReady
                ? 'border-amber-300 bg-emerald-500 text-emerald-950 shadow-[0_0_16px_rgba(16,185,129,0.45)]'
                : 'border-amber-500/30 bg-[#0A1C14] text-emerald-200/75'
            }`}
            style={
              !abReady && alive
                ? {
                    backgroundImage: `conic-gradient(rgba(16,185,129,0.28) ${abPct}%, rgba(10,28,20,0.95) ${abPct}%)`,
                  }
                : undefined
            }
            aria-label={playerLabel ? `${playerLabel} Special Ability` : 'Special Ability'}
          >
            <div className="flex flex-col items-center leading-none">
              <Zap className={compact ? 'h-4 w-4' : 'h-5 w-5'} aria-hidden="true" />
              <span className="mt-0.5 font-mono-num text-[9px] font-bold">
                {abReady ? 'SKILL' : `${abilityCooldown.toFixed(1)}s`}
              </span>
            </div>
          </button>
          <span className="mt-1 text-[10px] font-mono-num font-semibold text-emerald-200/60">
            ABILITY
          </span>
        </div>

        {/* Primary Attack Button */}
        <div className="flex flex-col items-center">
          <button
            type="button"
            disabled={!alive}
            onPointerDown={(e) => {
              if (!alive) return;
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              attackPointerIdRef.current = e.pointerId;
              setAttackHeld(true);
              onAttackChange(true);
              onAttackTap();
            }}
            onPointerUp={(e) => {
              if (attackPointerIdRef.current !== e.pointerId) return;
              e.preventDefault();
              attackPointerIdRef.current = null;
              setAttackHeld(false);
              onAttackChange(false);
            }}
            onPointerCancel={() => {
              attackPointerIdRef.current = null;
              setAttackHeld(false);
              onAttackChange(false);
            }}
            className={`flex items-center justify-center rounded-full border-2 transition-transform touch-none disabled:opacity-45 ${
              compact ? 'h-16 w-16' : 'h-20 w-20'
            } ${
              attackHeld
                ? 'scale-92 border-amber-200 bg-amber-400 text-emerald-950'
                : 'border-amber-400/75 bg-[#123324] text-amber-100 shadow-[0_0_18px_rgba(245,158,11,0.25)]'
            }`}
            aria-label={playerLabel ? `${playerLabel} Primary Attack` : 'Primary Attack'}
          >
            <div className="flex flex-col items-center leading-none">
              <Swords className={compact ? 'h-5 w-5' : 'h-6 w-6'} aria-hidden="true" />
              <span className="mt-1 font-mono-num text-[10px] font-extrabold">
                ATTACK
              </span>
            </div>
          </button>
          <span className="mt-1 text-[10px] font-mono-num font-semibold text-emerald-200/60">
            STRIKE
          </span>
        </div>
      </div>
    </div>
  );
}
