import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { ChevronDown, Sun } from 'lucide-react';
import { useHousehold } from '../store/HouseholdContext';
import { greeting, isToday, longDate, todayStr } from '../lib/dates';
import { useNow } from '../lib/hooks';
import { haptic } from '../lib/haptics';
import { PageHeader, SyncBadge, PersonAvatar, SPRING } from './ui';
import { ProgressRing } from './ProgressRing';
import { TaskRow } from './TaskRow';
import type { Task, TaskFilter } from '../types';

const URG = (t: Task) => (t.priority === 'urgent' ? 0 : 1);
const sortPending = (a: Task, b: Task) =>
  URG(a) - URG(b) || (a.due_date < b.due_date ? -1 : a.due_date > b.due_date ? 1 : 0) || (a.created_at < b.created_at ? -1 : 1);

export function matchesFilter(t: Task, f: TaskFilter): boolean {
  if (f === 'all') return true;
  if (f === 'free') return t.assignee === 'free';
  return t.assignee === f || t.assignee === 'both';
}

export function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-2 mt-5 flex items-center justify-between px-1">
      <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-mute">{children}</h2>
      {right}
    </div>
  );
}

export function TodayView({
  filter,
  setFilter,
  onEdit,
  onOpenSettings,
}: {
  filter: TaskFilter;
  setFilter: (f: TaskFilter) => void;
  onEdit: (id: string) => void;
  onOpenSettings: () => void;
}) {
  const { tasks, profiles, me, status, resync } = useHousehold();
  const now = useNow(30_000);
  const today = todayStr(now);
  const [showUpcoming, setShowUpcoming] = useState(false);

  const pending = tasks.filter((t) => !t.completed && t.due_date <= today && matchesFilter(t, filter)).sort(sortPending);
  const done = tasks
    .filter((t) => t.completed && isToday(t.completed_at, now) && matchesFilter(t, filter))
    .sort((a, b) => ((a.completed_at ?? '') < (b.completed_at ?? '') ? 1 : -1));
  const upcoming = tasks
    .filter((t) => !t.completed && t.due_date > today && matchesFilter(t, filter))
    .sort((a, b) => (a.due_date < b.due_date ? -1 : a.due_date > b.due_date ? 1 : 0));

  const total = pending.length + done.length;
  const complete = total > 0 && pending.length === 0;

  // Celebración: solo al *llegar* al 100 % (no al abrir la app ni al cambiar de filtro)
  const [celebrate, setCelebrate] = useState(0);
  const was = useRef({ complete, filter });
  useEffect(() => {
    if (was.current.filter === filter && complete && !was.current.complete) {
      setCelebrate((n) => n + 1);
      haptic('success');
    }
    was.current = { complete, filter };
  }, [complete, filter]);

  const counts = {
    all: tasks.filter((t) => !t.completed && t.due_date <= today).length,
    jorge: tasks.filter((t) => !t.completed && t.due_date <= today && matchesFilter(t, 'jorge')).length,
    andrea: tasks.filter((t) => !t.completed && t.due_date <= today && matchesFilter(t, 'andrea')).length,
    free: tasks.filter((t) => !t.completed && t.due_date <= today && t.assignee === 'free').length,
  };

  const filters: { id: TaskFilter; label: string }[] = [
    { id: 'all', label: 'Todos' },
    { id: 'jorge', label: profiles.jorge.name },
    { id: 'andrea', label: profiles.andrea.name },
    { id: 'free', label: 'Libre' },
  ];

  const who = filter === 'all' ? '' : filter === 'free' ? ' sin dueño' : ` de ${profiles[filter].name}`;
  const headline = complete
    ? '¡Día completo!'
    : total === 0
      ? 'Todo en calma'
      : pending.length === 1
        ? 'Queda 1 tarea'
        : `Quedan ${pending.length} tareas`;
  const sub = complete
    ? `Todo${who} está hecho. Disfruta el resto del día.`
    : total === 0
      ? `Nada pendiente${who} para hoy.`
      : `${done.length} de ${total} hechas${who} hoy.`;

  return (
    <>
      <PageHeader
        kicker={longDate(now)}
        title="Hoy"
        left={<span className="text-[15px] text-mute">{greeting(now)}, {profiles[me].name}</span>}
        right={
          <>
            <SyncBadge status={status} onClick={resync} />
            <button type="button" onClick={onOpenSettings} className="pressable rounded-full" aria-label="Perfil y ajustes">
              <PersonAvatar id={me} size={34} />
            </button>
          </>
        }
      />

      <div className="px-5">
        {/* Anillo */}
        <div className="flex items-center gap-5 rounded-[26px] bg-card p-5 shadow-card">
          <ProgressRing done={done.length} total={total} celebrate={celebrate} />
          <div className="min-w-0">
            <motion.p key={headline} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="text-[22px] font-bold leading-tight tracking-tight">
              {headline}
            </motion.p>
            <p className="mt-1 text-[14px] leading-snug text-mute">{sub}</p>
          </div>
        </div>

        {/* Filtro por persona */}
        <div className="mt-4 flex gap-1 rounded-[14px] bg-fill/[.12] p-1" role="tablist" aria-label="Filtrar por persona">
          {filters.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => {
                  haptic('light');
                  setFilter(f.id);
                }}
                className="relative flex h-9 min-w-0 flex-1 items-center justify-center gap-1 rounded-[11px] px-1 text-[14px] font-semibold"
              >
                {active && (
                  <motion.span
                    layoutId="filter-pill"
                    transition={SPRING}
                    className="absolute inset-0 rounded-[11px] bg-card shadow-card"
                  />
                )}
                <span className={`relative truncate ${active ? 'text-ink' : 'text-mute'}`}>{f.label}</span>
                {counts[f.id] > 0 && (
                  <span className={`relative text-[12px] tabular-nums ${active ? 'text-accent' : 'text-mute/70'}`}>
                    {counts[f.id]}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <LayoutGroup>
          {/* Pendientes */}
          <div className="mt-4">
            <AnimatePresence>
              {pending.map((t) => (
                <TaskRow key={t.id} task={t} today={today} onEdit={onEdit} />
              ))}
            </AnimatePresence>
            {pending.length === 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center px-6 py-10 text-center"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-fill/[.12] text-mute">
                  <Sun size={26} />
                </span>
                <p className="mt-3 text-[16px] font-semibold">{complete ? 'Nada más por hoy' : 'Sin tareas para hoy'}</p>
                {!complete && <p className="mt-1 text-[14px] text-mute">Toca el botón + para añadir una.</p>}
              </motion.div>
            )}
          </div>

          {/* Hechas hoy */}
          {done.length > 0 && (
            <>
              <SectionTitle>Hechas hoy · {done.length}</SectionTitle>
              <AnimatePresence>
                {done.map((t) => (
                  <TaskRow key={t.id} task={t} today={today} onEdit={onEdit} />
                ))}
              </AnimatePresence>
            </>
          )}

          {/* Próximamente */}
          {upcoming.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setShowUpcoming((v) => !v)}
                className="mb-2 mt-5 flex w-full items-center justify-between px-1"
              >
                <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-mute">
                  Próximamente · {upcoming.length}
                </h2>
                <motion.span animate={{ rotate: showUpcoming ? 180 : 0 }} className="text-mute">
                  <ChevronDown size={18} />
                </motion.span>
              </button>
              <AnimatePresence>
                {showUpcoming &&
                  upcoming.map((t) => <TaskRow key={t.id} task={t} today={today} onEdit={onEdit} />)}
              </AnimatePresence>
            </>
          )}
        </LayoutGroup>
      </div>
    </>
  );
}
