import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Activity,
  FileCode2,
  Layers,
  Server,
  Github,
  Container,
} from 'lucide-react';
import { DockerIcon } from '../Icons/DockerIcons';

const navItems = [
  { path: '/observabilidade', label: 'Observabilidade Geral', icon: Activity },
  { path: '/dockerfile', label: 'DockerFile', icon: FileCode2 },
  { path: '/compose', label: 'DockerCompose', icon: Layers },
  { path: '/swarm', label: 'DockerSwarm', icon: Server },
];

const Sidebar: React.FC = () => {
  const location = useLocation();
  const [connected, setConnected] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      const socket = (window as any).__dockerobs_socket;
      if (socket) {
        setConnected(socket.connected);
      }
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  return (
    <aside className="w-[280px] h-screen bg-whale-900 flex flex-col border-r border-docker-400/10 shrink-0">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-5">
        <div className="flex items-center justify-center">
          <DockerIcon size={36} />
        </div>
        <div>
          <h1 className="text-xl font-extrabold bg-gradient-to-r from-docker-400 via-purple-400 to-purple-600 bg-clip-text text-transparent tracking-tight">
            DockerObs
          </h1>
          <p className="text-[10px] text-slate-500 tracking-widest uppercase mt-0.5">
            Docker Monitor
          </p>
        </div>
      </div>

      <hr className="border-docker-400/10 mx-4" />

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group ${
                isActive
                  ? 'bg-docker-400/15 text-docker-400 shadow-sm shadow-docker-400/5'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-whale-800/50'
              }`}
            >
              <item.icon
                size={18}
                className={`shrink-0 transition-transform duration-200 ${
                  isActive ? 'scale-110' : 'group-hover:scale-110'
                }`}
              />
              <span>{item.label}</span>
              {isActive && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-docker-400 animate-pulse" />
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Connection Status */}
      <div className="px-4 py-3">
        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-whale-950/50 border border-docker-400/5">
          <span
            className={`w-2 h-2 rounded-full ${
              connected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'
            }`}
          />
          <span className="text-xs text-slate-400 font-medium">
            {connected ? 'Conectado' : 'Conectando...'}
          </span>
        </div>
      </div>

      {/* Auditoria Footer */}
      <div className="border-t border-docker-400/10 px-4 py-3">
        <a
          href="https://github.com/PedroHenriqueBRO"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 text-xs text-slate-500 hover:text-docker-400 transition-colors duration-200 group"
        >
          <Github size={12} className="group-hover:scale-110 transition-transform" />
          <span>Pedro Reis · github.com/PedroHenriqueBRO</span>
        </a>
      </div>
    </aside>
  );
};

export default Sidebar;
