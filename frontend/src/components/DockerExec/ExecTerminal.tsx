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

/* ── Remove sequências ANSI (incluindo OSC para título da janela) ── */
const stripAnsi = (s: string): string =>
  s
    // OSC sequences: ESC ] ... BEL (\x07)  — ex: \x1b]0;root@host:~/path\x07
    .replace(/\x1B\][^\x07\x1B]*(\x07|\x1B\\)/g, '')
    // CSI / ESC sequences padrão
    .replace(/\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~])/g, '')
    // BEL solto que possa ter sobrado
    .replace(/\x07/g, '')
    // Trim
    .trim();

/* ── Detecta se uma linha começa com prompt real ── */
const isPromptLine = (s: string): boolean =>
  /^[\w@.:\u00b7-]+:[\w@.:\/\u00b7-]+[#$]/.test(s) ||
  /^bash-\d+(\.\d+)?[$#]/.test(s) ||
  /^sh-\d+(\.\d+)?[$#]/.test(s);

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
  const [localLines, setLocalLines] = useState<string[]>([]);
  const autoScrollRef = useRef(true);
  const lastLineCountRef = useRef(0);

  /* ── Sincroniza lines do backend, stripping ANSI ── */
  useEffect(() => {
    if (lines.length > lastLineCountRef.current) {
      const newRaw = lines.slice(lastLineCountRef.current);
      lastLineCountRef.current = lines.length;
      const cleaned = newRaw.map(stripAnsi).filter((l) => l !== '');
      if (cleaned.length > 0) {
        setLocalLines((prev) => [...prev, ...cleaned]);
      }
    }
  }, [lines]);

  /* ── Reset quando troca de container ── */
  useEffect(() => {
    setLocalLines([]);
    setInputText('');
    lastLineCountRef.current = 0;
  }, [containerName, execMode]);

  /* ── Auto-scroll ── */
  useEffect(() => {
    if (autoScrollRef.current && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [localLines]);

  /* ── Foco ── */
  useEffect(() => {
    if (execMode === 'bash' && containerName && !isDone) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [execMode, containerName, isDone]);

  const handleScroll = useCallback(() => {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    autoScrollRef.current = scrollHeight - scrollTop - clientHeight < 50;
  }, []);

  /* ── Submit ── */
  const handleSubmit = useCallback(() => {
    const text = inputText.trim();
    if (isDone || !text) {
      setInputText('');
      return;
    }

    setInputText('');

    // clear: limpa local
    if (text === 'clear') {
      setLocalLines([]);
      lastLineCountRef.current = lines.length;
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

  /* ── Renderiza uma linha do terminal ── */
  const renderLine = (line: string, i: number) => {
    const isPrompt = isPromptLine(line);
    return (
      <div
        key={i}
        className={
          'whitespace-pre-wrap break-all rounded px-1 -mx-1 ' +
          (isPrompt ? 'text-emerald-300 font-semibold' : 'text-slate-300')
        }
      >
        {line || '\u00A0'}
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
          <Terminal
            size={14}
            className={`shrink-0 ${execMode === 'bash' ? 'text-emerald-400' : 'text-docker-400'}`}
          />
          <span className="text-sm font-semibold text-slate-200 truncate">
            {execMode === 'bash' ? 'Terminal' : 'Comando'}:{' '}
            <span className={execMode === 'bash' ? 'text-emerald-400' : 'text-docker-400'}>
              {containerName}
            </span>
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
          /* ── Modo command: output com numeração ── */
          localLines.length === 0 ? (
            <div className="flex items-center justify-center h-full text-slate-600">
              <span>Aguardando execução do comando...</span>
            </div>
          ) : (
            localLines.map((line, i) => (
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
          )
        ) : (
          /* ── Modo bash: terminal real ── */
          <>
            {localLines.length === 0 ? (
              <div className="flex items-center justify-center h-full text-slate-600">
                <span>Aguardando conexão com o shell...</span>
              </div>
            ) : (
              localLines.map((line, i) => renderLine(line, i))
            )}

            {/* Sessão encerrada */}
            {isDone && (
              <div className="mt-2 text-slate-500 italic">
                <span className="text-rose-400/60">───</span> Sessão encerrada{' '}
                <span className="text-rose-400/60">───</span>
              </div>
            )}

            {/* Input integrado na última linha — sem prompt falso, o bash já manda o real */}
            {!isDone && execMode === 'bash' && (
              <div className="flex items-center gap-0 mt-0.5">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="digite um comando..."
                  className="flex-1 bg-transparent border-none outline-none text-slate-100 font-mono text-xs p-0 m-0 min-w-0 caret-emerald-400 placeholder-slate-600"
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
