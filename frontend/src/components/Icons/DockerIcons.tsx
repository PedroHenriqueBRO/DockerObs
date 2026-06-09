import React from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

export const DockerIcon: React.FC<IconProps> = ({ size = 44, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 44 44"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={{ filter: 'drop-shadow(0 0 12px rgba(147,51,234,0.3))' }}
  >
    <defs>
      <linearGradient id="logoGrad" x1="0" y1="0" x2="44" y2="44">
        <stop offset="0%" stopColor="#c084fc" />
        <stop offset="50%" stopColor="#a855f7" />
        <stop offset="100%" stopColor="#7e22ce" />
      </linearGradient>
    </defs>
    <path d="M22 4L28 12H16L22 4Z" fill="url(#logoGrad)" />
    <rect x="14" y="12" width="16" height="8" rx="2" fill="url(#logoGrad)" />
    <rect x="16" y="20" width="12" height="14" rx="2" fill="url(#logoGrad)" />
    <circle cx="22" cy="27" r="3" fill="#050508" />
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
