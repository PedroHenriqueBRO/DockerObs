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

  return (
    <span className="actions-cell flex items-center gap-1.5">
      {isRunning && onStop && (
        <button
          className="btn-action stop"
          onClick={() => onStop(name)}
          title="Parar"
        >
          <Square size={10} />
          <span>Stop</span>
        </button>
      )}
      {isStopped && onStart && (
        <button
          className="btn-action start"
          onClick={() => onStart(name)}
          title="Iniciar"
        >
          <Play size={10} />
          <span>Start</span>
        </button>
      )}
      {(itemType !== 'container' || isStopped) && onRemove && (
        <button
          className="btn-action remove"
          onClick={() => onRemove(itemType, name)}
          title="Remover"
        >
          <Trash2 size={10} />
          <span>Remove</span>
        </button>
      )}
      {onInspect && (
        <button
          className="btn-action inspect"
          onClick={() => onInspect(itemType, name)}
          title="Inspecionar"
        >
          <Eye size={10} />
          <span>Inspect</span>
        </button>
      )}
    </span>
  );
};

export default ActionButtons;
