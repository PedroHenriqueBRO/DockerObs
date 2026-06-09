import React, { useEffect, useRef, useState } from 'react';
import { Terminal, X, Send } from 'lucide-react';

interface ExecTerminalProps {
  lines: string[];
  containerName: string | null;
  isDone: boolean;
  onInput: (text: string) => void;
  onClose: () => void;
  onStop: () => void;
  execMode: 'bash' | 'command' | null;
}

const ExecTerminal: React.FC<ExecTerminalProps> = ({
  lines,
  containerName,
  isDone,
  onInput,
  onClose,
  onStop,
  execMode,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [inputText, setInputText] = useState('');
  const autoScrollRef = useRef(true);

  useEffect(() => {
    if (autoScrollRef.current && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  useEffect(() => {
    if (execMode === 'bash' && containerName && !isDone) {
      inputRef.current?.focus();
    }
  }, [execMode, containerName, isDone]);

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    autoScrollRef.current = scrollHeight - scrollTop - clientHeight < 40;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isDone) return;
    const text = inputText;
    setInputText('');
    onInput(text);
    if (text.trim() === 'exit') {
      setTimeout(() => onStop(), 300);
    }
  };

  // Estado vazio — nenhum container selecionado
  if (!containerName) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-slate-600 p-8">
        <Terminal size={48} className="mb-4 opacity-20" />
        <span className="text-lg font-medium mb-1">Docker Exec</span>
        <span className="text-sm text-slate-500 text-center">
          Passe o mouse sobre um container e clique em{' '}
          <span className="text-emerald-400 font-mono">bash/sh</span> para terminal interativo,<br />
          ou{' '}
          <span className="text-docker-400 font-mono">comando</span> para executar um comando único
        </span>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-whale-800/50 bg-whale-900/80 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Terminal size={14} className={`shrink-0 ${execMode === 'bash' ? 'text-emerald-400' : 'text-docker-400'}`} />
          <span className="text-sm font-semibold text-slate-200 truncate">
            {execMode === 'bash' ? 'Terminal' : 'Comando'}:{' '}
            <span className={execMode === 'bash' ? 'text-emerald-400' : 'text-docker-400'}>{containerName}</span>
          </span>
          {isDone && (
            <span className="text-[10px] text-slate-500 font-mono shrink-0">(finalizado)</span>
          )}
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-400/10 transition-all duration-200 shrink-0"
          title="Fechar"
        >
          <X size={14} />
        </button>
      </div>

      {/* Terminal Output */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4 font-mono text-xs leading-relaxed bg-[#0a0a0f]"
        style={{ scrollBehavior: 'smooth' }}
      >
        {lines.length === 0 ? (
          <div className="flex items-center justify-center h-full text-slate-600">
            {execMode === 'bash'
              ? <span>Aguardando conexão com o shell...</span>
              : <span>Aguardando execução do comando...</span>}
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

      {/* Input (apenas para bash interativo) */}
      {execMode === 'bash' && !isDone && (
        <form onSubmit={handleSubmit} className="shrink-0 border-t border-whale-800/50 bg-whale-900/80">
          <div className="flex items-center gap-2 px-4 py-2.5">
            <span className="text-emerald-400 font-mono text-xs shrink-0">$</span>
            <input
              ref={inputRef}
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Digite um comando e pressione Enter..."
              className="flex-1 bg-transparent border-none outline-none text-slate-200 font-mono text-xs placeholder-slate-600"
              autoComplete="off"
              spellCheck={false}
            />
            <button
              type="submit"
              className="p-1 rounded-md text-slate-500 hover:text-docker-400 hover:bg-docker-400/10 transition-all"
              title="Enviar comando"
            >
              <Send size={12} />
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default ExecTerminal;
