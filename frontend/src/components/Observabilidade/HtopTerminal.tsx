import React, { useEffect, useRef } from 'react';
import { Terminal, Activity } from 'lucide-react';
import { useSocketContext } from '../../context/SocketContext';
import './HtopTerminal.css';

const HtopTerminal: React.FC = () => {
  const { htopOutput, connected, subscribeHtop, unsubscribeHtop } = useSocketContext();
  const scrollRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    subscribeHtop();
    return () => unsubscribeHtop();
  }, [subscribeHtop, unsubscribeHtop]);

  // Mantém scroll no topo a cada atualização (a saída é substituída por completo)
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [htopOutput]);

  return (
    <div className="htop-terminal">
      <div className="htop-terminal-header">
        <div className="flex items-center gap-2">
          <Terminal size={14} className="text-docker-400" />
          <span className="text-sm font-semibold text-slate-200">Process Monitor</span>
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-400/10 rounded">
            <Activity size={8} className="animate-pulse" />
            LIVE
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`}
          />
          <span className="text-[10px] text-slate-500">
            {connected ? 'Conectado' : 'Desconectado'}
          </span>
        </div>
      </div>
      <div className="htop-terminal-body">
        <pre ref={scrollRef} className="htop-terminal-content">
          {htopOutput || (
            <span className="text-slate-600">(aguardando saída do htop...)</span>
          )}
        </pre>
      </div>
    </div>
  );
};

export default HtopTerminal;
