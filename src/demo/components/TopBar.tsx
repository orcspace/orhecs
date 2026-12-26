export interface FleetCounts {
  working: number;
  active: number;
  errors: number;
  standby: number;
  offline: number;
  engines: number;
  flows: number;
}

interface TopBarProps {
  counts: FleetCounts;
}

/** Верхняя строка: название студии, сводка по флоту и пометка демо-режима. */
export function TopBar({ counts }: TopBarProps) {
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-name">AGENT SPACE</span>
        <span className="brand-sub">FLEET WIRING</span>
      </div>

      <div className="topbar-status" aria-label="Сводка по флоту">
        <span className="status-item">
          <i className="sdot sdot-working" />
          {counts.working} в работе
        </span>
        <span className="status-item">
          <i className="sdot sdot-active" />
          {counts.active} активны
        </span>
        {counts.errors > 0 && (
          <span className="status-item status-errors" role="status">
            <i className="sdot sdot-error" />
            {counts.errors} ошибок
          </span>
        )}
        <span className="status-item">
          <i className="sdot sdot-standby" />
          {counts.standby} в резерве
        </span>
        <span className="status-item">
          <i className="sdot sdot-offline" />
          {counts.offline} офлайн
        </span>
        <span className="status-divider" aria-hidden="true" />
        <span className="status-item status-engines">
          <i className="sdot sdot-engine" />
          Агенты · {counts.engines}
        </span>
        <span className="status-item status-flows">
          <i className="sdot sdot-flow" />
          Потоки · {counts.flows}
        </span>
      </div>

      <div className="topbar-spacer" />

      <div className="demo-chip">
        <span className="live-dot" />
        <span className="demo-chip-text">ROOT</span>
      </div>
    </header>
  );
}
