import type { GameSnapshot, HintRecommendationData, SaveListResponse } from '../types/game.ts';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const resp = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const data = (await resp.json()) as T & { error?: string };
  if (!resp.ok) {
    throw new Error(data.error ?? `HTTP ${resp.status}`);
  }
  return data;
}

export const gameApi = {
  getState: () => requestJson<GameSnapshot>('/api/state'),
  listSaves: () => requestJson<SaveListResponse>('/api/saves'),
  newSave: (slotId?: number) =>
    requestJson<GameSnapshot>('/api/saves/new', {
      method: 'POST',
      body: JSON.stringify(slotId !== undefined ? { slot_id: slotId } : {}),
    }),
  loadSave: (slotId: number) =>
    requestJson<GameSnapshot>('/api/saves/load', {
      method: 'POST',
      body: JSON.stringify({ slot_id: slotId }),
    }),
  saveProgress: (slotId?: number, cloudFogEnabled?: boolean) =>
    requestJson<GameSnapshot>('/api/saves/save', {
      method: 'POST',
      body: JSON.stringify({
        ...(slotId !== undefined ? { slot_id: slotId } : {}),
        ...(cloudFogEnabled !== undefined ? { cloud_fog_enabled: cloudFogEnabled } : {}),
      }),
    }),
  deleteSave: (slotId: number) =>
    requestJson<GameSnapshot>('/api/saves/delete', {
      method: 'POST',
      body: JSON.stringify({ slot_id: slotId }),
    }),
  selectNode: (nodeId: string) =>
    requestJson<GameSnapshot>('/api/map/select', {
      method: 'POST',
      body: JSON.stringify({ node_id: nodeId }),
    }),
  resetMap: () =>
    requestJson<GameSnapshot>('/api/map/reset', {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  playCard: (handIndex: number) =>
    requestJson<GameSnapshot>('/api/combat/play-card', {
      method: 'POST',
      body: JSON.stringify({ hand_index: handIndex }),
    }),
  endTurn: () =>
    requestJson<GameSnapshot>('/api/combat/end-turn', {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  resetCombat: () =>
    requestJson<GameSnapshot>('/api/combat/reset', {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  getHint: () => requestJson<HintRecommendationData>('/api/combat/hint'),
  applyLabConfig: (payload: Record<string, unknown>) =>
    requestJson<GameSnapshot>('/api/lab/apply', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  setDebugUnlockAll: (enabled: boolean) =>
    requestJson<GameSnapshot>('/api/debug/unlock-all', {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    }),
};
