import { useEffect } from 'react';
import { Platform } from 'react-native';

import { formatLongDate } from '@/lib/dates';
import { isOverdue, todaySections } from '@/lib/sections';
import { useStore } from '@/store/task-store';

import type { TodayWidgetProps } from './types';

type WidgetHandle = { updateSnapshot: (props: TodayWidgetProps) => void } | null;

/**
 * The widget only exists in installed builds (not in Expo Go or the browser).
 * Loading it lazily keeps the app working everywhere else.
 */
function loadWidget(): WidgetHandle {
  if (Platform.OS === 'web') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require('./today-widget') as { default: WidgetHandle }).default;
  } catch {
    return null;
  }
}

/** Keeps the "Heute" widget on the home screen up to date. Renders nothing. */
export function WidgetSync() {
  const { tasks, today, ready } = useStore();

  useEffect(() => {
    if (!ready) return;
    const handle = setTimeout(() => {
      const widget = loadWidget();
      if (!widget) return;
      const open = todaySections(tasks, today)
        .filter((s) => s.key !== 'done')
        .flatMap((s) => s.tasks);
      const props: TodayWidgetProps = {
        date: formatLongDate(today),
        open: open.length,
        overdue: open.filter((t) => isOverdue(t, today)).length,
        items: open.slice(0, 10).map((t) => (t.dueTime && t.dueDate === today ? `${t.dueTime} · ${t.title}` : t.title)),
      };
      try {
        widget.updateSnapshot(props);
      } catch {
        // Widget extension not installed in this build.
      }
    }, 1000);
    return () => clearTimeout(handle);
  }, [ready, tasks, today]);

  return null;
}
