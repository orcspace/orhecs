import { useRef } from 'react';
import type { ModelNode, OrchestratorInfo } from '../data/studio';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { formatDateTime } from '../lib/format';
import { NodeCard } from './NodeCard';
import { OrchestratorCard } from './OrchestratorCard';
import { Snowman } from '../../shared/winter/Snowman';
import { TopologyWires } from './TopologyWires';

interface TopologyPanelProps {
  rootFeed?: { from: string; to: string; text: string }[];
  orchestrator: OrchestratorInfo;
  nodes: ModelNode[];
  showIps: boolean;
  updatedAt: number;
  onInspect: (nodeId: string) => void;
}

/**
 * Центральная панель: живая топология «оркестратор → модели».
 * На широких экранах — три колонки с SVG-проводами и пакетами трафика,
 * на узких — аккуратная сетка карточек без проводов.
 * Агенты одной рабочей папки собраны в общую группу-проект.
 */
export function TopologyPanel({
  rootFeed,
  orchestrator,
  nodes,
  showIps,
  updatedAt,
  onInspect,
}: TopologyPanelProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const isWide = useMediaQuery('(min-width: 1180px)');

  const folders = [...new Set(nodes.map((n) => n.hardware))];
  const group = (cwd: string) => {
    const name = cwd.split(/[\\/]/).filter(Boolean).pop() || cwd;
    return (
      <div className="projectGroup" key={cwd}>
        <div className="projectLabel" title={cwd}>
          <b>{name}</b>
          <span>{cwd}</span>
        </div>
        {nodes
          .filter((n) => n.hardware === cwd)
          .map((n) => (
            <NodeCard key={n.id} node={n} showIps={showIps} onInspect={onInspect} />
          ))}
      </div>
    );
  };
  const showFeed = folders.length === 1 || Boolean(rootFeed?.length);

  return (
    <section className="panel topology-panel" aria-labelledby="topology-title">
      <header className="topology-head">
        <div className="topology-title-wrap">
          <span className="pulse-dot" aria-hidden="true" />
          <h2 id="topology-title" className="panel-title">
            LIVE-ТОПОЛОГИЯ · АГЕНТЫ · {nodes.length}
          </h2>
        </div>

        <div className="topology-legend" aria-label="Обозначения на схеме">
          <span className="legend-item">
            <i className="legend-line is-dashed" aria-hidden="true" />
            пунктир = простой
          </span>
          <span className="legend-item">
            <i className="legend-line is-active" aria-hidden="true" />
            свечение = активный трафик
          </span>
          <span className="legend-item legend-hint">оркестратор → чат</span>
        </div>

        <div className="topology-updated">
          Обновлено {formatDateTime(new Date(updatedAt))}
          <span className="updated-sep"> · </span>
          локально
        </div>
      </header>

      <div className={`topology-canvas${isWide ? '' : ' is-compact'}`} ref={canvasRef}>
        {isWide && <TopologyWires canvasRef={canvasRef} nodes={nodes} />}

        <div className="topo-col topo-col-side topo-col-left">
          {folders.filter((_, i) => i % 2 === 0).map(group)}
        </div>

        <div className="topo-col topo-col-center">
          <Snowman variant="big" />
          <Snowman variant="small" />

          <OrchestratorCard
            orchestrator={orchestrator}
            nodes={nodes}
            showIps={showIps}
            onInspect={onInspect}
          />
        </div>

        <div className="topo-col topo-col-side topo-col-right">
          {folders.filter((_, i) => i % 2 === 1).map(group)}
          {showFeed && (
            <button
              type="button"
              className="rootFeed"
              aria-label="Открыть чат оркестратора, канал Root"
              onClick={() => onInspect(orchestrator.id)}
            >
              <strong>Root · общий канал</strong>
              {rootFeed?.length ? (
                rootFeed.map((m, i) => (
                  <span key={i}>
                    <b>
                      {m.from} → {m.to}
                    </b>
                    <em>{m.text}</em>
                  </span>
                ))
              ) : (
                <span>Ожидание сообщений</span>
              )}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
