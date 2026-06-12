import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Activity,
  FileCode2,
  Layers,
  Server,
  ScrollText,
  TerminalSquare,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { DockerIcon } from '../Icons/DockerIcons';

type NavItem = {
  path?: string;
  label: string;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
  children?: { path: string; label: string }[];
};

const navItems: NavItem[] = [
  { path: '/observabilidade', label: 'Observabilidade Geral', icon: Activity },
  { path: '/container-logs', label: 'Container Logs', icon: ScrollText },
  { path: '/docker-exec', label: 'Docker Exec', icon: TerminalSquare },
  { path: '/dockerfile', label: 'DockerFile', icon: FileCode2 },
  { path: '/compose', label: 'DockerCompose', icon: Layers },
  {
    label: 'DockerSwarm',
    icon: Server,
    children: [
      { path: '/swarm/observabilidade', label: 'Observabilidade Swarm' },
      { path: '/swarm/topologia', label: 'Topologia Swarm' },
      { path: '/swarm/files', label: 'Swarm Files' },
    ],
  },
];

const Sidebar: React.FC = () => {
  const location = useLocation();
  const [connected, setConnected] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(() => {
    // Auto-expand DockerSwarm if on a swarm sub-route
    return location.pathname.startsWith('/swarm') ? new Set(['DockerSwarm']) : new Set();
  });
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

  const toggleExpand = (label: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(label)) {
        next.delete(label);
      } else {
        next.add(label);
      }
      return next;
    });
  };

  const renderNavItem = (item: NavItem) => {
    // Parent item with children (DockerSwarm)
    if (item.children) {
      const isExpanded = expandedSections.has(item.label);
      const isAnyChildActive = location.pathname.startsWith('/swarm');

      return (
        <div key={item.label}>
          {/* Parent button */}
          <button
            onClick={() => toggleExpand(item.label)}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group ${
              isAnyChildActive
                ? 'bg-docker-400/15 text-docker-400 shadow-sm shadow-docker-400/5'
                : 'text-slate-400 hover:text-slate-200 hover:bg-whale-800/50'
            }`}
          >
            {item.icon && (
              <item.icon
                size={18}
                className={`shrink-0 transition-transform duration-200 ${
                  isAnyChildActive ? 'scale-110' : 'group-hover:scale-110'
                }`}
              />
            )}
            <span className="flex-1 text-left">{item.label}</span>
            {isExpanded ? (
              <ChevronDown size={14} className="shrink-0 text-slate-500" />
            ) : (
              <ChevronRight size={14} className="shrink-0 text-slate-500" />
            )}
          </button>

          {/* Children */}
          {isExpanded && (
            <div className="mt-1 space-y-1 pl-10">
              {item.children.map((child) => {
                const isChildActive = location.pathname === child.path;
                return (
                  <NavLink
                    key={child.path}
                    to={child.path}
                    className={`flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 group ${
                      isChildActive
                        ? 'bg-docker-400/15 text-docker-400 shadow-sm shadow-docker-400/5'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-whale-800/50'
                    }`}
                  >
                    <span>{child.label}</span>
                    {isChildActive && (
                      <div className="ml-auto w-1.5 h-1.5 rounded-full bg-docker-400 animate-pulse" />
                    )}
                  </NavLink>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    // Regular flat item
    const isActive = location.pathname === item.path;
    return (
      <NavLink
        key={item.path}
        to={item.path!}
        className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group ${
          isActive
            ? 'bg-docker-400/15 text-docker-400 shadow-sm shadow-docker-400/5'
            : 'text-slate-400 hover:text-slate-200 hover:bg-whale-800/50'
        }`}
      >
        {item.icon && (
          <item.icon
            size={18}
            className={`shrink-0 transition-transform duration-200 ${
              isActive ? 'scale-110' : 'group-hover:scale-110'
            }`}
          />
        )}
        <span>{item.label}</span>
        {isActive && (
          <div className="ml-auto w-1.5 h-1.5 rounded-full bg-docker-400 animate-pulse" />
        )}
      </NavLink>
    );
  };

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
        {navItems.map((item) => renderNavItem(item))}
      </nav>

      {/* Connection Status — rodapé da sidebar */}
      <div className="border-t border-docker-400/10 px-4 py-3">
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
    </aside>
  );
};

export default Sidebar;
