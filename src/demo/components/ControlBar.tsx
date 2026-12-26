import { ChevronDown, Eye, EyeOff, Palette, RefreshCw, Snowflake } from 'lucide-react';
import type { ThemeMode } from '../types/ui';

interface ControlBarProps {
  refreshing: boolean;
  snow: boolean;
  showIps: boolean;
  theme: ThemeMode;
  onRefresh: () => void;
  onToggleSnow: () => void;
  onToggleIps: () => void;
  onThemeChange: (theme: ThemeMode) => void;
}

/** Панель быстрых действий: обновление, снег, IP и тема. */
export function ControlBar({
  refreshing,
  snow,
  showIps,
  theme,
  onRefresh,
  onToggleSnow,
  onToggleIps,
  onThemeChange,
}: ControlBarProps) {
  return (
    <div className="controlbar" role="toolbar" aria-label="Управление видом">
      <button
        type="button"
        className={`ctl-btn ctl-primary${refreshing ? ' is-busy' : ''}`}
        onClick={onRefresh}
        disabled={refreshing}
        title="Обновить данные (R)"
      >
        <RefreshCw size={13} className={refreshing ? 'spin' : undefined} />
        <span>{refreshing ? 'Обновляю…' : 'Обновить'}</span>
      </button>

      <button
        type="button"
        className={`ctl-btn ctl-toggle${snow ? ' is-on' : ''}`}
        onClick={onToggleSnow}
        aria-pressed={snow}
        title="Включить или выключить снегопад (S)"
      >
        <Snowflake size={13} />
        <span>Снег: {snow ? 'ВКЛ' : 'ВЫКЛ'}</span>
      </button>

      <button
        type="button"
        className={`ctl-btn ctl-toggle${!showIps ? ' is-on' : ''}`}
        onClick={onToggleIps}
        aria-pressed={!showIps}
        title={showIps ? 'Скрыть IP-адреса узлов' : 'Показать IP-адреса узлов'}
      >
        {showIps ? <Eye size={13} /> : <EyeOff size={13} />}
        <span>IP: {showIps ? 'ОТКРЫТЫ' : 'СКРЫТЫ'}</span>
      </button>

      <label className="ctl-select ctl-select-theme" title="Оформление студии">
        <Palette size={13} />
        <select
          aria-label="Тема оформления"
          value={theme}
          onChange={(event) => onThemeChange(event.target.value as ThemeMode)}
        >
          <option value="winter">Тема: Зима и НГ 2027</option>
          <option value="night">Тема: Полярная ночь</option>
        </select>
        <ChevronDown size={12} className="ctl-chevron" />
      </label>
    </div>
  );
}
