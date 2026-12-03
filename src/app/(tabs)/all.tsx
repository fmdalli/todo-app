import { router } from 'expo-router';

import { View } from 'react-native';

import { AccountButton, EmptyState, Screen } from '@/components/screen';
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
      onAdd={() => router.push('/new')}
      right={
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <IconButton icon="search" label="Suchen" onPress={() => router.push('/search')} />
          <IconButton icon="archive-outline" label="Erledigte Aufgaben" onPress={() => router.push('/archive')} />
          <AccountButton />
        </View>
      }>
      {sections.length > 0 ? (
        <TaskSections sections={sections} />
      ) : (
        <EmptyState title="Alles erledigt" text="Es gibt keine offenen Aufgaben." />
      )}
    </Screen>
  );
}
