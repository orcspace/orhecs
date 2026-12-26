export type Profile = { model: string; engine: string; effort: string };
export type Config = { orchestrator: Profile; worker: Profile; auto: boolean };
export type Agent = {
  custom?: boolean;
  engine?: string;
  effort?: string;
  name: string;
  cwd: string;
  model: string;
  enabled: boolean;
  write: boolean;
};
const labels = {
  planning: "Планирование",
  ready: "План готов",
  queued: "В очереди",
  running: "В работе",
  review: "Проверка",
  done: "Принято",
  failed: "Нужна проверка",
  cancelled: "Отменено",
};
export type State = keyof typeof labels;
export type Task = {
  agent: Agent;
  cwd: string;
  goal: string;
  work?: boolean;
  question?: { target: Agent; text: string };
  after: number[];
  answer?: string;
  review?: string;
  state: State;
};
export type Run = {
  name: string;
  engine: string;
  effort: string;
  model: string;
  session?: string;
  input?: number;
  status: "running" | "error" | "success";
  duration?: number;
  startedAt: number;
  tool?: string;
  tools?: number;
  compacted?: boolean;
  error?: string;
  task?: number;
};
export type Job = {
  compact?: boolean;
  demo?: boolean;
  runs?: Run[];
  roots: string[];
  chat?: boolean;
  pair?: boolean;
  orchestratorChat?: boolean;
  leadDone?: boolean;
  answer?: string;
  orchestrator?: Profile;
  auto?: boolean;
  images?: number;
  messages?: { from: string; to: string; text: string }[];
  created?: number;
  ended?: number;
  tokens?: number;
  id: string;
  request: string;
  tasks: Task[];
  events: string[];
  state: State;
};
export type Session = {
  who: string;
  cwd: string;
  id?: string;
  input?: number;
  compactions: number;
  model: string;
  engine?: string;
  effort?: string;
  lastError?: string;
};
export type Data = {
  models?: string[];
  sessions?: Record<string, Session>;
  config?: Config;
  agents: Agent[];
  roots: string[];
  jobs: Job[];
};
export function badge(s: State) {
  return <small className={s}>{labels[s]}</small>;
}
