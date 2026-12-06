import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useDragControls } from 'framer-motion';
import { UserPlus } from 'lucide-react';
import { useHousehold } from '../store/HouseholdContext';
import { useKeyboardInset } from '../lib/hooks';
import type { Assignee, PersonId, Profile, SyncStatus } from '../types';

export const SPRING = { type: 'spring', stiffness: 520, damping: 32, mass: 0.8 } as const;

export function Avatar({ profile, size = 28, ring }: { profile: Profile; size?: number; ring?: boolean }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{
        width: size,
        height: size,
        background: profile.color,
        fontSize: size * 0.43,
        boxShadow: ring ? '0 0 0 2px rgb(var(--card))' : undefined,
      }}
    >
      {(profile.name.trim()[0] ?? '?').toUpperCase()}
    </span>
  );
}

export function PersonAvatar({ id, size = 28 }: { id: PersonId; size?: number }) {
  const { profiles } = useHousehold();
  return <Avatar profile={profiles[id]} size={size} />;
}

export function AssigneeAvatar({ assignee, size = 30 }: { assignee: Assignee; size?: number }) {
  const { profiles } = useHousehold();
  if (assignee === 'both') {
    const s = Math.round(size * 0.78);
    return (
      <span className="relative inline-block shrink-0" style={{ width: size + 8, height: size }}>
        <span className="absolute left-0 top-0">
          <Avatar profile={profiles.jorge} size={s} ring />
        </span>
        <span className="absolute bottom-0 right-0">
          <Avatar profile={profiles.andrea} size={s} ring />
        </span>
      </span>
    );
  }
  if (assignee === 'free') {
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-mute/60 text-mute"
        style={{ width: size, height: size }}
      >
        <UserPlus size={size * 0.5} strokeWidth={2} />
      </span>
    );
  }
  return <Avatar profile={profiles[assignee]} size={size} />;
}

export function assigneeLabel(a: Assignee, profiles: { jorge: Profile; andrea: Profile }): string {
  if (a === 'both') return 'Ambos';
  if (a === 'free') return 'Libre';
  return profiles[a].name;
}

export function Chip({
  selected,
  onClick,
  children,
  tint,
  className = '',
}: {
  selected: boolean;
  onClick?: () => void;
  children: ReactNode;
  tint?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`pressable inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[15px] font-medium ${
        selected ? 'text-white' : 'bg-fill/[.12] text-ink'
      } ${className}`}
      style={selected ? { background: tint ?? 'rgb(var(--accent))' } : undefined}
    >
      {children}
    </button>
  );
}

export function SyncBadge({ status, onClick }: { status: SyncStatus; onClick?: () => void }) {
  const map: Record<SyncStatus, { text: string; dot: string; live?: boolean }> = {
    live: { text: 'En vivo', dot: 'bg-ok', live: true },
    local: { text: 'Modo local', dot: 'bg-mute' },
    connecting: { text: 'Conectando…', dot: 'bg-warn' },
    offline: { text: 'Sin conexión', dot: 'bg-danger' },
  };
  const m = map[status];
  return (
    <button
      type="button"
      onClick={onClick}
      className="pressable inline-flex h-7 items-center gap-1.5 rounded-full bg-fill/[.12] px-2.5 text-[12px] font-medium text-mute"
      aria-label={`Estado de sincronización: ${m.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot} ${m.live ? 'dot-live' : ''}`} />
      {m.text}
    </button>
  );
}

export function PageHeader({
  kicker,
  title,
  right,
  left,
}: {
  kicker?: string;
  title: string;
  right?: ReactNode;
  left?: ReactNode;
}) {
  return (
    <header className="px-5 pb-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">{left}</div>
        <div className="flex items-center gap-2">{right}</div>
      </div>
      {kicker && (
        <p className="mt-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-mute">{kicker}</p>
      )}
      <h1 className={`${kicker ? 'mt-0.5' : 'mt-3'} text-[34px] font-bold leading-[1.1] tracking-tight`}>{title}</h1>
    </header>
  );
}

/** Bottom sheet: overlay + arrastre vertical desde el asa + sube con el teclado de iOS. */
export function Sheet({
  open,
  onClose,
  children,
  label,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  label: string;
}) {
  const kb = useKeyboardInset();
  const controls = useDragControls();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="overlay"
            className="fixed inset-0 z-40 bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <motion.div
            key="sheet"
            role="dialog"
            aria-modal="true"
            aria-label={label}
            className="fixed inset-x-0 z-50 mx-auto flex max-w-xl flex-col overflow-hidden rounded-t-[28px] bg-app shadow-float transition-[bottom] duration-200"
            style={{
              bottom: kb,
              maxHeight: `calc(100dvh - ${kb}px - env(safe-area-inset-top) - 12px)`,
            }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 36, stiffness: 380 }}
            drag="y"
            dragControls={controls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, i) => {
              if (i.offset.y > 110 || i.velocity.y > 700) onClose();
            }}
          >
            <div
              className="flex shrink-0 cursor-grab touch-none justify-center pb-1 pt-2.5"
              onPointerDown={(e) => controls.start(e)}
            >
              <span className="h-[5px] w-10 rounded-full bg-mute/40" />
            </div>
            <div
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5"
              style={{ paddingBottom: kb > 0 ? 14 : 'calc(env(safe-area-inset-bottom) + 14px)' }}
            >
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/** Mantiene el último contenido montado mientras el sheet anima su salida. */
export function useLastValue<T>(value: T | null): T | null {
  const [last, setLast] = useState<T | null>(value);
  useEffect(() => {
    if (value) setLast(value);
  }, [value]);
  return value ?? last;
}
