// ── Store vanilla (sem dependência de zustand) ─────
// Implementação mínima de store no estilo Zustand,
// sem importar nenhuma biblioteca externa.
// Isso elimina problemas de resolução ESM/CJS no Rollup.

export interface OutputEvent {
  line: string;
  done: boolean;
  exit_code?: number;
}

export type SectionKey = 'observabilidade' | 'dockerfile' | 'compose' | 'swarm';

export interface DockerStats {
  Container?: string;
  Name?: string;
  CPUPerc?: string;
  MemUsage?: string;
  MemPerc?: string;
  NetIO?: string;
  BlockIO?: string;
  PIDs?: string;
  ID?: string;
  CPU?: string;
}

type Listener = () => void;

function createVanillaStore<T extends Record<string, unknown>>(initialState: T) {
  let state = { ...initialState };
  const listeners = new Set<Listener>();

  const getState = () => state;

  const setState = (partial: Partial<T> | ((s: T) => Partial<T>)) => {
    const next = typeof partial === 'function'
      ? (partial as (s: T) => Partial<T>)(state)
      : partial;
    state = { ...state, ...next };
    listeners.forEach((fn) => fn());
  };

  const subscribe = (listener: Listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  return { getState, setState, subscribe };
}

// ── Store ──────────────────────────────────────────

interface DockerState {
  stats: DockerStats[] | null;
  buildOutput: OutputEvent | null;
  composeOutput: OutputEvent | null;
  deployOutput: OutputEvent | null;
}

const store = createVanillaStore<DockerState>({
  stats: null,
  buildOutput: null,
  composeOutput: null,
  deployOutput: null,
});

export const getDockerState = store.getState;
export const setDockerState = store.setState;
export const subscribeDockerStore = store.subscribe;

// Hook for React components
import { useSyncExternalStore, useCallback } from 'react';

export function useDockerStore(): DockerState {
  const subscribe = useCallback(
    (callback: () => void) => store.subscribe(callback),
    [],
  );
  return useSyncExternalStore(subscribe, store.getState, store.getState);
}
