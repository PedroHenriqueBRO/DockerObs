import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  FileCode2,
  Layers,
  Server,
} from 'lucide-react';
import { DockerIcon } from '../Icons/DockerIcons';
import './Sidebar.css';

const navItems = [
  { path: '/observabilidade', label: 'Observabilidade Geral', icon: Activity },
  { path: '/dockerfile', label: 'DockerFile', icon: FileCode2 },
  { path: '/compose', label: 'DockerCompose', icon: Layers },
  { path: '/swarm', label: 'DockerSwarm', icon: Server },
];

const Sidebar: React.FC = () => {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      const socket = (window as any).__dockerobs_socket;
      if (socket) {
        setConnected(socket.connected);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <aside id="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <DockerIcon size={40} />
        </div>
        <h1 className="sidebar-title gradient-text">DockerObs</h1>
      </div>

      <hr className="sidebar-divider" />

      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `nav-item ${isActive ? 'active' : ''}`
            }
          >
            <item.icon size={18} className="nav-icon" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className={`connection-status ${connected ? 'connected' : 'disconnected'}`}>
        <span className={`status-dot ${connected ? 'connected' : 'disconnected'}`} />
        {connected ? 'Conectado' : 'Conectando...'}
      </div>
    </aside>
  );
};

export default Sidebar;
