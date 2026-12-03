import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ListIcon } from '@/components/list-style';
import { ReorderList } from '@/components/reorder-list';
import { HeaderButtons, Screen } from '@/components/screen';
import { Button, Icon, IconButton, styles as ui } from '@/components/ui';
import { openCount } from '@/lib/sections';
import { useStore } from '@/store/task-store';
import { radius, space, type } from '@/theme/tokens';
import { useColors } from '@/theme/use-theme';

export default function ListsScreen() {
  const c = useColors();
  const { lists, tasks, userId, addList, moveList } = useStore();
  const [name, setName] = useState('');
  const [ordering, setOrdering] = useState(false);
  const doneCount = tasks.filter((t) => t.completedAt).length;
  const openTotal = tasks.filter((t) => !t.completedAt && !t.deletedAt).length;

  const create = () => {
    if (!name.trim()) return;
    addList(name);
    setName('');
  };

  return (
    <Screen
      title="Listen"
      subtitle={`${lists.length} Listen`}
      quickAdd={ordering ? undefined : { due: null }}
      right={
        <HeaderButtons>
          <IconButton
            icon={ordering ? 'checkmark' : 'swap-vertical'}
            label={ordering ? 'Reihenfolge fertig' : 'Reihenfolge ändern'}
            onPress={() => setOrdering((o) => !o)}
            bordered={false}
          />
        </HeaderButtons>
      }>
      {ordering ? (
        <View style={{ gap: space.md }}>
          <Text style={[type.body, { color: c.textMuted }]}>
            Ziehe eine Liste am Griff rechts an ihren neuen Platz, oder nutze die Pfeile.
          </Text>
          <ReorderList
            items={lists.map((l) => ({ id: l.id, label: l.name, color: l.color, icon: l.icon }))}
            onMove={moveList}
          />
        </View>
      ) : (
        <>
          <View style={styles.grid}>
            {lists.map((l) => {
              const n = openCount(tasks, l.id);
              const shared = !!userId && !!l.ownerId && l.ownerId !== userId;
              return (
                <Pressable
                  key={l.id}
                  onPress={() => router.push(`/list/${l.id}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`${l.name}, ${n} offen${shared ? ', geteilt' : ''}`}
                  style={({ pressed }) => [styles.card, { backgroundColor: c.field, borderColor: c.field }, pressed && ui.pressed]}>
                  <View style={styles.cardTop}>
                    <ListIcon color={l.color} icon={l.icon} />
                    {shared ? <Icon name="people-outline" size={18} color={c.textMuted} /> : null}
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

          <Pressable
            onPress={() => router.push('/all')}
            accessibilityRole="button"
            accessibilityLabel={`Alle Aufgaben, ${openTotal} offen`}
            style={({ pressed }) => [styles.row, { backgroundColor: c.field, borderColor: c.field }, pressed && ui.pressed]}>
            <Icon name="checkbox-outline" size={22} color={c.accent} />
            <Text style={[type.headline, { color: c.text, flex: 1 }]}>Alle Aufgaben</Text>
            <Text style={[type.meta, { color: c.textMuted }]}>{openTotal}</Text>
            <Icon name="chevron-forward" size={18} color={c.textMuted} />
          </Pressable>

          <Pressable
            onPress={() => router.push('/archive')}
            accessibilityRole="button"
            accessibilityLabel={`Erledigt-Archiv, ${doneCount} Aufgaben`}
            style={({ pressed }) => [styles.row, { backgroundColor: c.field, borderColor: c.field }, pressed && ui.pressed]}>
            <Icon name="archive-outline" size={22} color={c.accent} />
            <Text style={[type.headline, { color: c.text, flex: 1 }]}>Erledigt</Text>
            <Text style={[type.meta, { color: c.textMuted }]}>{doneCount}</Text>
            <Icon name="chevron-forward" size={18} color={c.textMuted} />
          </Pressable>

          <View style={[styles.newList, { backgroundColor: c.field, borderColor: c.field }]}>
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
            <Text style={[type.meta, { color: c.textMuted }]}>Farbe und Symbol kannst du danach in der Liste ändern.</Text>
          </View>
        </>
      )}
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
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 56,
    paddingHorizontal: space.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
  },
  newList: { borderRadius: radius.xl, borderWidth: 1, padding: space.lg, gap: space.md },
  input: { height: 50, borderRadius: radius.md, borderWidth: 1.5, paddingHorizontal: 14, fontSize: 17 },
});
