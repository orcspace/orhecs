import { useEffect, useState } from "react";
import type { Data, Agent } from "./model";
export function useStudio() {
  const [data, set] = useState<Data>({ agents: [], roots: [], jobs: [] });
  const [roots, select] = useState<string[]>([]);
  const [draft, edit] = useState<Agent[]>();
  const [path, change] = useState("");
  const [request, type] = useState("");
  const [error, warn] = useState("");
  const [offline, status] = useState(false);
  const [pending, wait] = useState(false);
  const [id, reply] = useState("");
  useEffect(() => {
    let live = true,
      first = true;
    async function poll() {
      try {
        const r = await fetch("/api/delegate", {
          headers: { "x-studio": "1" },
        });
        if (!r.ok) throw Error();
        const d: Data = await r.json();
        if (live) {
          set(d);
          status(false);
          if (first) {
            const saved = localStorage.getItem("space.root");
            const recent = d.jobs[0]?.roots?.[0];
            select(
              saved && d.roots.includes(saved)
                ? [saved]
                : recent && d.roots.includes(recent)
                  ? [recent]
                  : d.roots.slice(0, 1),
            );
          }
          first = false;
        }
      } catch {
        if (live) status(true);
      }
    }
    void poll();
    const timer = setInterval(poll, 1500);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    if (roots.length === 1) localStorage.setItem("space.root", roots[0]);
  }, [roots]);
  async function post(op: string, params: object = {}) {
    wait(true);
    warn("");
    try {
      const r = await fetch("/api/delegate", {
        method: "POST",
        headers: { "x-studio": "1", "Content-Type": "application/json" },
        body: JSON.stringify({ op, ...params }),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
      set(d);
      if (op === "demo") select(d.jobs[0].roots);
      if (op === "ask") {
        select(d.jobs[0].roots);
        type("");
        reply("");
      }
      if (op === "settings") edit(undefined);
      if (op === "add") {
        change("");
        select([
          d.roots.find((p: string) => p.toLowerCase() === path.toLowerCase()) ??
            d.roots.at(-1),
        ]);
      }
      return true;
    } catch (e) {
      warn(String(e));
    } finally {
      wait(false);
    }
  }
  return {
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
    id,
    reply,
    post,
  };
}
