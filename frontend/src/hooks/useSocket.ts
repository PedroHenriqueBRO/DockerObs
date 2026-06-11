import { useCallback, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import type { DockerStats } from '../types/docker';
import { useDockerStore } from '../store/useDockerStore';

export interface ExecRawData {
  data: string;
  done: boolean;
}

export function useSocket() {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [stats, setStats] = useState<DockerStats[] | null>(null);
  const [htopOutput, setHtopOutput] = useState<string>('');
  const [logsLines, setLogsLines] = useState<string[]>([]);
  const [execLines, setExecLines] = useState<string[]>([]);
  const [execRawData, setExecRawData] = useState<ExecRawData | null>(null);
  const execDoneRef = useRef(false);
  const [buildOutput, setBuildOutput] = useState<{ line: string; done: boolean; exit_code?: number } | null>(null);
  const [composeOutput, setComposeOutput] = useState<{ line: string; done: boolean; exit_code?: number } | null>(null);
  const [deployOutput, setDeployOutput] = useState<{ line: string; done: boolean; exit_code?: number } | null>(null);
  const statsSubscribed = useRef(false);
  const shouldSubscribe = useRef(false);
  const htopSubscribed = useRef(false);
  const logsSubscribedRef = useRef<string | null>(null);

  useEffect(() => {
    const socket = io({
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      if (shouldSubscribe.current && !statsSubscribed.current) {
        socket.emit('stats:subscribe');
        statsSubscribed.current = true;
      }
      if (htopSubscribed.current) {
        socket.emit('htop:subscribe');
      }
    });
    socket.on('disconnect', () => {
      setConnected(false);
      statsSubscribed.current = false;
    });
    socket.on('connect_error', () => setConnected(false));

    socket.on('stats:update', (containers: DockerStats[]) => {
      setStats(containers);
      useDockerStore.getState().setStats(containers);
    });

    socket.on('htop:update', (data: { output: string }) => {
      setHtopOutput(data.output);
    });

    socket.on('logs:line', (data: { container: string; line: string }) => {
      setLogsLines((prev) => {
        const next = [...prev, data.line];
        return next.length > 100 ? next.slice(-100) : next;
      });
    });

    socket.on('exec:output', (data: { data?: string; line?: string; done: boolean }) => {
      if (data.done) {
        execDoneRef.current = true;
        setExecRawData({ data: '', done: true });
        return;
      }

      if (data.data !== undefined) {
        // Modo raw (xterm.js) — chunk do PTY
        setExecRawData({ data: data.data, done: false });
      } else if (data.line !== undefined) {
        // Modo linha (command mode legado)
        setExecLines((prev) => {
          const next = [...prev, data.line!];
          return next.length > 500 ? next.slice(-500) : next;
        });
      }
    });

    socket.on('build:output', (data: { line: string; done: boolean; exit_code?: number }) => {
      setBuildOutput((prev) => {
        if (prev && !prev.done) {
          const merged = { line: prev.line + '\n' + data.line, done: data.done, exit_code: data.exit_code };
          useDockerStore.getState().setBuildOutput(merged);
          return merged;
        }
        useDockerStore.getState().setBuildOutput(data);
        return data;
      });
      if (data.done) setTimeout(() => useDockerStore.getState().setBuildOutput(null), 3000);
    });

    socket.on('compose:output', (data: { line: string; done: boolean; exit_code?: number }) => {
      setComposeOutput((prev) => {
        if (prev && !prev.done) {
          const merged = { line: prev.line + '\n' + data.line, done: data.done, exit_code: data.exit_code };
          useDockerStore.getState().setComposeOutput(merged);
          return merged;
        }
        useDockerStore.getState().setComposeOutput(data);
        return data;
      });
      if (data.done) setTimeout(() => useDockerStore.getState().setComposeOutput(null), 3000);
    });

    socket.on('deploy:output', (data: { line: string; done: boolean; exit_code?: number }) => {
      setDeployOutput((prev) => {
        if (prev && !prev.done) {
          const merged = { line: prev.line + '\n' + data.line, done: data.done, exit_code: data.exit_code };
          useDockerStore.getState().setDeployOutput(merged);
          return merged;
        }
        useDockerStore.getState().setDeployOutput(data);
        return data;
      });
      if (data.done) setTimeout(() => useDockerStore.getState().setDeployOutput(null), 3000);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const subscribeStats = useCallback(() => {
    shouldSubscribe.current = true;
    if (socketRef.current?.connected && !statsSubscribed.current) {
      socketRef.current.emit('stats:subscribe');
      statsSubscribed.current = true;
    }
  }, []);

  const unsubscribeStats = useCallback(() => {
    shouldSubscribe.current = false;
    if (socketRef.current?.connected && statsSubscribed.current) {
      socketRef.current.emit('stats:unsubscribe');
      statsSubscribed.current = false;
      setStats(null);
      useDockerStore.getState().setStats(null);
    }
  }, []);

  const subscribeHtop = useCallback(() => {
    htopSubscribed.current = true;
    if (socketRef.current?.connected) {
      socketRef.current.emit('htop:subscribe');
    }
  }, []);

  const unsubscribeHtop = useCallback(() => {
    htopSubscribed.current = false;
    if (socketRef.current?.connected) {
      socketRef.current.emit('htop:unsubscribe');
      setHtopOutput('');
    }
  }, []);

  const subscribeLogs = useCallback((container: string) => {
    if (logsSubscribedRef.current) {
      socketRef.current?.emit('logs:unsubscribe', { container: logsSubscribedRef.current });
    }
    logsSubscribedRef.current = container;
    setLogsLines([]);
    if (socketRef.current?.connected) {
      socketRef.current.emit('logs:subscribe', { container });
    }
  }, []);

  const unsubscribeLogs = useCallback(() => {
    if (logsSubscribedRef.current) {
      socketRef.current?.emit('logs:unsubscribe', { container: logsSubscribedRef.current });
      logsSubscribedRef.current = null;
      setLogsLines([]);
    }
  }, []);

  const execStart = useCallback((container: string, shell: string = 'bash') => {
    setExecLines([]);
    setExecRawData(null);
    execDoneRef.current = false;
    socketRef.current?.emit('exec:start', { container, shell });
  }, []);

  const execInput = useCallback((text: string) => {
    socketRef.current?.emit('exec:input', { text });
  }, []);

  const execResize = useCallback((cols: number, rows: number) => {
    socketRef.current?.emit('exec:resize', { cols, rows });
  }, []);

  const execStop = useCallback(() => {
    execDoneRef.current = true;
    setExecRawData(null);
    socketRef.current?.emit('exec:stop');
  }, []);

  const execCommand = useCallback((container: string, command: string) => {
    setExecLines([]);
    setExecRawData(null);
    execDoneRef.current = false;
    socketRef.current?.emit('exec:command', { container, command });
  }, []);

  const emitBuild = (data: { section: string; workdir: string; tag: string; dockerfile?: string; context?: string }) => {
    setBuildOutput(null);
    useDockerStore.getState().setBuildOutput(null);
    socketRef.current?.emit('build:start', data);
  };

  const emitComposeUp = (data: { file: string; flags: Record<string, boolean> }) => {
    setComposeOutput(null);
    useDockerStore.getState().setComposeOutput(null);
    socketRef.current?.emit('compose:up', data);
  };

  const emitComposeDown = (data: { file: string }) => {
    setComposeOutput(null);
    useDockerStore.getState().setComposeOutput(null);
    socketRef.current?.emit('compose:down', data);
  };

  const emitDeploy = (data: { file: string; stack_name: string }) => {
    setDeployOutput(null);
    useDockerStore.getState().setDeployOutput(null);
    socketRef.current?.emit('deploy:start', data);
  };

  return {
    connected,
    stats,
    htopOutput,
    logsLines,
    execLines,
    execRawData,
    execDoneRef,
    buildOutput,
    composeOutput,
    deployOutput,
    subscribeStats,
    unsubscribeStats,
    subscribeHtop,
    unsubscribeHtop,
    subscribeLogs,
    unsubscribeLogs,
    execStart,
    execInput,
    execResize,
    execStop,
    execCommand,
    emitBuild,
    emitComposeUp,
    emitComposeDown,
    emitDeploy,
  };
}
