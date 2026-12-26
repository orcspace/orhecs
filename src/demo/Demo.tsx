import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getInitialSnapshot, refreshSnapshot, type StudioSnapshot } from './api/studio';
import { ActiveTasksPanel } from './components/ActiveTasksPanel';
import { ControlBar } from './components/ControlBar';
import { NodeDrawer } from './components/NodeDrawer';
import { RouterLogPanel } from './components/RouterLogPanel';
import { Snowfall } from '../shared/winter/Snowfall';
import { Starfield } from '../shared/winter/Starfield';
import { Toast } from './components/Toast';
import { TopBar, type FleetCounts } from './components/TopBar';
import { TopologyPanel } from './components/TopologyPanel';
import type { ThemeMode } from './types/ui';

interface ToastState {
  id: number;
  text: string;
  tone: 'success' | 'info';
}

export default function Demo() {
  const [snapshot, setSnapshot] = useState<StudioSnapshot>(() => getInitialSnapshot());
  const [refreshing, setRefreshing] = useState(false);
  const [freshTrafficId, setFreshTrafficId] = useState<number | null>(null);

  const [snow, setSnow] = useState(true);
  const [showIps, setShowIps] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>('winter');

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: ToastState['tone'] = 'success') => {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), text, tone });
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  const counts = useMemo<FleetCounts>(() => {
    const { nodes, orchestrator } = snapshot;
    return {
      working: nodes.filter((node) => node.status === 'working').length,
      active: nodes.filter((node) => node.status === 'active').length + (orchestrator.status === 'active' ? 1 : 0),
      standby: nodes.filter((node) => node.status === 'standby').length,
      errors: 0,
      offline: 0,
      engines: nodes.filter((node) => node.engine.active).length,
      flows: nodes.filter((node) => node.status === 'working' || node.status === 'active').length,
    };
  }, [snapshot]);

  /* ───────────────────────────── Действия ───────────────────────────── */

  const handleRefresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const patch = await refreshSnapshot(snapshot, Date.now());
      setSnapshot((previous) => ({ ...previous, ...patch }));
      setFreshTrafficId(patch.traffic[0]?.id ?? null);
      showToast('Данные обновлены · в журнал добавлен свежий вызов');
    } finally {
      setRefreshing(false);
    }
  }, [refreshing, snapshot, showToast]);

  const handleToggleSnow = useCallback(() => {
    const next = !snow;
    setSnow(next);
    showToast(next ? 'Снегопад и зимние огни включены' : 'Снегопад и зимние огни выключены', 'info');
  }, [snow, showToast]);

  const handleToggleIps = useCallback(() => {
    const next = !showIps;
    setShowIps(next);
    showToast(next ? 'IP-адреса узлов раскрыты' : 'IP-адреса узлов скрыты', 'info');
  }, [showIps, showToast]);

  const handleInspect = useCallback((nodeId: string) => {
    setSelectedNodeId(nodeId);
  }, []);

  const handleCloseDrawer = useCallback(() => setSelectedNodeId(null), []);

  /* ─────────────────────── Горячие клавиши R / S ─────────────────────── */

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      // Пока открыта панель узла, горячие клавиши не перехватываем.
      if (selectedNodeId) return;

      const key = event.key.toLowerCase();
      if (key === 'r') {
        event.preventDefault();
        void handleRefresh();
      } else if (key === 's' && !event.repeat) {
        event.preventDefault();
        handleToggleSnow();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRefresh, handleToggleSnow, selectedNodeId]);

  /* ───────────────────────────── Разметка ───────────────────────────── */

  return (
    <div
      className={`app theme-${theme}${snow ? '' : ' snow-off'}`}
      data-theme={theme}
    >
      <Starfield />

      <div className="workspace">
        <TopBar counts={counts} />

        <ControlBar
          refreshing={refreshing}
          snow={snow}
          showIps={showIps}
          theme={theme}
          onRefresh={() => void handleRefresh()}
          onToggleSnow={handleToggleSnow}
          onToggleIps={handleToggleIps}
          onThemeChange={setTheme}
        />

        <main className="dashboard">
          <TopologyPanel
            orchestrator={snapshot.orchestrator}
            nodes={snapshot.nodes}
            showIps={showIps}
            updatedAt={snapshot.updatedAt}
            onInspect={handleInspect}
          />

          <section className="bottom-grid" aria-label="Задачи, сессии и журнал оркестратора">
            <ActiveTasksPanel nodes={snapshot.nodes} showIps={showIps} onInspect={handleInspect} />
            <RouterLogPanel
              orchestrator={snapshot.orchestrator}
              nodes={snapshot.nodes}
              traffic={snapshot.traffic}
              freshId={freshTrafficId}
              onInspect={handleInspect}
            />
          </section>
        </main>
      </div>

      <Snowfall enabled={snow} />

      <NodeDrawer
        targetId={selectedNodeId}
        orchestrator={snapshot.orchestrator}
        nodes={snapshot.nodes}
        showIps={showIps}
        onClose={handleCloseDrawer}
        onSelectNode={handleInspect}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

