import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, Cpu, Microchip } from 'lucide-react';
import type { DockerStats } from '../../types/docker';
import { truncate } from '../../utils/formatters';

interface StatsLiveCardProps {
  stats: DockerStats[] | null;
  loading?: boolean;
}

// Parse CPU percentage from string like "2.50%" or "0.12%"
const parsePercent = (val: string | undefined): number => {
  if (!val) return 0;
  const num = parseFloat(val.replace('%', ''));
  return isNaN(num) ? 0 : Math.min(num, 100);
};

// Parse memory usage like "15.3MiB / 500MiB"
const parseMemPercent = (usage: string | undefined): number => {
  if (!usage) return 0;
  const match = usage.match(/([\d.]+)\s*([KMGT]iB)?\s*\/\s*([\d.]+)\s*([KMGT]iB)?/);
  if (!match) return 0;
  const used = parseFloat(match[1]);
  const total = parseFloat(match[3]);
  if (!total) return 0;
  return Math.min((used / total) * 100, 100);
};

const StatsBar: React.FC<{ label: string; value: number; color: string; icon: React.ReactNode }> = ({
  label,
  value,
  color,
  icon,
}) => (
  <div className="flex items-center gap-3 py-2">
    <div className="w-5 h-5 flex items-center justify-center text-slate-400 shrink-0">
      {icon}
    </div>
    <div className="flex-1 min-w-0">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[11px] text-slate-400 font-medium">{label}</span>
        <span className="text-[11px] font-mono font-semibold text-slate-200">
          {value.toFixed(1)}%
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-whale-800/60 overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${color}`}
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 18 }}
        />
      </div>
    </div>
  </div>
);

const StatsLiveCard: React.FC<StatsLiveCardProps> = ({ stats, loading = false }) => {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-slate-500">
        <Activity
          size={24}
          className="opacity-30 mb-2 animate-spin"
          style={{ animationDuration: '1.5s' }}
        />
        <span className="text-sm">Carregando...</span>
      </div>
    );
  }

  if (!stats || stats.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-slate-500">
        <Activity size={24} className="opacity-30 mb-2" />
        <span className="text-sm">Nenhum container em execução</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <AnimatePresence mode="popLayout">
        {stats.map((container) => {
          const cpuVal = parsePercent(container.CPUPerc || container.CPU);
          const memVal = parseMemPercent(container.MemUsage);
          const name = container.Name ? container.Name.replace(/^\//, '') : truncate(container.ID || '-', 12);

          return (
            <motion.div
              key={container.Container || container.ID}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="rounded-lg bg-whale-950/50 border border-whale-800/40 px-4 py-3"
            >
              {/* Container Name Header */}
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono font-semibold text-docker-400 truncate">
                  {name}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  {truncate(container.Container || container.ID || '-', 10)}
                </span>
              </div>

              {/* CPU Bar */}
              <StatsBar
                label="CPU"
                value={cpuVal}
                color="bg-gradient-to-r from-docker-400 to-docker-600"
                icon={<Cpu size={14} />}
              />

              {/* Memory Bar */}
              <StatsBar
                label="MEM"
                value={memVal}
                color="bg-gradient-to-r from-purple-400 to-purple-600"
                icon={<Microchip size={14} />}
              />

              {/* Stats Row */}
              <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-whale-800/30">
                <div className="text-[10px] text-slate-500">
                  <span className="text-slate-600 block">MEM USAGE</span>
                  <span className="font-mono text-slate-300">{container.MemUsage || '-'}</span>
                </div>
                <div className="text-[10px] text-slate-500">
                  <span className="text-slate-600 block">NET I/O</span>
                  <span className="font-mono text-slate-300">{container.NetIO || '-'}</span>
                </div>
                <div className="text-[10px] text-slate-500">
                  <span className="text-slate-600 block">BLOCK I/O</span>
                  <span className="font-mono text-slate-300">{container.BlockIO || '-'}</span>
                </div>
                <div className="text-[10px] text-slate-500">
                  <span className="text-slate-600 block">PIDs</span>
                  <span className="font-mono text-slate-300">{container.PIDs || '-'}</span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

export default StatsLiveCard;
