import { useEffect, useRef } from 'react';

interface SnowfallProps {
  enabled: boolean;
}

interface Flake {
  x: number;
  y: number;
  radius: number;
  speed: number;
  sway: number;
  swaySpeed: number;
  phase: number;
  alpha: number;
  depth: number;
}

const BASE_COUNT = 100;

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * Снегопад на canvas поверх интерфейса.
 * Не перехватывает клики и полностью останавливается при выключении снега.
 */
export function Snowfall({ enabled }: SnowfallProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!enabled || reduceMotion) {
      canvas.style.opacity = '0';
      const clearTimer = window.setTimeout(() => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }, 450);
      return () => window.clearTimeout(clearTimer);
    }

    canvas.style.opacity = '1';

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(2, window.devicePixelRatio || 1);
    let flakes: Flake[] = [];
    let raf = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const createFlake = (initial: boolean): Flake => {
      const depth = Math.random();
      const radius = 0.65 + Math.pow(depth, 1.8) * 2.35;
      return {
        x: rand(-20, width + 20),
        y: initial ? rand(-10, height) : rand(-30, -8),
        radius,
        speed: (14 + Math.pow(depth, 1.35) * 58) * rand(0.82, 1.18),
        sway: rand(5, 12) + depth * 20,
        swaySpeed: rand(0.35, 0.95),
        phase: rand(0, Math.PI * 2),
        alpha: (0.24 + depth * 0.54) * rand(0.82, 1.05),
        depth,
      };
    };

    const resize = () => {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const areaK = Math.min(2.4, Math.max(0.35, (width * height) / (1440 * 900)));
      const count = Math.round(BASE_COUNT * areaK);
      flakes = Array.from({ length: count }, () => createFlake(true));
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#eef7ff';

      const gust = 0.32 + Math.sin(elapsed * 0.24) * 0.22;

      for (const flake of flakes) {
        flake.y += flake.speed * dt;
        flake.x +=
          (Math.sin(elapsed * flake.swaySpeed + flake.phase) * flake.sway +
            gust * 27 * (0.35 + flake.depth)) *
          dt;

        if (flake.y > height + 8) {
          flake.y = -8;
          flake.x = rand(-20, width + 40);
        }
        if (flake.x > width + 12) flake.x = -12;
        if (flake.x < -12) flake.x = width + 12;

        ctx.globalAlpha = Math.max(0.08, flake.alpha * (0.86 + 0.14 * Math.sin(elapsed * 1.1 + flake.phase)));
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      raf = window.requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener('resize', resize);
    raf = window.requestAnimationFrame((now) => {
      lastTime = now;
      tick(now);
    });

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [enabled]);

  return <canvas ref={canvasRef} className="snowfall" aria-hidden="true" />;
}
