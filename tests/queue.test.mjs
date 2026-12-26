import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createQueue } from "../server/queue.mjs";
import { overlaps } from "../server/paths.mjs";
const tick = () => new Promise((r) => setImmediate(r));
test("locks nested folders only", () => {
  assert.ok(overlaps(process.cwd(), path.resolve("src")));
  assert.ok(!overlaps(path.resolve("src"), path.resolve("src2")));
});
test("parallel branches, review gate, retry, restart, cancellation", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "space-test-"));
  const calls = [];
  const runner = (busy) => async (j, t, prompt) => {
    busy.set(t, { j, name: t.agent?.name, cwd: t.cwd || j.roots[0], c: {} });
    try {
      return await new Promise((resolve) => calls.push({ prompt, resolve }));
    } finally {
      busy.delete(t);
    }
  };
  const { db, action } = createQueue(dir, runner);
  action({ op: "add", path: process.cwd() });
  action({ op: "agent", cwd: db.roots[0] });
  action({ op: "add", path: dir });
  const ask = { op: "ask", request: "test", roots: db.roots };
  action(ask);
  const j = db.jobs[0];
  const act = (op) => action({ op, id: j.id });
  calls[0].resolve(
    JSON.stringify({
      tasks: [
        { agent: 0, root: 0, goal: "a" },
        { agent: 2, root: 1, goal: "b" },
        { agent: 1, root: 0, goal: "c", after: [0, 1] },
      ],
    }),
  );
  await tick();
  assert.equal(j.state, "ready");
  act("start");
  assert.equal(calls.length, 3);
  calls[1].resolve("first-result");
  calls[2].resolve("second");
  await tick();
  const pass = '{"ok":true,"reason":"verified"}';
  calls[3].resolve(pass);
  calls[4].resolve('{"ok":false,"reason":"redo"}');
  await tick();
  assert.equal(j.state, "failed");
  assert.equal(calls.length, 5);
  act("retry");
  assert.match(calls[5].prompt, /redo/);
  calls[5].resolve("corrected");
  await tick();
  calls[6].resolve(pass);
  await tick();
  assert.match(calls[7].prompt, /first-result/);
  assert.match(calls[7].prompt, /corrected/);
  calls[7].resolve("finished");
  await tick();
  calls[8].resolve(pass);
  await tick();
  assert.equal(j.state, "done");
  action(ask);
  assert.equal(createQueue(dir, runner).db.jobs[0].state, "failed");
  action({ op: "cancel", id: db.jobs[0].id });
  calls[9].resolve("ignored");
  await tick();
  assert.equal(db.jobs[0].state, "cancelled");
  fs.unlinkSync(path.join(dir, "jobs.json"));
  fs.rmdirSync(dir);
});

test("English identifiers preserve old messages and support lowercase mentions", async () => {
  const { ensureTeams, mentions, addAgent } =
    await import("../server/team.mjs");
  const cwd = process.cwd();
  const db = {
    roots: [cwd],
    agents: [{ name: "Луна", cwd }],
    jobs: [
      {
        tasks: [{ agent: { name: "Луна" } }],
        messages: [{ from: "Луна", to: "Вы", text: "Привет" }],
      },
    ],
  };
  ensureTeams(db);
  addAgent(db, cwd);
  assert.deepEqual(
    mentions("@luna @Mars", db.agents).map((a) => a.name),
    ["Luna", "Mars"],
  );
  assert.equal(db.jobs[0].tasks[0].agent.name, "Luna");
  assert.equal(db.jobs[0].messages[0].text, "Привет");
  assert.throws(() => mentions("@Луна", db.agents));
});
