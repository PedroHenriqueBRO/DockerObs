import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, FileCode2, Layers, Server, Search, Command } from 'lucide-react';

interface CommandItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  action: () => void;
}

const CommandPalette: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const commands: CommandItem[] = [
    {
      id: 'observabilidade',
      label: 'Ir para Observabilidade Geral',
      icon: <Activity size={16} />,
      action: () => { navigate('/observabilidade'); setIsOpen(false); },
    },
    {
      id: 'dockerfile',
      label: 'Ir para DockerFile',
      icon: <FileCode2 size={16} />,
      action: () => { navigate('/dockerfile'); setIsOpen(false); },
    },
    {
      id: 'compose',
      label: 'Ir para DockerCompose',
      icon: <Layers size={16} />,
      action: () => { navigate('/compose'); setIsOpen(false); },
    },
    {
      id: 'swarm',
      label: 'Ir para DockerSwarm',
      icon: <Server size={16} />,
      action: () => { navigate('/swarm'); setIsOpen(false); },
    },
  ];

  // Keyboard listener: Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
      setQuery('');
    }
  }, [isOpen]);

  const filtered = query.trim()
    ? commands.filter((cmd) =>
        cmd.label.toLowerCase().includes(query.toLowerCase())
      )
    : commands;

  const handleSelect = useCallback((cmd: CommandItem) => {
    cmd.action();
  }, []);

  const handleKeyNav = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && filtered.length > 0) {
        handleSelect(filtered[0]);
      }
    },
    [filtered, handleSelect]
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
            onClick={() => setIsOpen(false)}
          />

          {/* Palette */}
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.96 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="fixed top-[15%] left-1/2 -translate-x-1/2 w-full max-w-lg z-50"
          >
            <div className="bg-whale-900 border border-docker-400/15 rounded-2xl shadow-2xl shadow-black/40 overflow-hidden">
              {/* Search Input */}
              <div className="flex items-center gap-3 px-5 py-4 border-b border-whale-800/60">
                <Search size={18} className="text-slate-500 shrink-0" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyNav}
                  placeholder="Digite para navegar..."
                  className="flex-1 bg-transparent text-sm text-slate-200 placeholder-slate-500 outline-none border-none"
                />
                <kbd className="hidden sm:inline-flex items-center gap-1 px-2 py-1 text-[10px] font-mono text-slate-500 bg-whale-950/50 rounded border border-whale-800/40">
                  <Command size={10} />
                  K
                </kbd>
              </div>

              {/* Results */}
              <div className="max-h-72 overflow-y-auto p-2">
                {filtered.length === 0 ? (
                  <div className="text-center py-6 text-slate-500 text-sm">
                    Nenhum resultado para "{query}"
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    {filtered.map((cmd) => (
                      <button
                        key={cmd.id}
                        onClick={() => handleSelect(cmd)}
                        className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-docker-400/10 hover:text-docker-400 transition-all duration-150 text-left group"
                      >
                        <span className="text-slate-500 group-hover:text-docker-400 transition-colors">
                          {cmd.icon}
                        </span>
                        <span className="flex-1">{cmd.label}</span>
                        <span className="text-[10px] text-slate-600 font-mono opacity-0 group-hover:opacity-100 transition-opacity">
                          ↵
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer Hint */}
              <div className="px-5 py-2.5 border-t border-whale-800/40 bg-whale-950/30">
                <div className="flex items-center gap-4 text-[10px] text-slate-600">
                  <span>↑↓ Navegar</span>
                  <span>↵ Selecionar</span>
                  <span>Esc Fechar</span>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default CommandPalette;
