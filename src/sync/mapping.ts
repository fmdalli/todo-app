import type { Priority, Repeat, Subtask, SyncMeta, Task, TaskList } from '../lib/types.ts';

/** Row shapes of the Supabase tables (see supabase/migrations). */
export interface ListRow {
  id: string;
  owner_id: string;
  name: string;
  position: number;
  color?: string;
  icon?: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  server_updated_at?: string;
}

export interface TaskRow {
  id: string;
  owner_id: string;
  list_id: string | null;
  title: string;
  notes: string;
  due_date: string | null;
  due_time: string | null;
  priority: Priority;
  repeat: Repeat;
  reminder_minutes?: number | null;
  completed_at: string | null;
  subtasks: Subtask[];
  position: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  server_updated_at?: string;
}

export function listToRow(l: TaskList, ownerId: string): ListRow {
  return {
    id: l.id,
    owner_id: l.ownerId ?? ownerId,
    name: l.name,
    position: l.position,
    color: l.color,
    icon: l.icon,
    created_at: l.createdAt,
    updated_at: l.updatedAt,
    deleted_at: l.deletedAt,
  };
}

export function listFromRow(r: ListRow): TaskList {
  return {
    id: r.id,
    ownerId: r.owner_id,
    name: r.name,
    position: r.position,
    color: r.color ?? 'blue',
    icon: r.icon ?? 'folder-outline',
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    deletedAt: r.deleted_at,
    dirty: false,
  };
}

export function taskToRow(t: Task, ownerId: string): TaskRow {
  return {
    id: t.id,
    owner_id: t.ownerId ?? ownerId,
    list_id: t.listId,
    title: t.title,
    notes: t.notes,
    due_date: t.dueDate,
    due_time: t.dueTime,
    priority: t.priority,
    repeat: t.repeat,
    reminder_minutes: t.reminder,
    completed_at: t.completedAt,
    subtasks: t.subtasks,
    position: t.position,
    created_at: t.createdAt,
    updated_at: t.updatedAt,
    deleted_at: t.deletedAt,
  };
}

export function taskFromRow(r: TaskRow): Task {
  return {
    id: r.id,
    ownerId: r.owner_id,
    listId: r.list_id,
    title: r.title,
    notes: r.notes ?? '',
    dueDate: r.due_date,
    // Postgres `time` comes back as HH:MM:SS.
    dueTime: r.due_time ? r.due_time.slice(0, 5) : null,
    priority: r.priority,
    repeat: r.repeat,
    reminder: r.reminder_minutes ?? null,
    completedAt: r.completed_at,
    subtasks: Array.isArray(r.subtasks) ? r.subtasks : [],
    position: r.position,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    deletedAt: r.deleted_at,
    dirty: false,
  };
}

/**
 * Merges records from the server into the local copy. Last write wins:
 * a local change that is newer than the server version and not yet
 * uploaded is kept, everything else is replaced by the server version.
 */
export function mergeRemote<T extends SyncMeta>(local: T[], remote: T[]): T[] {
  if (remote.length === 0) return local;
  const byId = new Map(local.map((r) => [r.id, r]));
  for (const r of remote) {
    const mine = byId.get(r.id);
    if (mine && mine.dirty && Date.parse(mine.updatedAt) >= Date.parse(r.updatedAt)) continue;
    byId.set(r.id, r);
  }
  return [...byId.values()];
}
