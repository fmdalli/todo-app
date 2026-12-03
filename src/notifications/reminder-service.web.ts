/**
 * Reminders in the browser. Browsers cannot schedule notifications for a
 * closed page, so reminders are shown while the app is open in a tab (or
 * installed as a web app and running). On the phone the native app is the
 * reliable way to get reminders.
 */
import type { PlannedReminder } from '@/lib/reminders';

export type PermissionState = 'granted' | 'denied' | 'undetermined' | 'unsupported';
export type ReminderAction = 'open' | 'done' | 'snooze10' | 'snooze60' | 'tomorrow';

export const supportsActions = false;

const hasApi = () => typeof window !== 'undefined' && 'Notification' in window;

let onActionRef: ((taskId: string, action: ReminderAction, notificationId: string) => void) | null = null;
const timers = new Map<string, ReturnType<typeof setTimeout>>();

/** Timers further away than this are set up on a later sync (setTimeout has a ~24 day limit). */
const HORIZON_MS = 24 * 60 * 60 * 1000;

export function initReminders(onAction: (taskId: string, action: ReminderAction, notificationId: string) => void): () => void {
  onActionRef = onAction;
  return () => {
    onActionRef = null;
    for (const t of timers.values()) clearTimeout(t);
    timers.clear();
  };
}

function toState(p: NotificationPermission): PermissionState {
  return p === 'granted' ? 'granted' : p === 'denied' ? 'denied' : 'undetermined';
}

export async function getPermission(): Promise<PermissionState> {
  return hasApi() ? toState(Notification.permission) : 'unsupported';
}

export async function requestPermission(): Promise<PermissionState> {
  if (!hasApi()) return 'unsupported';
  return toState(await Notification.requestPermission());
}

function show(id: string, taskId: string, title: string, body: string) {
  if (!hasApi() || Notification.permission !== 'granted') return;
  try {
    const n = new Notification(title, { body, tag: id, icon: '/favicon.png' });
    n.onclick = () => {
      window.focus();
      onActionRef?.(taskId, 'open', id);
      n.close();
    };
  } catch {
    // Some mobile browsers only allow notifications from a service worker.
    navigator.serviceWorker?.ready
      .then((reg) => reg.showNotification(title, { body, tag: id, data: { taskId } }))
      .catch(() => {});
  }
}

export async function syncReminders(planned: PlannedReminder[], _openTaskIds?: Set<string>): Promise<void> {
  const now = Date.now();
  const wanted = new Map(planned.filter((p) => p.fireAt.getTime() - now < HORIZON_MS).map((p) => [p.id, p]));
  for (const [id, t] of timers) {
    if (!id.startsWith('snooze:') && !wanted.has(id)) {
      clearTimeout(t);
      timers.delete(id);
    }
  }
  for (const p of wanted.values()) {
    if (timers.has(p.id)) continue;
    timers.set(
      p.id,
      setTimeout(() => {
        timers.delete(p.id);
        show(p.id, p.taskId, p.title, p.body);
      }, Math.max(0, p.fireAt.getTime() - now)),
    );
  }
}

export async function snooze(taskId: string, title: string, body: string, minutes: number): Promise<void> {
  const id = `snooze:${taskId}:${Date.now() + minutes * 60_000}`;
  timers.set(
    id,
    setTimeout(() => {
      timers.delete(id);
      show(id, taskId, title, body);
    }, minutes * 60_000),
  );
}

export async function dismiss(): Promise<void> {}
