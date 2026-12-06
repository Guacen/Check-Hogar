import type { Profiles, Recurrence, ZoneId } from '../types';

export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
export const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();
export const ENV_PIN = (import.meta.env.VITE_HOUSEHOLD_PIN ?? '').trim();

export const DEFAULT_PROFILES: Profiles = {
  jorge: { name: 'Jorge', color: '#3478F6' },
  andrea: { name: 'Andrea', color: '#F0569B' },
};

export const PROFILE_COLORS = [
  '#3478F6',
  '#F0569B',
  '#34B27B',
  '#FF9F0A',
  '#8E5CF0',
  '#14B8C4',
  '#F2554D',
  '#6B7280',
];

export const RECURRENCES: { id: Recurrence; label: string }[] = [
  { id: 'none', label: 'Única' },
  { id: 'daily', label: 'Diaria' },
  { id: 'every3', label: 'Cada 3 días' },
  { id: 'weekly', label: 'Semanal' },
  { id: 'monthly', label: 'Mensual' },
];

export const ZONE_ORDER: ZoneId[] = ['limpieza', 'cocina', 'mascotas', 'compras', 'lavanderia', 'mantenimiento'];
