import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { check } from "./paths.mjs";
import { defaults, validEffort } from "./profile.mjs";

export function addAgent(db, cwd, config = {}) {
  check(db.roots.includes(cwd), "Выберите папку");
  const index = db.agents.length;
  const name =
    [
      "Luna",
      "Mars",
      "Vega",
      "Orion",
      "Lyra",
      "Atlas",
      "Mira",
      "Nova",
      "Echo",
      "Iris",
      "Jade",
      "Finn",
      "Max",
      "Ruby",
      "Sky",
      "Leo",
    ][index] || "Agent" + (index + 1);
  const fallback = db.config?.worker?.effort ?? defaults.effort;
  db.agents.push({
    name,
    cwd,
    enabled: config.enabled ?? true,
    write: config.write ?? false,
    custom: !!config.custom,
    engine: defaults.engine,
    model: defaults.model,
    effort: validEffort(config.effort, validEffort(fallback, defaults.effort)),
  });
}
export function ensureTeams(db) {
  if (db.agents.some((a) => !a.cwd || !/^[A-Za-z]+[0-9]*$/.test(a.name))) {
    const old = db.agents;
    db.agents = [];
    old.forEach((a) => addAgent(db, a.cwd ?? db.roots[0], a));
    const rename = new Map(old.map((a, i) => [a.name, db.agents[i].name]));
    const translated = (name) => rename.get(name) ?? name;
    for (const j of db.jobs ?? []) {
      for (const a of j.agents ?? []) a.name = translated(a.name);
      for (const t of j.tasks ?? []) {
        if (t.agent) t.agent.name = translated(t.agent.name);
        if (t.question?.target) t.question.target.name = translated(t.question.target.name);
      }
      for (const m of j.messages ?? []) {
        m.from = translated(m.from);
        m.to = translated(m.to);
      }
    }
  }
  for (const cwd of db.roots) {
    if (!db.agents.some((a) => a.cwd === cwd)) {
      addAgent(db, cwd);
    }
  }
}
export function mentions(text, agents) {
  const names = new Set(
    Array.from(
      text.matchAll(/(?:^|[^\p{L}\p{N}_@])@([\p{L}\p{N}_-]+)/gu),
      (m) => m[1].toLowerCase(),
    ),
  );
  return [...names].map((name) => {
    const agent = agents.find((a) => a.name.toLowerCase() === name);
    check(
      agent,
      "Агент @" + name + " недоступен. Проверьте папку и настройки.",
    );
    return agent;
  });
}
export function attachments(dir, images = []) {
  check(Array.isArray(images) && images.length <= 4, "До четырёх изображений");
  const files = images.map((image) => {
    const m = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+=*)$/.exec(
      image,
    );
    check(m, "Ожидается PNG, JPEG или WebP");
    const bytes = Buffer.from(m[2], "base64");
    const magic = bytes.subarray(0, 12).toString("hex");
    check(
      m[1] === "png"
        ? magic.startsWith("89504e470d0a1a0a")
        : m[1] === "jpeg"
          ? magic.startsWith("ffd8ff")
          : /^52494646........57454250/.test(magic),
      "Повреждён файл",
    );
    return { bytes, file: path.join(dir, randomUUID() + "." + m[1]) };
  });
  check(
    files.reduce((n, f) => n + f.bytes.length, 0) <= 8 * 1024 ** 2,
    "Изображения должны занимать до 8 МБ",
  );
  return files.map(({ bytes, file }) => {
    fs.writeFileSync(file, bytes, { flag: "wx" });
    return file;
  });
}
