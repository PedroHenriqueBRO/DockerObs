import React from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, Activity } from 'lucide-react';

interface DockerCardProps {
  title: string;
  children: React.ReactNode;
  onRefresh?: () => void;
  isLive?: boolean;
}

const DockerCard: React.FC<DockerCardProps> = ({ title, children, onRefresh, isLive }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={`rounded-xl border ${
        isLive
          ? 'border-docker-400/20 bg-gradient-to-br from-docker-400/5 to-transparent'
          : 'border-whale-800/60 bg-whale-900/40'
      } backdrop-blur-sm overflow-hidden hover:border-docker-400/20 transition-colors duration-300`}
    >
      <div className="flex items-center justify-between px-5 py-3 border-b border-whale-800/50">
        <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
          {title}
          {isLive && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-400/10 rounded">
              <Activity size={8} className="animate-pulse" />
              LIVE
            </span>
          )}
        </h3>
        {onRefresh && (
          <button
            onClick={onRefresh}
            className="p-1.5 rounded-lg text-slate-500 hover:text-docker-400 hover:bg-docker-400/10 transition-all duration-200"
            title="Atualizar"
          >
            <RefreshCw size={13} />
          </button>
        )}
      </div>
      <div className="p-5">
        {children}
      </div>
    </motion.div>
  );
};

export default DockerCard;
