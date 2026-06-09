import React, { useCallback, useEffect, useState } from 'react';
import ContainerExecList from '../components/DockerExec/ContainerExecList';
import ExecTerminal from '../components/DockerExec/ExecTerminal';
import { useSocketContext } from '../context/SocketContext';
import './DockerExecPage.css';

const DockerExecPage: React.FC = () => {
  const { execLines, execDoneRef, execStart, execInput, execStop, execCommand } = useSocketContext();
  const [activeContainer, setActiveContainer] = useState<string | null>(null);
  const [execMode, setExecMode] = useState<'bash' | 'command' | null>(null);
  const [isDone, setIsDone] = useState(false);
  const [lines, setLines] = useState<string[]>([]);

  // Monitorar execLines e execDoneRef
  useEffect(() => {
    setLines(execLines);
    setIsDone(execDoneRef.current);
  }, [execLines, execDoneRef]);

  // Fallback bash → sh
  useEffect(() => {
    if (execMode === 'bash' && isDone && lines.length > 0) {
      const lastLine = lines[lines.length - 1];
      if (
        lastLine?.includes('not found') ||
        lastLine?.includes('executable file not found') ||
        lastLine?.includes('No such file')
      ) {
        // Tenta sh como fallback
        setActiveContainer(activeContainer);
        setLines([]);
        setIsDone(false);
        execStart(activeContainer!, 'sh');
      }
    }
  }, [isDone, lines, execMode, activeContainer, execStart]);

  const handleClose = useCallback(() => {
    if (execMode === 'bash') {
      execStop();
    }
    setActiveContainer(null);
    setExecMode(null);
    setLines([]);
    setIsDone(false);
  }, [execMode, execStop]);

  const handleBashShell = useCallback((name: string) => {
    if (activeContainer && execMode === 'bash') {
      execStop();
    }
    setActiveContainer(name);
    setExecMode('bash');
    setLines([]);
    setIsDone(false);
    execStart(name, 'bash');
  }, [activeContainer, execMode, execStart, execStop]);

  const handleExecCommand = useCallback((name: string, command: string) => {
    if (activeContainer && execMode === 'bash') {
      execStop();
    }
    setActiveContainer(name);
    setExecMode('command');
    setLines([]);
    setIsDone(false);
    execCommand(name, command);
  }, [activeContainer, execMode, execStop, execCommand]);

  const handleInput = useCallback((text: string) => {
    execInput(text);
  }, [execInput]);

  return (
    <div className="page animate-fade-in h-full flex flex-col">
      <h2 className="page-title gradient-text">Docker Exec</h2>

      <div className="docker-exec-split">
        {/* Left Panel — Container List */}
        <div className="docker-exec-panel-left rounded-xl overflow-hidden border border-whale-800/60 bg-whale-900/40">
          <ContainerExecList
            onBashShell={handleBashShell}
            onExecCommand={handleExecCommand}
            activeContainer={activeContainer}
            execMode={execMode}
          />
        </div>

        {/* Right Panel — Terminal Output */}
        <div className="docker-exec-panel-right rounded-xl overflow-hidden border border-whale-800/60 bg-whale-900/40">
          <ExecTerminal
            lines={lines}
            containerName={activeContainer}
            isDone={isDone}
            onInput={handleInput}
            onClose={handleClose}
            onStop={execStop}
            execMode={execMode}
          />
        </div>
      </div>
    </div>
  );
};

export default DockerExecPage;
