import React, { useEffect, useRef, useCallback } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { X } from 'lucide-react';
import type { ExecRawData } from '../../hooks/useSocket';

interface XtermTerminalProps {
  containerName: string | null;
  isDone: boolean;
  execRawData: ExecRawData | null;
  onInput: (text: string) => void;
  onResize: (cols: number, rows: number) => void;
  onClose: () => void;
  onStop: () => void;
}

const XtermTerminal: React.FC<XtermTerminalProps> = ({
  containerName,
  isDone,
  execRawData,
  onInput,
  onResize,
  onClose,
  onStop,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const terminalRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const isDoneRef = useRef(isDone);
  isDoneRef.current = isDone;
  // Evitar resize loop: rastreia últimas dimensões reportadas
  const lastReportedDims = useRef({ cols: 0, rows: 0 });
  const resizeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* ── Monta xterm.js ── */
  useEffect(() => {
    if (!containerRef.current || !containerName) return;

    const term = new Terminal({
      cursorBlink: true,
      cursorStyle: 'bar',
      fontSize: 13,
      fontFamily: "'JetBrains Mono', 'SF Mono', 'Fira Code', monospace",
      theme: {
        background: '#0a0a0f',
        foreground: '#e2e8f0',
        cursor: '#34d399',
        cursorAccent: '#0a0a0f',
        selectionBackground: 'rgba(52, 211, 153, 0.3)',
        black: '#1e293b',
        red: '#ef4444',
        green: '#34d399',
        yellow: '#fbbf24',
        blue: '#60a5fa',
        magenta: '#a78bfa',
        cyan: '#22d3ee',
        white: '#e2e8f0',
        brightBlack: '#475569',
        brightRed: '#f87171',
        brightGreen: '#6ee7b7',
        brightYellow: '#fde68a',
        brightBlue: '#93c5fd',
        brightMagenta: '#c4b5fd',
        brightCyan: '#67e8f9',
        brightWhite: '#f8fafc',
      },
      allowTransparency: false,
      scrollback: 2000,
      allowProposedApi: true,
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(containerRef.current);
    fitAddon.fit();

    term.onData((data) => {
      if (!isDoneRef.current) {
        onInput(data);
      }
    });

    terminalRef.current = term;
    fitAddonRef.current = fitAddon;

    // Reporta dimensões iniciais do terminal para o backend
    const initialCols = term.cols;
    const initialRows = term.rows;
    if (initialCols && initialRows) {
      onResize(initialCols, initialRows);
    }

    return () => {
      term.dispose();
      terminalRef.current = null;
      fitAddonRef.current = null;
    };
  }, [containerName]); // só monta/desmonta quando troca de container

  /* ── Escreve dados raw no terminal ── */
  useEffect(() => {
    if (!terminalRef.current || !execRawData) return;
    if (execRawData.data) {
      terminalRef.current.write(execRawData.data);
    }
  }, [execRawData]);

  /* ── Resize + reportar dimensões ao PTY com debounce ── */
  useEffect(() => {
    if (!fitAddonRef.current || !containerRef.current || !terminalRef.current) return;

    const REPORT_INTERVAL = 150; // ms — evita enxurrada de exec:resize
    let pendingDims = { cols: 0, rows: 0 };

    const doReport = () => {
      const { cols, rows } = pendingDims;
      if (cols > 0 && rows > 0 &&
          (cols !== lastReportedDims.current.cols || rows !== lastReportedDims.current.rows)) {
        lastReportedDims.current = { cols, rows };
        onResize(cols, rows);
      }
      resizeTimerRef.current = null;
    };

    const observer = new ResizeObserver(() => {
      try {
        fitAddonRef.current?.fit();
        const term = terminalRef.current;
        if (term?.cols && term?.rows) {
          pendingDims = { cols: term.cols, rows: term.rows };
          // Debounce: só reporta depois que o container PARAR de redimensionar
          if (resizeTimerRef.current) clearTimeout(resizeTimerRef.current);
          resizeTimerRef.current = setTimeout(doReport, REPORT_INTERVAL);
        }
      } catch {
        // ignora erros durante dispose
      }
    });
    observer.observe(containerRef.current);
    return () => {
      observer.disconnect();
      if (resizeTimerRef.current) clearTimeout(resizeTimerRef.current);
    };
  }, [containerName, onResize]);

  /* ── Estado vazio ── */
  if (!containerName) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-slate-600 p-8">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mb-4 opacity-20">
          <polyline points="4 17 10 11 4 5" />
          <line x1="12" y1="19" x2="20" y2="19" />
        </svg>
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
          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
          <span className="text-sm font-semibold text-slate-200 truncate">
            Terminal: <span className="text-emerald-400">{containerName}</span>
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

      {/* Terminal Xterm.js */}
      <div
        ref={containerRef}
        className="flex-1 min-h-0"
        style={{ background: '#0a0a0f' }}
      />

      {/* Sessão encerrada */}
      {isDone && (
        <div className="shrink-0 px-5 py-2 border-t border-whale-800/50 bg-whale-900/80">
          <span className="text-xs text-slate-500 italic">
            <span className="text-rose-400/60">───</span> Sessão encerrada{' '}
            <span className="text-rose-400/60">───</span>
          </span>
        </div>
      )}
    </div>
  );
};

export default XtermTerminal;
