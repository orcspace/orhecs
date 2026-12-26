import { useId } from 'react';

interface SparklineProps {
  data: number[];
  /** CSS color, e.g. "#60a5ff" or "var(--accent)" */
  color: string;
  height?: number;
  emptyLabel?: string;
}

interface Point {
  x: number;
  y: number;
}

function smoothPath(points: Point[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

/** Мини-график активности узла для панели деталей. */
export function Sparkline({ data, color, height = 112, emptyLabel }: SparklineProps) {
  const rawId = useId();
  const gradientId = `spark-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const width = 420;
  const padX = 6;
  const padTop = 12;
  const padBottom = 8;
  const values = data.length > 0 ? data : [0];
  const maxValue = Math.max(...values, 1);
  const isEmpty = values.every((value) => value <= 0);

  const points: Point[] = values.map((value, index) => ({
    x: padX + (index / Math.max(1, values.length - 1)) * (width - padX * 2),
    y: padTop + (1 - value / maxValue) * (height - padTop - padBottom),
  }));

  const linePath = smoothPath(points);
  const lastPoint = points[points.length - 1];
  const areaPath = `${linePath} L ${lastPoint.x.toFixed(2)} ${height - padBottom} L ${points[0].x.toFixed(2)} ${height - padBottom} Z`;

  return (
    <div className="sparkline">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={isEmpty ? 'Нет активности' : 'График активности за последние 20 замеров'}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.34" />
            <stop offset="0.75" stopColor={color} stopOpacity="0.04" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75].map((ratio) => (
          <line
            key={ratio}
            x1={padX}
            x2={width - padX}
            y1={padTop + ratio * (height - padTop - padBottom)}
            y2={padTop + ratio * (height - padTop - padBottom)}
            className="spark-grid"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <line
          x1={padX}
          x2={width - padX}
          y1={height - padBottom}
          y2={height - padBottom}
          className="spark-axis"
          vectorEffect="non-scaling-stroke"
        />

        {!isEmpty && <path d={areaPath} fill={`url(#${gradientId})`} />}
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          className={isEmpty ? 'spark-line is-empty' : 'spark-line'}
        />
        {!isEmpty && lastPoint && (
          <>
            <circle cx={lastPoint.x} cy={lastPoint.y} r="7" fill={color} opacity="0.18" />
            <circle cx={lastPoint.x} cy={lastPoint.y} r="3" fill={color} stroke="#081226" strokeWidth="1.4" />
          </>
        )}
      </svg>
      {isEmpty && emptyLabel && <div className="spark-empty">{emptyLabel}</div>}
    </div>
  );
}
