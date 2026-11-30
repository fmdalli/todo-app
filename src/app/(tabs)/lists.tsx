import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, Icon, styles as ui } from '@/components/ui';
import { openCount } from '@/lib/sections';
import { useStore } from '@/store/task-store';
import { radius, space, type } from '@/theme/tokens';
import { useColors } from '@/theme/use-theme';

export default function ListsScreen() {
  const c = useColors();
  const { lists, tasks, addList } = useStore();
  const [name, setName] = useState('');

  const create = () => {
    if (!name.trim()) return;
    addList(name);
    setName('');
  };

  return (
    <Screen title="Listen" subtitle={`${lists.length} Listen`} onAdd={() => router.push('/new')}>
      <View style={styles.grid}>
        {lists.map((l) => {
          const n = openCount(tasks, l.id);
          return (
            <Pressable
              key={l.id}
              onPress={() => router.push(`/list/${l.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`${l.name}, ${n} offen`}
              style={({ pressed }) => [styles.card, { backgroundColor: c.surface, borderColor: c.border }, pressed && ui.pressed]}>
              <View style={[styles.cardIcon, { backgroundColor: c.accentSoft }]}>
                <Icon name="folder-outline" size={20} color={c.accent} />
              </View>
              <View style={{ gap: 2 }}>
                <Text style={[type.headline, { color: c.text }]} numberOfLines={1}>
                  {l.name}
                </Text>
                <Text style={[type.meta, { color: c.textMuted }]}>
                  {n === 1 ? '1 offene Aufgabe' : `${n} offene Aufgaben`}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.newList, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Text nativeID="new-list-label" style={[type.label, { color: c.textMuted }]}>
          Neue Liste
        </Text>
        <TextInput
          value={name}
          onChangeText={setName}
          onSubmitEditing={create}
          placeholder="z. B. Urlaub"
          placeholderTextColor={c.textMuted}
          accessibilityLabelledBy="new-list-label"
          accessibilityLabel="Name der neuen Liste"
          returnKeyType="done"
          style={[styles.input, { color: c.text, borderColor: c.borderStrong, backgroundColor: c.background }]}
        />
        <Button label="Liste anlegen" icon="add" onPress={create} disabled={!name.trim()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  card: {
    flexGrow: 1,
    flexBasis: '40%',
    maxWidth: '50%',
    minHeight: 112,
    padding: space.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
    justifyContent: 'space-between',
    gap: space.md,
  },
  cardIcon: { width: 36, height: 36, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  newList: { borderRadius: radius.xl, borderWidth: 1, padding: space.lg, gap: space.md },
  input: { height: 50, borderRadius: radius.md, borderWidth: 1.5, paddingHorizontal: 14, fontSize: 17 },
});
