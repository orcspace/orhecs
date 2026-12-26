export type Accent = 'blue' | 'cyan' | 'violet' | 'amber' | 'slate';
export type NodeStatus = 'working' | 'active' | 'standby' | 'error';
export type SessionState = 'running' | 'ready' | 'queued' | 'standby' | 'error';

export interface EngineInfo {
  name: string;
  port: string;
  /** Human-readable endpoint (no raw IP) */
  endpoint: string;
  /** Endpoint with the raw IP address */
  ipEndpoint: string;
  model: string;
  quant: string;
  ctx: string;
  active: boolean;
  /** tokens per second, 0 when standby */
  speed: number;
  /** prompt cache hit rate, %, 0 when standby */
  cache: number;
  runtime: string;
}

export interface NodeSession {
  title: string;
  detail: string;
  age: string;
  state: SessionState;
  badge: string;
  tokensLabel: string;
}

export interface ModelNode {
  id: string;
  code: string;
  name: string;
  role: string;
  harness: string;
  accent: Accent;
  status: NodeStatus;
  hardware: string;
  telemetry: string[];
  engine: EngineInfo;
  session: NodeSession;
  routeAlias: string;
  footStat: string;
  sshMs: number;
  ramNote: string;
  tasksToday: number;
  tokensTodayK: number;
  avgLatencyMs: number;
  successRate: number;
  timeline: number[];
  location: string;
  ip: string;
  note?: string;
  /** Последняя ошибка выполнения, показывается на карточке узла. */
  error?: string;
}

export interface RouteRule {
  alias: string;
  targetId: string;
  model: string;
  policy: string;
  active: boolean;
  share: number;
}

export interface OrchestratorInfo {
  id: typeof ORCH_ID;
  code: string;
  name: string;
  subtitle: string;
  status: 'active';
  version: string;
  endpoint: string;
  ipEndpoint: string;
  ip: string;
  db: string;
  runtime: string;
  callsPerMin: number;
  queue: number;
  activeFlows: number;
  avgLatencyMs: number;
  successRate: number;
  tasksToday: number;
  tokensTodayK: number;
  timeline: number[];
  routes: RouteRule[];
  location: string;
}

export interface TrafficRow {
  id: number;
  createdAt: number;
  callerId: string;
  targetId: string;
  alias: string;
  model: string;
  tokensIn: number;
  tokensOut: number;
  speed: number;
}

export interface TrafficSeed {
  callerId: string;
  targetId: string;
  alias: string;
  model: string;
  tokensIn: number;
  tokensOut: number;
  speed: number;
  ageSec: number;
}

export const ORCH_ID = 'orch-00' as const;
export const ORCH_CODE = 'ORCH-00';

export const orchestrator: OrchestratorInfo = {
  id: ORCH_ID,
  code: ORCH_CODE,
  name: 'Оркестратор',
  subtitle: 'Маршрутизация задач между моделями',
  status: 'active',
  version: 'v0.1',
  endpoint: 'http://orchestrator.lab:8010/v1',
  ipEndpoint: 'http://10.20.0.2:8010/v1',
  ip: '10.20.0.2',
  db: 'Postgres · SpawnLogs',
  runtime: 'orchestra-router 0.1.4',
  callsPerMin: 15,
  queue: 2,
  activeFlows: 4,
  avgLatencyMs: 840,
  successRate: 99.2,
  tasksToday: 128,
  tokensTodayK: 412,
  timeline: [8, 11, 9, 13, 12, 15, 14, 12, 16, 15, 18, 14, 15, 13, 17, 15, 14, 16, 15, 15],
  location: 'Стойка A · контроллер',
  routes: [
    {
      alias: 'plan',
      targetId: 'pln-01',
      model: 'qwen3.5-35b-a3b',
      policy: 'Декомпозиция задачи и выбор следующей модели',
      active: true,
      share: 28,
    },
    {
      alias: 'code',
      targetId: 'cdr-02',
      model: 'qwen3-coder-30b-a3b',
      policy: 'Патчи, рефакторинг, тесты',
      active: true,
      share: 31,
    },
    {
      alias: 'research',
      targetId: 'rsr-03',
      model: 'deepseek-r1-32b',
      policy: 'Поиск, сверка фактов, выводы',
      active: true,
      share: 20,
    },
    {
      alias: 'draft',
      targetId: 'qik-04',
      model: 'qwen3.5-9b-flash',
      policy: 'Черновики, форматирование, извлечение',
      active: true,
      share: 21,
    },
    {
      alias: 'vision',
      targetId: 'vis-05',
      model: 'qwen2.5-vl-7b',
      policy: 'Изображения, PDF, графики · резерв',
      active: false,
      share: 0,
    },
    {
      alias: 'review',
      targetId: 'crt-06',
      model: 'llama-3.3-8b-instruct',
      policy: 'Критика, проверка, чек-листы · резерв',
      active: false,
      share: 0,
    },
  ],
};

const ZERO_TIMELINE = Array.from({ length: 20 }, () => 0);

export const modelNodes: ModelNode[] = [
  {
    id: 'pln-01',
    code: 'PLN-01',
    name: 'Стратег',
    role: 'Планировщик',
    harness: 'planner',
    accent: 'blue',
    status: 'working',
    hardware: 'RTX 5090 24GB + 128GB DDR5',
    telemetry: ['GPU 74%', '61°C', 'RAM 96/128G'],
    engine: {
      name: 'vLLM (DGX OS)',
      port: ':8080',
      endpoint: 'http://pln-01.lab:8080/v1',
      ipEndpoint: 'http://10.20.0.11:8080/v1',
      model: 'qwen3.5-35b-a3b',
      quant: 'Q4_K_M',
      ctx: '256K',
      active: true,
      speed: 132,
      cache: 91,
      runtime: 'vLLM 0.9 · CUDA 12.8',
    },
    session: {
      title: 'Декомпозиция · релиз 2.4',
      detail: 'plan/deep · 12 шагов',
      age: '12с',
      state: 'running',
      badge: 'LIVE',
      tokensLabel: '61k / 91%',
    },
    routeAlias: 'plan',
    footStat: '46 задач сегодня · 128K токенов',
    sshMs: 0.3,
    ramNote: '96 / 128 GB · DDR5',
    tasksToday: 46,
    tokensTodayK: 128,
    avgLatencyMs: 610,
    successRate: 98.6,
    timeline: [34, 48, 42, 61, 55, 74, 68, 82, 71, 94, 86, 108, 97, 118, 102, 124, 113, 129, 121, 132],
    location: 'Стойка A · слот 01',
    ip: '10.20.0.11',
  },
  {
    id: 'cdr-02',
    code: 'CDR-02',
    name: 'Кодер',
    role: 'Разработка',
    harness: 'coder',
    accent: 'cyan',
    status: 'working',
    hardware: 'Grace Blackwell GB10 128GB',
    telemetry: ['GPU 66%', '54°C', 'RAM 99/122G', '42W'],
    engine: {
      name: 'vLLM (GB10)',
      port: ':8081',
      endpoint: 'http://cdr-02.lab:8081/v1',
      ipEndpoint: 'http://10.20.0.12:8081/v1',
      model: 'qwen3-coder-30b-a3b',
      quant: 'FP4',
      ctx: '256K',
      active: true,
      speed: 118,
      cache: 84,
      runtime: 'vLLM 0.9 · CUDA 13.0',
    },
    session: {
      title: 'Патч · auth/session.ts',
      detail: 'code/patch · 3 файла',
      age: '48с',
      state: 'running',
      badge: 'LIVE',
      tokensLabel: '34k / 84%',
    },
    routeAlias: 'code',
    footStat: '38 задач сегодня · 96K токенов',
    sshMs: 0.4,
    ramNote: '99 / 122 GB · LPDDR5X',
    tasksToday: 38,
    tokensTodayK: 96,
    avgLatencyMs: 920,
    successRate: 97.8,
    timeline: [22, 36, 44, 39, 58, 51, 68, 62, 78, 70, 84, 76, 92, 86, 101, 94, 108, 99, 112, 118],
    location: 'Стойка A · слот 02',
    ip: '10.20.0.12',
  },
  {
    id: 'rsr-03',
    code: 'RSR-03',
    name: 'Аналитик',
    role: 'Исследование',
    harness: 'researcher',
    accent: 'violet',
    status: 'working',
    hardware: 'RTX 4090 24GB + 128GB DDR5',
    telemetry: ['GPU 82%', '71°C', 'RAM 64/128G', '287W'],
    engine: {
      name: 'SGLang',
      port: ':30000',
      endpoint: 'http://rsr-03.lab:30000/v1',
      ipEndpoint: 'http://10.20.0.13:30000/v1',
      model: 'deepseek-r1-32b',
      quant: 'AWQ',
      ctx: '128K',
      active: true,
      speed: 86,
      cache: 64,
      runtime: 'SGLang 0.5 · CUDA 12.8',
    },
    session: {
      title: 'Сравнить 4 источника по ценам API',
      detail: 'research/deep · 14 итераций',
      age: '2м',
      state: 'running',
      badge: 'LIVE',
      tokensLabel: '22k / 64%',
    },
    routeAlias: 'research',
    footStat: '17 задач сегодня · 74K токенов',
    sshMs: 0.5,
    ramNote: '64 / 128 GB · DDR5',
    tasksToday: 17,
    tokensTodayK: 74,
    avgLatencyMs: 2400,
    successRate: 96.4,
    timeline: [12, 18, 15, 26, 22, 34, 28, 41, 36, 49, 42, 55, 47, 61, 53, 66, 58, 72, 64, 86],
    location: 'Стойка B · слот 01',
    ip: '10.20.0.13',
  },
  {
    id: 'qik-04',
    code: 'QIK-04',
    name: 'Быстрый',
    role: 'Черновики и формат',
    harness: 'fast',
    accent: 'amber',
    status: 'active',
    hardware: 'Strix Halo gfx1151 128GB',
    telemetry: ['GPU 31%', '47°C', 'RAM 72/126G', '28W'],
    engine: {
      name: 'llama.cpp',
      port: ':8080',
      endpoint: 'http://qik-04.lab:8080/v1',
      ipEndpoint: 'http://10.20.0.14:8080/v1',
      model: 'qwen3.5-9b-flash',
      quant: 'Q5_K_M',
      ctx: '128K',
      active: true,
      speed: 204,
      cache: 42,
      runtime: 'llama.cpp b5120 · ROCm 7.1',
    },
    session: {
      title: 'Черновик ответа клиенту',
      detail: 'draft/fast · 2.1k токенов',
      age: '3м',
      state: 'ready',
      badge: 'READY',
      tokensLabel: '8.2k / 42%',
    },
    routeAlias: 'draft',
    footStat: '31 задача сегодня · 42K токенов',
    sshMs: 0.2,
    ramNote: '72 / 126 GB · LPDDR5X',
    tasksToday: 31,
    tokensTodayK: 42,
    avgLatencyMs: 280,
    successRate: 99.5,
    timeline: [120, 138, 131, 152, 144, 166, 158, 174, 168, 184, 176, 192, 186, 188, 182, 196, 190, 201, 195, 204],
    location: 'Стойка B · слот 02',
    ip: '10.20.0.14',
  },
  {
    id: 'vis-05',
    code: 'VIS-05',
    name: 'Зрение',
    role: 'Мультимодальность',
    harness: 'vision',
    accent: 'slate',
    status: 'standby',
    hardware: 'RTX 3080 10GB + 128GB DDR5',
    telemetry: ['SSH 0.4 мс', 'RAM 14/128G', '10GbE'],
    engine: {
      name: 'vLLM',
      port: ':8000',
      endpoint: 'http://vis-05.lab:8000/v1',
      ipEndpoint: 'http://10.20.0.15:8000/v1',
      model: 'qwen2.5-vl-7b',
      quant: 'AWQ',
      ctx: '32K',
      active: false,
      speed: 0,
      cache: 0,
      runtime: 'vLLM 0.8 · CUDA 12.6',
    },
    session: {
      title: 'Резерв · анализ изображений',
      detail: 'vision · скриншоты, PDF, графики',
      age: '—',
      state: 'standby',
      badge: 'IDLE',
      tokensLabel: '—',
    },
    routeAlias: 'vision',
    footStat: '0 задач · прогрет',
    sshMs: 0.4,
    ramNote: '14 / 128 GB · DDR5',
    tasksToday: 0,
    tokensTodayK: 0,
    avgLatencyMs: 0,
    successRate: 100,
    timeline: ZERO_TIMELINE,
    location: 'Стойка C · слот 01',
    ip: '10.20.0.15',
    note: 'Маршрут vision включится автоматически, когда оркестратор получит изображение или PDF.',
  },
  {
    id: 'crt-06',
    code: 'CRT-06',
    name: 'Критик',
    role: 'Ревью и проверка',
    harness: 'critic',
    accent: 'slate',
    status: 'standby',
    hardware: 'RTX 2080 8GB + 128GB DDR4',
    telemetry: ['SSH 0.9 мс', 'RAM 11/128G', '10GbE'],
    engine: {
      name: 'llama.cpp',
      port: ':8080',
      endpoint: 'http://crt-06.lab:8080/v1',
      ipEndpoint: 'http://10.20.0.16:8080/v1',
      model: 'llama-3.3-8b-instruct',
      quant: 'Q5_K_M',
      ctx: '64K',
      active: false,
      speed: 0,
      cache: 0,
      runtime: 'llama.cpp b5120 · CUDA 12.4',
    },
    session: {
      title: 'Ревью · план миграции БД',
      detail: 'review/check · в очереди оркестратора',
      age: '5м',
      state: 'queued',
      badge: 'QUEUED',
      tokensLabel: '—',
    },
    routeAlias: 'review',
    footStat: '1 задача в очереди',
    sshMs: 0.9,
    ramNote: '11 / 128 GB · DDR4',
    tasksToday: 0,
    tokensTodayK: 0,
    avgLatencyMs: 0,
    successRate: 100,
    timeline: ZERO_TIMELINE,
    location: 'Стойка C · слот 02',
    ip: '10.20.0.16',
    note: 'Ждёт освобождения очереди: оркестратор поднимет движок под задачу review.',
  },
];

export const initialTraffic: TrafficSeed[] = [
  { callerId: ORCH_ID, targetId: 'pln-01', alias: 'plan/deep', model: 'qwen3.5-35b-a3b', tokensIn: 1842, tokensOut: 618, speed: 132, ageSec: 2 },
  { callerId: ORCH_ID, targetId: 'cdr-02', alias: 'code/patch', model: 'qwen3-coder-30b-a3b', tokensIn: 2310, tokensOut: 904, speed: 118, ageSec: 6 },
  { callerId: ORCH_ID, targetId: 'rsr-03', alias: 'research/deep', model: 'deepseek-r1-32b', tokensIn: 1420, tokensOut: 512, speed: 86, ageSec: 14 },
  { callerId: ORCH_ID, targetId: 'qik-04', alias: 'draft/fast', model: 'qwen3.5-9b-flash', tokensIn: 612, tokensOut: 128, speed: 204, ageSec: 22 },
  { callerId: 'cdr-02', targetId: 'qik-04', alias: 'format/apply', model: 'qwen3.5-9b-flash', tokensIn: 310, tokensOut: 48, speed: 204, ageSec: 31 },
  { callerId: 'rsr-03', targetId: 'pln-01', alias: 'plan/verify', model: 'qwen3.5-35b-a3b', tokensIn: 980, tokensOut: 204, speed: 132, ageSec: 47 },
  { callerId: ORCH_ID, targetId: 'pln-01', alias: 'plan/route', model: 'qwen3.5-35b-a3b', tokensIn: 1220, tokensOut: 388, speed: 129, ageSec: 64 },
  { callerId: ORCH_ID, targetId: 'cdr-02', alias: 'code/test', model: 'qwen3-coder-30b-a3b', tokensIn: 1690, tokensOut: 742, speed: 114, ageSec: 89 },
  { callerId: 'cdr-02', targetId: 'rsr-03', alias: 'research/check', model: 'deepseek-r1-32b', tokensIn: 760, tokensOut: 190, speed: 86, ageSec: 124 },
  { callerId: ORCH_ID, targetId: 'qik-04', alias: 'draft/summary', model: 'qwen3.5-9b-flash', tokensIn: 840, tokensOut: 164, speed: 204, ageSec: 161 },
];

export const liveTrafficTemplates: Omit<TrafficSeed, 'ageSec'>[] = [
  { callerId: ORCH_ID, targetId: 'pln-01', alias: 'plan/next', model: 'qwen3.5-35b-a3b', tokensIn: 1180, tokensOut: 402, speed: 130 },
  { callerId: ORCH_ID, targetId: 'cdr-02', alias: 'code/patch', model: 'qwen3-coder-30b-a3b', tokensIn: 2040, tokensOut: 820, speed: 117 },
  { callerId: ORCH_ID, targetId: 'qik-04', alias: 'draft/format', model: 'qwen3.5-9b-flash', tokensIn: 520, tokensOut: 110, speed: 204 },
  { callerId: 'rsr-03', targetId: 'pln-01', alias: 'plan/verify', model: 'qwen3.5-35b-a3b', tokensIn: 910, tokensOut: 228, speed: 132 },
  { callerId: ORCH_ID, targetId: 'rsr-03', alias: 'research/step', model: 'deepseek-r1-32b', tokensIn: 1320, tokensOut: 476, speed: 85 },
  { callerId: 'cdr-02', targetId: 'qik-04', alias: 'format/apply', model: 'qwen3.5-9b-flash', tokensIn: 290, tokensOut: 42, speed: 204 },
  { callerId: ORCH_ID, targetId: 'pln-01', alias: 'plan/deep', model: 'qwen3.5-35b-a3b', tokensIn: 1510, tokensOut: 544, speed: 131 },
  { callerId: ORCH_ID, targetId: 'cdr-02', alias: 'code/review', model: 'qwen3-coder-30b-a3b', tokensIn: 1870, tokensOut: 688, speed: 116 },
];
