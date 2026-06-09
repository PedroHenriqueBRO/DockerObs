import React from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

export const DockerIcon: React.FC<IconProps> = ({ size = 44, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={{ filter: 'drop-shadow(0 0 12px rgba(147,51,234,0.3))' }}
  >
    <defs>
      <linearGradient id="whaleGrad" x1="0" y1="0" x2="48" y2="48">
        <stop offset="0%" stopColor="#c084fc" />
        <stop offset="50%" stopColor="#a855f7" />
        <stop offset="100%" stopColor="#7e22ce" />
      </linearGradient>
    </defs>
    {/* Corpo da baleia */}
    <path
      d="M8 30c0-6 4-12 10-14l2-8h6l2 8c6 2 10 8 10 14v4H8v-4z"
      fill="url(#whaleGrad)"
    />
    {/* Cauda */}
    <path
      d="M38 28l8-6-2 8-6-2z"
      fill="url(#whaleGrad)"
    />
    {/* Olho */}
    <circle cx="14" cy="26" r="2" fill="#050508" />
    {/* Barbatana */}
    <path
      d="M18 32c2 4 6 6 10 6"
      stroke="url(#whaleGrad)"
      strokeWidth="2"
      strokeLinecap="round"
      fill="none"
    />
    {/* Conteineres no dorso */}
    <rect x="18" y="12" width="6" height="5" rx="1" fill="#050508" opacity="0.6" />
    <rect x="18" y="12" width="6" height="1" rx="0.5" fill="url(#whaleGrad)" />
    <rect x="14" y="14" width="4" height="4" rx="1" fill="#050508" opacity="0.6" />
    <rect x="14" y="14" width="4" height="1" rx="0.5" fill="url(#whaleGrad)" />
    <rect x="24" y="13" width="5" height="5" rx="1" fill="#050508" opacity="0.6" />
    <rect x="24" y="13" width="5" height="1" rx="0.5" fill="url(#whaleGrad)" />
    {/* Bolhas d'agua */}
    <circle cx="32" cy="24" r="1" fill="url(#whaleGrad)" opacity="0.4" />
    <circle cx="35" cy="22" r="0.7" fill="url(#whaleGrad)" opacity="0.3" />
    <circle cx="34" cy="26" r="0.5" fill="url(#whaleGrad)" opacity="0.2" />
  </svg>
);

export const ContainerIcon: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <rect x="4" y="4" width="16" height="16" rx="2" />
    <line x1="4" y1="10" x2="20" y2="10" />
    <line x1="10" y1="4" x2="10" y2="20" />
  </svg>
);

export const WhaleIcon: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M12 2C6.5 2 2 6.5 2 12v10h20V12c0-5.5-4.5-10-10-10z" />
    <path d="M8 12c0-2 1.5-3 4-3s4 1 4 3" />
    <circle cx="9" cy="10" r="1" fill="currentColor" />
    <circle cx="15" cy="10" r="1" fill="currentColor" />
    <path d="M12 14c-2 0-3-1-3-2" strokeWidth="1.5" />
    <path d="M2 22c2-2 4-4 8-4s6 2 8 4" opacity="0.5" />
  </svg>
);

export const DockerComposeIcon: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <rect x="2" y="3" width="20" height="14" rx="2" />
    <line x1="8" y1="21" x2="16" y2="21" />
    <line x1="12" y1="17" x2="12" y2="21" />
    <circle cx="12" cy="10" r="2" fill="currentColor" opacity="0.5" />
  </svg>
);

export const SwarmIcon: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="12" cy="4" r="2" />
    <circle cx="5" cy="20" r="2" />
    <circle cx="19" cy="20" r="2" />
    <line x1="12" y1="6" x2="7" y2="18" />
    <line x1="12" y1="6" x2="17" y2="18" />
    <line x1="7" y1="18" x2="17" y2="18" opacity="0.3" />
  </svg>
);

export const DockerFileIcon: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="9" y1="13" x2="15" y2="13" />
    <line x1="9" y1="17" x2="13" y2="17" />
  </svg>
);
