import { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Trash2 } from 'lucide-react';
import { useHousehold } from '../store/HouseholdContext';
import { addDays, dueLabel, todayStr } from '../lib/dates';
import { haptic } from '../lib/haptics';
import { parseQuickText } from '../lib/parser';
import { inferZone, ZONES } from '../lib/zones';
import { RECURRENCES, ZONE_ORDER } from '../lib/config';
import { Chip, Sheet, AssigneeAvatar, assigneeLabel, useLastValue } from './ui';
import type { Assignee, Priority, Recurrence, ZoneId } from '../types';

export type SheetState = { mode: 'create'; zone?: ZoneId } | { mode: 'edit'; id: string };

interface Manual {
  assignee?: Assignee;
  zone?: ZoneId;
  recurrence?: Recurrence;
  priority?: Priority;
  due?: string;
}

function Label({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 mt-4 px-0.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-mute">{children}</p>;
}

function Form({ state, onClose }: { state: SheetState; onClose: () => void }) {
  const { me, profiles, tasks, addTask, editTask, removeTask } = useHousehold();
  const editing = state.mode === 'edit' ? tasks.find((t) => t.id === state.id) : undefined;
  const today = todayStr();
  const tomorrow = addDays(today, 1);

  const [text, setText] = useState(editing?.title ?? '');
  const [manual, setManual] = useState<Manual>(
    editing
      ? { assignee: editing.assignee, zone: editing.zone, recurrence: editing.recurrence, priority: editing.priority, due: editing.due_date }
      : {},
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => input.current?.focus(), 120);
    return () => clearTimeout(t);
  }, []);

  const parsed = useMemo(() => parseQuickText(text, profiles), [text, profiles]);
  const eff = {
    assignee: manual.assignee ?? parsed.assignee ?? me,
    zone: manual.zone ?? parsed.zone ?? (state.mode === 'create' ? state.zone : undefined) ?? inferZone(parsed.title) ?? 'limpieza',
    recurrence: manual.recurrence ?? parsed.recurrence ?? 'none',
    priority: manual.priority ?? parsed.priority ?? 'normal',
    due: manual.due ?? (parsed.dueOffset != null ? addDays(today, parsed.dueOffset) : today),
  } satisfies { assignee: Assignee; zone: ZoneId; recurrence: Recurrence; priority: Priority; due: string };

  const set = (patch: Manual) => {
    haptic('light');
    setManual((m) => ({ ...m, ...patch }));
  };

  const canSubmit = parsed.title.length > 0;
  const submit = () => {
    if (!canSubmit) return;
    const data = {
      title: parsed.title,
      zone: eff.zone,
      assignee: eff.assignee,
      priority: eff.priority,
      due_date: eff.due,
      recurrence: eff.recurrence,
    };
    if (editing) editTask(editing.id, data);
    else addTask(data);
    haptic('success');
    onClose();
  };

  const customDue = eff.due !== today && eff.due !== tomorrow;
  const people: Assignee[] = ['jorge', 'andrea', 'both', 'free'];

  return (
    <div className="pb-1">
      <input
        ref={input}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && submit()}
        placeholder={editing ? 'Título de la tarea' : 'Nueva tarea…'}
        enterKeyHint="done"
        autoComplete="off"
        autoCorrect="on"
        className="h-12 w-full bg-transparent text-[24px] font-semibold tracking-tight outline-none placeholder:text-mute/60"
      />
      {!editing && text.length === 0 && (
        <p className="mt-0.5 text-[13px] leading-snug text-mute">
          Prueba: <span className="font-medium text-ink/70">Sacar basura @andrea mañana !urgente cada semana</span>
        </p>
      )}
      {text.length > 0 && parsed.title !== text.trim() && (
        <p className="mt-0.5 truncate text-[13px] text-mute">
          Título: <span className="font-medium text-ink/80">{parsed.title || '—'}</span>
        </p>
      )}

      <Label>Quién</Label>
      <div className="hide-scroll -mx-5 flex gap-2 overflow-x-auto px-5">
        {people.map((p) => (
          <Chip key={p} selected={eff.assignee === p} onClick={() => set({ assignee: p })} className="pl-2">
            <AssigneeAvatar assignee={p} size={24} />
            {assigneeLabel(p, profiles)}
          </Chip>
        ))}
      </div>

      <Label>Zona</Label>
      <div className="hide-scroll -mx-5 flex gap-2 overflow-x-auto px-5">
        {ZONE_ORDER.map((id) => {
          const z = ZONES[id];
          const Zi = z.icon;
          return (
            <Chip key={id} selected={eff.zone === id} tint={z.color} onClick={() => set({ zone: id })}>
              <Zi size={16} strokeWidth={2.4} />
              {z.label}
            </Chip>
          );
        })}
      </div>

      <Label>Cuándo</Label>
      <div className="flex flex-wrap gap-2">
        <Chip selected={eff.due === today} onClick={() => set({ due: today })}>Hoy</Chip>
        <Chip selected={eff.due === tomorrow} onClick={() => set({ due: tomorrow })}>Mañana</Chip>
        <span className="relative inline-flex">
          <Chip selected={customDue} onClick={() => {}}>
            {customDue ? dueLabel(eff.due, today).text : 'Otra fecha'}
          </Chip>
          <input
            type="date"
            aria-label="Elegir fecha"
            value={eff.due}
            min={today}
            onChange={(e) => e.target.value && set({ due: e.target.value })}
            className="absolute inset-0 h-full w-full opacity-0"
          />
        </span>
        <Chip
          selected={eff.priority === 'urgent'}
          tint="rgb(var(--danger))"
          onClick={() => set({ priority: eff.priority === 'urgent' ? 'normal' : 'urgent' })}
        >
          <Flame size={16} strokeWidth={2.4} /> Urgente
        </Chip>
      </div>

      <Label>Repetir</Label>
      <div className="hide-scroll -mx-5 flex gap-2 overflow-x-auto px-5">
        {RECURRENCES.map((r) => (
          <Chip key={r.id} selected={eff.recurrence === r.id} onClick={() => set({ recurrence: r.id })}>
            {r.label}
          </Chip>
        ))}
      </div>

      <div className="mt-6 flex gap-3">
        {editing && (
          <button
            type="button"
            onClick={() => {
              if (!confirmDelete) {
                haptic('warning');
                setConfirmDelete(true);
                return;
              }
              removeTask(editing.id);
              onClose();
            }}
            className={`pressable flex h-[52px] shrink-0 items-center justify-center gap-2 rounded-2xl px-4 text-[16px] font-semibold ${
              confirmDelete ? 'bg-danger text-white' : 'bg-danger/10 text-danger'
            }`}
            aria-label="Eliminar tarea"
          >
            <Trash2 size={19} />
            {confirmDelete ? '¿Eliminar?' : ''}
          </button>
        )}
        <button
          type="button"
          disabled={!canSubmit}
          onClick={submit}
          className="pressable h-[52px] flex-1 rounded-2xl bg-accent text-[17px] font-semibold text-white shadow-[0_6px_18px_rgb(var(--accent)/0.35)] disabled:opacity-40 disabled:shadow-none"
        >
          {editing ? 'Guardar' : 'Añadir tarea'}
        </button>
      </div>
    </div>
  );
}

export function TaskSheet({ state, onClose }: { state: SheetState | null; onClose: () => void }) {
  const shown = useLastValue(state);
  return (
    <Sheet open={!!state} onClose={onClose} label={state?.mode === 'edit' ? 'Editar tarea' : 'Nueva tarea'}>
      {shown && <Form key={shown.mode === 'edit' ? shown.id : `new-${shown.zone ?? ''}`} state={shown} onClose={onClose} />}
    </Sheet>
  );
}
