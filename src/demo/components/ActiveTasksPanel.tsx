import type { KeyboardEvent } from 'react';
import type { ModelNode } from '../data/studio';

interface ActiveTasksPanelProps {
  nodes: ModelNode[];
  showIps: boolean;
  onInspect: (nodeId: string) => void;
}

function endpointLabel(node: ModelNode, showIps: boolean): string {
  if (showIps) return `${node.ip}${node.engine.port}`;
  const engineShort = node.engine.name.replace(/\s*\(.*?\)\s*/g, '').trim().toLowerCase().replace(/\s+/g, '');
  return `${engineShort}${node.engine.port}`;
}

function activateOnKey(event: KeyboardEvent<HTMLTableRowElement>, action: () => void) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    action();
  }
}

/** Левая нижняя панель: активные и поставленные в очередь сессии по всем узлам. */
export function ActiveTasksPanel({ nodes, showIps, onInspect }: ActiveTasksPanelProps) {
  const tasks = nodes.filter((node) => node.session.state !== 'standby');

  return (
    <section className="panel table-panel" aria-labelledby="tasks-title">
      <header className="panel-head">
        <h2 id="tasks-title" className="panel-title">
          АКТИВНЫЕ ЗАДАЧИ И СЕССИИ <span className="panel-title-dim">(ВСЕ УЗЛЫ)</span>
        </h2>
        <span className="panel-sub">кэш 20 с · клик по строке откроет узел</span>
      </header>

      <div className="table-scroll">
        <table className="data-table tasks-table">
          <thead>
            <tr>
              <th scope="col">УЗЕЛ</th>
              <th scope="col">АГЕНТ</th>
              <th scope="col">ЗАДАЧА / СЕССИЯ</th>
              <th scope="col">МОДЕЛЬ И ЭНДПОИНТ</th>
              <th scope="col">ТОКЕНЫ / КЭШ</th>
              <th scope="col">ВОЗРАСТ</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((node) => {
              const inspect = () => onInspect(node.id);
              return (
                <tr
                  key={node.id}
                  className="data-row"
                  tabIndex={0}
                  aria-label={`Открыть узел ${node.code} ${node.name}`}
                  onClick={inspect}
                  onKeyDown={(event) => activateOnKey(event, inspect)}
                >
                  <td>
                    <span className={`node-pill tint-${node.accent}`}>{node.code}</span>
                  </td>
                  <td className="cell-harness">{node.harness}</td>
                  <td className="cell-task">
                    <span className="task-title" title={`${node.session.title} — ${node.session.detail}`}>
                      {node.session.title}
                    </span>
                  </td>
                  <td className="cell-model">
                    <span className="model-name" title={`${node.engine.model} @ ${node.engine.endpoint}`}>
                      {node.engine.model}
                    </span>
                    <span className="model-host"> @ {endpointLabel(node, showIps)}</span>
                  </td>
                  <td className="cell-tokens">{node.session.tokensLabel}</td>
                  <td className="cell-age">{node.session.age}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
