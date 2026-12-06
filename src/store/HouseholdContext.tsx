import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { DEFAULT_PROFILES } from '../lib/config';
import { nextOccurrence, todayStr, addDays, uuid } from '../lib/dates';
import { LS, readJSON, writeJSON } from '../lib/storage';
import { supabase } from '../lib/supabase';
import type {
  Activity,
  ActivityAction,
  Assignee,
  PersonId,
  Profiles,
  SyncStatus,
  Task,
} from '../types';

type Table = 'tasks' | 'activity_log' | 'household_settings';
interface Op {
  table: Table;
  kind: 'upsert' | 'delete';
  id: string | number;
  row?: Record<string, unknown>;
}
interface Cache {
  mode: 'local' | 'remote';
  tasks: Task[];
  activity: Activity[];
  profiles: Profiles;
  profilesAt: string;
}

export type NewTask = Pick<Task, 'title' | 'zone' | 'assignee' | 'priority' | 'due_date' | 'recurrence'>;
export type TaskPatch = Partial<NewTask>;

interface Ctx {
  me: PersonId;
  tasks: Task[];
  activity: Activity[];
  profiles: Profiles;
  status: SyncStatus;
  addTask: (t: NewTask) => void;
  editTask: (id: string, patch: TaskPatch) => void;
  toggleTask: (id: string) => void;
  cycleAssignee: (id: string) => void;
  postponeTask: (id: string) => void;
  removeTask: (id: string) => void;
  saveProfiles: (p: Profiles) => void;
  resync: () => void;
}

const HouseholdCtx = createContext<Ctx | null>(null);
export const useHousehold = (): Ctx => {
  const c = useContext(HouseholdCtx);
  if (!c) throw new Error('useHousehold fuera de HouseholdProvider');
  return c;
};

const ACTIVITY_CAP = 200;
const byCreated = (a: Task, b: Task) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0);
const newest = (a: Activity, b: Activity) => (a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0);
const ts = (s: string) => Date.parse(s) || 0;

function normalizeTask(r: Record<string, unknown>): Task {
  return {
    id: r.id as string,
    title: r.title as string,
    zone: r.zone as Task['zone'],
    assignee: r.assignee as Task['assignee'],
    priority: (r.priority as Task['priority']) ?? 'normal',
    due_date: ((r.due_date as string | null) ?? todayStr()).slice(0, 10),
    recurrence: (r.recurrence as Task['recurrence']) ?? 'none',
    completed: !!r.completed,
    completed_at: (r.completed_at as string | null) ?? null,
    completed_by: (r.completed_by as Task['completed_by']) ?? null,
    created_by: (r.created_by as Task['created_by']) ?? null,
    spawned_id: (r.spawned_id as string | null) ?? null,
    created_at: r.created_at as string,
    updated_at: r.updated_at as string,
  };
}

function mergeProfiles(p: unknown): Profiles {
  const src = (p ?? {}) as Partial<Profiles>;
  return {
    jorge: { ...DEFAULT_PROFILES.jorge, ...(src.jorge ?? {}) },
    andrea: { ...DEFAULT_PROFILES.andrea, ...(src.andrea ?? {}) },
  };
}

export function HouseholdProvider({ me, children }: { me: PersonId | null; children: ReactNode }) {
  const cache = useRef<Cache>(
    readJSON<Cache>(LS.cache, {
      mode: 'local',
      tasks: [],
      activity: [],
      profiles: DEFAULT_PROFILES,
      profilesAt: '1970-01-01T00:00:00.000Z',
    }),
  ).current;

  const [tasks, setTasksState] = useState<Task[]>(cache.tasks);
  const [activity, setActivityState] = useState<Activity[]>(cache.activity);
  const [profiles, setProfilesState] = useState<Profiles>(mergeProfiles(cache.profiles));
  const [status, setStatus] = useState<SyncStatus>(supabase ? 'connecting' : 'local');

  const tasksRef = useRef(tasks);
  const activityRef = useRef(activity);
  const profilesRef = useRef(profiles);
  const profilesAtRef = useRef(cache.profilesAt);
  const outbox = useRef<Op[]>(readJSON<Op[]>(LS.outbox, []));
  const meRef = useRef<PersonId>(me ?? 'jorge');
  meRef.current = me ?? 'jorge';

  const setTasks = useCallback((next: Task[]) => {
    tasksRef.current = next;
    setTasksState(next);
  }, []);
  const setActivity = useCallback((next: Activity[]) => {
    activityRef.current = next;
    setActivityState(next);
  }, []);
  const setProfiles = useCallback((next: Profiles, at: string) => {
    profilesRef.current = next;
    profilesAtRef.current = at;
    setProfilesState(next);
  }, []);

  // ---- Persistencia local (caché de lectura offline + único almacén en modo local) ----
  useEffect(() => {
    writeJSON(LS.cache, {
      mode: supabase ? 'remote' : 'local',
      tasks,
      activity,
      profiles,
      profilesAt: profilesAtRef.current,
    } satisfies Cache);
  }, [tasks, activity, profiles]);

  // ---- Cola de escrituras hacia Supabase ----
  const flushing = useRef(false);
  const retryTimer = useRef<number | undefined>(undefined);

  const persistOutbox = () => writeJSON(LS.outbox, outbox.current);

  const flush = useCallback(async () => {
    if (!supabase || flushing.current) return;
    flushing.current = true;
    window.clearTimeout(retryTimer.current);
    try {
      while (outbox.current.length) {
        const op = outbox.current[0];
        const q = supabase.from(op.table);
        const { error } =
          op.kind === 'upsert' ? await q.upsert(op.row as never) : await q.delete().eq('id', op.id as never);
        if (error) {
          // 22xxx/23xxx: dato inválido, reintentar no sirve -> descartar. Resto: red/RLS/esquema -> reintentar.
          if (/^2[23]/.test(error.code ?? '')) {
            console.warn('[sync] operación descartada', op, error);
            outbox.current.shift();
            persistOutbox();
            continue;
          }
          console.warn('[sync] error, se reintentará', error);
          setStatus('offline');
          retryTimer.current = window.setTimeout(() => void flush(), 8000);
          return;
        }
        outbox.current.shift();
        persistOutbox();
      }
    } catch (e) {
      console.warn('[sync] sin conexión', e);
      setStatus('offline');
      retryTimer.current = window.setTimeout(() => void flush(), 8000);
    } finally {
      flushing.current = false;
    }
  }, []);

  const enqueue = useCallback(
    (op: Op) => {
      if (!supabase) return;
      // coalescer: la última escritura de un mismo id sustituye a las anteriores
      outbox.current = outbox.current.filter((o) => !(o.table === op.table && o.id === op.id));
      outbox.current.push(op);
      persistOutbox();
      void flush();
    },
    [flush],
  );

  // ---- Aplicar cambios locales (optimista) ----
  const putTask = useCallback(
    (t: Task) => {
      const list = tasksRef.current;
      const exists = list.some((x) => x.id === t.id);
      setTasks(exists ? list.map((x) => (x.id === t.id ? t : x)) : [...list, t].sort(byCreated));
      enqueue({ table: 'tasks', kind: 'upsert', id: t.id, row: t as unknown as Record<string, unknown> });
    },
    [enqueue, setTasks],
  );

  const dropTask = useCallback(
    (id: string) => {
      setTasks(tasksRef.current.filter((x) => x.id !== id));
      enqueue({ table: 'tasks', kind: 'delete', id });
    },
    [enqueue, setTasks],
  );

  const log = useCallback(
    (action: ActivityAction, task: Pick<Task, 'id' | 'title'>, detail: string | null = null) => {
      const a: Activity = {
        id: uuid(),
        task_id: task.id,
        task_title: task.title,
        actor: meRef.current,
        action,
        detail,
        created_at: new Date().toISOString(),
      };
      setActivity([a, ...activityRef.current].slice(0, ACTIVITY_CAP));
      enqueue({ table: 'activity_log', kind: 'upsert', id: a.id, row: a as unknown as Record<string, unknown> });
    },
    [enqueue, setActivity],
  );

  const find = (id: string) => tasksRef.current.find((t) => t.id === id);
  const nowIso = () => new Date().toISOString();

  const addTask = useCallback(
    (input: NewTask) => {
      const now = nowIso();
      const t: Task = {
        id: uuid(),
        ...input,
        title: input.title.trim(),
        completed: false,
        completed_at: null,
        completed_by: null,
        created_by: meRef.current,
        spawned_id: null,
        created_at: now,
        updated_at: now,
      };
      putTask(t);
      log('created', t);
    },
    [log, putTask],
  );

  const editTask = useCallback(
    (id: string, patch: TaskPatch) => {
      const t = find(id);
      if (!t) return;
      const changed = (Object.keys(patch) as (keyof TaskPatch)[]).filter((k) => patch[k] !== t[k]);
      if (!changed.length) return;
      const next: Task = { ...t, ...patch, title: (patch.title ?? t.title).trim(), updated_at: nowIso() };
      putTask(next);
      if (changed.length === 1 && changed[0] === 'assignee') log('reassigned', next, next.assignee);
      else log('edited', next);
    },
    [log, putTask],
  );

  const toggleTask = useCallback(
    (id: string) => {
      const t = find(id);
      if (!t) return;
      const now = nowIso();
      if (!t.completed) {
        let spawnedId: string | null = null;
        if (t.recurrence !== 'none') {
          spawnedId = uuid();
          putTask({
            ...t,
            id: spawnedId,
            due_date: nextOccurrence(t.due_date, t.recurrence, todayStr()),
            completed: false,
            completed_at: null,
            completed_by: null,
            spawned_id: null,
            created_at: now,
            updated_at: now,
          });
        }
        putTask({
          ...t,
          completed: true,
          completed_at: now,
          completed_by: meRef.current,
          spawned_id: spawnedId,
          updated_at: now,
        });
        log('completed', t);
      } else {
        if (t.spawned_id) {
          const s = find(t.spawned_id);
          if (s && !s.completed) dropTask(s.id);
        }
        putTask({ ...t, completed: false, completed_at: null, completed_by: null, spawned_id: null, updated_at: now });
        log('reopened', t);
      }
    },
    [dropTask, log, putTask],
  );

  const cycleAssignee = useCallback(
    (id: string) => {
      const t = find(id);
      if (!t) return;
      const order: Assignee[] = ['jorge', 'andrea', 'both'];
      const i = order.indexOf(t.assignee);
      const next = order[(i + 1) % order.length]; // 'free' (i = -1) -> jorge
      const updated = { ...t, assignee: next, updated_at: nowIso() };
      putTask(updated);
      log('reassigned', updated, next);
    },
    [log, putTask],
  );

  const postponeTask = useCallback(
    (id: string) => {
      const t = find(id);
      if (!t) return;
      const updated = { ...t, due_date: addDays(todayStr(), 1), updated_at: nowIso() };
      putTask(updated);
      log('postponed', updated);
    },
    [log, putTask],
  );

  const removeTask = useCallback(
    (id: string) => {
      const t = find(id);
      if (!t) return;
      dropTask(id);
      log('deleted', t);
    },
    [dropTask, log],
  );

  const saveProfiles = useCallback(
    (p: Profiles) => {
      const at = nowIso();
      setProfiles(p, at);
      enqueue({
        table: 'household_settings',
        kind: 'upsert',
        id: 1,
        row: { id: 1, profiles: p, updated_at: at },
      });
    },
    [enqueue, setProfiles],
  );

  // ---- Descarga completa + suscripción realtime ----
  const pendingIds = () => new Map(outbox.current.filter((o) => o.table === 'tasks').map((o) => [o.id as string, o]));

  const fetchAll = useCallback(async () => {
    if (!supabase) return false;
    try {
      const [t, a, s] = await Promise.all([
        supabase.from('tasks').select('*').order('created_at', { ascending: true }),
        supabase.from('activity_log').select('*').order('created_at', { ascending: false }).limit(ACTIVITY_CAP),
        supabase.from('household_settings').select('*').eq('id', 1).maybeSingle(),
      ]);
      if (t.error || a.error) throw t.error ?? a.error;

      // Mantener lo que aún está pendiente de enviar (gana lo local)
      const pending = pendingIds();
      const remote = (t.data ?? []).map(normalizeTask).filter((x) => !pending.has(x.id));
      const localPending = tasksRef.current.filter((x) => pending.get(x.id)?.kind === 'upsert');
      setTasks([...remote, ...localPending].sort(byCreated));

      const remoteAct = (a.data ?? []) as Activity[];
      const known = new Set(remoteAct.map((x) => x.id));
      const unsent = activityRef.current.filter((x) => !known.has(x.id) && outbox.current.some((o) => o.id === x.id));
      setActivity([...unsent, ...remoteAct].sort(newest).slice(0, ACTIVITY_CAP));

      if (s.data?.profiles && ts(s.data.updated_at) >= ts(profilesAtRef.current)) {
        setProfiles(mergeProfiles(s.data.profiles), s.data.updated_at);
      }
      return true;
    } catch (e) {
      console.warn('[sync] fetch falló', e);
      setStatus('offline');
      return false;
    }
  }, [setActivity, setProfiles, setTasks]);

  useEffect(() => {
    if (!supabase) return;
    const sb = supabase;
    let channel: RealtimeChannel | null = null;
    let cancelled = false;

    // Primera conexión tras trabajar en modo local: sube lo que había (unión por id).
    if (cache.mode === 'local' && (cache.tasks.length || cache.activity.length)) {
      cache.tasks.forEach((t) =>
        enqueue({ table: 'tasks', kind: 'upsert', id: t.id, row: t as unknown as Record<string, unknown> }),
      );
      cache.activity.forEach((a) =>
        enqueue({ table: 'activity_log', kind: 'upsert', id: a.id, row: a as unknown as Record<string, unknown> }),
      );
      cache.mode = 'remote';
    }

    const onTask = (p: {
      eventType: string;
      new: Record<string, unknown>;
      old: Record<string, unknown>;
    }) => {
      if (p.eventType === 'DELETE') {
        const id = p.old?.id as string | undefined;
        if (id) setTasks(tasksRef.current.filter((t) => t.id !== id));
        return;
      }
      const incoming = normalizeTask(p.new);
      const pending = pendingIds().get(incoming.id);
      if (pending?.kind === 'delete') return;
      const cur = tasksRef.current.find((t) => t.id === incoming.id);
      if (cur && ts(cur.updated_at) > ts(incoming.updated_at)) return; // lo local es más reciente
      setTasks(
        cur
          ? tasksRef.current.map((t) => (t.id === incoming.id ? incoming : t))
          : [...tasksRef.current, incoming].sort(byCreated),
      );
    };

    const onActivity = (p: { eventType: string; new: Record<string, unknown> }) => {
      if (p.eventType !== 'INSERT') return;
      const a = p.new as unknown as Activity;
      if (activityRef.current.some((x) => x.id === a.id)) return;
      setActivity([a, ...activityRef.current].sort(newest).slice(0, ACTIVITY_CAP));
    };

    const onSettings = (p: { new: Record<string, unknown> }) => {
      const at = p.new?.updated_at as string | undefined;
      if (p.new?.profiles && at && ts(at) >= ts(profilesAtRef.current)) {
        setProfiles(mergeProfiles(p.new.profiles), at);
      }
    };

    channel = sb
      .channel('check-hogar')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, onTask as never)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'activity_log' }, onActivity as never)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'household_settings' }, onSettings as never)
      .subscribe((s) => {
        if (cancelled) return;
        if (s === 'SUBSCRIBED') {
          void fetchAll().then((ok) => {
            if (!cancelled && ok) setStatus('live');
            void flush();
          });
        } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') {
          setStatus('offline');
        }
      });

    void fetchAll().then((ok) => {
      if (!cancelled && ok) setStatus('live');
      void flush();
    });

    const resume = () => {
      if (document.visibilityState === 'hidden') return;
      void fetchAll().then((ok) => {
        if (ok) setStatus('live');
        void flush();
      });
    };
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('online', resume);
    const goOffline = () => setStatus('offline');
    window.addEventListener('offline', goOffline);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('online', resume);
      window.removeEventListener('offline', goOffline);
      window.clearTimeout(retryTimer.current);
      if (channel) void sb.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resync = useCallback(() => {
    if (!supabase) return;
    void fetchAll().then((ok) => {
      if (ok) setStatus('live');
      void flush();
    });
  }, [fetchAll, flush]);

  const value = useMemo<Ctx>(
    () => ({
      me: me ?? 'jorge',
      tasks,
      activity,
      profiles,
      status,
      addTask,
      editTask,
      toggleTask,
      cycleAssignee,
      postponeTask,
      removeTask,
      saveProfiles,
      resync,
    }),
    [me, tasks, activity, profiles, status, addTask, editTask, toggleTask, cycleAssignee, postponeTask, removeTask, saveProfiles, resync],
  );

  return <HouseholdCtx.Provider value={value}>{children}</HouseholdCtx.Provider>;
}
