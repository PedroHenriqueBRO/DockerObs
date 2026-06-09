export const theme = {
  colors: {
    bg: '#050508',
    sidebar: '#0a0a0e',
    card: 'rgba(23, 23, 30, 0.7)',
    cardHover: 'rgba(23, 23, 30, 0.9)',
    editorBg: '#08080c',

    purple: {
      50: '#f3e8ff',
      100: '#e9d5ff',
      200: '#d8b4fe',
      300: '#c084fc',
      400: '#a855f7',
      500: '#9333ea',
      600: '#7e22ce',
      700: '#6b21a8',
      800: '#581c87',
      900: '#3b0764',
    },

    docker: {
      400: '#60a5fa',
      500: '#0db7ed',
      600: '#2563eb',
      700: '#1d4ed8',
    },

    success: '#22c55e',
    successBg: 'rgba(34, 197, 94, 0.12)',
    warning: '#f59e0b',
    warningBg: 'rgba(245, 158, 11, 0.12)',
    danger: '#ef4444',
    dangerBg: 'rgba(239, 68, 68, 0.12)',
    info: '#a855f7',

    text: '#f1f5f9',
    textSecondary: '#94a3b8',
    textMuted: '#64748b',

    border: 'rgba(147, 51, 234, 0.12)',
    borderHover: 'rgba(147, 51, 234, 0.25)',

    inputBg: 'rgba(23, 23, 23, 0.6)',
    inputBorder: 'rgba(147, 51, 234, 0.15)',
    inputFocus: 'rgba(147, 51, 234, 0.25)',
  },

  shadows: {
    rim: '0 0 0 1px rgba(147,51,234,0.06)',
    sm: '0 1px 2px rgba(0,0,0,0.5), 0 0 0 1px rgba(147,51,234,0.04)',
    md: '0 4px 12px rgba(0,0,0,0.5), 0 0 0 1px rgba(147,51,234,0.06), 0 0 40px rgba(147,51,234,0.03)',
    lg: '0 8px 32px rgba(0,0,0,0.6), 0 0 0 1px rgba(147,51,234,0.08), 0 0 60px rgba(147,51,234,0.04)',
    glow: '0 0 24px rgba(147,51,234,0.12), 0 0 0 1px rgba(147,51,234,0.15)',
    card: '0 2px 8px rgba(0,0,0,0.4), 0 0 0 1px rgba(147,51,234,0.06), 0 0 30px rgba(147,51,234,0.02)',
    cardHover:
      '0 8px 32px rgba(0,0,0,0.5), 0 0 0 1px rgba(147,51,234,0.15), 0 0 50px rgba(147,51,234,0.06)',
    btnGlow: '0 4px 16px rgba(147,51,234,0.3)',
    modal:
      '0 24px 64px rgba(0,0,0,0.75), 0 0 0 1px rgba(147,51,234,0.1), 0 0 80px rgba(147,51,234,0.04)',
    toast:
      '0 8px 32px rgba(0,0,0,0.5), 0 0 0 1px rgba(147,51,234,0.08)',
  },

  fonts: {
    ui: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    mono: "'JetBrains Mono', 'SF Mono', 'Fira Code', 'Cascadia Code', monospace",
  },

  radii: {
    sm: '4px',
    md: '8px',
    lg: '12px',
    xl: '16px',
  },

  transitions: {
    default: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    smooth: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    spring: 'all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
  },

  sidebarWidth: '260px',
  footerHeight: '48px',
} as const;

export type Theme = typeof theme;
