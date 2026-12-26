interface SnowmanProps {
  variant: 'big' | 'small';
  className?: string;
}

/** Аккуратный SVG-снеговик для зимней темы (не зависит от эмодзи в ОС). */
export function Snowman({ variant, className = '' }: SnowmanProps) {
  const bodyGradient = `snowman-body-${variant}`;

  return (
    <svg
      className={`snowman snowman-${variant} festive-only ${className}`.trim()}
      viewBox="0 -6 100 132"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={bodyGradient} cx="36%" cy="28%" r="82%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.52" stopColor="#e8f3ff" />
          <stop offset="1" stopColor="#9fbde8" />
        </radialGradient>
      </defs>

      {/* тень на снегу */}
      <ellipse cx="50" cy="117" rx="34" ry="6.5" fill="rgba(142, 196, 255, 0.18)" />

      {/* руки-веточки */}
      <g stroke="#c89865" strokeWidth="2.6" strokeLinecap="round" fill="none">
        <path d="M31 71 L12 59 M14 60 L7 51 M16 61 L7 64" />
        <path d="M69 71 L88 59 M86 60 L93 51 M84 61 L93 64" />
      </g>

      {/* туловище */}
      <circle cx="50" cy="91" r="25" fill={`url(#${bodyGradient})`} />
      <circle cx="50" cy="64" r="17.5" fill={`url(#${bodyGradient})`} />
      <circle cx="50" cy="41" r="13.5" fill={`url(#${bodyGradient})`} />

      {/* пуговицы */}
      <circle cx="50" cy="80" r="2.1" fill="#14233f" />
      <circle cx="50" cy="91" r="2.1" fill="#14233f" />
      <circle cx="50" cy="102" r="2.1" fill="#14233f" />

      {/* шарф */}
      <path d="M36 53 Q50 62 64 53 L65 59 Q50 68 35 59 Z" fill="#e8455f" />
      <path d="M59 58 L67 59 L72 80 L64 81 Z" fill="#d43550" />
      <path d="M64 73 L71 77 M65 78 L72 82" stroke="#ffd36b" strokeWidth="2" strokeLinecap="round" />

      {/* лицо */}
      <circle cx="44.5" cy="38.5" r="2.2" fill="#14233f" />
      <circle cx="55.5" cy="38.5" r="2.2" fill="#14233f" />
      <circle cx="45.4" cy="37.8" r="0.7" fill="#ffffff" />
      <circle cx="56.4" cy="37.8" r="0.7" fill="#ffffff" />
      <path d="M50 42 L67 46 L50 49.5 Z" fill="#ff9838" />
      <circle cx="41.5" cy="45.5" r="2.1" fill="rgba(255, 122, 144, 0.5)" />
      <circle cx="58.5" cy="45.5" r="2.1" fill="rgba(255, 122, 144, 0.5)" />
      <g fill="#14233f">
        <circle cx="44" cy="48.6" r="1.25" />
        <circle cx="47.4" cy="50.8" r="1.25" />
        <circle cx="51" cy="51.4" r="1.25" />
        <circle cx="54.6" cy="50.4" r="1.25" />
        <circle cx="57.4" cy="48.2" r="1.25" />
      </g>

      {/* цилиндр */}
      <rect x="30" y="16.5" width="40" height="5.5" rx="2.75" fill="#101a2f" />
      <rect x="37" y="-4" width="26" height="22.5" rx="4" fill="#13203a" />
      <rect x="37" y="9.5" width="26" height="5.5" fill="#e8455f" />
      <path d="M45 -1.5 C47 -4 50 -3.5 51 -1.6 C53 -4.2 57 -3 57 0.4 L57 3 L45 3 Z" fill="#f4f9ff" />
    </svg>
  );
}
