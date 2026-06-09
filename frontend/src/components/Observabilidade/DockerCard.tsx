import React from 'react';
import { RefreshCw, Activity } from 'lucide-react';
import './DockerCard.css';

interface DockerCardProps {
  title: string;
  children: React.ReactNode;
  onRefresh?: () => void;
  isLive?: boolean;
}

const DockerCard: React.FC<DockerCardProps> = ({ title, children, onRefresh, isLive }) => {
  return (
    <div className={`docker-card ${isLive ? 'card-live' : ''}`}>
      <div className="card-header">
        <h3 className="card-title">
          {title}
          {isLive && <span className="live-badge"><Activity size={9} /> LIVE</span>}
        </h3>
        {onRefresh && (
          <button className="btn-refresh" onClick={onRefresh} title="Atualizar">
            <RefreshCw size={14} />
          </button>
        )}
      </div>
      <div className="card-body">
        {children}
      </div>
    </div>
  );
};

export default DockerCard;
