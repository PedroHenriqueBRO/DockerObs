import React, { useEffect } from 'react';
import { Activity } from 'lucide-react';
import DockerTable from './DockerTable';
import type { DockerStats } from '../../types/docker';
import { truncate } from '../../utils/formatters';

interface StatsLiveCardProps {
  stats: DockerStats[] | null;
  loading?: boolean;
}

const StatsLiveCard: React.FC<StatsLiveCardProps> = ({ stats, loading = false }) => {
  // ── Debug: logar dados recebidos ─────────────────────────────────────
  useEffect(() => {
    console.log('[StatsLiveCard] stats recebidos:', stats);
  }, [stats]);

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
        {stats !== null && <div style={{ fontSize: 10, color: '#666', marginTop: 8 }}>stats=[] (vazio, backend emitiu array vazio)</div>}
        {stats === null && <div style={{ fontSize: 10, color: '#666', marginTop: 8 }}>stats=null (nunca recebeu update)</div>}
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

  // Debug: mostrar raw JSON do primeiro container
  const rawDebug = stats.length > 0
    ? JSON.stringify(stats[0], null, 2).split('\n').slice(0, 12).join('\n')
    : '';

  return (
    <>
      {rawDebug && (
        <details style={{ marginBottom: 8 }}>
          <summary style={{ fontSize: 10, color: '#666', cursor: 'pointer' }}>Debug: raw stats[0]</summary>
          <pre style={{ fontSize: 9, color: '#888', margin: 0, padding: 4, background: '#0a0a0e', borderRadius: 4, maxHeight: 150, overflow: 'auto', lineHeight: 1.4 }}>{rawDebug}</pre>
        </details>
      )}
      <DockerTable
        headers={['CONTAINER', 'NAME', 'CPU%', 'MEM USAGE', 'MEM%', 'NET I/O', 'BLOCK I/O']}
        rows={rows}
      />
    </>
  );
};

export default StatsLiveCard;
