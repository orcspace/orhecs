import { ProfileFields, Settings } from "./Settings";
import { Composer } from "./Composer";
import { useStudio } from "./useStudio";
import { Snowfall } from "../../shared/winter/Snowfall";

import { RunCard } from "./RunCard";
import { Flow } from "./Flow";
import { Starfield } from "../../shared/winter/Starfield";
import { badge, type Agent } from "./model";
import { useState, useEffect, useRef } from "react";
import { FolderPlus, X, Settings2 } from "lucide-react";
import "./studio.css";

export default function Studio() {
  const [snow, snowing] = useState(true);
  const [panel, open] = useState<number | null>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const studio = useStudio();
  const [folders, showFolders] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const {
    data,
    roots,
    select,
    draft,
    edit,
    path,
    change,
    request,
    type,
    error,
    offline,
    pending,

    reply,
    post,
  } = studio;
  const jobs = data.jobs;
  const tasks = jobs.flatMap((j) => j.tasks);

  useEffect(() => {
    if (panel === null) return;
    modal.current?.showModal();
    if (panel === -1) document.getElementById("message")?.focus();
  }, [panel]);
  const agent = panel !== null ? data.agents[panel] : undefined;
  return (
    <div
      className={"app theme-winter" + (snow ? "" : " snow-off")}
      data-theme="winter"
    >
      <Starfield />
      <Snowfall enabled={snow} />
      <Flow
        roots={roots}
        select={select}
        pending={pending}
        demo={() => post("demo")}
        add={(cwd) => post("agent", { cwd })}
        data={data}
        open={(i) => {
          showFolders(i === -2);
          open(i === -2 ? -1 : i);
        }}
        offline={offline}
        snow={snow}
        toggle={() => snowing(!snow)}
      />
      <div className="studio">
        {error && panel === null && (
          <div role="alert" className="notice">
            {error}
          </div>
        )}
        <dialog
          ref={modal}
          aria-labelledby="panel-title"
          onClose={() => {
            open(null);
            edit(undefined);
          }}
          onClick={(e) => {
            if (
              e.target === modal.current &&
              e.clientX < modal.current.getBoundingClientRect().left
            )
              modal.current.close();
          }}
        >
          <datalist id="focusModels">
            {data.models?.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
          <div className="drawerTitle">
            <h3 id="panel-title">{agent ? "@" + agent.name : "Оркестратор"}</h3>
            <button aria-label="Закрыть" onClick={() => modal.current?.close()}>
              <X size={18} />
            </button>
          </div>
          {offline && <p role="alert">Нет связи с локальным сервером</p>}
          {error && <p role="alert">{error}</p>}
          {panel === -1 && (
            <>
              {data.config && (
                <Settings
                  config={data.config}
                  save={(config) => post("config", { config })}
                />
              )}
              <details className="preferences">
                <summary>Контекст и сессии · Root</summary>
                {Object.values(data.sessions ?? {})
                  .filter((x) => roots.includes(x.cwd))
                  .map((x, i) => (
                    <article key={x.id || i} className={x.lastError ? "sessionError" : undefined}>
                      <b>{x.who}</b> ·{" "}
                      {(x.engine || (x.model === "" ? "codex" : "focus")) === "codex"
                        ? "Codex"
                        : "FocusCode"}{" "}
                      · {x.model || "по умолчанию"}
                      {x.effort ? " · effort " + x.effort : ""}
                      <p>
                        {x.input != null
                          ? x.input.toLocaleString("ru") + " входных токенов"
                          : "Статистики пока нет"}{" "}
                        · Сжатий модели {x.compactions}
                      </p>
                      <code>{x.id || "Запуск…"}</code>
                      {x.lastError && <p role="alert">{x.lastError}</p>}
                    </article>
                  ))}
                <p>
                  Сжатий при передаче отчётов ·{" "}
                  {
                    jobs.filter(
                      (j) =>
                        j.compact && j.roots.some((p) => roots.includes(p)),
                    ).length
                  }
                </p>
              </details>
              <section className="composer">
                <details
                  open={folders || !roots.length}
                  onToggle={(e) => showFolders(e.currentTarget.open)}
                >
                  <summary>
                    Папки · {roots.length}{" "}
                    {roots.length === 1 ? roots[0]?.split(/[\\/]/).pop() : ""}
                  </summary>
                  {data.roots.map((p) => (
                    <label key={p}>
                      <input
                        type="checkbox"
                        checked={roots.includes(p)}
                        onChange={() =>
                          select(
                            roots.includes(p)
                              ? roots.filter((x) => x !== p)
                              : [...roots, p],
                          )
                        }
                      />
                      {p}
                    </label>
                  ))}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      post("add", { path });
                    }}
                  >
                    <input
                      placeholder="Путь к папке"
                      required
                      value={path}
                      onChange={(e) => change(e.target.value)}
                    />
                    <button title="Добавить проект" disabled={pending}>
                      <FolderPlus size={17} />
                    </button>
                  </form>
                </details>
                <Composer
                  studio={studio}
                  images={images}
                  setImages={setImages}
                />
              </section>
              {jobs.length > 0 && (
                <h3>
                  История чата <small>{jobs.length}</small>
                </h3>
              )}
              {jobs.map((j) => (
                <RunCard
                  key={j.id}
                  j={j}
                  post={post}
                  reply={reply}
                  pending={pending}
                />
              ))}
            </>
          )}
          {agent && (
            <>
              <section>
                <p>{agent.cwd}</p>
                <button
                  className="primary"
                  onClick={() => {
                    select([agent.cwd]);
                    type("@" + agent.name + " " + request);
                    edit(undefined);
                    open(-1);
                  }}
                >
                  Написать @{agent.name}
                </button>
                <button onClick={() => edit(draft ? undefined : data.agents)}>
                  <Settings2 size={16} />
                  {draft ? "Отменить изменения" : "Настроить агента"}
                </button>
                {(draft || data.agents).map((a, i) => {
                  if (i !== panel) return null;
                  const task = tasks.find(
                    (t) =>
                      t.agent.name === a.name &&
                      ["running", "review"].includes(t.state),
                  );
                  const lastAgentJob = jobs.find((j) =>
                    j.tasks.some(
                      (t) =>
                        t.agent.name === a.name ||
                        t.question?.target.name === a.name,
                    ),
                  );
                  const failedJobs =
                    lastAgentJob?.state === "failed" &&
                    lastAgentJob.tasks.some(
                      (t) =>
                        t.state === "failed" &&
                        (t.agent.name === a.name ||
                          t.question?.target.name === a.name),
                    )
                      ? [lastAgentJob]
                      : [];
                  const patch = (changes: Partial<Agent>) =>
                    edit(
                      draft?.map((x, k) =>
                        k === i ? { ...x, ...changes } : x,
                      ),
                    );
                  return (
                    <article key={a.name}>
                      <b>{a.name}</b>{" "}
                      {task ? (
                        badge(task.state)
                      ) : failedJobs.length && !draft ? (
                        badge("failed")
                      ) : (
                        <small>{a.enabled ? "Свободен" : "Выключен"}</small>
                      )}
                      {failedJobs.map((j) => {
                        const run = [...(j.runs ?? [])]
                          .reverse()
                          .find(
                            (r) =>
                              r.name === a.name ||
                              r.name === "Проверка " + a.name,
                          );
                        const failed = j.tasks.find(
                          (t) =>
                            t.state === "failed" &&
                            (t.agent.name === a.name ||
                              t.question?.target.name === a.name),
                        );
                        const message =
                          (run?.status === "error" ? run.error : "") ||
                          (failed?.review
                            ? "Проверка: " + failed.review
                            : "") ||
                          "Задача завершилась с ошибкой";
                        return (
                          <div
                            className="agentErrorBox"
                            key={j.id}
                            role="alert"
                          >
                            <strong>Ошибка выполнения</strong>
                            <p>{message}</p>
                            <button
                              className="primary"
                              disabled={pending}
                              onClick={() => post("retry", { id: j.id })}
                            >
                              Повторить · {j.request.slice(0, 36)}
                            </button>
                          </div>
                        );
                      })}
                      {draft ? (
                        <>
                          <label>
                            <input
                              type="checkbox"
                              checked={a.enabled}
                              onChange={() => patch({ enabled: !a.enabled })}
                            />
                            Включён
                          </label>
                          <label>
                            <input
                              type="checkbox"
                              checked={!!a.custom}
                              onChange={(e) =>
                                patch({
                                  ...data.config?.worker,
                                  custom: e.target.checked,
                                })
                              }
                            />
                            Свой effort · FocusCode / DeepSeek
                          </label>
                          {a.custom && (
                            <ProfileFields locked
                              value={{
                                engine: a.engine || "focus",
                                model: a.model,
                                effort: a.effort || "high",
                              }}
                              onChange={patch}
                            />
                          )}
                          <label>
                            <input
                              type="checkbox"
                              checked={a.write}
                              onChange={() => patch({ write: !a.write })}
                            />
                            Разрешить запись
                          </label>
                        </>
                      ) : (
                        <>
                          <p>
                            FocusCode · {a.model || "opencode/deepseek-v4.1-flash-free"}{" "}
                            · effort{" "}
                            {(a.custom
                              ? a.effort
                              : data.config?.worker.effort) || "high"}{" "}
                            · доступ: {a.write ? "запись" : "только чтение"}
                          </p>
                          <p>
                            {task
                              ? task.goal + " · " + task.cwd
                              : a.cwd}
                          </p>
                        </>
                      )}
                    </article>
                  );
                })}
                {draft && (
                  <button
                    disabled={pending}
                    onClick={() => post("settings", { agents: draft })}
                  >
                    Сохранить для новых задач
                  </button>
                )}
              </section>
              <h3>Задачи агента</h3>
              {!tasks.some((t) => t.agent.name === agent.name) && (
                <p>Назначений пока нет</p>
              )}
              {jobs
                .filter((j) => j.tasks.some((t) => t.agent.name === agent.name))
                .map((j) => (
                  <section key={j.id}>
                    <h3>{j.request}</h3>
                    {j.tasks
                      .filter((t) => t.agent.name === agent.name)
                      .map((t, i) => (
                        <article key={i}>
                          {badge(t.state)} <p>{t.cwd}</p>
                          {t.goal}
                          <pre>{t.answer}</pre>
                          {t.review}
                        </article>
                      ))}
                    <button
                      onClick={() => {
                        edit(undefined);
                        open(-1);
                      }}
                    >
                      Открыть чат оркестратора
                    </button>
                  </section>
                ))}
            </>
          )}
        </dialog>
      </div>
    </div>
  );
}
