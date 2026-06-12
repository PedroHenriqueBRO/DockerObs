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
  Digest?: string;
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

export interface SwarmNode {
  ID?: string;
  Hostname?: string;
  Status?: string;
  Availability?: string;
  ManagerStatus?: string;
  EngineVersion?: string;
}

export interface SwarmStack {
  Name?: string;
  Services?: string;
  Orchestrator?: string;
  Namespace?: string;
}

export interface TopologyNode extends SwarmNode {}

export interface TopologyService {
  ID?: string;
  Name?: string;
  Mode?: string;
  Replicas?: string;
  Image?: string;
  Ports?: string;
  Networks?: string[];
}

export interface TopologyTask {
  ID?: string;
  Image?: string;
  DesiredState?: string;
  CurrentState?: string;
  Node?: string;
  ServiceName?: string;
  Error?: string;
}

export interface TopologyNetwork {
  ID?: string;
  Name?: string;
  Driver?: string;
  Scope?: string;
}

export interface SwarmTopologyResponse {
  ok: boolean;
  error?: string;
  nodes: TopologyNode[];
  services: TopologyService[];
  tasks: TopologyTask[];
  networks: TopologyNetwork[];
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
  base_path?: string;
  parsed?: unknown;
  config?: Record<string, unknown>;
}

export type SectionKey = 'observabilidade' | 'dockerfile' | 'compose' | 'swarm';

export type ToastType = 'info' | 'success' | 'error';
