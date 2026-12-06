import { ENV_PIN } from './config';
import { LS, readJSON, sha256, writeJSON } from './storage';
import { supabase } from './supabase';
import type { PersonId } from '../types';

export interface Session {
  verified: boolean;
  me: PersonId | null;
}

export const loadSession = (): Session => readJSON<Session>(LS.session, { verified: false, me: null });
export const saveSession = (s: Session) => writeJSON(LS.session, s);

/** ¿Hay algún código contra el que validar? Si no, la primera vez se crea uno (modo local). */
export function needsPinSetup(): boolean {
  return !supabase && !ENV_PIN && !localStorage.getItem(LS.pinHash);
}

export async function createLocalPin(code: string): Promise<void> {
  localStorage.setItem(LS.pinHash, await sha256(code));
}

export type PinResult = 'ok' | 'bad' | 'error';

/**
 * Orden de validación:
 *  1) Supabase RPC `check_household_pin` (el código vive hasheado en la BD; no está en el JS publicado)
 *  2) VITE_HOUSEHOLD_PIN (respaldo / modo local)
 *  3) hash guardado en este dispositivo (modo local o sin red tras un acceso previo)
 */
export async function verifyPin(code: string): Promise<PinResult> {
  const hash = await sha256(code);
  if (supabase) {
    const { data, error } = await supabase.rpc('check_household_pin', { code });
    if (!error && typeof data === 'boolean') {
      if (data) localStorage.setItem(LS.pinHash, hash);
      return data ? 'ok' : 'bad';
    }
    // RPC no disponible o sin red: probar respaldos
    if (ENV_PIN) return code === ENV_PIN ? 'ok' : 'bad';
    const stored = localStorage.getItem(LS.pinHash);
    if (stored) return stored === hash ? 'ok' : 'bad';
    return 'error';
  }
  if (ENV_PIN) return code === ENV_PIN ? 'ok' : 'bad';
  const stored = localStorage.getItem(LS.pinHash);
  return stored && stored === hash ? 'ok' : 'bad';
}
