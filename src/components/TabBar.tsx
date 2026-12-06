import { motion } from 'framer-motion';
import { Activity, LayoutGrid, Plus, Sun, type LucideIcon } from 'lucide-react';
import { haptic } from '../lib/haptics';
import { SPRING } from './ui';

export type Tab = 'today' | 'zones' | 'activity';

const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: 'today', label: 'Hoy', icon: Sun },
  { id: 'zones', label: 'Zonas', icon: LayoutGrid },
  { id: 'activity', label: 'Actividad', icon: Activity },
];

export function TabBar({
  tab,
  onTab,
  onAdd,
  badge,
}: {
  tab: Tab;
  onTab: (t: Tab) => void;
  onAdd: () => void;
  badge: number;
}) {
  return (
    <nav
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-center justify-center gap-3 px-4"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 10px)' }}
      aria-label="Navegación principal"
    >
      <div className="glass pointer-events-auto flex flex-1 max-w-[330px] items-center rounded-full p-1.5 shadow-float">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                if (!active) haptic('light');
                onTab(id);
              }}
              aria-current={active ? 'page' : undefined}
              className="relative flex h-[50px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full"
            >
              {active && (
                <motion.span layoutId="tab-pill" transition={SPRING} className="absolute inset-0 rounded-full bg-fill/[.16]" />
              )}
              <span className={`relative ${active ? 'text-accent' : 'text-mute'}`}>
                <Icon size={21} strokeWidth={active ? 2.5 : 2.1} />
                {id === 'today' && badge > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none text-white tabular-nums">
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </span>
              <span className={`relative text-[10.5px] font-semibold ${active ? 'text-accent' : 'text-mute'}`}>{label}</span>
            </button>
          );
        })}
      </div>

      <motion.button
        type="button"
        onClick={() => {
          haptic('medium');
          onAdd();
        }}
        whileTap={{ scale: 0.88 }}
        transition={SPRING}
        aria-label="Nueva tarea"
        className="pointer-events-auto flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-full bg-accent text-white shadow-[0_10px_26px_rgb(var(--accent)/0.45),0_1px_0_rgb(255_255_255/0.3)_inset]"
      >
        <Plus size={30} strokeWidth={2.6} />
      </motion.button>
    </nav>
  );
}
