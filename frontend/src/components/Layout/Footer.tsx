import React from 'react';
import { Github } from 'lucide-react';
import { APP_VERSION, BUILD_DATE } from '../../utils/formatters';
import './Footer.css';

const Footer: React.FC = () => {
  return (
    <footer id="app-footer">
      <a
        href="https://github.com/PedroHenriqueBRO"
        target="_blank"
        rel="noopener noreferrer"
        className="footer-link"
      >
        <Github size={14} />
        <span>Pedro Reis · github.com/PedroHenriqueBRO</span>
      </a>
      <span className="footer-separator">|</span>
      <span className="footer-version">{APP_VERSION}</span>
      <span className="footer-date">{BUILD_DATE}</span>
    </footer>
  );
};

export default Footer;
