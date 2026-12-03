import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { ListIcon, ListStylePicker } from '@/components/list-style';
import { EmptyState, Screen } from '@/components/screen';
import { ShareCard } from '@/components/share-card';
import { TaskSections } from '@/components/task-sections';
import { Button, IconButton } from '@/components/ui';
import { removeMember } from '@/sync/sharing';
import { listSections, openCount } from '@/lib/sections';
import { useStore } from '@/store/task-store';
import { radius, space, type } from '@/theme/tokens';
import { useColors } from '@/theme/use-theme';

export default function ListScreen() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { lists, tasks, today, userId, renameList, styleList, deleteList, forgetList } = useStore();
  const list = lists.find((l) => l.id === id);
  const [editing, setEditing] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [name, setName] = useState(list?.name ?? '');

  const back = () => (router.canGoBack() ? router.back() : router.replace('/lists'));

  if (!list) {
    return (
      <Screen title="Liste nicht gefunden" onBack={back}>
        <EmptyState title="Diese Liste gibt es nicht mehr" text="Vielleicht wurde sie gelöscht." />
      </Screen>
    );
  }

  const sections = listSections(tasks, list.id, today);
  const isOwner = !userId || !list.ownerId || list.ownerId === userId;

  const leave = async () => {
    if (userId) await removeMember(list.id, userId);
    forgetList(list.id);
    back();
  };

  return (
    <Screen
      title={list.name}
      subtitle={`Liste · ${openCount(tasks, list.id)} offen`}
      onBack={back}
      onAdd={() => router.push({ pathname: '/new', params: { list: list.id } })}
      right={
        <View style={styles.headerButtons}>
          <IconButton
            icon={sharing ? 'people' : 'people-outline'}
            label="Liste teilen"
            onPress={() => {
              setSharing((v) => !v);
              setEditing(false);
            }}
          />
          <IconButton
            icon="create-outline"
            label="Liste bearbeiten"
            onPress={() => {
              setEditing((e) => !e);
              setSharing(false);
            }}
          />
        </View>
      }
      headerExtra={
        sharing ? (
          <ShareCard listId={list.id} isOwner={isOwner} />
        ) : editing ? (
          <View style={[styles.edit, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={styles.preview}>
              <ListIcon color={list.color} icon={list.icon} size={44} />
              <Text style={[type.headline, { color: c.text, flex: 1 }]} numberOfLines={1}>
                {name || list.name}
              </Text>
            </View>
            <Text style={[type.label, { color: c.textMuted }]}>Name der Liste</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              accessibilityLabel="Name der Liste"
              style={[styles.input, { color: c.text, borderColor: c.borderStrong, backgroundColor: c.background }]}
            />
            <View style={styles.actions}>
              <Button
                label="Speichern"
                style={{ flex: 1 }}
                disabled={!name.trim()}
                onPress={() => {
                  renameList(list.id, name);
                  setEditing(false);
                }}
              />
              {isOwner ? (
                <Button
                  label="Liste löschen"
                  variant="danger"
                  icon="trash-outline"
                  style={{ flex: 1 }}
                  onPress={() => {
                    deleteList(list.id);
                    back();
                  }}
                />
              ) : (
                <Button label="Liste verlassen" variant="danger" icon="exit-outline" style={{ flex: 1 }} onPress={leave} />
              )}
            </View>
            <ListStylePicker color={list.color} icon={list.icon} onChange={(st) => styleList(list.id, st)} />
          </View>
        ) : null
      }>
      {sections.length > 0 ? (
        <TaskSections sections={sections} showList={false} />
      ) : (
        <EmptyState title="Noch leer" text="Tippe auf Plus, um eine Aufgabe in dieser Liste anzulegen." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerButtons: { flexDirection: 'row', gap: 8 },
  preview: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  edit: { borderRadius: radius.xl, borderWidth: 1, padding: space.lg, gap: space.md },
  input: { height: 50, borderRadius: radius.md, borderWidth: 1.5, paddingHorizontal: 14, fontSize: 17 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
