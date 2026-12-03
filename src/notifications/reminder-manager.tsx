import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { planReminders, reminderBody } from '@/lib/reminders';
import { useStore } from '@/store/task-store';

import {
  dismiss,
  getPermission,
  initReminders,
  requestPermission,
  snooze,
  syncReminders,
  type PermissionState,
  type ReminderAction,
} from './reminder-service';

/**
 * Keeps the device's scheduled notifications in line with the tasks and
 * reacts to taps on a notification and its buttons. Renders nothing.
 */
export function ReminderManager() {
  const store = useStore();
  const { tasks, lists, morningTime, ready } = store;
  const storeRef = useRef(store);
  useEffect(() => {
    storeRef.current = store;
  });
  const [tick, setTick] = useState(0);

  // Notification taps and buttons.
  useEffect(() => {
    if (!ready) return;
    return initReminders((taskId: string, action: ReminderAction, notificationId: string) => {
      const s = storeRef.current;
      const task = s.tasks.find((t) => t.id === taskId);
      if (!task) return;
      if (action === 'done') {
        if (!task.completedAt) s.toggleComplete(taskId);
        dismiss(notificationId);
      } else if (action === 'snooze10' || action === 'snooze60') {
        snooze(taskId, task.title, reminderBody(task, s.lists, new Date()), action === 'snooze10' ? 10 : 60).catch(() => {});
        dismiss(notificationId);
      } else {
        router.push(`/task/${taskId}`);
      }
    });
  }, [ready]);

  // Re-plan when the app comes back to the foreground (time has passed, permission may have changed).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => st === 'active' && setTick((t) => t + 1));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!ready) return;
    const handle = setTimeout(() => {
      const open = new Set(tasks.filter((t) => !t.completedAt && !t.deletedAt).map((t) => t.id));
      syncReminders(planReminders(tasks, lists, new Date(), morningTime), open).catch(() => {});
    }, 800);
    return () => clearTimeout(handle);
  }, [ready, tasks, lists, morningTime, tick]);

  return null;
}

/** Permission state for reminders plus a function to ask for it. */
export function useReminderPermission(): { permission: PermissionState | null; ask: () => Promise<PermissionState> } {
  const [permission, setPermission] = useState<PermissionState | null>(null);
  useEffect(() => {
    getPermission().then(setPermission);
    const sub = AppState.addEventListener('change', (st) => st === 'active' && getPermission().then(setPermission));
    return () => sub.remove();
  }, []);
  const ask = useCallback(async () => {
    const p = await requestPermission();
    setPermission(p);
    return p;
  }, []);
  return { permission, ask };
}
