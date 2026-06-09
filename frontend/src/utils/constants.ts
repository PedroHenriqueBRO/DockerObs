import type { SectionKey } from '../types/docker';

export const SECTIONS: SectionKey[] = [
  'observabilidade',
  'dockerfile',
  'compose',
  'swarm',
];

export const SECTION_LABELS: Record<SectionKey, string> = {
  observabilidade: 'Observabilidade Geral',
  dockerfile: 'DockerFile',
  compose: 'DockerCompose',
  swarm: 'DockerSwarm',
};

export const SAVE_DELAY = 1500;
export const AUTO_REFRESH_INTERVAL = 10000;
