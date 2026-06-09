import { useCallback, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import type { DockerStats } from '../types/docker';
import { useDockerStore } from '../store/useDockerStore';

export function useSocket() {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [stats, setStats] = useState<DockerStats[] | null>(null);
  const [buildOutput, setBuildOutput] = useState<{ line: string; done: boolean; exit_code?: number } | null>(null);
  const [composeOutput, setComposeOutput] = useState<{ line: string; done: boolean; exit_code?: number } | null>(null);
  const [deployOutput, setDeployOutput] = useState<{ line: string; done: boolean; exit_code?: number } | null>(null);
  const statsSubscribed = useRef(false);
  const shouldSubscribe = useRef(false);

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

  const emitBuild = (data: { section: string; workdir: string; tag: string }) => {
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
    buildOutput,
    composeOutput,
    deployOutput,
    subscribeStats,
    unsubscribeStats,
    emitBuild,
    emitComposeUp,
    emitComposeDown,
    emitDeploy,
  };
}
