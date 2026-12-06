import type { Assignee, PersonId, Priority, Profiles, Recurrence, ZoneId } from '../types';
import { ZONES } from './zones';

export interface ParseResult {
  title: string;
  assignee?: Assignee;
  priority?: Priority;
  /** Días desde hoy (0 hoy, 1 mañana, 2 pasado mañana) */
  dueOffset?: number;
  recurrence?: Recurrence;
  zone?: ZoneId;
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const B = String.raw`(?<![\p{L}\p{N}])`; // inicio de palabra (con acentos)
const E = String.raw`(?![\p{L}\p{N}])`; // fin de palabra

/**
 * Interpreta atajos en el texto libre:
 *   !urgente · @jorge @andrea @ambos @libre · hoy / mañana / pasado mañana
 *   cada día / cada 3 días / cada semana / cada mes (y diario/semanal/mensual) · #cocina
 * Devuelve el título limpio y los campos detectados.
 */
export function parseQuickText(input: string, profiles: Profiles): ParseResult {
  let text = ` ${input} `;
  const out: ParseResult = { title: '' };

  const take = (re: RegExp, fn: (m: RegExpMatchArray) => boolean | void) => {
    text = text.replace(re, (...args) => {
      const groups = args.slice(0, -2) as string[];
      const m = groups as unknown as RegExpMatchArray;
      return fn(m) === false ? (groups[0] as string) : ' ';
    });
  };

  // Prioridad
  take(new RegExp(`(?<=\\s)(?:!{2,}|!urgente|!urgent|!importante)(?=\\s)`, 'giu'), () => {
    out.priority = 'urgent';
  });

  // Persona: @nombre
  const names = (['jorge', 'andrea'] as PersonId[]).map((id) => [id, norm(profiles[id].name.trim())] as const);
  take(/(?<=\s)@([\p{L}\p{N}]+)(?=\s)/giu, (m) => {
    const w = norm(m[1]);
    if (['ambos', 'ambas', 'todos', 'dos', 'juntos', 'ellos'].includes(w)) return void (out.assignee = 'both');
    if (['libre', 'nadie', 'cualquiera', 'quien'].includes(w)) return void (out.assignee = 'free');
    for (const [id, n] of names) {
      if (w === id || (n && (w === n || w === n.split(/\s+/)[0]))) return void (out.assignee = id);
    }
    return false;
  });

  // Fecha
  take(new RegExp(`${B}pasado\\s+ma[ñn]ana${E}`, 'giu'), () => void (out.dueOffset = 2));
  take(new RegExp(`${B}ma[ñn]ana${E}`, 'giu'), () => void (out.dueOffset = 1));
  take(new RegExp(`${B}hoy${E}`, 'giu'), () => void (out.dueOffset = 0));

  // Recurrencia (de más específica a menos)
  take(new RegExp(`${B}cada\\s+(?:3|tres)\\s+d[ií]as${E}`, 'giu'), () => void (out.recurrence = 'every3'));
  take(new RegExp(`${B}(?:todos\\s+los\\s+d[ií]as|cada\\s+d[ií]a|diari[oa]s?)${E}`, 'giu'), () => void (out.recurrence = 'daily'));
  take(new RegExp(`${B}(?:cada\\s+semana|semanal(?:es|mente)?)${E}`, 'giu'), () => void (out.recurrence = 'weekly'));
  take(new RegExp(`${B}(?:cada\\s+mes|mensual(?:es|mente)?)${E}`, 'giu'), () => void (out.recurrence = 'monthly'));

  // Zona explícita: #cocina
  take(/(?<=\s)#([\p{L}]+)(?=\s)/giu, (m) => {
    const w = norm(m[1]);
    const z = (Object.keys(ZONES) as ZoneId[]).find((id) => norm(id) === w || norm(ZONES[id].label) === w);
    if (!z) return false;
    out.zone = z;
  });

  const title = text.replace(/\s+/g, ' ').trim();
  out.title = title ? title.charAt(0).toUpperCase() + title.slice(1) : '';
  return out;
}

