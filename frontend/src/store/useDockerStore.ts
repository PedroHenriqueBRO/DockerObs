import { create } from 'zustand';

// ── Tipos ──────────────────────────────────────────

export interface DockerContainer {
  Id?: string;
  Names?: string;
  Image?: string;
  State?: string;
  Status?: string;
  Ports?: string;
  CreatedAt?: string;
  Mounts?: string;
  Command?: string;
  RunningFor?: string;
  Size?: string;
}

export interface DockerImage {
  ID?: string;
  Repository?: string;
  Tag?: string;
  Size?: string;
  CreatedAt?: string;
}

export interface DockerVolume {
  Name?: string;
  Driver?: string;
  Mountpoint?: string;
  CreatedAt?: string;
}

export interface DockerNetwork {
  ID?: string;
  Name?: string;
  Driver?: string;
  Scope?: string;
  CreatedAt?: string;
  Internal?: boolean;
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

export interface SwarmService {
  ID?: string;
  Name?: string;
  Mode?: string;
  Replicas?: string;
  Image?: string;
  Ports?: string;
}

export interface SwarmTask {
  ID?: string;
  Image?: string;
  DesiredState?: string;
  CurrentState?: string;
  Node?: string;
  ServiceName?: string;
  Error?: string;
}

export interface FileEntry {
  name: string;
  is_dir: boolean;
  size: number;
}

export interface ApiResponse {
  ok: boolean;
  error?: string;
  output?: string;
  entries?: FileEntry[];
  content?: string;
  pwd?: string;
  parsed?: unknown;
  config?: Record<string, unknown>;
}

export type SectionKey = 'observabilidade' | 'dockerfile' | 'compose' | 'swarm';
export type ToastType = 'info' | 'success' | 'error';

// ── Store ──────────────────────────────────────────

export interface OutputEvent {
  line: string;
  done: boolean;
  exit_code?: number;
}

interface DockerState {
  // Sidebar
  activeSection: SectionKey;
  setActiveSection: (section: SectionKey) => void;

  // Docker data
  containers: DockerContainer[];
  containersAll: DockerContainer[];
  images: DockerImage[];
  volumes: DockerVolume[];
  networks: DockerNetwork[];
  stats: DockerStats[] | null;
  services: SwarmService[];
  tasks: SwarmTask[];

  // Loading states
  loading: Record<string, boolean>;

  // Logs / Build output
  buildOutput: OutputEvent | null;
  composeOutput: OutputEvent | null;
  deployOutput: OutputEvent | null;

  // Actions
  setContainers: (containers: DockerContainer[]) => void;
  setContainersAll: (containers: DockerContainer[]) => void;
  setImages: (images: DockerImage[]) => void;
  setVolumes: (volumes: DockerVolume[]) => void;
  setNetworks: (networks: DockerNetwork[]) => void;
  setStats: (stats: DockerStats[] | null) => void;
  setServices: (services: SwarmService[]) => void;
  setTasks: (tasks: SwarmTask[]) => void;
  setLoading: (key: string, value: boolean) => void;
  setBuildOutput: (output: OutputEvent | null) => void;
  setComposeOutput: (output: OutputEvent | null) => void;
  setDeployOutput: (output: OutputEvent | null) => void;
}

const useDockerStore = create<DockerState>((set) => ({
  // ── Sidebar ──
  activeSection: 'observabilidade' as SectionKey,
  setActiveSection: (section: SectionKey) => set({ activeSection: section }),

  // ── Docker data ──
  containers: [],
  containersAll: [],
  images: [],
  volumes: [],
  networks: [],
  stats: null,
  services: [],
  tasks: [],

  // ── Loading ──
  loading: {},

  // ── Logs ──
  buildOutput: null,
  composeOutput: null,
  deployOutput: null,

  // ── Actions ──
  setContainers: (containers: DockerContainer[]) => set({ containers }),
  setContainersAll: (containersAll: DockerContainer[]) => set({ containersAll }),
  setImages: (images: DockerImage[]) => set({ images }),
  setVolumes: (volumes: DockerVolume[]) => set({ volumes }),
  setNetworks: (networks: DockerNetwork[]) => set({ networks }),
  setStats: (stats: DockerStats[] | null) => set({ stats }),
  setServices: (services: SwarmService[]) => set({ services }),
  setTasks: (tasks: SwarmTask[]) => set({ tasks }),
  setLoading: (key: string, value: boolean) => set((state) => ({
    loading: { ...state.loading, [key]: value },
  })),
  setBuildOutput: (output: OutputEvent | null) => set({ buildOutput: output }),
  setComposeOutput: (output: OutputEvent | null) => set({ composeOutput: output }),
  setDeployOutput: (output: OutputEvent | null) => set({ deployOutput: output }),
}));

export { useDockerStore };
