import { useCallback, useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import type { Accent, ModelNode } from '../data/studio';

interface Point {
  x: number;
  y: number;
}

interface WirePath {
  nodeId: string;
  accent: Accent;
  active: boolean;
  d: string;
  start: Point;
  end: Point;
}

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

interface Geometry {
  width: number;
  height: number;
  paths: WirePath[];
}

interface TopologyWiresProps {
  canvasRef: RefObject<HTMLDivElement | null>;
  nodes: ModelNode[];
}

const EMPTY_GEOMETRY: Geometry = { width: 0, height: 0, paths: [] };

const round = (value: number): number => Math.round(value * 10) / 10;

function relativeBox(element: Element, canvasRect: DOMRect): Box {
  const rect = element.getBoundingClientRect();
  const left = rect.left - canvasRect.left;
  const top = rect.top - canvasRect.top;
  return {
    left,
    top,
    width: rect.width,
    height: rect.height,
    right: left + rect.width,
    bottom: top + rect.height,
  };
}

/**
 * Провода между оркестратором и моделями.
 * Координаты путей считаются по реальному положению DOM-карточек,
 * поэтому линии остаются аккуратными при любой ширине окна.
 */
export function TopologyWires({ canvasRef, nodes }: TopologyWiresProps) {
  const [geometry, setGeometry] = useState<Geometry>(EMPTY_GEOMETRY);
  const lastSignature = useRef('');

  const measure = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const canvasRect = canvas.getBoundingClientRect();
    if (canvasRect.width < 40 || canvasRect.height < 40) return;

    const orchEl = canvas.querySelector<HTMLElement>('[data-orch-card]');
    if (!orchEl) return;

    const orch = relativeBox(orchEl, canvasRect);
    const paths: WirePath[] = [];
    // Доли на стороне оркестратора считаем по порядку карточек в своей колонке,
    // иначе два агента в одной папке получали бы один и тот же порт провода.
    const leftCards = Array.from(
      canvas.querySelectorAll<HTMLElement>('.topo-col-left [data-node-card]'),
    );
    const rightCards = Array.from(
      canvas.querySelectorAll<HTMLElement>('.topo-col-right [data-node-card]'),
    );

    for (const node of nodes) {
      const cardEl = canvas.querySelector<HTMLElement>(`[data-node-card="${node.id}"]`);
      if (!cardEl) continue;

      const card = relativeBox(cardEl, canvasRect);
      const active = node.status === 'working';

      let start: Point;
      let end: Point;
      let d: string;

      if (card.right <= orch.left + 4) {
        // левая колонка: оркестратор → модель
        const index = leftCards.indexOf(cardEl);
        const ratio = (Math.max(0, index) + 1) / (leftCards.length + 1);
        start = { x: orch.left, y: orch.top + orch.height * ratio };
        end = { x: card.right, y: card.top + card.height * 0.5 };
        const dx = Math.max(44, (start.x - end.x) * 0.52);
        d = `M ${round(start.x)} ${round(start.y)} C ${round(start.x - dx)} ${round(start.y)}, ${round(end.x + dx)} ${round(end.y)}, ${round(end.x)} ${round(end.y)}`;
      } else if (card.left >= orch.right - 4) {
        // правая колонка: оркестратор → модель
        const index = rightCards.indexOf(cardEl);
        const ratio = (Math.max(0, index) + 1) / (rightCards.length + 1);
        start = { x: orch.right, y: orch.top + orch.height * ratio };
        end = { x: card.left, y: card.top + card.height * 0.5 };
        const dx = Math.max(44, (end.x - start.x) * 0.52);
        d = `M ${round(start.x)} ${round(start.y)} C ${round(start.x + dx)} ${round(start.y)}, ${round(end.x - dx)} ${round(end.y)}, ${round(end.x)} ${round(end.y)}`;
      } else {
        // нижний ряд: резервные узлы под оркестратором
        const ratio = node.id === 'vis-05' ? 0.3 : 0.7;
        start = { x: orch.left + orch.width * ratio, y: orch.bottom };
        end = { x: card.left + card.width * 0.5, y: card.top };
        const dy = Math.max(24, (end.y - start.y) * 0.58);
        d = `M ${round(start.x)} ${round(start.y)} C ${round(start.x)} ${round(start.y + dy)}, ${round(end.x)} ${round(end.y - dy)}, ${round(end.x)} ${round(end.y)}`;
      }

      paths.push({ nodeId: node.id, accent: node.accent, active, d, start, end });
    }

    const signature = `${Math.round(canvasRect.width)}x${Math.round(canvasRect.height)}|${paths
      .map((path) => `${path.nodeId}:${path.d}:${path.active}`)
      .join('|')}`;

    if (signature === lastSignature.current) return;
    lastSignature.current = signature;

    setGeometry({
      width: Math.round(canvasRect.width),
      height: Math.round(canvasRect.height),
      paths,
    });
  }, [canvasRef, nodes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let frame = 0;
    const schedule = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(measure);
    };

    schedule();

    const observer = new ResizeObserver(schedule);
    observer.observe(canvas);
    canvas.querySelectorAll('[data-node-card], [data-orch-card]').forEach((element) => observer.observe(element));

    window.addEventListener('resize', schedule);

    if (document.fonts?.ready) {
      document.fonts.ready.then(schedule).catch(() => undefined);
    }

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', schedule);
    };
  }, [canvasRef, measure]);

  const orderedPaths = [...geometry.paths].sort((a, b) => Number(a.active) - Number(b.active));
  const activePaths = orderedPaths.filter((path) => path.active);

  return (
    <>
      {geometry.width > 0 && (
        <>
          <svg
            className="topology-wires"
            width={geometry.width}
            height={geometry.height}
            viewBox={`0 0 ${geometry.width} ${geometry.height}`}
            aria-hidden="true"
            focusable="false"
          >
            {orderedPaths.map((wire, index) => (
              <g
                key={wire.nodeId}
                className={`wire tint-${wire.accent}${wire.active ? ' is-active' : ' is-idle'}${
                  wire.active && wire.accent === 'amber' ? ' is-festive' : ''
                }`}
              >
                <path className="wire-glow" d={wire.d} vectorEffect="non-scaling-stroke" />
                <path className="wire-base" d={wire.d} vectorEffect="non-scaling-stroke" />
                {wire.active && (
                  <path
                    className="wire-flow"
                    d={wire.d}
                    vectorEffect="non-scaling-stroke"
                    style={{ animationDuration: `${1.35 + (index % 3) * 0.22}s` }}
                  />
                )}
                <circle className="wire-pin" cx={wire.start.x} cy={wire.start.y} r="2.3" />
                <circle className="wire-pin" cx={wire.end.x} cy={wire.end.y} r="2.3" />
              </g>
            ))}
          </svg>

          <div className="wire-packets" aria-hidden="true">
            {activePaths.map((wire) =>
              [0, 1].map((packetIndex) => {
                const duration = 2.6 + packetIndex * 0.95 + (wire.accent === 'amber' ? 0.35 : 0);
                const delay = -(packetIndex * 1.35 + wire.nodeId.length * 0.21);
                const style = {
                  offsetPath: `path("${wire.d}")`,
                  animationDuration: `${duration}s`,
                  animationDelay: `${delay}s`,
                } as CSSProperties;

                return (
                  <span
                    key={`${wire.nodeId}-${packetIndex}`}
                    className={`wire-packet tint-${wire.accent}`}
                    style={style}
                  />
                );
              }),
            )}
          </div>
        </>
      )}
    </>
  );
}
