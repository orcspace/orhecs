import type { KeyboardEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { ORCH_ID, type ModelNode, type OrchestratorInfo, type TrafficRow } from '../data/studio';
import { useNow } from '../hooks/useNow';
import { formatAge } from '../lib/format';

interface RouterLogPanelProps {
  orchestrator: OrchestratorInfo;
  nodes: ModelNode[];
  traffic: TrafficRow[];
  freshId: number | null;
  onInspect: (nodeId: string) => void;
}

interface EndpointInfo {
  label: string;
  tint: string;
}

function activateOnKey(event: KeyboardEvent<HTMLTableRowElement>, action: () => void) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    action();
  }
}

/** Правая нижняя панель: журнал межузловых вызовов оркестратора. */
export function RouterLogPanel({ orchestrator, nodes, traffic, freshId, onInspect }: RouterLogPanelProps) {
  const now = useNow(1000);
  const endpointById = new Map<string, EndpointInfo>();
  endpointById.set(ORCH_ID, { label: 'ORCH', tint: 'tint-pink' });
  for (const node of nodes) {
    endpointById.set(node.id, { label: node.code, tint: `tint-${node.accent}` });
  }

  return (
    <section className="panel table-panel" aria-labelledby="log-title">
      <header className="panel-head">
        <h2 id="log-title" className="panel-title">
          ЖУРНАЛ ОРКЕСТРАТОРА <span className="panel-title-dim">· ТРАФИК</span>
        </h2>
        <span className="panel-sub">Postgres SpawnLogs · без синтетических пингов</span>
      </header>

      <div className="table-scroll">
        <table className="data-table log-table">
          <thead>
            <tr>
              <th scope="col">ВОЗРАСТ</th>
              <th scope="col">ВЫЗОВ</th>
              <th scope="col">АЛИАС / МОДЕЛЬ</th>
              <th scope="col">ТОКЕНЫ IN / OUT</th>
              <th scope="col">СКОРОСТЬ</th>
            </tr>
          </thead>
          <tbody>
            {traffic.map((row) => {
              const caller = endpointById.get(row.callerId) ?? { label: row.callerId.toUpperCase(), tint: 'tint-slate' };
              const target = endpointById.get(row.targetId) ?? { label: row.targetId.toUpperCase(), tint: 'tint-slate' };
              const ageSec = Math.max(0, Math.floor((now - row.createdAt) / 1000));
              const inspect = () => onInspect(row.targetId);

              return (
                <tr
                  key={row.id}
                  className={`data-row log-row${row.id === freshId ? ' is-fresh' : ''}`}
                  tabIndex={0}
                  aria-label={`Открыть узел ${target.label}: вызов ${row.alias}`}
                  title={`${row.alias} · ${row.model} → ${target.label} · открыть узел`}
                  onClick={inspect}
                  onKeyDown={(event) => activateOnKey(event, inspect)}
                >
                  <td className="cell-age">{formatAge(ageSec)}</td>
                  <td className="cell-call">
                    <div className="call-cell">
                      <span className={`node-pill node-pill-call ${caller.tint}`}>{caller.label}</span>
                      <ArrowRight size={11} className="call-arrow" aria-hidden="true" />
                      <span className={`node-pill node-pill-call ${target.tint}`}>{target.label}</span>
                    </div>
                  </td>
                  <td className="cell-alias">
                    <span className="log-alias">{row.alias}</span>
                    <span className="log-model"> · {row.model}</span>
                  </td>
                  <td className="cell-tokens-cell">
                    <span className="tok-in">{row.tokensIn}</span> <span className="tok-dir">in</span>
                    <span className="tok-sep"> / </span>
                    <span className="tok-out">{row.tokensOut}</span> <span className="tok-dir">out</span>
                  </td>
                  <td className="cell-speed">{row.speed} t/s</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <span className="sr-only" aria-live="polite">
        Записей в журнале: {traffic.length}. Роутер {orchestrator.endpoint}
      </span>
    </section>
  );
}
