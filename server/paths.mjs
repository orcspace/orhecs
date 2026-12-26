import fs from "node:fs";
import path from "node:path";
export function check(ok, msg = "Проверьте параметры") {
  if (!ok) throw Error(msg);
}
export function folder(p) {
  check(typeof p === "string" && p.trim(), "Укажите абсолютный путь");
  check(path.isAbsolute(p), "Укажите абсолютный путь");
  let real;
  try {
    real = fs.realpathSync.native(p);
  } catch {
    throw Error("Папка не найдена: " + p);
  }
  let stat;
  try {
    stat = fs.statSync(real);
  } catch {
    throw Error("Папка недоступна: " + p);
  }
  check(stat.isDirectory(), "Это не папка: " + p);
  return real;
}
export function overlaps(a, b) {
  return [
    [a, b],
    [b, a],
  ].some(([x, y]) => {
    const p = path.relative(x, y);
    return !path.isAbsolute(p) && p !== ".." && !p.startsWith(".." + path.sep);
  });
}
