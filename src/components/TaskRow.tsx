import { useRef } from 'react';
import { animate, motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion';
import { CalendarClock, Check, Flame, Repeat, RotateCcw, Trash2 } from 'lucide-react';
import { useHousehold } from '../store/HouseholdContext';
import { haptic } from '../lib/haptics';
import { dueLabel } from '../lib/dates';
import { ZONES } from '../lib/zones';
import { RECURRENCES } from '../lib/config';
import { AssigneeAvatar, SPRING } from './ui';
import type { Task } from '../types';

const ACTION_W = 176; // dos botones de 88px

export function TaskRow({ task, today, onEdit }: { task: Task; today: string; onEdit: (id: string) => void }) {
  const { toggleTask, cycleAssignee, postponeTask, removeTask } = useHousehold();
  const x = useMotionValue(0);
  const dragged = useRef(false);

  const doneOp = useTransform(x, [0, 28], [0, 1]);
  const doneScale = useTransform(x, [0, 72, 120], [0.6, 1, 1.18]);
  const actOp = useTransform(x, [-28, 0], [1, 0]);

  const zone = ZONES[task.zone];
  const Zi = zone.icon;
  const due = dueLabel(task.due_date, today);
  const rec = RECURRENCES.find((r) => r.id === task.recurrence);
  const settle = (to: number) => animate(x, to, { type: 'spring', stiffness: 520, damping: 40 });

  const toggle = () => {
    haptic(task.completed ? 'light' : 'success');
    toggleTask(task.id);
  };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const cx = x.get();
    setTimeout(() => (dragged.current = false), 60);
    if (cx > 72 || info.velocity.x > 900) {
      settle(0);
      toggle();
    } else if (cx < -ACTION_W * 0.45 || info.velocity.x < -700) {
      haptic('light');
      settle(-ACTION_W);
    } else {
      settle(0);
    }
  };

  const open = () => x.get() < -10;

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, marginBottom: 0, transition: { duration: 0.22 } }}
      transition={SPRING}
      className="relative mb-2 overflow-hidden rounded-2xl"
    >
      {/* Capa: completar / reabrir (swipe →) */}
      <motion.div
        style={{ opacity: doneOp }}
        className={`absolute inset-0 flex items-center pl-6 text-white ${task.completed ? 'bg-warn' : 'bg-ok'}`}
      >
        <motion.span style={{ scale: doneScale }}>
          {task.completed ? <RotateCcw size={24} strokeWidth={2.6} /> : <Check size={26} strokeWidth={3} />}
        </motion.span>
      </motion.div>

      {/* Capa: posponer / eliminar (swipe ←) */}
      <motion.div style={{ opacity: actOp }} className="absolute inset-y-0 right-0 flex" aria-hidden={false}>
        <button
          type="button"
          className="flex w-[88px] flex-col items-center justify-center gap-1 bg-warn text-[12px] font-semibold text-white"
          onClick={() => {
            haptic('medium');
            settle(0);
            postponeTask(task.id);
          }}
        >
          <CalendarClock size={22} />
          Mañana
        </button>
        <button
          type="button"
          className="flex w-[88px] flex-col items-center justify-center gap-1 bg-danger text-[12px] font-semibold text-white"
          onClick={() => {
            haptic('warning');
            removeTask(task.id);
          }}
        >
          <Trash2 size={22} />
          Eliminar
        </button>
      </motion.div>

      {/* Tarjeta deslizable */}
      <motion.div
        drag="x"
        dragDirectionLock
        dragMomentum={false}
        dragConstraints={{ left: -ACTION_W, right: 0 }}
        dragElastic={{ left: 0.04, right: 0.35 }}
        onDragStart={() => (dragged.current = true)}
        onDragEnd={onDragEnd}
        style={{ x, touchAction: 'pan-y' }}
        onClick={() => {
          if (dragged.current) return;
          if (open()) settle(0);
          else onEdit(task.id);
        }}
        className="relative flex items-center gap-3 rounded-2xl bg-card py-3 pl-3.5 pr-2 shadow-card"
      >
        <button
          type="button"
          aria-label={task.completed ? 'Marcar como pendiente' : 'Completar'}
          onClick={(e) => {
            e.stopPropagation();
            toggle();
          }}
          className="-m-2 shrink-0 p-2"
        >
          <motion.span
            whileTap={{ scale: 0.82 }}
            animate={task.completed ? { scale: [1, 1.22, 1] } : { scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 14 }}
            className={`flex h-[26px] w-[26px] items-center justify-center rounded-full border-2 ${
              task.completed ? 'border-accent bg-accent' : task.priority === 'urgent' ? 'border-danger' : 'border-mute/50'
            }`}
          >
            <motion.svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="white" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
              <motion.path
                d="M5 12.5l4.5 4.5L19 7.5"
                initial={false}
                animate={{ pathLength: task.completed ? 1 : 0, opacity: task.completed ? 1 : 0 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
              />
            </motion.svg>
          </motion.span>
        </button>

        <div className="min-w-0 flex-1">
          <p
            className={`truncate text-[16.5px] font-medium leading-snug transition-colors ${
              task.completed ? 'text-mute line-through decoration-mute/60' : ''
            }`}
          >
            {task.title}
          </p>
          <div className="mt-0.5 flex items-center gap-2 text-[12.5px] text-mute">
            <span className="inline-flex shrink-0 items-center gap-1">
              <Zi size={13} style={{ color: zone.color }} strokeWidth={2.4} />
              {zone.label}
            </span>
            {!task.completed && (
              <span
                className={`shrink-0 font-medium ${
                  due.tone === 'overdue' ? 'text-danger' : due.tone === 'today' ? 'text-accent' : ''
                }`}
              >
                {due.text}
              </span>
            )}
            {task.recurrence !== 'none' && (
              <span className="inline-flex shrink-0 items-center gap-0.5">
                <Repeat size={12} strokeWidth={2.4} />
                <span className="hidden min-[390px]:inline">{rec?.label}</span>
              </span>
            )}
            {task.priority === 'urgent' && !task.completed && (
              <span className="inline-flex shrink-0 items-center text-danger">
                <Flame size={13} strokeWidth={2.4} />
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          aria-label="Cambiar responsable"
          onClick={(e) => {
            e.stopPropagation();
            haptic('light');
            cycleAssignee(task.id);
          }}
          className="pressable flex h-11 min-w-11 shrink-0 items-center justify-center"
        >
          <motion.span key={task.assignee} initial={{ scale: 0.6, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={SPRING}>
            <AssigneeAvatar assignee={task.assignee} size={30} />
          </motion.span>
        </button>
      </motion.div>
    </motion.div>
  );
}
