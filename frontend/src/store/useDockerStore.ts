import { create } from 'zustand';

// ── Tipos do store ─────────────────────────────────

export interface OutputEvent {
  line: string;
  done: boolean;
  exit_code?: number;
}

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

// ── Store ──────────────────────────────────────────

interface DockerState {
  stats: DockerStats[] | null;
  buildOutput: OutputEvent | null;
  composeOutput: OutputEvent | null;
  deployOutput: OutputEvent | null;
}

interface DockerActions {
  setStats: (stats: DockerStats[] | null) => void;
  setBuildOutput: (output: OutputEvent | null) => void;
  setComposeOutput: (output: OutputEvent | null) => void;
  setDeployOutput: (output: OutputEvent | null) => void;
}

type FullDockerStore = DockerState & DockerActions;

const initialState: DockerState = {
  stats: null,
  buildOutput: null,
  composeOutput: null,
  deployOutput: null,
};

const useDockerStore = create<FullDockerStore>()((set) => ({
  ...initialState,
  setStats: (stats) => set({ stats }),
  setBuildOutput: (output) => set({ buildOutput: output }),
  setComposeOutput: (output) => set({ composeOutput: output }),
  setDeployOutput: (output) => set({ deployOutput: output }),
}));

export { useDockerStore };
