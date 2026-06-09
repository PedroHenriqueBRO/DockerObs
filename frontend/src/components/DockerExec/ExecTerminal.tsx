import React, { useEffect, useRef, useCallback, useState } from 'react';
import { Terminal, X } from 'lucide-react';

interface ExecTerminalProps {
  lines: string[];
  containerName: string | null;
  isDone: boolean;
  onInput: (text: string) => void;
  onClose: () => void;
  onStop: () => void;
  execMode: 'bash' | 'command' | null;
}

interface HistoryEntry {
  type: 'command' | 'output';
  text: string;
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
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [cwd, setCwd] = useState('~');
  const autoScrollRef = useRef(true);
  const consumedLinesRef = useRef(0);

  /* ── Nome curto do container (remove / inicial) ── */
  const shortName = containerName?.replace(/^\//, '') || '';

  /* ── Sincroniza lines do backend → history como output ── */
  useEffect(() => {
    if (lines.length > consumedLinesRef.current) {
      const newOutput = lines.slice(consumedLinesRef.current);
      consumedLinesRef.current = lines.length;
      setHistory((prev) => [
        ...prev,
        ...newOutput.map((l) => ({ type: 'output' as const, text: l })),
      ]);
    }
  }, [lines]);

  /* ── Reset quando troca de container ── */
  useEffect(() => {
    setHistory([]);
    setInputText('');
    setCwd('~');
    consumedLinesRef.current = 0;
  }, [containerName, execMode]);

  /* ── Auto-scroll ── */
  useEffect(() => {
    if (autoScrollRef.current && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history, inputText]);

  /* ── Foco ── */
  useEffect(() => {
    if (execMode === 'bash' && containerName && !isDone) {
      inputRef.current?.focus();
    }
  }, [execMode, containerName, isDone]);

  const handleScroll = useCallback(() => {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    autoScrollRef.current = scrollHeight - scrollTop - clientHeight < 50;
  }, []);

  /* ── Atualiza cwd em cd ── */
  const updateCwd = (cmd: string) => {
    if (!cmd.startsWith('cd ')) return;
    const dir = cmd.slice(3).trim();
    if (dir === '..' || dir === '../') {
      setCwd((prev) => {
        if (prev === '~' || prev === '/') return '/';
        const parts = prev.split('/').filter(Boolean);
        parts.pop();
        return parts.length === 0 ? '/' : '/' + parts.join('/');
      });
    } else if (dir.startsWith('/')) {
      setCwd(dir);
    } else if (dir === '~' || dir === '') {
      setCwd('~');
    } else {
      setCwd((prev) => {
        const base = prev === '~' ? '/root' : prev;
        const joined = base.endsWith('/') ? base + dir : base + '/' + dir;
        return joined.replace(/\/+/g, '/');
      });
    }
  };

  /* ── Submit ── */
  const handleSubmit = useCallback(() => {
    const text = inputText.trim();
    if (isDone) return;

    if (!text) {
      setInputText('');
      return;
    }

    setHistory((prev) => [...prev, { type: 'command', text }]);
    setInputText('');
    updateCwd(text);
    consumedLinesRef.current = lines.length; // marca linhas já consumidas

    // clear: limpa histórico local sem enviar ao backend
    if (text === 'clear') {
      setHistory([]);
      return;
    }

    onInput(text);

    if (text === 'exit') {
      setTimeout(() => onStop(), 300);
    }
  }, [inputText, isDone, lines.length, onInput, onStop]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit],
  );

  /* ── Renderiza prompt colorido ── */
  const renderPrompt = (): React.ReactNode => (
    <>
      <span className="text-emerald-400/70 select-none">root@{shortName}:</span>
      <span className="text-purple-400 select-none">{cwd}</span>
      <span className="text-emerald-400/70 select-none"># </span>
    </>
  );

  const renderHistoryEntry = (entry: HistoryEntry, i: number) => {
    if (entry.type === 'command') {
      return (
        <div key={i} className="whitespace-pre-wrap break-all rounded px-1 -mx-1">
          {renderPrompt()}
          <span className="text-slate-100 font-semibold">{entry.text}</span>
        </div>
      );
    }
    return (
      <div key={i} className="whitespace-pre-wrap break-all rounded px-1 -mx-1 text-slate-300">
        {entry.text || '\u00A0'}
      </div>
    );
  };

  /* ── Estado vazio ── */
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

      {/* ── Terminal ── */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        onClick={() => inputRef.current?.focus()}
        className="flex-1 overflow-y-auto p-4 font-mono text-xs leading-relaxed bg-[#0a0a0f] cursor-text"
        style={{ scrollBehavior: 'smooth' }}
      >
        {execMode === 'command' ? (
          /* ── Modo command: output simples com numeração ── */
          history.length === 0 && lines.length === 0 ? (
            <div className="flex items-center justify-center h-full text-slate-600">
              <span>Aguardando execução do comando...</span>
            </div>
          ) : (
            history.map((entry, i) => (
              <div key={i} className="text-slate-300 whitespace-pre-wrap hover:bg-white/[0.02] rounded px-1 -mx-1">
                <span className="text-slate-600 mr-2 select-none">{String(i + 1).padStart(4, '0')}</span>
                {entry.text || '\u00A0'}
              </div>
            ))
          )
        ) : (
          /* ── Modo bash: terminal com prompt ── */
          <>
            {history.length === 0 && !isDone ? (
              <div className="text-slate-500 mb-2">
                Conectado a <span className="text-emerald-400">{shortName}</span>. Digite um comando abaixo.
              </div>
            ) : (
              history.map((entry, i) => renderHistoryEntry(entry, i))
            )}

            {/* Sessão encerrada */}
            {isDone && (
              <>
                {history.map((entry, i) => renderHistoryEntry(entry, i))}
                <div className="mt-2 text-slate-500 italic">
                  <span className="text-rose-400/60">───</span> Sessão encerrada{' '}
                  <span className="text-rose-400/60">───</span>
                </div>
              </>
            )}

            {/* Linha ativa: prompt + input */}
            {!isDone && execMode === 'bash' && (
              <div className="flex items-center gap-0 mt-0.5">
                {renderPrompt()}
                <input
                  ref={inputRef}
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="flex-1 bg-transparent border-none outline-none text-slate-100 font-mono text-xs p-0 m-0 min-w-0 caret-emerald-400"
                  style={{ lineHeight: 'inherit' }}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ExecTerminal;
