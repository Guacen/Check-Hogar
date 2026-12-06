export const LS = {
  session: 'ch.session',
  cache: 'ch.cache',
  outbox: 'ch.outbox',
  pinHash: 'ch.pinhash',
} as const;

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* cuota llena o modo privado: ignorar */
  }
}

export async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(`check-hogar:${text}`);
  if (crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Contexto no seguro (http local): hash débil de respaldo
  let h = 5381;
  for (const b of data) h = ((h << 5) + h + b) | 0;
  return `weak-${h}`;
}
