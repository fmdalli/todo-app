import { StyleSheet, Text, View } from 'react-native';

import type { TaskSection } from '@/lib/sections';
import { space, type } from '@/theme/tokens';
import { useColors } from '@/theme/use-theme';

import { TaskRow } from './task-row';

export function TaskSections({ sections, showList = true }: { sections: TaskSection[]; showList?: boolean }) {
  const c = useColors();
  return (
    <>
      {sections.map((section) => (
        <View key={section.key} style={styles.section}>
          <Text
            accessibilityRole="header"
            style={[type.sectionTitle, { color: section.tone === 'overdue' ? c.overdue : c.textMuted }]}>
            {section.title} · {section.tasks.length}
          </Text>
          {section.tasks.map((task) => (
            <TaskRow key={task.id} task={task} showList={showList} />
          ))}
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.sm },
});
