/**
 * Reminders on iPhone and Android: local notifications scheduled on the
 * device with expo-notifications. No server is needed, so they also work
 * offline. The web version lives in reminder-service.web.ts.
 */
import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { Platform } from 'react-native';

import { taskIdOf, type PlannedReminder } from '@/lib/reminders';

export type PermissionState = 'granted' | 'denied' | 'undetermined' | 'unsupported';
export type ReminderAction = 'open' | 'done' | 'snooze10' | 'snooze60' | 'tomorrow';

const CATEGORY = 'task-reminder';
const CHANNEL = 'reminders';

export const supportsActions = true;

export function initReminders(onAction: (taskId: string, action: ReminderAction, notificationId: string) => void): () => void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Erinnerungen',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    }).catch(() => {});
  }

  Notifications.setNotificationCategoryAsync(CATEGORY, [
    { identifier: 'done', buttonTitle: 'Erledigt', options: { opensAppToForeground: true } },
    { identifier: 'snooze10', buttonTitle: 'In 10 Min.', options: { opensAppToForeground: true } },
    { identifier: 'snooze60', buttonTitle: 'In 1 Std.', options: { opensAppToForeground: true } },
  ]).catch(() => {});

  const handled = new Set<string>();
  const handle = (response: Notifications.NotificationResponse | null) => {
    if (!response) return;
    const request = response.notification.request;
    const key = `${request.identifier}:${response.actionIdentifier}:${response.notification.date}`;
    if (handled.has(key)) return;
    handled.add(key);
    const taskId = (request.content.data?.taskId as string | undefined) ?? taskIdOf(request.identifier);
    if (!taskId) return;
    const action: ReminderAction =
      response.actionIdentifier === 'done' || response.actionIdentifier === 'snooze10' || response.actionIdentifier === 'snooze60'
        ? response.actionIdentifier
        : 'open';
    onAction(taskId, action, request.identifier);
    Notifications.clearLastNotificationResponse();
  };

  // The app may have been started by tapping a notification.
  handle(Notifications.getLastNotificationResponse());
  const sub = Notifications.addNotificationResponseReceivedListener(handle);
  return () => sub.remove();
}

export async function getPermission(): Promise<PermissionState> {
  try {
    const p = await Notifications.getPermissionsAsync();
    if (p.granted || p.ios?.status === IosAuthorizationStatus.PROVISIONAL) return 'granted';
    return p.canAskAgain ? 'undetermined' : 'denied';
  } catch {
    return 'unsupported';
  }
}

export async function requestPermission(): Promise<PermissionState> {
  try {
    const p = await Notifications.requestPermissionsAsync();
    if (p.granted) return 'granted';
    return p.canAskAgain ? 'undetermined' : 'denied';
  } catch {
    return 'unsupported';
  }
}

function content(taskId: string, title: string, body: string): Notifications.NotificationContentInput {
  return { title, body, data: { taskId }, categoryIdentifier: CATEGORY, sound: 'default' };
}

/**
 * Brings the scheduled notifications in line with the plan: cancels what is
 * no longer wanted (task done, deleted or time changed) and adds what is new.
 * Snoozed reminders stay until their task is closed.
 */
export async function syncReminders(planned: PlannedReminder[], openTaskIds: Set<string>): Promise<void> {
  if ((await getPermission()) !== 'granted') return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const wanted = new Map(planned.map((p) => [p.id, p]));
  const existing = new Set<string>();

  for (const n of scheduled) {
    const id = n.identifier;
    existing.add(id);
    if (id.startsWith('task:') && !wanted.has(id)) {
      await Notifications.cancelScheduledNotificationAsync(id);
    } else if (id.startsWith('snooze:')) {
      const taskId = taskIdOf(id);
      if (!taskId || !openTaskIds.has(taskId)) await Notifications.cancelScheduledNotificationAsync(id);
    }
  }

  for (const p of planned) {
    if (existing.has(p.id)) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: p.id,
      content: content(p.taskId, p.title, p.body),
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: p.fireAt,
        ...(Platform.OS === 'android' ? { channelId: CHANNEL } : null),
      },
    });
  }
}

export async function snooze(taskId: string, title: string, body: string, minutes: number): Promise<void> {
  const fireAt = Date.now() + minutes * 60_000;
  await Notifications.scheduleNotificationAsync({
    identifier: `snooze:${taskId}:${fireAt}`,
    content: content(taskId, title, body),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: fireAt,
      ...(Platform.OS === 'android' ? { channelId: CHANNEL } : null),
    },
  });
}

/** Removes a delivered notification from the notification centre. */
export async function dismiss(notificationId: string): Promise<void> {
  await Notifications.dismissNotificationAsync(notificationId).catch(() => {});
}
