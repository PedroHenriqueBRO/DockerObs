import React from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import './ConnectionStatus.css';

interface ConnectionStatusProps {
  connected?: boolean;
}

const ConnectionStatus: React.FC<ConnectionStatusProps> = ({ connected = false }) => {
  return (
    <div className={`connection-status ${connected ? 'connected' : 'disconnected'}`}>
      {connected ? (
        <>
          <Wifi size={12} className="status-dot connected" />
          <span>Conectado</span>
        </>
      ) : (
        <>
          <WifiOff size={12} className="status-dot disconnected" />
          <span>Conectando...</span>
        </>
      )}
    </div>
  );
};

export default ConnectionStatus;
