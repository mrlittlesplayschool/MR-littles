/**
 * School-wide constants and small formatting helpers shared by the
 * dashboard pages (previously each page kept its own copy, with different
 * colours for the same program).
 */

export const PROGRAMS = ['Little Explorers', 'Little Juniors', 'Little Seniors'] as const;

export const PROGRAM_INFO: Record<string, { color: string; ages: string }> = {
  'Little Explorers': { color: '#e8820c', ages: '1.5 – 2.5 yrs' },
  'Little Juniors':   { color: '#e0467c', ages: '2.5 – 4 yrs' },
  'Little Seniors':   { color: '#1a8fd1', ages: '4 – 6 yrs' },
  'DayCare':          { color: '#22a05a', ages: '1.5 – 6 yrs' },
};

export function programColor(program?: string | null): string {
  return (program && PROGRAM_INFO[program]?.color) || '#8a8f9c';
}

const AVATAR_COLORS = ['#e8820c', '#e0467c', '#1a8fd1', '#22a05a', '#7c5cd6', '#0f9b9b'];
/** Stable colour per name, so a person keeps the same avatar colour everywhere. */
export function avatarColor(name?: string | null): string {
  const s = name || '?';
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

export function initials(name?: string | null): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return ((parts[0][0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** ₹12,500 */
export function rupees(n: number | string | null | undefined): string {
  const v = Number(n) || 0;
  return '₹' + Math.round(v).toLocaleString('en-IN');
}

/** ₹1.2L / ₹12.5K for tight spaces. */
export function rupeesShort(n: number | string | null | undefined): string {
  const v = Number(n) || 0;
  if (Math.abs(v) >= 100000) return `₹${(v / 100000).toFixed(v % 100000 === 0 ? 0 : 1)}L`;
  if (Math.abs(v) >= 1000)   return `₹${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}K`;
  return rupees(v);
}

/** "12 Dec 2026" from an ISO date or Date; "—" when empty. */
export function niceDate(raw: string | Date | null | undefined): string {
  if (!raw) return '—';
  const d = typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.slice(0, 10))
    ? new Date(+raw.slice(0, 4), +raw.slice(5, 7) - 1, +raw.slice(8, 10))
    : new Date(raw);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Local date as YYYY-MM-DD (toISOString() would shift to UTC and give yesterday before 5:30 AM IST). */
export function todayISO(d = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Ten-digit Indian mobile starting 6-9. */
export function isMobile(phone?: string | null): boolean {
  return /^[6-9]\d{9}$/.test((phone || '').replace(/[\s\-()+]/g, '').replace(/^91(?=\d{10}$)/, ''));
}

export function cleanPhone(phone?: string | null): string {
  return (phone || '').replace(/[\s\-()+]/g, '').replace(/^91(?=\d{10}$)/, '');
}

/** "Fee status" badge class for the ui kit. */
export function feeBadge(status?: string | null): string {
  switch (status) {
    case 'Paid':    return 'ui-badge--ok';
    case 'Partial': return 'ui-badge--warn';
    case 'Overdue': return 'ui-badge--due';
    case 'Waived':  return 'ui-badge--info';
    default:        return 'ui-badge--due';
  }
}

export function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]) {
  const esc = (v: any) => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = rows.map(r => r.map(esc).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
