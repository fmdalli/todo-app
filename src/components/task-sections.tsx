import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { TaskSection } from '@/lib/sections';
import { space, type } from '@/theme/tokens';
import { useColors } from '@/theme/use-theme';

import { TaskRow } from './task-row';
import { Icon, styles as ui } from './ui';

export function TaskSections({ sections, showList = true }: { sections: TaskSection[]; showList?: boolean }) {
  return (
    <>
      {sections.map((section) => (
        <Section key={section.key} section={section} showList={showList} />
      ))}
    </>
  );
}

/** One group of tasks. Finished tasks are folded away until tapped, so open tasks stay in focus. */
function Section({ section, showList }: { section: TaskSection; showList: boolean }) {
  const c = useColors();
  const foldable = section.tone === 'done';
  const [open, setOpen] = useState(!foldable);
  const color = section.tone === 'overdue' ? c.overdue : c.textMuted;

  return (
    <View>
      {foldable ? (
        <Pressable
          onPress={() => setOpen((o) => !o)}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={`${section.title}, ${section.tasks.length}`}
          style={({ pressed }) => [styles.toggle, pressed && ui.pressed]}>
          <Text style={[type.sectionTitle, { color }]}>
            {section.title} · {section.tasks.length}
          </Text>
          <Icon name={open ? 'chevron-up' : 'chevron-down'} size={16} color={color} />
        </Pressable>
      ) : (
        <Text accessibilityRole="header" style={[type.sectionTitle, styles.title, { color }]}>
          {section.title}
          <Text style={{ fontWeight: '600' }}> · {section.tasks.length}</Text>
        </Text>
      )}
      {open ? section.tasks.map((task) => <TaskRow key={task.id} task={task} showList={showList} />) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: space.sm },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start' },
});
