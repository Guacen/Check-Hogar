/**
 * Respuesta háptica "best effort".
 * - Android/Chrome: navigator.vibrate
 * - iOS Safari (no implementa vibrate): un <input type="checkbox" switch> oculto; en iOS 17.4+
 *   alternarlo desde un gesto del usuario dispara el motor táctil del sistema.
 */
export type HapticKind = 'light' | 'medium' | 'success' | 'warning';

let label: HTMLLabelElement | null = null;

function ensureSwitch(): HTMLLabelElement | null {
  if (typeof document === 'undefined') return null;
  if (label && label.isConnected) return label;
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  input.id = '__ch_haptic';
  input.tabIndex = -1;
  label = document.createElement('label');
  label.htmlFor = '__ch_haptic';
  label.setAttribute('aria-hidden', 'true');
  label.style.cssText =
    'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden;';
  label.appendChild(input);
  document.body.appendChild(label);
  return label;
}

const tick = () => ensureSwitch()?.click();

export function haptic(kind: HapticKind = 'light'): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const pattern: Record<HapticKind, number | number[]> = {
        light: 8,
        medium: 16,
        success: [14, 50, 22],
        warning: [30, 60, 30],
      };
      navigator.vibrate(pattern[kind]);
      return;
    }
    tick();
    if (kind === 'success' || kind === 'warning') setTimeout(tick, 70);
  } catch {
    /* sin soporte: ignorar */
  }
}
