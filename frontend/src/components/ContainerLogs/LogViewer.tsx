import React, { useEffect, useRef } from 'react';
import { FileText, Search, X } from 'lucide-react';

interface LogViewerProps {
  lines: string[];
  containerName: string | null;
  onClose: () => void;
}

function highlightText(text: string, query: string): React.ReactNode {
  if (!query.trim() || !text) return text || '\u00A0';
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, i) =>
    part.toLowerCase() === query.toLowerCase()
      ? <span key={i} className="bg-amber-400/30 text-amber-200 rounded px-0.5">{part}</span>
      : part
  );
}

const LogViewer: React.FC<LogViewerProps> = ({ lines, containerName, onClose }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const autoScrollRef = useRef(true);
  const [filterText, setFilterText] = React.useState('');

  // Limpa o filtro ao trocar de container
  useEffect(() => {
    setFilterText('');
  }, [containerName]);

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

  const filteredLines = React.useMemo(() => {
    if (!filterText.trim()) return lines;
    const lower = filterText.toLowerCase();
    return lines.filter((line) => line.toLowerCase().includes(lower));
  }, [lines, filterText]);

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
            {filterText.trim()
              ? `(${filteredLines.length}/${lines.length} linhas)`
              : `(${lines.length} linhas)`
            }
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

      {/* Barra de pesquisa */}
      <div className="flex items-center gap-2 px-4 py-2 border-b border-whale-800/30 bg-whale-950/50 shrink-0">
        <Search size={13} className="text-slate-500 shrink-0" />
        <input
          type="text"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder="Filtrar linhas… (ex: ERROR, WARNING)"
          className="flex-1 bg-transparent text-xs text-slate-300 placeholder-slate-600 outline-none border-none"
        />
        {filterText && (
          <button
            onClick={() => setFilterText('')}
            className="p-0.5 rounded text-slate-500 hover:text-slate-300 transition-colors"
            title="Limpar filtro"
          >
            <X size={13} />
          </button>
        )}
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
        ) : filteredLines.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-500">
            <Search size={24} className="mb-2 opacity-30" />
            <span className="text-sm">Nenhuma linha contém "{filterText}"</span>
          </div>
        ) : (
          filteredLines.map((line, i) => (
            <div
              key={i}
              className="text-slate-300 whitespace-pre-wrap hover:bg-white/[0.02] rounded px-1 -mx-1"
            >
              <span className="text-slate-600 mr-2 select-none">
                {String(i + 1).padStart(4, '0')}
              </span>
              {filterText.trim() ? highlightText(line, filterText) : (line || '\u00A0')}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default LogViewer;
