import { useState } from "react";
import type { Profile, Config } from "./model";
export function ProfileFields({
  locked=false, value: v,
  onChange: set,
}: {
  locked?:boolean;value: Profile;
  onChange: (p: Profile) => void;
}) {
  return (
    <div className="profileGrid">
      <label>
        Движок
        <select
          disabled={locked} value={v.engine}
          onChange={(e) =>
            set({
              ...v,
              engine: e.target.value,
              model:
                e.target.value === "focus"
                  ? "opencode/deepseek-v4.1-flash-free"
                  : "",
            })
          }
        >
          <option value="focus">FocusCode</option>
          <option value="codex">Codex</option>
        </select>
      </label>
      <label>
        Модель
        <input
          list={v.engine === "focus" ? "focusModels" : undefined}
          readOnly={locked} value={v.model}
          placeholder={v.engine === "focus" ? "provider/model" : "По умолчанию"}
          onChange={(e) => set({ ...v, model: e.target.value })}
        />
      </label>
      <label>
        Effort
        <select
          value={v.effort}
          onChange={(e) => set({ ...v, effort: e.target.value })}
        >
          {["auto", "low", "medium", "high", "max"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
export function Settings({
  config,
  save,
}: {
  config: Config;
  save: (v: Config) => Promise<boolean | undefined>;
}) {
  const [v, set] = useState(config);
  const [saved, mark] = useState(false);
  return (
    <details className="preferences" onChange={() => mark(false)}>
      <summary>
        Настройки ·{" "}
        {config.orchestrator.engine === "focus" ? "FocusCode" : "Codex"} ·{" "}
        {config.auto ? "Авто / " : ""}
        {config.orchestrator.effort}
      </summary>
      <h4>Оркестратор и проверка</h4>
      <ProfileFields
        value={v.orchestrator}
        onChange={(orchestrator) => set({ ...v, orchestrator })}
      />
      <h4>Агенты по умолчанию</h4>
      <ProfileFields
        locked value={v.worker}
        onChange={(worker) => set({ ...v, worker })}
      />
      <label>
        <input
          type="checkbox"
          checked={v.auto}
          onChange={(e) => set({ ...v, auto: e.target.checked })}
        />
        Автовыбор effort для оркестратора и задач плана
      </label>
      <p>
        Для сложных запросов оркестратор повышает effort до high. Личные
        настройки агента имеют приоритет. Для прямых сообщений используется
        выбранное значение.
      </p>
      <button onClick={async () => mark(!!(await save(v)))}>
        {saved ? "Сохранено ✓" : "Сохранить настройки"}
      </button>
    </details>
  );
}
