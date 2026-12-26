import type { KeyboardEvent } from 'react';
import { ArrowUpRight, RotateCcw } from 'lucide-react';
import type { ModelNode } from '../data/studio';

interface NodeCardProps {
  node: ModelNode;
  showIps: boolean;
  onInspect: (nodeId: string) => void;
}

/**
 * Карточка модели-воркера в топологии.
 * Вся карточка кликабельна и открывает панель деталей узла.
 */
export function NodeCard({ node, onInspect }: NodeCardProps) {
  const session = node.session;
  const failed = node.status === 'error';

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onInspect(node.id);
    }
  };

  return (
    <article
      className={`node-card node-slot node-slot-${node.id} tint-${node.accent} status-${node.status}${
        node.status === 'standby' ? ' is-standby' : ''
      }`}
      data-node-card={node.id}
      role="button"
      tabIndex={0}
      aria-label={`Открыть детали узла ${node.code} ${node.name}${failed ? ', ошибка выполнения' : ''}`}
      onClick={() => onInspect(node.id)}
      onKeyDown={handleKeyDown}
    >
      <div className="card-lights festive-only" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>

      <header className="node-head">
        <div className="node-id">
          <span className="node-dot" aria-hidden="true" />
          <span className="node-name">{node.name}</span>
        </div>
        <div className="node-badges">
          <span className={`badge badge-status badge-${node.status}`}>{session.detail}</span>
        </div>
      </header>
      <div className="agentGoal" title={session.title}>
        {session.title}
      </div>
      {node.error && (
        <div className="agentError" role="status" title={node.error}>
          {node.error}
        </div>
      )}
      <footer className="node-foot">
        <span>
          {node.engine.model} · {node.engine.quant}
        </span>
        <span className="inspect-btn">
          {failed ? (
            <>
              Повторить <RotateCcw size={12} />
            </>
          ) : (
            <>
              Написать <ArrowUpRight size={12} />
            </>
          )}
        </span>
      </footer>
    </article>
  );
}
