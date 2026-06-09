import React from 'react';
import { Play, Square, Trash2, Eye } from 'lucide-react';

interface ActionButtonsProps {
  name: string;
  itemType: string;
  status?: string;
  onStart?: (name: string) => void;
  onStop?: (name: string) => void;
  onRemove?: (type: string, name: string) => void;
  onInspect?: (type: string, name: string) => void;
}

const ActionButtons: React.FC<ActionButtonsProps> = ({
  name,
  itemType,
  status,
  onStart,
  onStop,
  onRemove,
  onInspect,
}) => {
  const s = (status || '').toLowerCase();
  const isRunning = s.startsWith('running') || s.startsWith('up');
  const isStopped = s.startsWith('exited') || s.startsWith('created') || s.startsWith('remove');

  const btnBase = 'inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-all duration-150';

  return (
    <div className="flex items-center gap-1.5">
      {isRunning && onStop && (
        <button
          className={`${btnBase} bg-amber-500/10 text-amber-400 hover:bg-amber-500/20`}
          onClick={() => onStop(name)}
          title="Parar"
        >
          <Square size={11} />
          <span>Stop</span>
        </button>
      )}
      {isStopped && onStart && (
        <button
          className={`${btnBase} bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20`}
          onClick={() => onStart(name)}
          title="Iniciar"
        >
          <Play size={11} />
          <span>Start</span>
        </button>
      )}
      {(itemType !== 'container' || isStopped) && onRemove && (
        <button
          className={`${btnBase} bg-red-500/10 text-red-400 hover:bg-red-500/20`}
          onClick={() => onRemove(itemType, name)}
          title="Remover"
        >
          <Trash2 size={11} />
          <span>Remove</span>
        </button>
      )}
      {onInspect && (
        <button
          className={`${btnBase} bg-blue-500/10 text-blue-400 hover:bg-blue-500/20`}
          onClick={() => onInspect(itemType, name)}
          title="Inspecionar"
        >
          <Eye size={11} />
          <span>Inspect</span>
        </button>
      )}
    </div>
  );
};

export default ActionButtons;
