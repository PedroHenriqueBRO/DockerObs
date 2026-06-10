export function truncate(s: string | undefined | null, max = 30): string {
  if (!s) return '-';
  return s.length > max ? s.substring(0, max) + '…' : s;
}

export function statusClass(status: string | undefined | null): string {
  const s = (status || '').toLowerCase();
  if (s.startsWith('running') || s.startsWith('up')) return 'status-running';
  if (s.startsWith('exited') || s.startsWith('remove')) return 'status-exited';
  if (s.startsWith('paused')) return 'status-paused';
  if (s.startsWith('created')) return 'status-created';
  return '';
}

export function escHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function formatDate(date: Date): string {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}

export const APP_VERSION = 'v1.8.0';
export const BUILD_DATE = '09/06/2026';
