import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { EmptyState, Screen } from '@/components/screen';
import { TaskSections } from '@/components/task-sections';
import { Button } from '@/components/ui';
import { archiveSections } from '@/lib/sections';
import { useStore } from '@/store/task-store';
import { space } from '@/theme/tokens';

/** Everything that has been finished, newest first. */
export default function ArchiveScreen() {
  const { tasks, today, deleteCompleted } = useStore();
  const [confirm, setConfirm] = useState(false);
  const sections = archiveSections(tasks, today);
  const count = sections.reduce((n, s) => n + s.tasks.length, 0);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/lists'));

  return (
    <Screen title="Erledigt" subtitle={count === 1 ? '1 Aufgabe' : `${count} Aufgaben`} onBack={back}>
      {count > 0 ? (
        <>
          <TaskSections sections={sections} />
          <View style={{ gap: space.sm }}>
            {confirm ? (
              <>
                <Button
                  label={`Ja, alle ${count} löschen`}
                  variant="danger"
                  icon="trash-outline"
                  onPress={() => {
                    deleteCompleted();
                    setConfirm(false);
                  }}
                />
                <Button label="Abbrechen" variant="secondary" onPress={() => setConfirm(false)} />
              </>
            ) : (
              <Button label="Erledigte Aufgaben löschen" variant="secondary" icon="trash-outline" onPress={() => setConfirm(true)} />
            )}
          </View>
        </>
      ) : (
        <EmptyState title="Noch nichts erledigt" text="Abgehakte Aufgaben findest du hier wieder." />
      )}
    </Screen>
  );
}
