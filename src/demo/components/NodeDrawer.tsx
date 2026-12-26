import { useEffect, useRef, type RefObject } from 'react';
import {
  Activity,
  ArrowRight,
  Cpu,
  Database,
  MapPin,
  Server,
  X,
} from 'lucide-react';
import {
  ORCH_ID,
  type ModelNode,
  type NodeStatus,
  type OrchestratorInfo,
} from '../data/studio';
import { ACCENTS, type AccentKey } from '../lib/accent';
import { Sparkline } from './Sparkline';

interface NodeDrawerProps {
  targetId: string | null;
  orchestrator: OrchestratorInfo;
  nodes: ModelNode[];
  showIps: boolean;
  onClose: () => void;
  onSelectNode: (nodeId: string) => void;
}

const STATUS_LABEL: Record<NodeStatus, string> = {
  working: 'WORKING',
  active: 'ACTIVE',
  standby: 'STANDBY',
  error: 'ERROR',
};

interface Kpi {
  label: string;
  value: string;
  hint: string;
}

function workerKpis(node: ModelNode): Kpi[] {
  if (node.status === 'standby') {
    return [
      { label: 'Режим', value: 'резерв', hint: `маршрут ${node.routeAlias}` },
      { label: 'SSH', value: `${node.sshMs} мс`, hint: 'узел на связи' },
      { label: 'Задач сегодня', value: '0', hint: 'движок не запущен' },
      { label: 'Ср. ответ', value: '—', hint: 'нет замеров' },
    ];
  }

  return [
    { label: 'Скорость', value: `${node.engine.speed} t/s`, hint: 'генерация сейчас' },
    { label: 'Кэш промпта', value: `${node.engine.cache}%`, hint: `контекст ${node.engine.ctx}` },
    { label: 'Задач сегодня', value: `${node.tasksToday}`, hint: `${node.tokensTodayK}K токенов` },
    { label: 'Ср. ответ', value: `${node.avgLatencyMs} мс`, hint: `успех ${node.successRate}%` },
  ];
}

function orchestratorKpis(orchestrator: OrchestratorInfo): Kpi[] {
  return [
    { label: 'Вызовов / мин', value: `${orchestrator.callsPerMin}`, hint: 'за последние 5 минут' },
    { label: 'Очередь', value: `${orchestrator.queue}`, hint: 'задачи ждут движок' },
    { label: 'Ср. ответ', value: `${orchestrator.avgLatencyMs} мс`, hint: 'маршрут + сеть' },
    { label: 'Успех', value: `${orchestrator.successRate}%`, hint: `${orchestrator.tasksToday} задач сегодня` },
  ];
}

/**
 * Правая выдвижная панель с деталями узла или оркестратора.
 * Закрывается по Esc, клику по фону и кнопке; фокус остаётся внутри панели.
 */
export function NodeDrawer({ targetId, orchestrator, nodes, showIps, onClose, onSelectNode }: NodeDrawerProps) {
  const drawerRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const isOpen = targetId !== null;
  const isOrch = targetId === ORCH_ID;
  const node = !isOrch && targetId ? nodes.find((item) => item.id === targetId) ?? null : null;
  const available = isOrch || node !== null;

  // Блокировка прокрутки страницы, пока открыта панель.
  useEffect(() => {
    if (!isOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  // Esc + удержание фокуса внутри панели.
  useEffect(() => {
    if (!isOpen) return undefined;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;

      const root = drawerRef.current;
      if (!root) return;
      const focusable = Array.from(
        root.querySelectorAll<HTMLElement>('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'),
      ).filter((element) => element.offsetParent !== null);

      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  // При смене узла возвращаем скролл наверх и отдаём фокус кнопке закрытия.
  useEffect(() => {
    if (!isOpen) return;
    bodyRef.current?.scrollTo({ top: 0 });
    const frame = window.requestAnimationFrame(() => closeButtonRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [isOpen, targetId]);

  if (!isOpen || !available) return null;

  const accentKey: AccentKey = isOrch ? 'pink' : node!.accent;
  const accentHex = ACCENTS[accentKey].hex;

  return (
    <div className="drawer-root">
      <div className="drawer-scrim" onClick={onClose} aria-hidden="true" />

      <aside
        ref={drawerRef}
        className={`node-drawer tint-${accentKey}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
      >
        {isOrch ? (
          <OrchestratorDrawerContent
            orchestrator={orchestrator}
            nodes={nodes}
            showIps={showIps}
            onClose={onClose}
            closeButtonRef={closeButtonRef}
            bodyRef={bodyRef}
            onSelectNode={onSelectNode}
            accentHex={accentHex}
          />
        ) : (
          <WorkerDrawerContent
            node={node!}
            showIps={showIps}
            onClose={onClose}
            closeButtonRef={closeButtonRef}
            bodyRef={bodyRef}
            accentHex={accentHex}
          />
        )}
      </aside>
    </div>
  );
}

/* ─────────────────────────── Содержимое: модель ─────────────────────────── */

interface WorkerDrawerContentProps {
  node: ModelNode;
  showIps: boolean;
  onClose: () => void;
  closeButtonRef: RefObject<HTMLButtonElement | null>;
  bodyRef: RefObject<HTMLDivElement | null>;
  accentHex: string;
}

function WorkerDrawerContent({ node, showIps, onClose, closeButtonRef, bodyRef, accentHex }: WorkerDrawerContentProps) {
  const isStandby = node.status === 'standby';
  const kpis = workerKpis(node);
  const engine = node.engine;
  const session = node.session;

  return (
    <>
      <header className="drawer-head">
        <div className="drawer-head-main">
          <div className="drawer-eyebrow">
            <Cpu size={12} />
            Модель · {node.role}
          </div>
          <div className="drawer-title-row">
            <h2 id="drawer-title" className="drawer-title">
              <span className="drawer-code">{node.code}</span> {node.name}
            </h2>
            <span className={`badge badge-status badge-${node.status}`}>{STATUS_LABEL[node.status]}</span>
          </div>
          <div className="drawer-subline">
            <span className="badge badge-harness">{node.harness}</span>
            <span className="drawer-sub-text">
              маршрут <b>{node.routeAlias}</b> · {node.location}
            </span>
          </div>
        </div>
        <button ref={closeButtonRef} type="button" className="icon-btn" onClick={onClose} aria-label="Закрыть панель узла">
          <X size={18} />
        </button>
      </header>

      <div className="drawer-body" ref={bodyRef}>
        <div className="kpi-grid">
          {kpis.map((kpi) => (
            <div key={kpi.label} className="kpi-tile">
              <span className="kpi-label">{kpi.label}</span>
              <span className="kpi-value">{kpi.value}</span>
              <span className="kpi-hint">{kpi.hint}</span>
            </div>
          ))}
        </div>

        <section className="drawer-card">
          <div className="drawer-card-head">
            <h3 className="drawer-card-title">
              <Activity size={13} />
              {isStandby ? 'Активность узла' : 'Скорость генерации'}
            </h3>
            <span className="drawer-card-value">
              {isStandby ? '0 t/s' : `${engine.speed} t/s`}
            </span>
          </div>
          <Sparkline
            data={node.timeline}
            color={isStandby ? '#64748b' : accentHex}
            emptyLabel="Узел в резерве — активности нет"
          />
          <div className="chart-foot">
            <span>последние 20 замеров</span>
            <span>пик {Math.max(...node.timeline)} t/s</span>
          </div>
        </section>

        <section className="drawer-card">
          <div className="drawer-card-head">
            <h3 className="drawer-card-title">
              <Server size={13} />
              Движок
            </h3>
            <span className={`engine-state${isStandby ? ' is-idle' : ''}`}>
              {isStandby ? 'STANDBY' : 'ACTIVE'}
            </span>
          </div>

          <div className="engine-detail-model">
            <span className="engine-detail-name">{engine.model}</span>
            <span className="engine-quant">{engine.quant}</span>
          </div>

          <dl className="kv-grid">
            <div>
              <dt>Движок</dt>
              <dd>
                {engine.name} {engine.port}
              </dd>
            </div>
            <div>
              <dt>Контекст</dt>
              <dd>{engine.ctx}</dd>
            </div>
            <div className="span-2">
              <dt>Эндпоинт</dt>
              <dd className="mono-url">{showIps ? engine.ipEndpoint : engine.endpoint}</dd>
            </div>
            <div>
              <dt>Кэш промпта</dt>
              <dd>{isStandby ? '—' : `${engine.cache}%`}</dd>
            </div>
            <div>
              <dt>Среда</dt>
              <dd>{engine.runtime}</dd>
            </div>
          </dl>
        </section>

        <section className="drawer-card">
          <div className="drawer-card-head">
            <h3 className="drawer-card-title">Сессия и задача</h3>
            <span className={`session-badge state-${session.state}`}>{session.badge}</span>
          </div>
          <div className="drawer-task-title">{session.title}</div>
          <div className="drawer-task-detail">
            {session.detail}
            {session.age !== '—' && <span> · {session.age}</span>}
          </div>
          {node.note && <p className="drawer-note">{node.note}</p>}
          <div className="drawer-task-meta">
            <span>
              Агент: <b>{node.harness}</b>
            </span>
            <span>
              Маршрут: <b>{node.routeAlias}</b>
            </span>
            <span>
              Токены / кэш: <b>{session.tokensLabel}</b>
            </span>
          </div>
        </section>

        <section className="drawer-card">
          <div className="drawer-card-head">
            <h3 className="drawer-card-title">
              <Cpu size={13} />
              Железо и сеть
            </h3>
            <span className="drawer-card-tag">{node.location}</span>
          </div>
          <dl className="kv-grid">
            <div className="span-2">
              <dt>Ускоритель и память</dt>
              <dd>{node.hardware}</dd>
            </div>
            <div>
              <dt>Занято RAM</dt>
              <dd>{node.ramNote}</dd>
            </div>
            <div>
              <dt>IP-адрес</dt>
              <dd className="mono-url">{showIps ? node.ip : `скрыт · ${node.id}.lab`}</dd>
            </div>
            <div>
              <dt>SSH</dt>
              <dd>{node.sshMs} мс</dd>
            </div>
            <div>
              <dt>Надёжность</dt>
              <dd>{node.successRate}%</dd>
            </div>
          </dl>
        </section>
      </div>

      <footer className="drawer-foot">
        <span className="drawer-foot-note">демо-данные · мок-слой фронтенда</span>
        <button type="button" className="btn-primary" onClick={onClose}>
          Закрыть
        </button>
      </footer>
    </>
  );
}

/* ───────────────────────── Содержимое: оркестратор ───────────────────────── */

interface OrchestratorDrawerContentProps {
  orchestrator: OrchestratorInfo;
  nodes: ModelNode[];
  showIps: boolean;
  onClose: () => void;
  closeButtonRef: RefObject<HTMLButtonElement | null>;
  bodyRef: RefObject<HTMLDivElement | null>;
  onSelectNode: (nodeId: string) => void;
  accentHex: string;
}

function OrchestratorDrawerContent({
  orchestrator,
  nodes,
  showIps,
  onClose,
  closeButtonRef,
  bodyRef,
  onSelectNode,
  accentHex,
}: OrchestratorDrawerContentProps) {
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const activeRoutes = orchestrator.routes.filter((route) => route.active);
  const kpis = orchestratorKpis(orchestrator);

  return (
    <>
      <header className="drawer-head">
        <div className="drawer-head-main">
          <div className="drawer-eyebrow">
            <Server size={12} />
            Центральный узел · оркестратор
          </div>
          <div className="drawer-title-row">
            <h2 id="drawer-title" className="drawer-title">
              <span className="drawer-code">{orchestrator.code}</span> {orchestrator.name}
            </h2>
            <span className="badge badge-orch-active">
              <i className="mini-pulse" aria-hidden="true" />
              ACTIVE
            </span>
          </div>
          <p className="drawer-subtitle">
            {orchestrator.subtitle}: разбирает задачу, выбирает модель и собирает ответ. {orchestrator.routes.length}{' '}
            маршрутов, {activeRoutes.length} в работе прямо сейчас.
          </p>
        </div>
        <button ref={closeButtonRef} type="button" className="icon-btn" onClick={onClose} aria-label="Закрыть пульт оркестратора">
          <X size={18} />
        </button>
      </header>

      <div className="drawer-body" ref={bodyRef}>
        <div className="kpi-grid">
          {kpis.map((kpi) => (
            <div key={kpi.label} className="kpi-tile">
              <span className="kpi-label">{kpi.label}</span>
              <span className="kpi-value">{kpi.value}</span>
              <span className="kpi-hint">{kpi.hint}</span>
            </div>
          ))}
        </div>

        <section className="drawer-card">
          <div className="drawer-card-head">
            <h3 className="drawer-card-title">
              <Activity size={13} />
              Вызовы моделей
            </h3>
            <span className="drawer-card-value">{orchestrator.callsPerMin} выз./мин</span>
          </div>
          <Sparkline data={orchestrator.timeline} color={accentHex} />
          <div className="chart-foot">
            <span>последние 20 замеров</span>
            <span>пик {Math.max(...orchestrator.timeline)} выз./мин</span>
          </div>
        </section>

        <section className="drawer-card">
          <div className="drawer-card-head">
            <h3 className="drawer-card-title">Маршруты и политики</h3>
            <span className="drawer-card-tag">нажмите на маршрут, чтобы открыть модель</span>
          </div>

          <div className="route-list">
            {orchestrator.routes.map((route) => {
              const target = nodeById.get(route.targetId);
              if (!target) return null;
              return (
                <button
                  key={route.alias}
                  type="button"
                  className={`route-row tint-${target.accent}${route.active ? '' : ' is-idle'}`}
                  onClick={() => onSelectNode(route.targetId)}
                  aria-label={`Открыть модель ${target.code} ${target.name} по маршруту ${route.alias}`}
                >
                  <span className="route-row-top">
                    <span className="route-alias">{route.alias}</span>
                    <ArrowRight size={12} aria-hidden="true" />
                    <span className={`node-pill tint-${target.accent}`}>{target.code}</span>
                    <span className="route-target-name">{target.name}</span>
                    <span className={`route-share${route.active ? '' : ' is-idle'}`}>
                      {route.active ? `${route.share}%` : 'резерв'}
                    </span>
                  </span>
                  <span className="route-row-bottom">
                    <span className="route-policy">{route.policy}</span>
                    <span className="route-model">{route.model}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="drawer-card">
          <div className="drawer-card-head">
            <h3 className="drawer-card-title">
              <Server size={13} />
              Контроллер
            </h3>
            <span className="drawer-card-tag">v{orchestrator.version}</span>
          </div>
          <dl className="kv-grid">
            <div className="span-2">
              <dt>Эндпоинт</dt>
              <dd className="mono-url">{showIps ? orchestrator.ipEndpoint : orchestrator.endpoint}</dd>
            </div>
            <div>
              <dt>Хранилище</dt>
              <dd>
                <Database size={11} className="inline-ico" /> {orchestrator.db}
              </dd>
            </div>
            <div>
              <dt>Runtime</dt>
              <dd>{orchestrator.runtime}</dd>
            </div>
            <div>
              <dt>IP-адрес</dt>
              <dd className="mono-url">{showIps ? orchestrator.ip : `скрыт · orchestrator.lab`}</dd>
            </div>
            <div>
              <dt>Размещение</dt>
              <dd>
                <MapPin size={11} className="inline-ico" /> {orchestrator.location}
              </dd>
            </div>
            <div>
              <dt>Задач сегодня</dt>
              <dd>{orchestrator.tasksToday}</dd>
            </div>
            <div>
              <dt>Токенов сегодня</dt>
              <dd>{orchestrator.tokensTodayK}K</dd>
            </div>
          </dl>
        </section>
      </div>

      <footer className="drawer-foot">
        <span className="drawer-foot-note">демо-данные · мок-слой фронтенда</span>
        <button type="button" className="btn-primary" onClick={onClose}>
          Закрыть
        </button>
      </footer>
    </>
  );
}
