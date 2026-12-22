import type { GameSnapshot, HintRecommendationData } from '../types/game.ts';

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
};
