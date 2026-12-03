import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState, Platform } from 'react-native';

import { addDays, formatDueDate, todayISO } from '@/lib/dates';
import { DEFAULT_MORNING_TIME } from '@/lib/reminders';
import { nextOccurrence } from '@/lib/repeat';
import type { Priority, Repeat, Subtask, SyncMeta, Task, TaskList } from '@/lib/types';
import { useAuth } from '@/sync/auth-provider';
import { listFromRow, listToRow, mergeRemote, taskFromRow, taskToRow, type ListRow, type TaskRow } from '@/sync/mapping';
import { supabase } from '@/sync/supabase';

export type ThemePref = 'system' | 'light' | 'dark';

interface PersistedState {
  version: 1;
  lists: TaskList[];
  tasks: Task[];
  themePref: ThemePref;
  /** Reminder time for tasks that have a date but no time, `HH:MM`. */
  morningTime: string;
  /** Server cursor: everything changed after this has not been pulled yet. */
  lastPulledAt: string | null;
}

export interface SyncStatus {
  state: 'local' | 'idle' | 'syncing' | 'error';
  lastSyncedAt: string | null;
  error: string | null;
}

interface UndoEntry {
  id: number;
  message: string;
  tasks: Task[];
  lists: TaskList[];
}

export interface NewTask {
  title: string;
  notes?: string;
  listId?: string | null;
  dueDate?: string | null;
  dueTime?: string | null;
  priority?: Priority;
  repeat?: Repeat;
  /** Minutes before the due time; defaults to "at the due time" when a time is set. */
  reminder?: number | null;
  subtasks?: Subtask[];
}

export interface ListStyle {
  color?: string;
  icon?: string;
}

const DEFAULT_LIST_STYLES: Record<string, Required<ListStyle>> = {
  privat: { color: 'blue', icon: 'home-outline' },
  arbeit: { color: 'orange', icon: 'briefcase-outline' },
  einkauf: { color: 'green', icon: 'cart-outline' },
};
const COLOR_CYCLE = ['blue', 'green', 'orange', 'purple', 'teal', 'pink', 'red', 'gray'];

function defaultListStyle(name: string, index: number): Required<ListStyle> {
  return DEFAULT_LIST_STYLES[name.trim().toLowerCase()] ?? { color: COLOR_CYCLE[index % COLOR_CYCLE.length], icon: 'folder-outline' };
}

/** Fills in fields that were added after the data was first saved. */
function upgrade(s: PersistedState): PersistedState {
  return {
    ...s,
    morningTime: s.morningTime ?? DEFAULT_MORNING_TIME,
    lists: s.lists.map((l, i) => (l.color && l.icon ? l : { ...defaultListStyle(l.name, i), ...l })),
    tasks: s.tasks.map((t) => (t.reminder === undefined ? { ...t, reminder: t.dueTime ? 0 : null } : t)),
  };
}

const STORAGE_KEY = 'todo-app/state/v1';
const now = () => new Date().toISOString();
export const newId = () => randomUUID();

function touch<T extends SyncMeta>(record: T, patch: Partial<T> = {}): T {
  return { ...record, ...patch, updatedAt: now(), dirty: true };
}

function initialState(): PersistedState {
  const ts = now();
  const meta = () => ({ id: newId(), ownerId: null, createdAt: ts, updatedAt: ts, deletedAt: null, dirty: true });
  const lists: TaskList[] = ['Privat', 'Arbeit', 'Einkauf'].map((name, i) => ({
    ...meta(),
    name,
    position: i,
    ...defaultListStyle(name, i),
  }));
  const today = todayISO();
  const base = { notes: '', listId: lists[0].id, dueDate: today, dueTime: null, repeat: 'none', reminder: null, completedAt: null };
  const tasks: Task[] = [
    { ...meta(), ...base, title: 'Nach rechts wischen, um eine Aufgabe abzuhaken', priority: 'medium', subtasks: [], position: 0 },
    { ...meta(), ...base, title: 'Nach links wischen: auf morgen schieben oder löschen', priority: 'low', subtasks: [], position: 1 },
    {
      ...meta(),
      ...base,
      title: 'Plus antippen und „Zahnarzt morgen 10 Uhr !hoch“ ausprobieren',
      priority: 'high',
      position: 2,
      subtasks: [
        { id: newId(), title: 'Unteraufgaben findest du in den Details', done: false },
        { id: newId(), title: 'Eine Aufgabe antippen, um sie zu öffnen', done: false },
      ],
    },
  ];
  return { version: 1, lists, tasks, themePref: 'system', morningTime: DEFAULT_MORNING_TIME, lastPulledAt: null };
}

interface StoreValue {
  ready: boolean;
  lists: TaskList[];
  tasks: Task[];
  themePref: ThemePref;
  morningTime: string;
  /** Signed-in Supabase user, `null` when only local. */
  userId: string | null;
  today: string;
  sync: SyncStatus;
  pendingChanges: number;
  undo: UndoEntry | null;

  addTask: (input: NewTask) => string;
  updateTask: (id: string, patch: Partial<Omit<Task, keyof SyncMeta>>) => void;
  toggleComplete: (id: string) => void;
  postponeToTomorrow: (id: string) => void;
  /** Moves a task to another day (keeps the time). */
  postpone: (id: string, date: string | null) => void;
  deleteTask: (id: string) => void;
  /** Deletes all finished tasks (with undo). */
  deleteCompleted: () => void;
  addSubtask: (taskId: string, title: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  removeSubtask: (taskId: string, subtaskId: string) => void;

  addList: (name: string, style?: ListStyle) => string;
  /** Returns the id of the list with this name, creating it when needed. */
  ensureList: (name: string) => string;
  renameList: (id: string, name: string) => void;
  styleList: (id: string, style: ListStyle) => void;
  /** Moves a list to a new place in the order. */
  moveList: (id: string, toIndex: number) => void;
  deleteList: (id: string) => void;
  /** Removes a list and its tasks from this device only (after leaving a shared list). */
  forgetList: (id: string) => void;

  undoLast: () => void;
  dismissUndo: () => void;
  setThemePref: (pref: ThemePref) => void;
  setMorningTime: (time: string) => void;
  syncNow: () => Promise<void>;
  resetLocalData: () => Promise<void>;
}

const StoreContext = createContext<StoreValue | null>(null);

export function TaskStoreProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;

  const [state, setState] = useState<PersistedState | null>(null);
  const [undo, setUndo] = useState<UndoEntry | null>(null);
  const [sync, setSync] = useState<SyncStatus>({ state: 'local', lastSyncedAt: null, error: null });
  const [today, setToday] = useState(todayISO());

  const stateRef = useRef<PersistedState | null>(null);
  stateRef.current = state;
  const syncing = useRef(false);
  const undoCounter = useRef(0);

  // Load from the device once.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        const parsed = raw ? (JSON.parse(raw) as PersistedState) : null;
        setState(parsed?.version === 1 ? upgrade(parsed) : initialState());
      })
      .catch(() => setState(initialState()));
  }, []);

  // Save every change (debounced).
  useEffect(() => {
    if (!state) return;
    const handle = setTimeout(() => {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
    }, 250);
    return () => clearTimeout(handle);
  }, [state]);

  // Keep "today" correct when the app stays open past midnight.
  useEffect(() => {
    const id = setInterval(() => setToday(todayISO()), 60_000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setToday(todayISO()));
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, []);

  const mutate = useCallback((fn: (s: PersistedState) => PersistedState) => {
    setState((s) => (s ? fn(s) : s));
  }, []);

  const mapTask = useCallback(
    (id: string, fn: (t: Task) => Task) => mutate((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? fn(t) : t)) })),
    [mutate],
  );

  const remember = useCallback((message: string, tasks: Task[], lists: TaskList[] = []) => {
    undoCounter.current += 1;
    setUndo({ id: undoCounter.current, message, tasks, lists });
  }, []);

  const findTask = (id: string) => stateRef.current?.tasks.find((t) => t.id === id);

  // ---------------------------------------------------------------- sync

  const syncNow = useCallback(async () => {
    if (!supabase || !userId || syncing.current || !stateRef.current) return;
    syncing.current = true;
    setSync((s) => ({ ...s, state: 'syncing', error: null }));
    try {
      // 1. Pull everything that changed on the server since the last pull.
      const firstSync = stateRef.current.lastPulledAt === null;
      let cursor = stateRef.current.lastPulledAt ?? '1970-01-01T00:00:00Z';
      const remoteLists: TaskList[] = [];
      const remoteTasks: Task[] = [];
      for (const table of ['lists', 'tasks'] as const) {
        let since = stateRef.current.lastPulledAt ?? '1970-01-01T00:00:00Z';
        for (;;) {
          const { data, error } = await supabase
            .from(table)
            .select('*')
            .gt('server_updated_at', since)
            .order('server_updated_at', { ascending: true })
            .limit(500);
          if (error) throw error;
          const rows = (data ?? []) as (ListRow | TaskRow)[];
          for (const row of rows) {
            if (table === 'lists') remoteLists.push(listFromRow(row as ListRow));
            else remoteTasks.push(taskFromRow(row as TaskRow));
          }
          if (rows.length > 0) since = rows[rows.length - 1].server_updated_at ?? since;
          if (since > cursor) cursor = since;
          if (rows.length < 500) break;
        }
      }

      // 2. Merge, and hand local-only records over to the signed-in user.
      //    On the first sync a local list with the same name as a cloud list
      //    is folded into the cloud list, so the default lists are not duplicated.
      const claim = <T extends SyncMeta>(r: T): T => (r.ownerId ? r : { ...r, ownerId: userId, dirty: true });
      const merge = (s: PersistedState): PersistedState => {
        let lists = s.lists;
        let tasks = s.tasks;
        if (firstSync) {
          const remap = new Map<string, string>();
          for (const local of lists.filter((l) => !l.ownerId)) {
            const twin = remoteLists.find((r) => !r.deletedAt && r.name.toLowerCase() === local.name.toLowerCase());
            if (twin) remap.set(local.id, twin.id);
          }
          lists = lists.filter((l) => !remap.has(l.id));
          tasks = tasks.map((t) => (t.listId && remap.has(t.listId) ? touch(t, { listId: remap.get(t.listId)! }) : t));
        }
        return {
          ...s,
          lists: mergeRemote(lists, remoteLists).map(claim),
          tasks: mergeRemote(tasks, remoteTasks).map(claim),
          lastPulledAt: cursor,
        };
      };
      const snap = merge(stateRef.current);
      setState((s) => (s ? merge(s) : s));

      // 3. Push local changes.
      const dirtyLists = snap.lists.filter((l) => l.dirty);
      const dirtyTasks = snap.tasks.filter((t) => t.dirty);
      //    Own records are upserted. Records of shared lists that belong to
      //    someone else can only be updated (an upsert would be checked
      //    against the insert rule, which only allows own rows).
      const own = <T extends SyncMeta>(r: T) => !r.ownerId || r.ownerId === userId;
      const ownLists = dirtyLists.filter(own);
      const ownTasks = dirtyTasks.filter(own);
      if (ownLists.length) {
        const { error } = await supabase.from('lists').upsert(ownLists.map((l) => listToRow(l, userId)));
        if (error) throw error;
      }
      if (ownTasks.length) {
        const { error } = await supabase.from('tasks').upsert(ownTasks.map((t) => taskToRow(t, userId)));
        if (error) throw error;
      }
      for (const l of dirtyLists.filter((r) => !own(r))) {
        const { owner_id: _o, id: _i, created_at: _c, ...row } = listToRow(l, userId);
        const { error } = await supabase.from('lists').update(row).eq('id', l.id);
        if (error) throw error;
      }
      for (const t of dirtyTasks.filter((r) => !own(r))) {
        const { owner_id: _o, id: _i, created_at: _c, ...row } = taskToRow(t, userId);
        const { error } = await supabase.from('tasks').update(row).eq('id', t.id);
        if (error) throw error;
      }

      // 3b. Shared lists this user can no longer see (removed from the list
      //     by its owner) are removed from this device.
      const foreign = snap.lists.filter((l) => l.ownerId && l.ownerId !== userId);
      if (foreign.length) {
        const { data, error } = await supabase.from('lists').select('id').in('id', foreign.map((l) => l.id));
        if (error) throw error;
        const visible = new Set((data ?? []).map((r: { id: string }) => r.id));
        const gone = new Set(foreign.filter((l) => !visible.has(l.id)).map((l) => l.id));
        if (gone.size) {
          setState((s) =>
            s
              ? {
                  ...s,
                  lists: s.lists.filter((l) => !gone.has(l.id)),
                  tasks: s.tasks.filter((t) => !(t.listId && gone.has(t.listId) && t.ownerId !== userId)),
                }
              : s,
          );
        }
      }

      // 4. Mark what was uploaded as clean, unless it changed again meanwhile.
      const pushed = new Map<string, string>([...dirtyLists, ...dirtyTasks].map((r) => [r.id, r.updatedAt]));
      const clean = <T extends SyncMeta>(r: T): T => (pushed.get(r.id) === r.updatedAt ? { ...r, dirty: false } : r);
      setState((s) => (s ? { ...s, lists: s.lists.map(clean), tasks: s.tasks.map(clean) } : s));
      setSync({ state: 'idle', lastSyncedAt: now(), error: null });
    } catch (e) {
      const message = e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e);
      setSync((s) => ({ ...s, state: 'error', error: message }));
    } finally {
      syncing.current = false;
    }
  }, [userId]);

  const pendingChanges = state ? state.lists.filter((l) => l.dirty).length + state.tasks.filter((t) => t.dirty).length : 0;

  // Sync on sign-in, when the app comes back to the foreground, and shortly after local changes.
  useEffect(() => {
    if (!userId || !state) return;
    syncNow();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && syncNow());
    const onOnline = () => syncNow();
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.addEventListener('online', onOnline);
    const interval = setInterval(syncNow, 5 * 60_000);
    return () => {
      sub.remove();
      clearInterval(interval);
      if (Platform.OS === 'web' && typeof window !== 'undefined') window.removeEventListener('online', onOnline);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, state === null]);

  useEffect(() => {
    if (!userId || pendingChanges === 0) return;
    const handle = setTimeout(syncNow, 1500);
    return () => clearTimeout(handle);
  }, [userId, pendingChanges, state, syncNow]);

  // ---------------------------------------------------------------- actions

  const value: StoreValue = {
    ready: state !== null,
    lists: (state?.lists ?? []).filter((l) => !l.deletedAt).sort((a, b) => a.position - b.position),
    tasks: (state?.tasks ?? []).filter((t) => !t.deletedAt),
    themePref: state?.themePref ?? 'system',
    morningTime: state?.morningTime ?? DEFAULT_MORNING_TIME,
    userId,
    today,
    sync: userId && supabase ? sync : { ...sync, state: 'local' },
    pendingChanges,
    undo,

    addTask(input) {
      const ts = now();
      const id = newId();
      mutate((s) => {
        const task: Task = {
          id,
          ownerId: userId,
          createdAt: ts,
          updatedAt: ts,
          deletedAt: null,
          dirty: true,
          title: input.title.trim(),
          notes: input.notes ?? '',
          listId: input.listId ?? null,
          dueDate: input.dueDate ?? null,
          dueTime: input.dueTime ?? null,
          priority: input.priority ?? 'medium',
          repeat: input.repeat ?? 'none',
          reminder: input.reminder !== undefined ? input.reminder : input.dueTime ? 0 : null,
          completedAt: null,
          subtasks: input.subtasks ?? [],
          position: s.tasks.reduce((max, t) => Math.max(max, t.position), 0) + 1,
        };
        return { ...s, tasks: [...s.tasks, task] };
      });
      return id;
    },

    updateTask(id, patch) {
      mapTask(id, (t) => touch<Task>(t, patch));
    },

    toggleComplete(id) {
      const task = findTask(id);
      if (!task) return;
      remember(task.completedAt ? 'Wieder geöffnet' : 'Erledigt', [task]);
      if (!task.completedAt && task.repeat !== 'none') {
        // Repeating task: move it to its next date instead of closing it.
        const next = nextOccurrence(task.dueDate, task.repeat, todayISO());
        mapTask(id, (t) => touch(t, { dueDate: next, subtasks: t.subtasks.map((st) => ({ ...st, done: false })) }));
        setUndo((u) => (u ? { ...u, message: `Erledigt · wieder fällig ${next ? formatDueDate(next, todayISO()) : ''}` } : u));
        return;
      }
      mapTask(id, (t) => touch(t, { completedAt: t.completedAt ? null : now() }));
    },

    postponeToTomorrow(id) {
      const task = findTask(id);
      if (!task) return;
      remember('Auf morgen verschoben', [task]);
      mapTask(id, (t) => touch(t, { dueDate: addDays(todayISO(), 1) }));
    },

    postpone(id, date) {
      const task = findTask(id);
      if (!task) return;
      remember(date ? `Verschoben auf ${formatDueDate(date, todayISO())}` : 'Datum entfernt', [task]);
      mapTask(id, (t) => touch(t, { dueDate: date, dueTime: date ? t.dueTime : null }));
    },

    deleteTask(id) {
      const task = findTask(id);
      if (!task) return;
      remember('Aufgabe gelöscht', [task]);
      mapTask(id, (t) => touch(t, { deletedAt: now() }));
    },

    deleteCompleted() {
      const s = stateRef.current;
      if (!s) return;
      const done = s.tasks.filter((t) => t.completedAt && !t.deletedAt);
      if (!done.length) return;
      remember(done.length === 1 ? '1 erledigte Aufgabe gelöscht' : `${done.length} erledigte Aufgaben gelöscht`, done);
      const ids = new Set(done.map((t) => t.id));
      const ts = now();
      mutate((st) => ({ ...st, tasks: st.tasks.map((t) => (ids.has(t.id) ? touch(t, { deletedAt: ts }) : t)) }));
    },

    addSubtask(taskId, title) {
      const clean = title.trim();
      if (!clean) return;
      mapTask(taskId, (t) => touch(t, { subtasks: [...t.subtasks, { id: newId(), title: clean, done: false }] }));
    },

    toggleSubtask(taskId, subtaskId) {
      mapTask(taskId, (t) =>
        touch(t, { subtasks: t.subtasks.map((st) => (st.id === subtaskId ? { ...st, done: !st.done } : st)) }),
      );
    },

    removeSubtask(taskId, subtaskId) {
      const task = findTask(taskId);
      if (!task) return;
      remember('Unteraufgabe gelöscht', [task]);
      mapTask(taskId, (t) => touch(t, { subtasks: t.subtasks.filter((st) => st.id !== subtaskId) }));
    },

    addList(name, style) {
      const ts = now();
      const id = newId();
      mutate((s) => {
        const live = s.lists.filter((l) => !l.deletedAt);
        return {
          ...s,
          lists: [
            ...s.lists,
            {
              id,
              ownerId: userId,
              createdAt: ts,
              updatedAt: ts,
              deletedAt: null,
              dirty: true,
              name: name.trim(),
              position: s.lists.reduce((max, l) => Math.max(max, l.position), -1) + 1,
              ...defaultListStyle(name, live.length),
              ...style,
            },
          ],
        };
      });
      return id;
    },

    ensureList(name) {
      const existing = stateRef.current?.lists.find(
        (l) => !l.deletedAt && l.name.toLowerCase() === name.trim().toLowerCase(),
      );
      return existing ? existing.id : value.addList(name);
    },

    renameList(id, name) {
      if (!name.trim()) return;
      mutate((s) => ({ ...s, lists: s.lists.map((l) => (l.id === id ? touch(l, { name: name.trim() }) : l)) }));
    },

    styleList(id, style) {
      mutate((s) => ({ ...s, lists: s.lists.map((l) => (l.id === id ? touch(l, style) : l)) }));
    },

    moveList(id, toIndex) {
      mutate((s) => {
        const ordered = s.lists.filter((l) => !l.deletedAt).sort((a, b) => a.position - b.position);
        const from = ordered.findIndex((l) => l.id === id);
        if (from < 0) return s;
        const target = Math.max(0, Math.min(ordered.length - 1, toIndex));
        if (target === from) return s;
        const [moved] = ordered.splice(from, 1);
        ordered.splice(target, 0, moved);
        const pos = new Map(ordered.map((l, i) => [l.id, i]));
        return {
          ...s,
          lists: s.lists.map((l) => (pos.has(l.id) && pos.get(l.id) !== l.position ? touch(l, { position: pos.get(l.id)! }) : l)),
        };
      });
    },

    forgetList(id) {
      mutate((s) => ({
        ...s,
        lists: s.lists.filter((l) => l.id !== id),
        tasks: s.tasks.filter((t) => t.listId !== id),
      }));
    },

    deleteList(id) {
      const s = stateRef.current;
      const list = s?.lists.find((l) => l.id === id);
      if (!s || !list) return;
      const affected = s.tasks.filter((t) => t.listId === id && !t.deletedAt);
      remember(`Liste „${list.name}“ gelöscht`, affected, [list]);
      const ts = now();
      mutate((st) => ({
        ...st,
        lists: st.lists.map((l) => (l.id === id ? touch(l, { deletedAt: ts }) : l)),
        tasks: st.tasks.map((t) => (t.listId === id && !t.deletedAt ? touch(t, { deletedAt: ts }) : t)),
      }));
    },

    undoLast() {
      if (!undo) return;
      const tasks = new Map(undo.tasks.map((t) => [t.id, t]));
      const lists = new Map(undo.lists.map((l) => [l.id, l]));
      mutate((s) => ({
        ...s,
        tasks: s.tasks.map((t) => (tasks.has(t.id) ? touch(tasks.get(t.id)!) : t)),
        lists: s.lists.map((l) => (lists.has(l.id) ? touch(lists.get(l.id)!) : l)),
      }));
      setUndo(null);
    },

    dismissUndo() {
      setUndo(null);
    },

    setThemePref(pref) {
      mutate((s) => ({ ...s, themePref: pref }));
    },

    setMorningTime(time) {
      mutate((s) => ({ ...s, morningTime: time }));
    },

    syncNow,

    async resetLocalData() {
      const fresh = {
        ...initialState(),
        themePref: stateRef.current?.themePref ?? 'system',
        morningTime: stateRef.current?.morningTime ?? DEFAULT_MORNING_TIME,
      };
      setState(fresh);
      setUndo(null);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    },
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <TaskStoreProvider>');
  return ctx;
}
