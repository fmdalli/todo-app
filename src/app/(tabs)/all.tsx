import { router } from 'expo-router';

import { EmptyState, HeaderButtons, Screen } from '@/components/screen';
import { TaskSections } from '@/components/task-sections';
import { IconButton } from '@/components/ui';
import { allSections } from '@/lib/sections';
import { useStore } from '@/store/task-store';

export default function AllScreen() {
  const { tasks, today } = useStore();
  const sections = allSections(tasks, today);
  const open = sections.reduce((n, s) => n + s.tasks.length, 0);

  return (
    <Screen
      title="Alle Aufgaben"
      subtitle={`${open} offen`}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/lists'))}
      quickAdd={{ due: null }}
      right={
        <HeaderButtons>
          <IconButton icon="archive-outline" label="Erledigte Aufgaben" onPress={() => router.push('/archive')} bordered={false} />
        </HeaderButtons>
      }>
      {sections.length > 0 ? (
        <TaskSections sections={sections} />
      ) : (
        <EmptyState title="Alles erledigt" text="Es gibt keine offenen Aufgaben." />
      )}
    </Screen>
  );
}
