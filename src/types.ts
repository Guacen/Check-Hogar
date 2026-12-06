export type PersonId = 'jorge' | 'andrea';
export type Assignee = PersonId | 'both' | 'free';
export type ZoneId = 'limpieza' | 'cocina' | 'mascotas' | 'compras' | 'lavanderia' | 'mantenimiento';
export type Recurrence = 'none' | 'daily' | 'every3' | 'weekly' | 'monthly';
export type Priority = 'normal' | 'urgent';

export interface Task {
  id: string;
  title: string;
  zone: ZoneId;
  assignee: Assignee;
  priority: Priority;
  /** YYYY-MM-DD (hora local) */
  due_date: string;
  recurrence: Recurrence;
  completed: boolean;
  completed_at: string | null;
  completed_by: PersonId | null;
  created_by: PersonId | null;
  /** Id de la siguiente ocurrencia generada al completar una tarea recurrente */
  spawned_id: string | null;
  created_at: string;
  updated_at: string;
}

export type ActivityAction =
  | 'created'
  | 'completed'
  | 'reopened'
  | 'reassigned'
  | 'edited'
  | 'postponed'
  | 'deleted';

export interface Activity {
  id: string;
  task_id: string | null;
  task_title: string;
  actor: PersonId;
  action: ActivityAction;
  /** reassigned: el nuevo Assignee */
  detail: string | null;
  created_at: string;
}

export interface Profile {
  name: string;
  color: string;
}
export type Profiles = Record<PersonId, Profile>;

export type SyncStatus = 'live' | 'connecting' | 'offline' | 'local';
export type TaskFilter = 'all' | PersonId | 'free';
