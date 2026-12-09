import { useEffect, useRef } from 'react';
import { BallFighterDef } from '../game/types';
import { drawFighterBall } from '../game/weaponRenderer';

interface FighterPortraitCanvasProps {
  fighter: BallFighterDef;
  size?: number;
  animate?: boolean;
}

export function FighterPortraitCanvas({
  fighter,
  size = 84,
  animate = false,
}: FighterPortraitCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    let rafId = 0;
    const start = performance.now();

    const renderFrame = (now: number) => {
      const t = animate ? (now - start) / 1000 : 0.4;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);

      const scale = size / 115;
      ctx.translate(size / 2, size / 2);
      ctx.scale(scale, scale);

      drawFighterBall(ctx, fighter, {
        x: 0,
        y: 0,
        radius: fighter.radius,
        aimAngle: -0.35,
        weaponAngle: t * 2.4 - 0.35,
        attackAnim: animate ? Math.max(0, Math.sin(t * 3.2)) : 0.25,
        hitFlash: 0,
        shield: 0,
        isPhased: false,
        isFrozen: false,
        isStunned: false,
        isFortress: false,
        isOverdrive: false,
        isBloodlust: false,
        isTitan: false,
        timeSlowed: false,
        spinSpeedBonus: 0,
        time: t,
      });

      ctx.restore();
      if (animate) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame(start);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [fighter, size, animate]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className="block shrink-0 pointer-events-none"
      aria-hidden="true"
    />
  );
}
