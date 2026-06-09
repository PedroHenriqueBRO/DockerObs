import React from 'react';
import { Github } from 'lucide-react';
import { APP_VERSION, BUILD_DATE } from '../../utils/formatters';

const Footer: React.FC = () => {
  return (
    <footer className="flex items-center justify-between px-6 py-2 border-t border-docker-400/10 bg-whale-950/50 shrink-0">
      <a
        href="https://github.com/PedroHenriqueBRO"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-docker-400 transition-colors duration-200"
      >
        <Github size={12} />
        <span>Pedro Reis · github.com/PedroHenriqueBRO</span>
      </a>
      <div className="flex items-center gap-2 text-xs text-slate-600">
        <span>{APP_VERSION}</span>
        <span className="text-docker-400/30">|</span>
        <span>{BUILD_DATE}</span>
      </div>
    </footer>
  );
};

export default Footer;
