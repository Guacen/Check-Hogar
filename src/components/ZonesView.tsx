import { useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { ChevronLeft, Flame } from 'lucide-react';
import { useHousehold } from '../store/HouseholdContext';
import { todayStr } from '../lib/dates';
import { useNow } from '../lib/hooks';
import { haptic } from '../lib/haptics';
import { ZONES } from '../lib/zones';
import { ZONE_ORDER } from '../lib/config';
import { PageHeader, SyncBadge, PersonAvatar, SPRING } from './ui';
import { SectionTitle } from './TodayView';
import { TaskRow } from './TaskRow';
import type { Task, ZoneId } from '../types';

const sortPending = (a: Task, b: Task) =>
  (a.priority === 'urgent' ? 0 : 1) - (b.priority === 'urgent' ? 0 : 1) ||
  (a.due_date < b.due_date ? -1 : a.due_date > b.due_date ? 1 : 0) ||
  (a.created_at < b.created_at ? -1 : 1);

export function ZonesView({
  zone,
  setZone,
  onEdit,
  onOpenSettings,
}: {
  zone: ZoneId | null;
  setZone: (z: ZoneId | null) => void;
  onEdit: (id: string) => void;
  onOpenSettings: () => void;
}) {
  const { tasks, me, status, resync } = useHousehold();
  const now = useNow(60_000);
  const today = todayStr(now);
  const [showDone, setShowDone] = useState(false);

  const header = (
    <>
      <SyncBadge status={status} onClick={resync} />
      <button type="button" onClick={onOpenSettings} className="pressable rounded-full" aria-label="Perfil y ajustes">
        <PersonAvatar id={me} size={34} />
      </button>
    </>
  );

  if (zone) {
    const z = ZONES[zone];
    const Zi = z.icon;
    const pending = tasks.filter((t) => t.zone === zone && !t.completed).sort(sortPending);
    const done = tasks
      .filter((t) => t.zone === zone && t.completed)
      .sort((a, b) => ((a.completed_at ?? '') < (b.completed_at ?? '') ? 1 : -1))
      .slice(0, 12);
    return (
      <motion.div key="detail" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={SPRING}>
        <PageHeader
          title={z.label}
          left={
            <button
              type="button"
              onClick={() => setZone(null)}
              className="pressable -ml-1 inline-flex h-9 items-center gap-0.5 rounded-full pr-2 text-[16px] font-medium text-accent"
            >
              <ChevronLeft size={22} strokeWidth={2.6} />
              Zonas
            </button>
          }
          right={header}
        />
        <div className="px-5">
          <div className="mb-1 flex items-center gap-3 px-1">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl text-white" style={{ background: z.color }}>
              <Zi size={21} strokeWidth={2.3} />
            </span>
            <p className="text-[15px] text-mute">
              {pending.length === 0 ? 'Todo al día' : `${pending.length} pendiente${pending.length === 1 ? '' : 's'}`}
            </p>
          </div>
          <LayoutGroup>
            <div className="mt-3">
              <AnimatePresence>
                {pending.map((t) => (
                  <TaskRow key={t.id} task={t} today={today} onEdit={onEdit} />
                ))}
              </AnimatePresence>
              {pending.length === 0 && (
                <p className="px-2 py-8 text-center text-[14px] text-mute">Nada pendiente aquí. Toca + para añadir algo.</p>
              )}
            </div>
            {done.length > 0 && (
              <>
                <button type="button" onClick={() => setShowDone((v) => !v)} className="w-full text-left">
                  <SectionTitle right={<span className="text-[13px] font-medium text-accent">{showDone ? 'Ocultar' : 'Mostrar'}</span>}>
                    Completadas · {done.length}
                  </SectionTitle>
                </button>
                <AnimatePresence>
                  {showDone && done.map((t) => <TaskRow key={t.id} task={t} today={today} onEdit={onEdit} />)}
                </AnimatePresence>
              </>
            )}
          </LayoutGroup>
        </div>
      </motion.div>
    );
  }

  return (
    <>
      <PageHeader title="Zonas y listas" kicker="Tu hogar" right={header} />
      <div className="grid grid-cols-2 gap-3 px-5">
        {ZONE_ORDER.map((id, i) => {
          const z = ZONES[id];
          const Zi = z.icon;
          const open = tasks.filter((t) => t.zone === id && !t.completed);
          const urgent = open.filter((t) => t.priority === 'urgent').length;
          const overdue = open.filter((t) => t.due_date < today).length;
          return (
            <motion.button
              key={id}
              type="button"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING, delay: i * 0.035 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                haptic('light');
                setZone(id);
              }}
              className="relative flex aspect-[1.08] flex-col justify-between overflow-hidden rounded-[24px] bg-card p-4 text-left shadow-card"
            >
              <div className="flex items-start justify-between">
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-[14px] text-white"
                  style={{ background: z.color, boxShadow: `0 6px 14px ${z.color}55` }}
                >
                  <Zi size={23} strokeWidth={2.2} />
                </span>
                {urgent > 0 && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-danger/15 px-2 py-0.5 text-[11px] font-bold text-danger">
                    <Flame size={11} /> {urgent}
                  </span>
                )}
              </div>
              <div>
                <p className="text-[34px] font-bold leading-none tracking-tight tabular-nums">{open.length}</p>
                <p className="mt-1 text-[15px] font-semibold">{z.label}</p>
                <p className="text-[12.5px] text-mute">
                  {open.length === 0 ? 'Al día' : overdue > 0 ? `${overdue} vencida${overdue === 1 ? '' : 's'}` : 'pendientes'}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>
    </>
  );
}
