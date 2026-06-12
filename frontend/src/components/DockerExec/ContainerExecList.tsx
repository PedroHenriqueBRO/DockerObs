import React, { useEffect, useState, useRef } from 'react';
import { Container, RefreshCw, Terminal, TerminalSquare } from 'lucide-react';
import { apiGet } from '../../services/api';
import type { DockerContainer } from '../../types/docker';

interface ContainerExecListProps {
  onBashShell: (name: string) => void;
  onExecCommand: (name: string, command: string) => void;
  activeContainer: string | null;
  execMode: 'bash' | 'command' | null;
}

const statusDot = (state: string | undefined): string => {
  const s = (state || '').toLowerCase();
  if (s.startsWith('running') || s.startsWith('up')) return 'bg-emerald-400';
  if (s.startsWith('exited')) return 'bg-rose-400';
  if (s.startsWith('paused')) return 'bg-amber-400';
  return 'bg-slate-500';
};

const ContainerExecList: React.FC<ContainerExecListProps> = ({
  onBashShell,
  onExecCommand,
  activeContainer,
  execMode,
}) => {
  const [containers, setContainers] = useState<DockerContainer[]>([]);
  const [loading, setLoading] = useState(true);
  const [commandInput, setCommandInput] = useState<Record<string, string>>({});
  const [showInput, setShowInput] = useState<Record<string, boolean>>({});
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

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

  const handleBash = (name: string) => {
    setShowInput({});
    onBashShell(name);
  };

  const handleCommandClick = (name: string) => {
    setShowInput((prev) => {
      const next = { ...prev, [name]: !prev[name] };
      // Fecha todos os outros inputs
      Object.keys(next).forEach((k) => {
        if (k !== name) next[k] = false;
      });
      return next;
    });
    setTimeout(() => inputRefs.current[name]?.focus(), 50);
  };

  const handleCommandSubmit = (name: string) => {
    const cmd = commandInput[name]?.trim();
    if (!cmd) return;
    setShowInput({});
    setCommandInput((prev) => ({ ...prev, [name]: '' }));
    onExecCommand(name, cmd);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent, name: string) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleCommandSubmit(name);
    } else if (e.key === 'Escape') {
      setShowInput((prev) => ({ ...prev, [name]: false }));
    }
  };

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

      {/* Lista */}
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
              <div
                key={c.ID}
                className={`w-full rounded-lg border transition-all duration-200 ${
                  isActive
                    ? 'bg-docker-400/15 border-docker-400/30'
                    : 'bg-whale-950/50 border-whale-800/40 hover:bg-whale-800/30 hover:border-docker-400/20'
                }`}
              >
                {/* Linha principal */}
                <div className="flex items-center gap-3 px-4 py-3 group relative">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${statusDot(c.State)}`} />
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-medium text-slate-300 truncate block">{name}</span>
                    <span className="text-[10px] text-slate-500 truncate block">{c.Image || ''}</span>
                  </div>

                  {/* Botões visíveis no hover */}
                  <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200 shrink-0">
                    {/* Bash/sh */}
                    <button
                      onClick={(e) => { e.stopPropagation(); handleBash(name); }}
                      className="p-1.5 rounded-md bg-whale-800/60 border border-whale-700/40 text-emerald-400 hover:bg-emerald-400/20 hover:border-emerald-400/30 transition-all duration-200"
                      title="Abrir bash/sh interativo"
                    >
                      <TerminalSquare size={14} />
                    </button>
                    {/* Comando único */}
                    <button
                      onClick={(e) => { e.stopPropagation(); handleCommandClick(name); }}
                      className="p-1.5 rounded-md bg-whale-800/60 border border-whale-700/40 text-docker-400 hover:bg-docker-400/20 hover:border-docker-400/30 transition-all duration-200"
                      title="Executar comando único"
                    >
                      <Terminal size={14} />
                    </button>
                  </div>
                </div>

                {/* Caixa de texto para comando customizado */}
                {showInput[name] && (
                  <div className="px-4 pb-3">
                    <div className="flex gap-2">
                      <input
                        ref={(el) => { inputRefs.current[name] = el; }}
                        type="text"
                        value={commandInput[name] || ''}
                        onChange={(e) => setCommandInput((prev) => ({ ...prev, [name]: e.target.value }))}
                        onKeyDown={(e) => handleInputKeyDown(e, name)}
                        placeholder="Digite o comando e pressione Enter..."
                        className="flex-1 px-3 py-1.5 text-xs bg-whale-950/70 border border-docker-400/20 rounded-md text-slate-200 placeholder-slate-600 focus:outline-none focus:border-docker-400/50 font-mono"
                        autoComplete="off"
                        spellCheck={false}
                      />
                      <button
                        onClick={() => handleCommandSubmit(name)}
                        className="px-3 py-1.5 text-xs bg-docker-400/20 border border-docker-400/30 rounded-md text-docker-400 hover:bg-docker-400/30 transition-all"
                      >
                        Exec
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default ContainerExecList;
