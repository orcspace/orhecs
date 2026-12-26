import { execFile } from "node:child_process";
import { focus } from "./profile.mjs";
import { check } from "./paths.mjs";
import { createQueue } from "./queue.mjs";

const MODEL_RE = /^[\w.-]+\/[\w./-]+$/;
const MODELS_TTL = 10 * 60 * 1000;
const BODY_LIMIT = 12000000;

export function createStudio() {
  const { db, action } = createQueue();
  let models = [];
  let loadedAt = 0;
  let loading = null;
  function refreshModels() {
    if (!focus || loading || Date.now() - loadedAt < MODELS_TTL) return loading;
    loading = new Promise((resolve) => {
      execFile(
        focus,
        ["models", "--standalone"],
        { windowsHide: true, timeout: 30000 },
        (err, out) => {
          if (!err)
            models = String(out)
              .split(/\r?\n/)
              .map((m) => m.trim())
              .filter((m) => MODEL_RE.test(m));
          loadedAt = Date.now();
          loading = null;
          resolve();
        },
      );
    });
    return loading;
  }
  refreshModels();
  return async (req, res) => {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    const host = String(req.headers.host || "");
    try {
      check(
        /^(localhost|127\.0\.0\.1):\d+$/.test(host) &&
          req.headers["x-studio"] === "1" &&
          (!req.headers.origin || req.headers.origin === "http://" + host),
        "Только локальный доступ",
      );
      if (req.method === "POST") {
        check(req.headers.origin === "http://" + host, "Только локальный доступ");
        check(
          /^application\/json\b/i.test(String(req.headers["content-type"] || "")),
          "Ожидается JSON",
        );
        let s = "";
        req.setEncoding("utf8");
        for await (const chunk of req) {
          s += chunk;
          check(s.length <= BODY_LIMIT, "Лимит вложений 8 МБ");
        }
        let body;
        try {
          body = JSON.parse(s);
        } catch {
          throw Error("Некорректный JSON запроса");
        }
        action(body);
      } else {
        check(req.method === "GET", "Метод не поддерживается");
        const pending = refreshModels();
        if (pending && !loadedAt) await pending;
      }
      res.end(
        JSON.stringify({ ...db, models }, (key, value) =>
          key === "images" && Array.isArray(value) ? value.length : value,
        ),
      );
    } catch (e) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: e?.message || "Ошибка запроса" }));
    }
  };
}
