import { router } from 'expo-router';

import { EmptyState, Screen } from '@/components/screen';
import { TaskSections } from '@/components/task-sections';
import { allSections } from '@/lib/sections';
import { useStore } from '@/store/task-store';

export default function AllScreen() {
  const { tasks, today } = useStore();
  const sections = allSections(tasks, today);
  const open = sections.reduce((n, s) => n + s.tasks.length, 0);

  return (
    <Screen title="Alle Aufgaben" subtitle={`${open} offen`} onAdd={() => router.push('/new')}>
      {sections.length > 0 ? (
        <TaskSections sections={sections} />
      ) : (
        <EmptyState title="Alles erledigt" text="Es gibt keine offenen Aufgaben." />
      )}
    </Screen>
  );
}
