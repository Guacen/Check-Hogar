import { useRef, useState } from 'react';
import { motion, useAnimationControls } from 'framer-motion';
import { ArrowRight, House, Loader2 } from 'lucide-react';
import { createLocalPin, needsPinSetup, verifyPin } from '../lib/auth';
import { haptic } from '../lib/haptics';
import { SPRING } from './ui';

export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [setup] = useState(needsPinSetup);
  const [code, setCode] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fails = useRef(0);
  const lockedUntil = useRef(0);
  const shake = useAnimationControls();

  const fail = (msg: string) => {
    haptic('warning');
    setError(msg);
    void shake.start({ x: [0, -12, 11, -8, 6, 0], transition: { duration: 0.4 } });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const wait = lockedUntil.current - Date.now();
    if (wait > 0) return fail(`Demasiados intentos. Espera ${Math.ceil(wait / 1000)} s.`);

    if (setup) {
      if (code.length < 4) return fail('Usa al menos 4 dígitos.');
      if (code !== confirm) return fail('Los códigos no coinciden.');
      setBusy(true);
      await createLocalPin(code);
      haptic('success');
      onUnlock();
      return;
    }

    setBusy(true);
    setError('');
    const res = await verifyPin(code);
    setBusy(false);
    if (res === 'ok') {
      haptic('success');
      onUnlock();
    } else if (res === 'error') {
      fail('No se pudo verificar el código. Revisa tu conexión.');
    } else {
      fails.current += 1;
      if (fails.current >= 5) {
        lockedUntil.current = Date.now() + 30_000;
        fails.current = 0;
        fail('Demasiados intentos. Espera 30 s.');
      } else fail('Código incorrecto.');
      setCode('');
    }
  };

  const digits = (v: string) => v.replace(/\D/g, '').slice(0, 12);

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-app px-8" style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <motion.div initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={SPRING} className="flex w-full max-w-xs flex-col items-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-[24px] bg-gradient-to-b from-[#62A8FF] to-[#2C5BE6] text-white shadow-[0_14px_30px_rgb(44_91_230/0.35)]">
          <House size={40} strokeWidth={2.2} />
        </div>
        <h1 className="mt-6 text-[30px] font-bold tracking-tight">Check Hogar</h1>
        <p className="mt-1 text-center text-[15px] text-mute">
          {setup ? 'Crea un código para tu hogar' : 'Introduce el código del hogar'}
        </p>

        <motion.form animate={shake} onSubmit={submit} className="mt-8 w-full space-y-3">
          <input
            type="password"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            enterKeyHint={setup ? 'next' : 'go'}
            aria-label="Código del hogar"
            value={code}
            onChange={(e) => {
              setCode(digits(e.target.value));
              setError('');
            }}
            placeholder="••••"
            className="h-14 w-full rounded-2xl bg-card text-center text-[28px] tracking-[0.5em] shadow-card ring-1 ring-ink/10 outline-none placeholder:tracking-[0.5em] placeholder:text-mute/40 focus:ring-2 focus:ring-accent/40"
          />
          {setup && (
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              aria-label="Repite el código"
              value={confirm}
              onChange={(e) => {
                setConfirm(digits(e.target.value));
                setError('');
              }}
              placeholder="Repite"
              className="h-14 w-full rounded-2xl bg-card text-center text-[28px] tracking-[0.5em] shadow-card ring-1 ring-ink/10 outline-none placeholder:text-[17px] placeholder:tracking-normal placeholder:text-mute/50 focus:ring-2 focus:ring-accent/40"
            />
          )}
          <div className="h-5 text-center text-[13.5px] font-medium text-danger" role="alert">
            {error}
          </div>
          <button
            type="submit"
            disabled={busy || code.length < 1}
            className="pressable flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-accent text-[17px] font-semibold text-white shadow-[0_6px_18px_rgb(var(--accent)/0.35)] disabled:opacity-40 disabled:shadow-none"
          >
            {busy ? <Loader2 size={20} className="animate-spin" /> : <>{setup ? 'Crear código' : 'Entrar'} <ArrowRight size={19} /></>}
          </button>
        </motion.form>
      </motion.div>
    </div>
  );
}
