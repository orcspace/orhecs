import {
  modelNodes,
  orchestrator,
  type ModelNode,
} from "../../demo/data/studio";
import { TopologyPanel } from "../../demo/components/TopologyPanel";
import { TopBar } from "../../demo/components/TopBar";
import { Snowflake, FolderOpen, Plus, UserPlus, Sparkles } from "lucide-react";
import type { Data, Task } from "./model";

type TaskRef = { j: Data["jobs"][number]; t: Task };

function shortModel(model?: string) {
  if (!model) return "DeepSeek";
  if (/deepseek-v4\.1-flash/i.test(model)) return "DeepSeek V4.1 Flash";
  return model.split("/").pop() || model;
}

export function Flow({
  data,
  open,
  offline,
  snow,
  toggle,
  roots,
  select,
  add,
  pending,
  demo,
}: {
  data: Data;
  open: (i: number) => void;
  offline: boolean;
  snow: boolean;
  toggle: () => void;
  roots: string[];
  select: (p: string[]) => void;
  add: (cwd: string) => void;
  pending: boolean;
  demo: () => void;
}) {
  const refs: TaskRef[] = data.jobs.flatMap((j) =>
    j.tasks.map((t) => ({ j, t })),
  );
  const runs = data.jobs
    .flatMap((j) => j.runs ?? [])
    .sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0));
  const visible = data.agents.filter((a) => roots.includes(a.cwd));

  function inspect(a: Data["agents"][number]) {
    const mine = refs.filter(
      ({ t }) => t.agent.name === a.name || t.question?.target.name === a.name,
    );
    const tasks = mine.map(({ t }) => t);
    const activeRef = mine.find(({ t }) =>
      ["running", "review"].includes(t.state),
    );
    const queuedRef = mine.find(({ t }) => t.state === "queued");
    const current = activeRef ?? queuedRef;
    const last = mine[0];
    const run = runs.find(
      (r) => r.name === a.name || r.name === "Проверка " + a.name,
    );
    // Ошибку показываем только по последнему поручению этого агента:
    // успешный новый запуск снимает старую красную карточку.
    const lastJob = mine[0]?.j;
    const lastRun = lastJob
      ? [...(lastJob.runs ?? [])]
          .filter(
            (r) => r.name === a.name || r.name === "Проверка " + a.name,
          )
          .sort((x, y) => (y.startedAt || 0) - (x.startedAt || 0))[0]
      : undefined;
    const failedTask = lastJob?.tasks.find(
      (t) =>
        t.state === "failed" &&
        (t.agent.name === a.name || t.question?.target.name === a.name),
    );
    let error = "";
    if (!activeRef && lastJob) {
      if (lastRun?.status === "error")
        error = lastRun.error || "Ошибка выполнения";
      else if (failedTask)
        error = failedTask.review
          ? "Проверка: " + failedTask.review
          : "Задача не прошла проверку";
    }
    const enabled = a.enabled && !offline;
    return { activeRef, queuedRef, current, last, run, error, enabled, tasks };
  }

  const nodes: ModelNode[] = visible.map((a, i) => {
    const base = modelNodes[i % modelNodes.length];
    const { activeRef, current, last, run, error, enabled } = inspect(a);
    const active = !!activeRef;
    const effort =
      current?.t.agent.effort ??
      (a.custom ? a.effort : data.config?.worker.effort) ??
      run?.effort ??
      "auto";
    const write = current?.t.agent.write ?? a.write;
    const model =
      current?.t.agent.model ??
      a.model ??
      run?.model ??
      "opencode/deepseek-v4.1-flash-free";
    const detail = active
      ? activeRef.t.state === "review"
        ? "Проверка"
        : "В работе"
      : current
        ? "В очереди"
        : error && enabled
          ? "Ошибка"
          : !enabled
            ? "Недоступен"
            : last?.t.state === "done"
              ? "Завершено"
              : "Свободен";
    return {
      ...base,
      id: "member-" + i,
      name: "@" + a.name,
      code: String(i + 1).padStart(2, "0"),
      status: active ? "working" : error && enabled ? "error" : enabled ? "active" : "standby",
      hardware: a.cwd,
      error: error || undefined,
      engine: {
        ...base.engine,
        active: enabled,
        model: shortModel(model),
        quant: effort + " · " + (write ? "Запись" : "Чтение"),
      },
      session: {
        ...base.session,
        title:
          current?.t.question?.text ||
          current?.t.goal ||
          last?.t.goal ||
          "Готов к сообщению",
        detail,
        state: active ? "running" : error ? "error" : !enabled ? "standby" : "ready",
        tokensLabel: run?.input != null ? run.input.toLocaleString("ru") : "",
      },
    };
  });
  const working = nodes.filter((n) => n.status === "working").length;
  const routes = nodes.map((n, i) => ({
    ...orchestrator.routes[0],
    alias: n.name,
    targetId: n.id,
    active: n.engine.active,
    model: visible[i].cwd,
  }));
  const latest = data.jobs.find((j) => j.roots.some((p) => roots.includes(p)));
  const orch = {
    ...orchestrator,
    routes,
    endpoint:
      data.config?.orchestrator.engine === "focus" ? "FocusCode" : "Codex",
    db: "Локальная очередь",
    queue: refs.filter(({ t }) => t.state === "queued").length,
    activeFlows: working,
    callsPerMin: data.jobs.length,
  };
  const current = roots.length === 1 ? roots[0] : "";
  return (
    <div className="workspace liveMap">
      <TopBar
        counts={{
          working,
          active: nodes.filter((n) => n.status === "active").length,
          errors: nodes.filter((n) => n.status === "error").length,
          standby: nodes.filter((n) => n.status === "standby").length,
          offline: nodes.filter((n) => !n.engine.active).length,
          engines: nodes.length,
          flows: working,
        }}
      />
      <div className="controlbar directoryBar">
        <FolderOpen size={17} />
        <select
          aria-label="Рабочая папка"
          value={current}
          onChange={(e) =>
            select(e.target.value ? [e.target.value] : data.roots)
          }
        >
          <option value="">
            {data.roots.length ? "Все проекты" : "Выберите проект"}
          </option>
          {data.roots.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <button
          className="ctl-btn"
          disabled={
            pending || data.jobs.some((j) => j.demo && j.state === "running")
          }
          title="Два агента FocusCode / DeepSeek · только чтение"
          onClick={demo}
        >
          <Sparkles size={15} />
          Демо
        </button>
        <button className="ctl-btn" onClick={() => open(-2)}>
          <Plus size={15} />
          Папка
        </button>
        {current && (
          <button
            className="ctl-btn"
            disabled={pending}
            onClick={() => add(current)}
          >
            <UserPlus size={15} />
            Вызвать агента
          </button>
        )}
        <button
          className={"ctl-btn ctl-toggle" + (snow ? " is-on" : "")}
          onClick={toggle}
        >
          <Snowflake size={14} />
          Снег · {snow ? "ВКЛ" : "ВЫКЛ"}
        </button>
      </div>
      <main className="dashboard">
        <TopologyPanel
          rootFeed={latest?.messages?.slice(-5).map((m) => ({
            from: m.from,
            to: m.to,
            text: m.text,
          }))}
          nodes={nodes}
          orchestrator={orch}
          updatedAt={Date.now()}
          showIps={false}
          onInspect={(id) => {
            const node = visible[nodes.findIndex((n) => n.id === id)];
            open(node ? data.agents.indexOf(node) : -1);
          }}
        />
        <button className="activityLine" onClick={() => open(-1)}>
          {offline
            ? "Нет связи с сервером"
            : (latest?.events.at(-1) ??
              (latest?.state === "ready"
                ? "План готов · подтвердите запуск"
                : latest?.state === "planning"
                  ? "Оркестратор составляет план"
                  : "Откройте чат и отправьте путь к папке вместе с заданием"))}
        </button>
      </main>
    </div>
  );
}
