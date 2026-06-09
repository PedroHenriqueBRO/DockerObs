import React, { useEffect, useRef } from 'react';
import { FileText, X } from 'lucide-react';

interface LogViewerProps {
  lines: string[];
  containerName: string | null;
  onClose: () => void;
}

const LogViewer: React.FC<LogViewerProps> = ({ lines, containerName, onClose }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const autoScrollRef = useRef(true);

  useEffect(() => {
    if (autoScrollRef.current && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    autoScrollRef.current = scrollHeight - scrollTop - clientHeight < 40;
  };

  // Estado vazio — nenhum container selecionado
  if (!containerName) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-slate-600 p-8">
        <FileText size={48} className="mb-4 opacity-20" />
        <span className="text-lg font-medium mb-1">Logs do Container</span>
        <span className="text-sm text-slate-500">Selecione um container ao lado para ver seus logs em tempo real</span>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-whale-800/50 bg-whale-900/80 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <FileText size={14} className="text-docker-400 shrink-0" />
          <span className="text-sm font-semibold text-slate-200 truncate">
            Logs:{' '}
            <span className="text-docker-400">{containerName}</span>
          </span>
          <span className="text-[10px] text-slate-500 font-mono shrink-0">
            ({lines.length} linhas)
          </span>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-400/10 transition-all duration-200 shrink-0"
          title="Fechar"
        >
          <X size={14} />
        </button>
      </div>

      {/* Conteúdo dos logs */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4 font-mono text-xs leading-relaxed bg-[#0a0a0f]"
        style={{ scrollBehavior: 'smooth' }}
      >
        {lines.length === 0 ? (
          <div className="flex items-center justify-center h-full text-slate-600">
            <span>Aguardando logs...</span>
          </div>
        ) : (
          lines.map((line, i) => (
            <div
              key={i}
              className="text-slate-300 whitespace-pre-wrap hover:bg-white/[0.02] rounded px-1 -mx-1"
            >
              <span className="text-slate-600 mr-2 select-none">
                {String(i + 1).padStart(4, '0')}
              </span>
              {line || '\u00A0'}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default LogViewer;
