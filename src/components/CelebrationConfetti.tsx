import { useEffect, useRef } from 'react';

interface CelebrationConfettiProps {
  /** Increment this number to replay a celebratory confetti burst */
  burstKey: number;
  /** Whether the confetti renders fixed across the viewport or confined to its parent container */
  contained?: boolean;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  rotation: number;
  rotationSpeed: number;
  color: string;
  opacity: number;
  tiltPhase: number;
}

const FESTIVE_COLORS = [
  '#F5D061', // Ceremonial Gold
  '#D97706', // Warm Amber Gold
  '#C8102E', // Formal Crimson
  '#FFFFFF', // Crisp White
  '#38BDF8', // Royal Sky Accent
  '#FDE68A', // Champagne Gold
];

const BURST_DURATION_MS = 4200;

export function CelebrationConfetti({
  burstKey,
  contained = false,
}: CelebrationConfettiProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (burstKey <= 0) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = contained
      ? canvas.parentElement?.getBoundingClientRect()
      : { width: window.innerWidth, height: window.innerHeight };

    const width = Math.max(320, rect?.width ?? window.innerWidth);
    const height = Math.max(320, rect?.height ?? window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const particleCount = contained ? 72 : 110;
    const particles: ConfettiParticle[] = [];

    for (let i = 0; i < particleCount; i++) {
      // Launch from left, center, and right upper cannons for festive arc
      const originChoice = i % 3;
      const startX =
        originChoice === 0
          ? width * 0.16 + (Math.random() - 0.5) * 60
          : originChoice === 1
          ? width * 0.5 + (Math.random() - 0.5) * 140
          : width * 0.84 + (Math.random() - 0.5) * 60;
      const startY = -12 - Math.random() * 60;

      const spreadVx =
        originChoice === 0
          ? 1.2 + Math.random() * 3.4
          : originChoice === 2
          ? -(1.2 + Math.random() * 3.4)
          : (Math.random() - 0.5) * 5.2;

      particles.push({
        x: startX,
        y: startY,
        vx: spreadVx,
        vy: 1.8 + Math.random() * 3.6,
        width: 6 + Math.random() * 6,
        height: 3.5 + Math.random() * 4.5,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.18,
        color: FESTIVE_COLORS[i % FESTIVE_COLORS.length],
        opacity: 0.95,
        tiltPhase: Math.random() * Math.PI * 2,
      });
    }

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const fadeProgress =
        elapsed > BURST_DURATION_MS * 0.68
          ? Math.max(
              0,
              1 -
                (elapsed - BURST_DURATION_MS * 0.68) /
                  (BURST_DURATION_MS * 0.32)
            )
          : 1;

      ctx.clearRect(0, 0, width, height);

      let anyVisible = false;
      for (const p of particles) {
        p.x += p.vx + Math.sin(elapsed * 0.004 + p.tiltPhase) * 0.55;
        p.y += p.vy;
        p.vy = Math.min(p.vy + 0.045, 5.4);
        p.vx *= 0.992;
        p.rotation += p.rotationSpeed;

        const alpha = p.opacity * fadeProgress;
        if (alpha <= 0.01 || p.y > height + 30) continue;
        anyVisible = true;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.width / 2, -p.height / 2, p.width, p.height);
        ctx.restore();
      }

      if (elapsed < BURST_DURATION_MS && anyVisible) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [burstKey, contained]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={
        contained
          ? 'pointer-events-none absolute inset-0 z-20'
          : 'pointer-events-none fixed inset-0 z-50'
      }
    />
  );
}
