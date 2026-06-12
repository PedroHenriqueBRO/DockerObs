import React from 'react';
import ContainerList from '../components/ContainerLogs/ContainerList';
import LogViewer from '../components/ContainerLogs/LogViewer';
import { useSocketContext } from '../context/SocketContext';
import './ContainerLogsPage.css';

const ContainerLogsPage: React.FC = () => {
  const { logsLines, subscribeLogs, unsubscribeLogs } = useSocketContext();
  const [activeContainer, setActiveContainer] = React.useState<string | null>(null);

  const handleSelectContainer = (name: string) => {
    if (activeContainer === name) return;
    if (activeContainer) unsubscribeLogs();
    setActiveContainer(name);
    subscribeLogs(name);
  };

  const handleClose = () => {
    if (activeContainer) unsubscribeLogs();
    setActiveContainer(null);
  };

  return (
    <div className="page animate-fade-in h-full flex flex-col">
      <h2 className="page-title gradient-text">Container Logs</h2>

      <div className="container-logs-split">
        {/* Left Panel — Container List */}
        <div className="container-logs-panel-left rounded-xl overflow-hidden border border-whale-800/60 bg-whale-900/40">
          <ContainerList
            onSelectContainer={handleSelectContainer}
            activeContainer={activeContainer}
          />
        </div>

        {/* Right Panel — Log Viewer */}
        <div className="container-logs-panel-right rounded-xl overflow-hidden border border-whale-800/60 bg-whale-900/40">
          <LogViewer
            lines={logsLines}
            containerName={activeContainer}
            onClose={handleClose}
          />
        </div>
      </div>
    </div>
  );
};

export default ContainerLogsPage;
