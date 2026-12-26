import {
  initialTraffic,
  liveTrafficTemplates,
  modelNodes,
  orchestrator,
  type ModelNode,
  type OrchestratorInfo,
  type TrafficRow,
  type TrafficSeed,
} from '../data/studio';

/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  ДЕМО-СЛОЙ ДАННЫХ (frontend-only)
 * ─────────────────────────────────────────────────────────────────────────────
 *  Пока бэкенда нет, снимок студии собирается из мок-данных в src/data/studio.ts.
 *  Когда появится API, замените реализации ниже на fetch():
 *
 *    getInitialSnapshot()  →  GET  /api/studio/snapshot
 *    refreshSnapshot()     →  POST /api/studio/refresh  (или повторный GET)
 *
 *  Компоненты интерфейса получают данные только через этот модуль, поэтому
 *  остальной код трогать не придётся.
 */

export interface StudioSnapshot {
  orchestrator: OrchestratorInfo;
  nodes: ModelNode[];
  traffic: TrafficRow[];
  updatedAt: number;
}

let trafficSeq = 100;
let templateCursor = 0;

function toRow(seed: Omit<TrafficSeed, 'ageSec'>, createdAt: number): TrafficRow {
  trafficSeq += 1;
  return {
    id: trafficSeq,
    createdAt,
    callerId: seed.callerId,
    targetId: seed.targetId,
    alias: seed.alias,
    model: seed.model,
    tokensIn: seed.tokensIn,
    tokensOut: seed.tokensOut,
    speed: seed.speed,
  };
}

export function getInitialSnapshot(now: number = Date.now()): StudioSnapshot {
  trafficSeq = 100;
  templateCursor = 0;

  const traffic = initialTraffic
    .map((seed) => toRow(seed, now - seed.ageSec * 1000))
    .sort((a, b) => b.createdAt - a.createdAt);

  return {
    orchestrator,
    nodes: modelNodes,
    traffic,
    updatedAt: now,
  };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/**
 * Имитация похода на бэкенд: небольшая задержка, свежая строка трафика
 * и обновлённая метка времени. Возвращает только изменившиеся поля.
 */
export async function refreshSnapshot(
  previous: StudioSnapshot,
  now: number = Date.now(),
): Promise<Pick<StudioSnapshot, 'traffic' | 'updatedAt'>> {
  await delay(700);

  const template = liveTrafficTemplates[templateCursor % liveTrafficTemplates.length];
  templateCursor += 1;

  const freshRow = toRow(template, now);

  return {
    traffic: [freshRow, ...previous.traffic].slice(0, 24),
    updatedAt: now,
  };
}
