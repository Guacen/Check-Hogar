import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';

const CONFETTI = ['#3478F6', '#F0569B', '#34B27B', '#FF9F0A', '#8E5CF0', '#14B8C4'];

function Burst({ id }: { id: number }) {
  const parts = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => {
        const a = (i / 30) * Math.PI * 2 + Math.random() * 0.4;
        const r = 70 + Math.random() * 70;
        return {
          i,
          x: Math.cos(a) * r,
          y: Math.sin(a) * r - 24,
          rot: Math.random() * 540 - 270,
          color: CONFETTI[i % CONFETTI.length],
          w: 5 + Math.random() * 5,
          h: 8 + Math.random() * 6,
          delay: Math.random() * 0.08,
          round: i % 3 === 0,
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id],
  );
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 z-10">
      {parts.map((p) => (
        <motion.span
          key={p.i}
          className="absolute"
          style={{ width: p.w, height: p.round ? p.w : p.h, background: p.color, borderRadius: p.round ? 999 : 2 }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 0.4, rotate: 0 }}
          animate={{
            x: [0, p.x, p.x * 1.06],
            y: [0, p.y, p.y + 46],
            opacity: [1, 1, 0],
            scale: [0.4, 1, 1],
            rotate: [0, p.rot * 0.6, p.rot],
          }}
          transition={{ duration: 1.4, delay: p.delay, ease: 'easeOut' }}
        />
      ))}
    </div>
  );
}

export function ProgressRing({
  done,
  total,
  celebrate,
  size = 124,
}: {
  done: number;
  total: number;
  /** Cambia (incrementa) para disparar la celebración */
  celebrate: number;
  size?: number;
}) {
  const stroke = 11;
  const r = (size - stroke) / 2;
  const pct = total ? done / total : 0;
  const complete = total > 0 && done === total;
  const [burst, setBurst] = useState(0);

  useEffect(() => {
    if (celebrate > 0) {
      setBurst(celebrate);
      const t = setTimeout(() => setBurst(0), 1800);
      return () => clearTimeout(t);
    }
  }, [celebrate]);

  return (
    <motion.div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      animate={burst ? { scale: [1, 1.1, 1] } : { scale: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 12 }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-fill/[.16]" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          initial={false}
          animate={{
            pathLength: pct,
            opacity: pct > 0 ? 1 : 0,
            stroke: complete ? 'rgb(48,181,102)' : 'rgb(52,120,246)',
          }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <AnimatePresence mode="wait" initial={false}>
          {complete ? (
            <motion.div
              key="ok"
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 14 }}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-ok text-white"
            >
              <Check size={28} strokeWidth={3.2} />
            </motion.div>
          ) : (
            <motion.div
              key="n"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="text-center"
            >
              <div className="text-[32px] font-bold leading-none tracking-tight tabular-nums">
                {total ? Math.round(pct * 100) : 0}
                <span className="text-[16px] font-semibold text-mute">%</span>
              </div>
              <div className="mt-1 text-[12px] font-medium text-mute tabular-nums">
                {done}/{total}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {burst > 0 && <Burst id={burst} />}
    </motion.div>
  );
}
