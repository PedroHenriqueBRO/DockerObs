import React, { useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface LogTerminalProps {
  lines: string;
  maxLines?: number;
  title?: string;
}

const LogTerminal: React.FC<LogTerminalProps> = ({
  lines,
  maxLines = 500,
  title = 'Terminal Output',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const autoScrollRef = useRef(true);
  const prevLinesLengthRef = useRef(0);

  const allLines = lines
    .split('\n')
    .slice(-maxLines);

  // Auto-scroll when new lines arrive
  useEffect(() => {
    if (autoScrollRef.current && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
    prevLinesLengthRef.current = allLines.length;
  }, [lines]);

  const handleScroll = useCallback(() => {
    if (!containerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    // If user is near the bottom (< 40px), enable auto-scroll
    // Otherwise, disable it (user scrolled up to inspect)
    autoScrollRef.current = scrollHeight - scrollTop - clientHeight < 40;
  }, []);

  return (
    <div className="rounded-xl overflow-hidden border border-docker-400/10 bg-[#0a0a0f] shadow-lg shadow-black/20">
      {/* Title Bar — Mac-style traffic lights */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-whale-900/80 border-b border-docker-400/10">
        <span className="text-[11px] text-slate-400 font-mono font-medium">{title}</span>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500/60 hover:bg-rose-500 transition-colors" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500/60 hover:bg-amber-500 transition-colors" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/60 hover:bg-emerald-500 transition-colors" />
        </div>
      </div>

      {/* Terminal Content */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="overflow-y-auto p-4 font-mono text-xs leading-relaxed max-h-80"
        style={{ scrollBehavior: 'smooth' }}
      >
        {allLines.length === 0 || (allLines.length === 1 && allLines[0] === '') ? (
          <div className="flex flex-col items-center justify-center py-8 text-slate-600">
            <span className="text-lg mb-1">⏎</span>
            <span className="text-[11px]">Aguardando saída do terminal...</span>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {allLines.map((line, i) => (
              <motion.div
                key={`${i}-${line.slice(0, 30)}`}
                initial={{ opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.15, delay: Math.min(i * 0.001, 0.05) }}
                className="text-slate-300 whitespace-pre-wrap hover:bg-white/[0.02] rounded px-1 -mx-1"
              >
                <span className="text-docker-400/30 mr-2 select-none font-medium">
                  {String(i + 1).padStart(3, '0')}
                </span>
                {line || '\u00A0'}
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
};

export default LogTerminal;
