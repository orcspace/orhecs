import type { KeyboardEvent } from 'react';
import { ArrowRight, ArrowUpRight, Server } from 'lucide-react';
import type { ModelNode, OrchestratorInfo } from '../data/studio';

interface OrchestratorCardProps {
  orchestrator: OrchestratorInfo;
  nodes: ModelNode[];
  showIps: boolean;
  onInspect: (nodeId: string) => void;
}

/** Центральный узел топологии — оркестратор, который раздаёт задачи моделям. */
export function OrchestratorCard({ orchestrator, nodes, showIps, onInspect }: OrchestratorCardProps) {
  const activeRoutes = orchestrator.routes.filter((route) => route.active);
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const engines = nodes.filter((node) => node.engine.active).length;

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onInspect(orchestrator.id);
    }
  };

  return (
    <article
      className="orch-card node-slot node-slot-orch tint-pink"
      data-orch-card
      role="button"
      tabIndex={0}
      aria-label="Открыть чат оркестратора"
      onClick={() => onInspect(orchestrator.id)}
      onKeyDown={handleKeyDown}
    >
      <div className="card-lights festive-only" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>

      <header className="orch-head">
        <div className="node-id">
          <span className="node-dot orch-dot" aria-hidden="true" />
          <span className="node-code">{orchestrator.code}</span>
          <span className="node-name">{orchestrator.name}</span>
        </div>
        <span className="badge badge-orch-active">
          <i className="mini-pulse" aria-hidden="true" />
          ЧАТ
        </span>
      </header>

      <div className="orch-endpoint" title={showIps ? orchestrator.ipEndpoint : orchestrator.endpoint}>
        <Server size={11} />
        <span className="orch-endpoint-text">{showIps ? orchestrator.ipEndpoint : orchestrator.endpoint}</span>
        <span className="orch-db">· {orchestrator.db}</span>
      </div>

      <div className="orch-stats">
        <span>
          агенты <b>{orchestrator.routes.length}</b>
        </span>
        <i aria-hidden="true" />
        <span>
          очередь <b>{orchestrator.queue}</b>
        </span>
        <i aria-hidden="true" />
        <span>
          задачи <b>{orchestrator.callsPerMin}</b>
        </span>
      </div>

      <div className="orch-routes" aria-label="Активные маршруты оркестратора">
        {activeRoutes.map((route) => {
          const target = nodeById.get(route.targetId);
          if (!target) return null;
          return (
            <span key={route.alias} className={`orch-route tint-${target.accent}`}>
              <span className="orch-route-alias">{route.alias}</span>
              <ArrowRight size={10} aria-hidden="true" />
              <span className="orch-route-target">{target.hardware.split(/[\\/]/).pop()}</span>
            </span>
          );
        })}
      </div>

      <footer className="orch-foot">
        <span className="orch-flow-note">
          <i className="live-dot" aria-hidden="true" />
          В работе · {orchestrator.activeFlows} / {engines}
        </span>
        <span className="orch-open">
          Открыть чат <ArrowUpRight size={12} />
        </span>
      </footer>
    </article>
  );
}
