import { ToolCallCard } from "./ToolCallCard";
import { useEffect, useRef } from "react";
import { badge, type Job } from "./model";
export function RunCard({
  j,
  post,
  pending,
  reply,
}: {
  j: Job;
  post: (op: string, data: object) => void;
  pending: boolean;
  reply: (id: string) => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const active = j.tasks.findIndex(
    (t) => t.state === "running" || t.state === "review",
  );
  useEffect(() => {
    const box = list.current;
    const row = box?.children[active];
    if (!box || !row || box.contains(document.activeElement)) return;
    const delta =
      row.getBoundingClientRect().top - box.getBoundingClientRect().top;
    if (delta < 0 || delta + row.clientHeight > box.clientHeight)
      box.scrollTop += delta;
  }, [active]);
  const elapsed = Math.max(
    0,
    Math.floor(((j.ended || Date.now()) - (j.created || Date.now())) / 1000),
  );
  return (
    <section key={j.id}>
      <h3>
        {j.request} {badge(j.state)}
      </h3>
      {Boolean(j.images) && <p>Изображений · {j.images}</p>}
      <b>Root · {j.tasks.length} задач</b>
      {j.messages
        ?.filter((m) => m.to !== "Оркестратор" && m.from !== "Оркестратор")
        .map((m, i) => (
          <article key={i}>
            <b>
              @{m.from} → @{m.to}
            </b>
            <pre>{m.text}</pre>
          </article>
        ))}
      <div className="toolRuns dark">
        {j.runs?.map((r, i) => (
          <ToolCallCard
            key={i}
            name={r.name}
            status={r.status}
            summary={
              (r.engine === "focus" ? "FocusCode" : "Codex") +
              " · " +
              r.effort +
              (r.tool ? " · " + r.tool : "")
            }
            startedAt={r.startedAt}
            duration={r.duration}
            args={{ model: r.model || "default", session: r.session }}
            error={r.error}
          />
        ))}
      </div>
      {j.runs?.map((r, i) => (
        <p className="usage" key={i}>
          {r.name} ·{" "}
          {r.input != null
            ? "Вход " + r.input.toLocaleString() + " токенов"
            : "Ожидание статистики"}{" "}
          {r.compacted ? " · Контекст сжат" : ""}
        </p>
      ))}
      <div className="branches" ref={list}>
        {j.tasks.map((t, i) => (
          <article key={i} data-state={t.state}>
            <b>
              {i + 1} · {t.agent.name}
            </b>{" "}
            {badge(t.state)}
            <p>
              {t.cwd} · {t.agent.write ? "запись" : "чтение"}{" "}
              {t.after.length
                ? " · после " + t.after.map((n) => n + 1).join(", ")
                : ""}
            </p>
            {t.goal !== j.request && t.goal}
            {t.answer && (
              <details open={j.chat}>
                <summary>Ответ агента</summary>
                <pre>{t.answer}</pre>
              </details>
            )}
            {t.review && <p>Проверка · {t.review}</p>}
          </article>
        ))}
      </div>
      <details open={j.state === "failed"}>
        <summary>Журнал взаимодействий · {j.events.length}</summary>
        <div className="events">
          {j.events.map((e, i) => (
            <div key={i}>{e}</div>
          ))}
        </div>
      </details>
      <div className="metrics">
        <span>
          Время{" "}
          <b>
            {Math.floor(elapsed / 60)} мин {elapsed % 60} с
          </b>
        </span>
        <span>
          Принято{" "}
          <b>
            {j.tasks.filter((t) => t.state === "done").length}/{j.tasks.length}
          </b>
        </span>
        <span>
          Токены <b>{j.tokens?.toLocaleString() || "—"}</b>
        </span>
      </div>
      <footer>
        {j.state === "ready" && (
          <button
            className="primary"
            disabled={pending}
            onClick={() => post("start", { id: j.id })}
          >
            Запустить план
          </button>
        )}
        {j.state === "failed" && (
          <button
            disabled={pending}
            onClick={() => post("retry", { id: j.id })}
          >
            Повторить неудачные
          </button>
        )}
        {["ready", "running", "planning"].includes(j.state) && (
          <button
            disabled={pending}
            onClick={() => post("cancel", { id: j.id })}
          >
            Отменить
          </button>
        )}
        <button
          onClick={() => {
            reply(j.id);
            document.getElementById("message")?.focus();
          }}
        >
          Продолжить в чате
        </button>
      </footer>
    </section>
  );
}
