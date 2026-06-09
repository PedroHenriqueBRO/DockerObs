import React from 'react';
import { Activity } from 'lucide-react';
import DockerTable from './DockerTable';
import type { DockerStats } from '../../types/docker';
import { truncate } from '../../utils/formatters';

interface StatsLiveCardProps {
  stats: DockerStats[] | null;
  loading?: boolean;
}

const StatsLiveCard: React.FC<StatsLiveCardProps> = ({ stats, loading = false }) => {
  if (loading) {
    return (
      <div className="muted" style={{ padding: '20px 0', textAlign: 'center' }}>
        <Activity
          size={24}
          style={{ opacity: 0.3, marginBottom: 8, animation: 'spin 1.5s linear infinite' }}
        />
        <div>Aguardando dados de stats...</div>
      </div>
    );
  }

  if (!stats || stats.length === 0) {
    return (
      <div className="muted" style={{ padding: '20px 0', textAlign: 'center' }}>
        <Activity size={24} style={{ opacity: 0.3, marginBottom: 8 }} />
        <div>Nenhum container em execução</div>
      </div>
    );
  }

  const rows = stats.map((c) => [
    truncate(c.Container || c.ID || '-', 14),
    c.Name ? c.Name.replace(/^\//, '') : '-',
    c.CPUPerc || c.CPU || '-',
    c.MemUsage || '-',
    c.MemPerc || '-',
    c.NetIO || '-',
    c.BlockIO || '-',
  ]);

  return (
    <DockerTable
      headers={['CONTAINER', 'NAME', 'CPU%', 'MEM USAGE', 'MEM%', 'NET I/O', 'BLOCK I/O']}
      rows={rows}
    />
  );
};

export default StatsLiveCard;
