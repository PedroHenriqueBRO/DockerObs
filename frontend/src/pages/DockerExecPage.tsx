import React, { useCallback, useEffect, useState } from 'react';
import ContainerExecList from '../components/DockerExec/ContainerExecList';
import ExecTerminal from '../components/DockerExec/ExecTerminal';
import XtermTerminal from '../components/DockerExec/XtermTerminal';
import { useSocketContext } from '../context/SocketContext';
import './DockerExecPage.css';

const DockerExecPage: React.FC = () => {
  const {
    execLines, execRawData, execDoneRef,
    execStart, execInput, execResize, execStop, execCommand,
  } = useSocketContext();
  const [activeContainer, setActiveContainer] = useState<string | null>(null);
  const [execMode, setExecMode] = useState<'bash' | 'command' | null>(null);
  const [isDone, setIsDone] = useState(false);
  const [lines, setLines] = useState<string[]>([]);

  // ── useCallbacks primeiro (evitar temporal dead zone nos useEffect) ──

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

  const handleResize = useCallback((cols: number, rows: number) => {
    execResize(cols, rows);
  }, [execResize]);

  // ── Effects ──

  // Monitorar estado de execução
  useEffect(() => {
    setLines(execLines);
    setIsDone(execDoneRef.current);
  }, [execLines, execDoneRef, execRawData]);

  // Auto-close 3s após sessão finalizada
  useEffect(() => {
    if (isDone && execMode === 'bash') {
      const timer = setTimeout(() => handleClose(), 3000);
      return () => clearTimeout(timer);
    }
  }, [isDone, execMode, handleClose]);

  // Fallback bash → sh (quando raw data finaliza com erro)
  useEffect(() => {
    if (execMode === 'bash' && isDone && execRawData?.data) {
      const lastData = execRawData.data;
      if (
        lastData.includes('not found') ||
        lastData.includes('executable file not found') ||
        lastData.includes('No such file')
      ) {
        setLines([]);
        setIsDone(false);
        execStart(activeContainer!, 'sh');
      }
    }
  }, [isDone, execRawData, execMode, activeContainer, execStart]);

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

        {/* Right Panel */}
        <div className="docker-exec-panel-right rounded-xl overflow-hidden border border-whale-800/60 bg-whale-900/40">
          {execMode === 'command' ? (
            <ExecTerminal
              lines={lines}
              containerName={activeContainer}
              isDone={isDone}
              onInput={handleInput}
              onClose={handleClose}
              onStop={execStop}
              execMode={execMode}
            />
          ) : (
            <XtermTerminal
              containerName={activeContainer}
              isDone={isDone}
              execRawData={execRawData}
              onInput={handleInput}
              onResize={handleResize}
              onClose={handleClose}
              onStop={execStop}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default DockerExecPage;
