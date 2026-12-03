import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { EmptyState, Screen } from '@/components/screen';
import { TaskSections } from '@/components/task-sections';
import { Icon, IconButton } from '@/components/ui';
import { searchSections } from '@/lib/sections';
import { useStore } from '@/store/task-store';
import { radius, space } from '@/theme/tokens';
import { useColors } from '@/theme/use-theme';

export default function SearchScreen() {
  const c = useColors();
  const { tasks, lists } = useStore();
  const [query, setQuery] = useState('');
  const sections = searchSections(tasks, lists, query);
  const hits = sections.reduce((n, s) => n + s.tasks.length, 0);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/all'));

  return (
    <Screen
      title="Suche"
      subtitle={query.trim() ? (hits === 1 ? '1 Treffer' : `${hits} Treffer`) : 'Titel, Notizen, Unteraufgaben, Listen'}
      onBack={back}
      headerExtra={
        <View style={[styles.field, { backgroundColor: c.surface, borderColor: c.borderStrong }]}>
          <Icon name="search" size={20} color={c.textMuted} />
          <TextInput
            autoFocus
            value={query}
            onChangeText={setQuery}
            placeholder="Wonach suchst du?"
            placeholderTextColor={c.textMuted}
            accessibilityLabel="Suchbegriff"
            returnKeyType="search"
            autoCorrect={false}
            style={[styles.input, { color: c.text }]}
          />
          {query ? <IconButton icon="close-circle" label="Suche leeren" onPress={() => setQuery('')} bordered={false} /> : null}
        </View>
      }>
      {!query.trim() ? null : hits > 0 ? (
        <TaskSections sections={sections} />
      ) : (
        <EmptyState title="Nichts gefunden" text="Versuche ein anderes Wort." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 52,
    paddingLeft: 14,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  input: { flex: 1, fontSize: 17, minHeight: 48, outlineStyle: 'none' } as never,
});
