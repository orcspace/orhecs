import type { CSSProperties } from 'react';

interface Star {
  x: number;
  y: number;
  size: number;
  opacity: number;
  delay: number;
  duration: number;
  color: string;
  glow: boolean;
}

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STAR_COLORS = ['#ffffff', '#dcebff', '#a9d4ff', '#ffe4b8', '#ffc7e3', '#b8fff2'];

const STARS: Star[] = (() => {
  const random = mulberry32(20261226);
  return Array.from({ length: 128 }, (_, index) => {
    const big = index % 21 === 0;
    const color = STAR_COLORS[Math.floor(random() * STAR_COLORS.length)];
    return {
      x: random() * 100,
      y: random() * 100,
      size: big ? 2.2 + random() * 1.2 : 0.8 + random() * 1.2,
      opacity: big ? 0.75 + random() * 0.25 : 0.24 + random() * 0.52,
      delay: -random() * 8,
      duration: 3.2 + random() * 5.5,
      color,
      glow: big,
    };
  });
})();

/** Декоративное звёздное небо: детерминированный набор звёзд + туманности. */
export function Starfield() {
  return (
    <div className="app-bg" aria-hidden="true">
      <div className="nebula nebula-a" />
      <div className="nebula nebula-b" />
      <div className="nebula nebula-c" />
      <div className="bg-grid" />
      <div className="stars">
        {STARS.map((star, index) => (
          <span
            key={index}
            className={`star${star.glow ? ' star-glow' : ''}`}
            style={
              {
                left: `${star.x}%`,
                top: `${star.y}%`,
                width: `${star.size}px`,
                height: `${star.size}px`,
                background: star.color,
                '--star-o': star.opacity,
                boxShadow: star.glow ? `0 0 ${6 + star.size * 2}px ${star.color}` : undefined,
                animationDelay: `${star.delay}s`,
                animationDuration: `${star.duration}s`,
              } as CSSProperties
            }
          />
        ))}
      </div>
      <div className="bg-vignette" />
    </div>
  );
}
