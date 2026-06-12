import React from 'react';

interface SkeletonProps {
  className?: string;
  lines?: number;
  widths?: string[];
}

const Skeleton: React.FC<SkeletonProps> = ({
  className = '',
  lines = 3,
  widths,
}) => {
  return (
    <div className={`space-y-3 ${className}`} role="status" aria-label="Loading">
      {Array.from({ length: lines }).map((_, i) => {
        // Distribute widths: first line wider, last line narrower
        const defaultWidths = ['85%', '65%', '45%'];
        const w = widths?.[i] || defaultWidths[Math.min(i, defaultWidths.length - 1)];
        return (
          <div
            key={i}
            className="h-4 rounded-md bg-gradient-to-r from-whale-800 via-whale-700/40 to-whale-800 bg-[length:200%_100%] animate-pulse shimmer"
            style={{ width: w, opacity: 1 - i * 0.08 }}
          />
        );
      })}
      <span className="sr-only">Carregando...</span>
    </div>
  );
};

// Skeleton for tables (used in docker list cards)
export const TableSkeleton: React.FC<{ rows?: number; columns?: number }> = ({
  rows = 5,
  columns = 4,
}) => {
  return (
    <div className="space-y-0" role="status" aria-label="Loading table">
      {/* Header */}
      <div className="flex gap-4 py-2.5 px-3">
        {Array.from({ length: columns }).map((_, i) => (
          <div
            key={i}
            className="h-3 rounded bg-whale-800/60 animate-pulse"
            style={{ width: `${60 + Math.random() * 30}%` }}
          />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, r) => (
        <div
          key={r}
          className="flex gap-4 py-3 px-3 border-b border-whale-800/20"
        >
          {Array.from({ length: columns }).map((_, c) => (
            <div
              key={c}
              className="h-3 rounded bg-whale-800/30 animate-pulse"
              style={{ width: `${50 + Math.random() * 40}%` }}
            />
          ))}
        </div>
      ))}
      <span className="sr-only">Carregando...</span>
    </div>
  );
};

// Skeleton for stats cards (animated bars)
export const StatsSkeleton: React.FC = () => {
  return (
    <div className="space-y-4 p-2" role="status" aria-label="Loading stats">
      {Array.from({ length: 2 }).map((_, i) => (
        <div key={i} className="rounded-lg bg-whale-950/50 border border-whale-800/40 px-4 py-3 space-y-3">
          <div className="h-4 w-1/3 rounded bg-whale-800/60 animate-pulse" />
          <div className="space-y-2">
            {Array.from({ length: 2 }).map((_, j) => (
              <div key={j} className="flex items-center gap-3">
                <div className="w-5 h-5 rounded bg-whale-800/40 animate-pulse" />
                <div className="flex-1 space-y-1">
                  <div className="flex justify-between">
                    <div className="h-3 w-8 rounded bg-whale-800/40 animate-pulse" />
                    <div className="h-3 w-10 rounded bg-whale-800/40 animate-pulse" />
                  </div>
                  <div className="h-1.5 rounded-full bg-whale-800/50 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-whale-700/30 animate-pulse"
                      style={{ width: `${40 + i * 20 + j * 15}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
      <span className="sr-only">Carregando...</span>
    </div>
  );
};

export default Skeleton;
