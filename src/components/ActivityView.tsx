import { Fragment, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { MessageCircle } from 'lucide-react';
import { useHousehold } from '../store/HouseholdContext';
import { dayHeading, isToday, relativeTime } from '../lib/dates';
import { useNow } from '../lib/hooks';
import { Avatar, PageHeader, PersonAvatar, SyncBadge, SPRING, assigneeLabel } from './ui';
import type { Activity, Assignee, Profiles } from '../types';

function describe(a: Activity, profiles: Profiles): ReactNode {
  const name = <b className="font-semibold">{profiles[a.actor].name}</b>;
  const title = <span className="font-medium">«{a.task_title}»</span>;
  switch (a.action) {
    case 'created':
      return <>{name} añadió {title}</>;
    case 'completed':
      return <>{name} completó {title}</>;
    case 'reopened':
      return <>{name} reabrió {title}</>;
    case 'reassigned': {
      const to = a.detail ? assigneeLabel(a.detail as Assignee, profiles) : '';
      return <>{name} asignó {title} a <b className="font-semibold">{to}</b></>;
    }
    case 'edited':
      return <>{name} editó {title}</>;
    case 'postponed':
      return <>{name} pospuso {title} para mañana</>;
    case 'deleted':
      return <>{name} eliminó {title}</>;
  }
}

export function ActivityView({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { activity, profiles, me, status, resync } = useHousehold();
  const now = useNow(30_000);

  const todays = activity.filter((a) => isToday(a.created_at, now));
  const doneToday = todays.filter((a) => a.action === 'completed').length;
  const addedToday = todays.filter((a) => a.action === 'created').length;

  let lastDay = '';
  return (
    <>
      <PageHeader
        title="Actividad"
        kicker="Qué ha pasado en casa"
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
        {activity.length > 0 && (
          <div className="mb-2 flex gap-2">
            <div className="flex-1 rounded-2xl bg-card px-4 py-3 shadow-card">
              <p className="text-[26px] font-bold leading-none tabular-nums text-ok">{doneToday}</p>
              <p className="mt-1 text-[12.5px] text-mute">completadas hoy</p>
            </div>
            <div className="flex-1 rounded-2xl bg-card px-4 py-3 shadow-card">
              <p className="text-[26px] font-bold leading-none tabular-nums text-accent">{addedToday}</p>
              <p className="mt-1 text-[12.5px] text-mute">añadidas hoy</p>
            </div>
          </div>
        )}

        {activity.length === 0 && (
          <div className="flex flex-col items-center px-8 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-fill/[.12] text-mute">
              <MessageCircle size={26} />
            </span>
            <p className="mt-3 text-[16px] font-semibold">Aún no hay actividad</p>
            <p className="mt-1 text-[14px] text-mute">Cada tarea que se añada o complete aparecerá aquí.</p>
          </div>
        )}

        {activity.map((a, i) => {
          const day = dayHeading(a.created_at, now);
          const showDay = day !== lastDay;
          lastDay = day;
          const mine = a.actor === me;
          return (
            <Fragment key={a.id}>
              {showDay && (
                <p className="mb-2 mt-5 text-center text-[12px] font-semibold uppercase tracking-[0.06em] text-mute">{day}</p>
              )}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...SPRING, delay: Math.min(i, 8) * 0.02 }}
                className={`mb-2.5 flex items-end gap-2 ${mine ? 'flex-row-reverse' : ''}`}
              >
                <Avatar profile={profiles[a.actor]} size={28} />
                <div className={`flex max-w-[78%] flex-col ${mine ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`px-3.5 py-2.5 text-[15px] leading-snug ${
                      mine
                        ? 'rounded-[20px] rounded-br-md bg-accent text-white'
                        : 'rounded-[20px] rounded-bl-md bg-card shadow-card'
                    } ${a.action === 'deleted' ? 'opacity-70' : ''}`}
                  >
                    {describe(a, profiles)}
                  </div>
                  <span className="mt-1 px-1 text-[11.5px] text-mute">{relativeTime(a.created_at, now)}</span>
                </div>
              </motion.div>
            </Fragment>
          );
        })}
      </div>
    </>
  );
}
