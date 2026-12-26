import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {
  createQueue,
  parseJson,
  parseChatReply,
  wantsWork,
} from "../server/queue.mjs";
import { mentions } from "../server/team.mjs";

const tick = () => new Promise((r) => setImmediate(r));
const flush = async (n = 12) => {
  for (let i = 0; i < n; i++) await tick();
};
const settle = async (j, n = 80) => {
  for (let i = 0; i < n && !["done", "failed", "cancelled"].includes(j.state); i++)
    await tick();
};
const WORKER = {
  engine: "focus",
  model: "opencode/deepseek-v4.1-flash-free",
};
function tempDir(tag) {
  return fs.mkdtempSync(path.join(os.tmpdir(), "space-" + tag + "-"));
}
function cleanup(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
}
const inlineRunner = (calls) => () => async (j, t, prompt, agent = {}) => {
  calls.push({ j, t, prompt, agent });
  return "ok";
};

test("parseJson accepts plain, fenced and prose-wrapped objects", () => {
  const plain = parseJson('{"ask":"Mars","text":"hi"}');
  assert.equal(plain.ask, "Mars");
  const fenced = parseJson('```json\n{"ok":true,"reason":"done"}\n```');
  assert.equal(fenced.ok, true);
  const prose = parseJson('Вот ответ: {"tasks":[]} — готово');
  assert.deepEqual(prose, { tasks: [] });
  assert.throws(() => parseJson("not json"), SyntaxError);
  assert.throws(() => parseJson(""), SyntaxError);
});

test("small talk is separated from work and chat replies validate delegation", () => {
  assert.equal(wantsWork("привет"), false);
  assert.equal(wantsWork("как дела?"), false);
  assert.equal(wantsWork("как исправить ошибку в React?"), false);
  assert.equal(wantsWork("расскажи, что умеет проект"), false);
  assert.equal(wantsWork("исправь опечатку в README"), true);
  assert.equal(wantsWork("можешь поправить тест?"), true);
  assert.equal(wantsWork("fix the typo"), true);

  const agents = [{ name: "Luna" }, { name: "Mars" }];
  assert.deepEqual(parseChatReply("Привет! Чем помочь?", agents, false), {
    text: "Привет! Чем помочь?",
    delegates: [],
  });
  // Даже если модель вернула делегирование на приветствие, оно отбрасывается.
  const blocked = parseChatReply(
    '{"reply":"Привет!","delegate":[{"agent":"Luna","goal":"Не надо"}]}',
    agents,
    false,
  );
  assert.equal(blocked.text, "Привет!");
  assert.equal(blocked.delegates.length, 0);
  const ok = parseChatReply(
    '```json\n{"reply":"Передаю Луне","delegate":[{"agent":"@luna","goal":" Исправь опечатку "},{"agent":"Ghost","goal":"x"},{"agent":"Mars","goal":"Проверь"}]}\n```',
    agents,
    true,
  );
  assert.equal(ok.text, "Передаю Луне");
  assert.deepEqual(
    ok.delegates.map((d) => [d.agent.name, d.goal]),
    [
      ["Luna", "Исправь опечатку"],
      ["Mars", "Проверь"],
    ],
  );
  const plain = parseChatReply("Обычный текст без JSON", agents, true);
  assert.equal(plain.text, "Обычный текст без JSON");
  assert.equal(plain.delegates.length, 0);
});

test("worker stays FocusCode + DeepSeek across config, settings and demo", async () => {
  const dir = tempDir("lock");
  const calls = [];
  const { db, action } = createQueue(dir, inlineRunner(calls));
  action({ op: "add", path: process.cwd() });
  const root = db.roots[0];
  assert.equal(db.agents.length, 1);
  assert.equal(db.agents[0].name, "Luna");
  assert.equal(db.agents[0].engine, "focus");
  assert.equal(db.agents[0].model, WORKER.model);
  assert.equal(db.agents[0].effort, "high");

  // Приветствие получает сам оркестратор: агент не создаётся и не запускается.
  action({ op: "ask", request: "привет", roots: [root], chat: true });
  const hello = db.jobs[0];
  assert.equal(hello.orchestratorChat, true);
  assert.equal(hello.tasks.length, 0);
  assert.equal(db.agents.length, 1);
  await flush();
  assert.equal(hello.state, "done");
  assert.equal(hello.answer, "ok");
  assert.equal(hello.leadDone, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].t, hello);
  assert.equal(calls[0].agent.name, undefined);
  assert.match(calls[0].prompt, /Сообщение пользователя: "привет"/);

  // Config can switch only the orchestrator; worker stays locked.
  action({
    op: "config",
    config: {
      orchestrator: { engine: "codex", model: "gpt-5-codex", effort: "auto" },
      worker: { engine: "codex", model: "gpt-5", effort: "low" },
      auto: false,
    },
  });
  assert.deepEqual(db.config.worker, { ...WORKER, effort: "low" });
  assert.equal(db.config.orchestrator.engine, "codex");
  assert.equal(db.config.auto, false);
  assert.throws(() =>
    action({
      op: "config",
      config: {
        orchestrator: db.config.orchestrator,
        worker: { ...db.config.worker, effort: "ultra" },
        auto: true,
      },
    }),
  );

  // Pair chat creates a second agent in the same folder, both Focus workers.
  action({ op: "ask", request: "два ответа", roots: [root], chat: true, pair: true });
  const pairJob = db.jobs[0];
  assert.equal(db.agents.filter((a) => a.cwd === root).length, 2);
  assert.equal(pairJob.tasks.length, 2);
  for (const t of pairJob.tasks) {
    assert.equal(t.agent.engine, "focus");
    assert.equal(t.agent.model, WORKER.model);
    assert.equal(t.agent.effort, "low");
    assert.equal(t.agent.write, false);
    assert.equal(t.agent.name === "Luna" || t.agent.name === "Mars", true);
  }
  await flush();
  assert.equal(pairJob.state, "done");

  // Orchestrator effort from the plan is applied only when auto is enabled,
  // and never overrides a custom worker effort.
  action({
    op: "settings",
    agents: db.agents.map((a, i) =>
      i === 0
        ? { ...a, engine: "codex", model: "gpt-5", effort: "max", custom: true, write: true }
        : { ...a, engine: "codex", model: "gpt-5", effort: "max", custom: false },
    ),
  });
  assert.equal(db.agents[0].engine, "focus");
  assert.equal(db.agents[0].model, WORKER.model);
  assert.equal(db.agents[0].effort, "max");
  assert.equal(db.agents[0].custom, true);
  assert.equal(db.agents[0].write, true);
  assert.equal(db.agents[1].engine, "focus");
  assert.equal(db.agents[1].effort, "low");
  assert.equal(db.agents[1].custom, false);

  assert.throws(() =>
    action({
      op: "settings",
      agents: db.agents.map((a, i) =>
        i === 0 ? { ...a, effort: "ultra" } : a,
      ),
    }),
  );
  assert.throws(() =>
    action({
      op: "settings",
      agents: db.agents.map((a) => ({ ...a, enabled: false })),
    }),
  );

  // Demo also spawns two locked Focus workers.
  action({ op: "demo" });
  const demo = db.jobs[0];
  assert.equal(demo.tasks.length, 2);
  for (const t of demo.tasks) {
    assert.equal(t.agent.engine, "focus");
    assert.equal(t.agent.model, WORKER.model);
    assert.equal(t.agent.effort, "low");
  }
  await flush();
  assert.equal(demo.state, "done");
  cleanup(dir);
});

test("stale jobs.json is migrated, sanitized and corrupt files are backed up", async () => {
  const dir = tempDir("migrate");
  const cwd = process.cwd();
  fs.writeFileSync(
    path.join(dir, "jobs.json"),
    JSON.stringify({
      roots: [cwd],
      agents: [{ name: "Луна", cwd, model: "gpt-5-codex" }],
      config: {
        orchestrator: { engine: "unknown", model: "", effort: "auto" },
        worker: { engine: "codex", model: "gpt-5", effort: "weird" },
        auto: true,
      },
      jobs: [
        {
          id: "old",
          request: "r",
          state: "done",
          roots: [cwd],
          tasks: [
            {
              agent: { name: "Луна", cwd, model: "gpt-5", write: false },
              cwd,
              goal: "g",
              after: [],
              state: "done",
            },
          ],
          runs: [
            {
              name: "Луна",
              engine: "codex",
              model: "gpt-5",
              effort: "high",
              status: "success",
              startedAt: 1,
            },
          ],
        },
      ],
    }),
  );
  const { db } = createQueue(dir, inlineRunner([]));
  assert.deepEqual(db.config.worker, { ...WORKER, effort: "high" });
  assert.deepEqual(db.config.orchestrator, { ...WORKER, effort: "high" });
  assert.deepEqual(
    db.agents.map((a) => [a.name, a.engine, a.model, a.effort]),
    [["Luna", "focus", WORKER.model, "high"]],
  );
  assert.equal(db.jobs[0].tasks[0].agent.name, "Luna");
  assert.equal(db.jobs[0].tasks[0].agent.engine, "focus");
  assert.equal(db.jobs[0].tasks[0].agent.model, WORKER.model);
  // Historical run records stay truthful.
  assert.equal(db.jobs[0].runs[0].engine, "codex");
  const saved = JSON.parse(fs.readFileSync(path.join(dir, "jobs.json"), "utf8"));
  assert.equal(saved.config.worker.engine, "focus");
  assert.equal(saved.agents[0].model, WORKER.model);
  assert.deepEqual(mentions("@luna", saved.agents).map((a) => a.name), ["Luna"]);

  const bad = tempDir("corrupt");
  fs.writeFileSync(path.join(bad, "jobs.json"), "{oops");
  const recovered = createQueue(bad, inlineRunner([]));
  assert.deepEqual(recovered.db.roots, []);
  assert.ok(fs.readdirSync(bad).some((f) => f.startsWith("jobs.json.bad-")));
  cleanup(dir);
  cleanup(bad);
});

test("a busy agent name blocks a second job until the first run ends", async () => {
  const dir = tempDir("busy");
  const calls = [];
  const runner = (busy) => async (j, t, prompt, agent = {}) => {
    const name = agent.name ?? t.agent?.name;
    busy.set(t, {
      j,
      name,
      names: [name],
      cwd: t.cwd || j.roots[0],
      write: !!agent.write,
      c: {},
    });
    try {
      return await new Promise((resolve, reject) =>
        calls.push({ resolve, reject, prompt, j, t }),
      );
    } finally {
      busy.delete(t);
    }
  };
  const { db, action } = createQueue(dir, runner);
  action({ op: "add", path: process.cwd() });
  const root = db.roots[0];
  action({ op: "ask", request: "пара", roots: [root], chat: true, pair: true });
  const pair = db.jobs[0];
  assert.equal(calls.length, 2);
  action({ op: "ask", request: "@Luna ещё раз", roots: [root], chat: true });
  const second = db.jobs[0];
  assert.equal(second.tasks.length, 1);
  await flush(3);
  // Luna is busy in the pair job; the next job must wait even though it is read-only.
  assert.equal(calls.length, 2);
  assert.equal(second.tasks[0].state, "queued");
  calls[0].resolve("first");
  calls[1].resolve("second");
  await flush();
  assert.equal(pair.state, "done");
  assert.equal(calls.length, 3);
  assert.match(calls[2].prompt, /@Luna/);
  calls[2].resolve("third");
  await flush();
  assert.equal(second.state, "done");
  assert.equal(second.tasks[0].answer, "third");
  cleanup(dir);
});

test("orchestrator chat answers greetings itself and delegates work with review", async () => {
  const dir = tempDir("orchchat");
  const calls = [];
  const runner = () => async (j, t, prompt, agent = {}) => {
    const name =
      agent.name ?? (t === j ? "Оркестратор" : "Проверка " + t.agent.name);
    calls.push({ name, j, t, prompt, agent });
    if (name === "Оркестратор") {
      if (j.request.includes("исправь"))
        return JSON.stringify({
          reply: "Передаю задачу Луне.",
          delegate: [{ agent: "Luna", goal: "Исправь опечатку в brief.txt" }],
        });
      if (j.request.includes("хитрый"))
        return JSON.stringify({
          reply: "Привет! Чем помочь?",
          delegate: [{ agent: "Luna", goal: "Не надо" }],
        });
      return "Привет! Я оркестратор, помогу с проектом.";
    }
    if (name === "Luna") return "Опечатка исправлена.";
    return '{"ok":true,"reason":"Файл проверен"}';
  };
  const { db, action } = createQueue(dir, runner);
  action({ op: "add", path: process.cwd() });
  const root = db.roots[0];

  action({ op: "ask", request: "привет", roots: [root], chat: true });
  const hello = db.jobs[0];
  assert.equal(hello.orchestratorChat, true);
  assert.equal(hello.tasks.length, 0);
  await settle(hello);
  assert.equal(hello.state, "done");
  assert.equal(hello.answer, "Привет! Я оркестратор, помогу с проектом.");
  assert.equal(hello.leadDone, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].name, "Оркестратор");
  assert.match(calls[0].prompt, /не просит выполнять работу/);
  assert.deepEqual(
    hello.messages.map((m) => [m.from, m.to, m.text]),
    [
      ["Вы", "Оркестратор", "привет"],
      ["Оркестратор", "Вы", "Привет! Я оркестратор, помогу с проектом."],
    ],
  );

  // Даже JSON с delegate на обычное сообщение не запускает агента.
  action({ op: "ask", request: "хитрый привет", roots: [root], chat: true });
  const guarded = db.jobs[0];
  await settle(guarded);
  assert.equal(guarded.state, "done");
  assert.equal(guarded.tasks.length, 0);
  assert.equal(guarded.answer, "Привет! Чем помочь?");
  assert.equal(calls.length, 2);

  // Просьба выполнить работу передаёт задачу агенту и проходит проверку.
  action({
    op: "ask",
    request: "исправь опечатку в README",
    roots: [root],
    chat: true,
  });
  const work = db.jobs[0];
  assert.equal(work.orchestratorChat, true);
  await settle(work);
  assert.equal(work.state, "done");
  assert.equal(work.answer, "Передаю задачу Луне.");
  assert.equal(work.tasks.length, 1);
  const task = work.tasks[0];
  assert.equal(task.work, true);
  assert.equal(task.agent.name, "Luna");
  assert.equal(task.agent.engine, "focus");
  assert.equal(task.agent.model, WORKER.model);
  assert.equal(task.goal, "Исправь опечатку в brief.txt");
  assert.equal(task.state, "done");
  assert.equal(task.answer, "Опечатка исправлена.");
  assert.equal(task.review, "Файл проверен");
  assert.deepEqual(
    calls.slice(2).map((c) => c.name),
    ["Оркестратор", "Luna", "Проверка Luna"],
  );
  assert.match(calls[2].prompt, /Пользователь просит выполнить работу/);
  assert.match(calls[2].prompt, /История диалога/);
  assert.match(calls[2].prompt, /Привет! Я оркестратор/);
  assert.match(calls[3].prompt, /Выполни goal в режиме чтения/);
  assert.match(calls[4].prompt, /Отчет: Опечатка исправлена\./);
  assert.deepEqual(
    work.messages.map((m) => [m.from, m.to]),
    [
      ["Вы", "Оркестратор"],
      ["Оркестратор", "Вы"],
      ["Оркестратор", "Luna"],
      ["Luna", "Оркестратор"],
    ],
  );
  cleanup(dir);
});

test("orchestrator chat retries failed lead and delegated task without rerunning lead", async () => {
  const dir = tempDir("orchretry");
  const calls = [];
  let leadCalls = 0;
  let workerAttempts = 0;
  const runner = () => async (j, t, prompt, agent = {}) => {
    const name =
      agent.name ?? (t === j ? "Оркестратор" : "Проверка " + t.agent.name);
    calls.push({ name, prompt, j, t });
    if (name === "Оркестратор") {
      leadCalls++;
      if (leadCalls === 1)
        throw Error("FocusCode · лимит бесплатной модели исчерпан (429)");
      return JSON.stringify({
        reply: "Беру в работу.",
        delegate: [{ agent: "Luna", goal: "Поправь файл" }],
      });
    }
    if (name === "Luna") {
      workerAttempts++;
      if (workerAttempts === 1)
        throw Error("FocusCode · лимит бесплатной модели исчерпан (429)");
      return "Файл поправлен";
    }
    return '{"ok":true,"reason":"Проверено"}';
  };
  const { db, action } = createQueue(dir, runner);
  action({ op: "add", path: process.cwd() });
  const root = db.roots[0];

  action({ op: "ask", request: "исправь файл", roots: [root], chat: true });
  const job = db.jobs[0];
  await settle(job);
  assert.equal(job.state, "failed");
  assert.equal(job.leadDone, false);
  assert.equal(job.tasks.length, 0);
  assert.equal(leadCalls, 1);

  action({ op: "retry", id: job.id });
  assert.equal(job.state, "running");
  assert.equal(job.leadDone, false);
  await settle(job);
  assert.equal(job.state, "failed");
  assert.equal(job.leadDone, true);
  assert.equal(job.answer, "Беру в работу.");
  assert.equal(job.tasks.length, 1);
  assert.equal(job.tasks[0].state, "failed");
  assert.equal(leadCalls, 2);
  assert.equal(workerAttempts, 1);

  action({ op: "retry", id: job.id });
  assert.equal(job.state, "running");
  await settle(job);
  assert.equal(job.state, "done");
  assert.equal(job.tasks[0].state, "done");
  assert.equal(job.tasks[0].answer, "Файл поправлен");
  assert.equal(job.tasks[0].review, "Проверено");
  assert.equal(workerAttempts, 2);
  assert.equal(leadCalls, 2);
  assert.equal(calls.filter((c) => c.name === "Оркестратор").length, 2);
  // Повтор не дублирует сообщение о поручении.
  assert.equal(
    job.messages.filter((m) => m.to === "Luna").length,
    1,
  );
  cleanup(dir);
});

test("cancelling orchestrator chat while it replies keeps it cancelled", async () => {
  const dir = tempDir("orchcancel");
  let release;
  const runner = () => async (j, t, prompt, agent = {}) => {
    if (t === j) await new Promise((resolve) => (release = resolve));
    return "поздний ответ";
  };
  const { db, action } = createQueue(dir, runner);
  action({ op: "add", path: process.cwd() });
  const root = db.roots[0];
  action({ op: "ask", request: "привет", roots: [root], chat: true });
  const job = db.jobs[0];
  assert.equal(job.state, "running");
  assert.ok(release);
  action({ op: "cancel", id: job.id });
  assert.equal(job.state, "cancelled");
  release();
  await flush(40);
  assert.equal(job.state, "cancelled");
  assert.equal(job.tasks.length, 0);
  assert.equal(job.answer, undefined);
  cleanup(dir);
});

test("attachments are written for a run and removed once the job finishes", async () => {
  const dir = tempDir("files");
  const calls = [];
  const { db, action } = createQueue(dir, inlineRunner(calls));
  action({ op: "add", path: process.cwd() });
  const root = db.roots[0];
  const png =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
  action({
    op: "ask",
    request: "что на картинке?",
    roots: [root],
    chat: true,
    images: [png],
  });
  const job = db.jobs[0];
  assert.equal(job.images.length, 1);
  assert.ok(fs.existsSync(job.images[0]));
  assert.throws(() =>
    action({
      op: "ask",
      request: "битая",
      roots: [root],
      chat: true,
      images: ["data:image/png;base64,AAAA"],
    }),
  );
  await flush();
  assert.equal(job.state, "done");
  assert.equal(job.imagesCleaned, true);
  assert.equal(fs.existsSync(job.images[0]), false);
  cleanup(dir);
});
