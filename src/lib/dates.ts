import type { Recurrence } from '../types';

const pad = (n: number) => String(n).padStart(2, '0');

export function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function parseDateStr(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}
export const todayStr = (now: Date = new Date()) => toDateStr(now);

export function addDays(dateStr: string, days: number): string {
  const d = parseDateStr(dateStr);
  d.setDate(d.getDate() + days);
  return toDateStr(d);
}
export function addMonths(dateStr: string, months: number): string {
  const d = parseDateStr(dateStr);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return toDateStr(d);
}

function step(date: string, rec: Recurrence): string {
  switch (rec) {
    case 'daily':
      return addDays(date, 1);
    case 'every3':
      return addDays(date, 3);
    case 'weekly':
      return addDays(date, 7);
    case 'monthly':
      return addMonths(date, 1);
    default:
      return date;
  }
}

/** Siguiente fecha de una tarea recurrente: siempre posterior a hoy. */
export function nextOccurrence(due: string, rec: Recurrence, today: string): string {
  if (rec === 'none') return due;
  let next = step(due, rec);
  let guard = 0;
  while (next <= today && guard++ < 400) next = step(next, rec);
  return next;
}

export function isToday(iso: string | null, now: Date = new Date()): boolean {
  if (!iso) return false;
  return toDateStr(new Date(iso)) === toDateStr(now);
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MONTHS_LONG = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

export function longDate(now: Date): string {
  return `${DAYS[now.getDay()]} ${now.getDate()} de ${MONTHS_LONG[now.getMonth()]}`;
}

/** Etiqueta corta para el vencimiento. */
export function dueLabel(due: string, today: string): { text: string; tone: 'overdue' | 'today' | 'future' } {
  if (due === today) return { text: 'Hoy', tone: 'today' };
  if (due === addDays(today, 1)) return { text: 'Mañana', tone: 'future' };
  if (due < today) {
    const diff = Math.round((parseDateStr(today).getTime() - parseDateStr(due).getTime()) / 86400000);
    return { text: diff === 1 ? 'Ayer' : `Hace ${diff} días`, tone: 'overdue' };
  }
  const d = parseDateStr(due);
  const diff = Math.round((d.getTime() - parseDateStr(today).getTime()) / 86400000);
  if (diff < 7) return { text: DAYS[d.getDay()], tone: 'future' };
  return { text: `${d.getDate()} ${MONTHS[d.getMonth()]}`, tone: 'future' };
}

export function relativeTime(iso: string, now: Date = new Date()): string {
  const diff = Math.max(0, now.getTime() - new Date(iso).getTime());
  const s = Math.floor(diff / 1000);
  if (s < 45) return 'justo ahora';
  const m = Math.round(s / 60);
  if (m < 60) return `hace ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  if (d === 1) return 'ayer';
  if (d < 7) return `hace ${d} días`;
  const dt = new Date(iso);
  return `${dt.getDate()} ${MONTHS[dt.getMonth()]}`;
}

export function dayHeading(iso: string, now: Date = new Date()): string {
  const day = toDateStr(new Date(iso));
  const today = toDateStr(now);
  if (day === today) return 'Hoy';
  if (day === addDays(today, -1)) return 'Ayer';
  const d = new Date(iso);
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function greeting(now: Date): string {
  const h = now.getHours();
  if (h < 6) return 'Buenas noches';
  if (h < 13) return 'Buenos días';
  if (h < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

export const uuid = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
      });
