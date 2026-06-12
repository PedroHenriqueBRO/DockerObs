import React, { useEffect, useState } from 'react';
import { Container, RefreshCw, Terminal } from 'lucide-react';
import { apiGet } from '../../services/api';
import type { DockerContainer } from '../../types/docker';

interface ContainerListProps {
  onSelectContainer: (name: string) => void;
  activeContainer: string | null;
}

const statusDot = (state: string | undefined): string => {
  const s = (state || '').toLowerCase();
  if (s.startsWith('running') || s.startsWith('up')) return 'bg-emerald-400';
  if (s.startsWith('exited')) return 'bg-rose-400';
  if (s.startsWith('paused')) return 'bg-amber-400';
  return 'bg-slate-500';
};

const ContainerList: React.FC<ContainerListProps> = ({ onSelectContainer, activeContainer }) => {
  const [containers, setContainers] = useState<DockerContainer[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchContainers = async () => {
    setLoading(true);
    const res = await apiGet('/api/docker/ps');
    if (res.ok && res.output) {
      const parsed = res.output.split('\n').filter(Boolean).map((l) => {
        try { return JSON.parse(l); } catch { return null; }
      }).filter(Boolean);
      setContainers(parsed);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchContainers();
    const interval = setInterval(fetchContainers, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-whale-800/50 shrink-0">
        <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
          <Terminal size={14} className="text-docker-400" />
          Containers em Execução
        </h3>
        <button
          onClick={fetchContainers}
          className="p-1.5 rounded-lg text-slate-500 hover:text-docker-400 hover:bg-docker-400/10 transition-all duration-200"
          title="Atualizar"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Lista de containers */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
        {containers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-600">
            <Container size={32} className="mb-2 opacity-30" />
            <span className="text-sm">Nenhum container em execução</span>
          </div>
        ) : (
          containers.map((c) => {
            const name = c.Names || c.ID || '';
            const isActive = activeContainer === name;
            return (
              <button
                key={c.ID}
                onClick={() => onSelectContainer(name)}
                className={`w-full text-left px-4 py-3 rounded-lg border transition-all duration-200 flex items-center gap-3 ${
                  isActive
                    ? 'bg-docker-400/15 border-docker-400/30 text-docker-400'
                    : 'bg-whale-950/50 border-whale-800/40 text-slate-300 hover:bg-whale-800/30 hover:border-docker-400/20'
                }`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${statusDot(c.State)}`} />
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-medium truncate block">{name}</span>
                  <span className="text-[10px] text-slate-500 truncate block">{c.Image || ''}</span>
                </div>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="opacity-40 shrink-0"
                >
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

export default ContainerList;
