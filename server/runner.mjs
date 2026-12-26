import { focus, defaults, workerAgent, validEffort } from "./profile.mjs";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { folder, check } from "./paths.mjs";

const cli =
  process.env.AGENT_SPACE_CLI ||
  path.join(
    path.dirname(process.execPath),
    "node_modules/@openai/codex/bin/codex.js",
  );

export function stop(c) {
  if (!c || !c.pid || c.exitCode !== null) return;
  const finish = () => {
    if (c.exitCode === null && c.signalCode == null) {
      try {
        c.kill("SIGKILL");
      } catch {}
    }
  };
  if (process.platform === "win32") {
    const killer = spawn("taskkill", ["/pid", String(c.pid), "/T", "/F"], {
      windowsHide: true,
    });
    killer.once("error", () => {
      try {
        c.kill("SIGKILL");
      } catch {}
    });
    const timer = setTimeout(finish, 3000);
    timer.unref?.();
  } else {
    try {
      c.kill("SIGTERM");
    } catch {}
    const timer = setTimeout(finish, 3000);
    timer.unref?.();
  }
}

function focusError(e) {
  const type = e.error?.type || "";
  const message = e.error?.message || e.message || "";
  if (type === "provider.free-limit" || /free[- ]?limit|usage limit|429/i.test(message))
    return "FocusCode · лимит бесплатной модели исчерпан (429)";
  return message || "Ошибка FocusCode";
}

export function createRunner(busy, save, sessions = {}) {
  return async function run(j, t, prompt, agent = {}) {
    const cwd = t.cwd || j.roots[0];
    check(folder(cwd) === cwd, "Путь изменён");
    const lead = !agent.name;
    if (lead) {
      const configured = j.orchestrator?.engine ? j.orchestrator : defaults;
      agent = {
        engine: configured.engine === "codex" ? "codex" : "focus",
        model: typeof configured.model === "string" ? configured.model : "",
        effort: validEffort(configured.effort, defaults.effort),
      };
      if (agent.engine === "focus")
        check(/^[\w.-]+\/[\w./-]+$/.test(agent.model), "Модель FocusCode не задана");
    } else {
      // Исполнители и консультанты всегда FocusCode + DeepSeek.
      agent = workerAgent(agent, defaults.effort);
    }
    const fc = agent.engine === "focus";
    const who =
      agent.name ?? (j === t ? "Оркестратор" : "Проверка " + t.agent.name);
    const key = JSON.stringify([
      cwd,
      who,
      agent.engine,
      agent.model,
      !!agent.write,
      j.demo || false,
    ]);
    const state = (sessions[key] ??= {
      cwd,
      who,
      engine: agent.engine,
      model: agent.model,
      compactions: 0,
    });
    const effort = validEffort(agent.effort, defaults.effort);
    state.engine = agent.engine;
    state.model = agent.model;
    state.effort = effort;
    if (fc) check(focus, "FocusCode не найден в ai.focuscode.desktop");
    else check(fs.existsSync(cli), "Задайте AGENT_SPACE_CLI — путь к codex.js");
    const taskIndex = t !== j ? (j.tasks?.indexOf(t) ?? -1) : -1;
    const record = {
      name: who,
      effort,
      engine: agent.engine,
      model: agent.model,
      startedAt: Date.now(),
      status: "running",
      session: state.id,
      ...(taskIndex >= 0 ? { task: taskIndex } : {}),
    };
    j.runs ??= [];
    j.runs.push(record);
    const args = fc
      ? [
          "run",
          "--standalone",
          "--format",
          "json",
          "--agent",
          agent.write ? "build" : "plan",
          "--model",
          agent.model + (effort === "auto" ? "" : "#" + effort),
        ]
      : [
          cli,
          "exec",
          "--skip-git-repo-check",
          "--json",
          "--sandbox",
          agent.write ? "workspace-write" : "read-only",
          "--disable",
          "multi_agent",
          "--disable",
          "multi_agent_v2",
        ];
    if (fc) {
      if (state.id) args.push("--session", state.id);
      for (const file of j.images ?? []) args.push("--file", file);
    } else {
      if (agent.model) args.push("-m", agent.model);
      if (effort !== "auto")
        args.push(
          "-c",
          'model_reasoning_effort="' +
            (effort === "max" ? "xhigh" : effort) +
            '"',
        );
      if (state.id) args.push("resume", state.id);
      for (const file of j.images ?? []) args.push("--image", file);
      args.push("-");
    }
    save();
    const c = spawn(fc ? focus : process.execPath, args, {
      cwd,
      windowsHide: true,
    });
    const names = [
      ...new Set([t.agent?.name, agent.name].filter(Boolean)),
    ];
    busy.set(t, {
      c,
      j,
      cwd,
      names,
      name: agent.name ?? t.agent?.name,
      write: !!agent.write,
      orchestrating: t === j,
    });
    let answer = "";
    let error = "";
    let stderr = "";
    let expired = false;
    const timer = setTimeout(() => {
      expired = true;
      stop(c);
    }, 1800000);
    c.stderr.on("data", (b) => (stderr = (stderr + b).slice(-1200)));
    c.stdin.on("error", () => {});
    createInterface({ input: c.stdout }).on("line", (line) => {
      let e;
      try {
        e = JSON.parse(line);
      } catch {
        return;
      }
      if (!e || typeof e !== "object") return;
      const id = e.sessionID || e.thread_id;
      if (id && state.id !== id) {
        record.session = state.id = id;
        save();
      }
      if (fc && e.type === "text") answer += e.part?.text || "";
      if (e.type === "error" && !fc)
        error = e.error?.message || e.message || "Ошибка Codex";
      if (fc && e.type === "error") error = focusError(e);
      if (e.type === "turn.failed")
        error = e.error?.message || "Ошибка Codex";
      const kinds = [e.type, e.part?.type, e.item?.type].filter(
        (x) => typeof x === "string",
      );
      if (kinds.some((x) => x.toLowerCase().includes("compact"))) {
        state.compactions++;
        record.compacted = true;
        j.events.push(who + " · сжатие контекста");
        save();
      }
      const tokens = e.part?.tokens;
      if (tokens) {
        const input = (tokens.input || 0) + (tokens.cache?.read || 0);
        record.input = state.input = input;
        j.tokens = (j.tokens || 0) + input + (tokens.output || 0);
        save();
      }
      if (fc && e.type === "tool_use") {
        const tool = e.part?.tool || "Инструмент";
        record.tool = tool;
        record.tools = (record.tools || 0) + 1;
        j.events.push(who + " · " + tool);
        save();
      } else if (!fc && e.item?.type === "command_execution") {
        record.tool = "Команда";
        j.events.push(
          who +
            " · Команда · " +
            (e.type === "item.started" ? "запуск" : "завершено"),
        );
        save();
      }
      if (!fc && e.type === "item.completed" && e.item?.type === "agent_message")
        answer = e.item.text;
      if (!fc && e.type === "turn.completed" && e.usage) {
        record.input = state.input = e.usage.input_tokens;
        j.tokens =
          (j.tokens || 0) + e.usage.input_tokens + e.usage.output_tokens;
        save();
      }
    });
    c.stdin.end("Не вызывай субагентов. Отвечай по-русски. " + prompt);
    try {
      const code = await new Promise((resolve, reject) =>
        c.once("error", reject).once("close", resolve),
      );
      check(!expired, "Таймаут 30 мин");
      check(j.state !== "cancelled", "Остановлено пользователем");
      check(
        code === 0 && answer.trim() && !error,
        error ||
          stderr.trim() ||
          (answer.trim() ? "Процесс завершился с ошибкой" : "Нет ответа модели"),
      );
      record.status = "success";
      delete state.lastError;
      return answer.trim();
    } catch (err) {
      record.status = "error";
      record.error = err.message;
      if (j.state === "cancelled") delete state.lastError;
      else state.lastError = err.message;
      throw err;
    } finally {
      record.duration = Date.now() - record.startedAt;
      save();
      clearTimeout(timer);
      busy.delete(t);
    }
  };
}
