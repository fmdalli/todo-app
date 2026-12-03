import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useStore } from '@/store/task-store';
import { MAX_CONTENT_WIDTH, space, type } from '@/theme/tokens';
import { useColors } from '@/theme/use-theme';

import { QuickAddBar, type QuickAddDefaults } from './quick-add-bar';
import { Icon, IconButton, styles as ui } from './ui';

/**
 * Page frame shared by all main screens: big title, scrolling content and either the
 * quick-add bar at the bottom (`quickAdd`) or a round add button (`onAdd`).
 */
export function Screen({
  title,
  subtitle,
  children,
  onBack,
  onAdd,
  quickAdd,
  headerExtra,
  right,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  onBack?: () => void;
  onAdd?: () => void;
  quickAdd?: QuickAddDefaults;
  headerExtra?: ReactNode;
  right?: ReactNode;
}) {
  const c = useColors();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.root, { backgroundColor: c.background }]}>
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[styles.scroll, quickAdd ? { paddingBottom: space.xxxl } : null]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.column}>
          <View style={styles.headerRow}>
            {onBack ? (
              <View style={{ marginLeft: -10 }}>
                <IconButton icon="chevron-back" label="Zurück" onPress={onBack} bordered={false} />
              </View>
            ) : null}
            <View style={{ flex: 1, minWidth: 0 }}>
              {subtitle ? <Text style={[type.label, { fontSize: 14, color: c.textMuted }]}>{subtitle}</Text> : null}
              <Text style={[type.largeTitle, { color: c.text }]} accessibilityRole="header" numberOfLines={2}>
                {title}
              </Text>
            </View>
            {right ?? <HeaderButtons />}
          </View>
          {headerExtra}
          <View style={{ gap: space.xxl }}>{children}</View>
        </View>
      </ScrollView>
      {quickAdd ? <QuickAddBar {...quickAdd} /> : onAdd ? <Fab onPress={onAdd} /> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Default header buttons: search and account. */
export function HeaderButtons({ children }: { children?: ReactNode }) {
  return (
    <View style={styles.headerButtons}>
      {children}
      <IconButton icon="search" label="Suchen" onPress={() => router.push('/search')} bordered={false} />
      <AccountButton />
    </View>
  );
}

/** Opens the account screen and shows whether the data is synced. */
export function AccountButton() {
  const c = useColors();
  const { sync, pendingChanges } = useStore();
  const icon =
    sync.state === 'local'
      ? 'person-circle-outline'
      : sync.state === 'error'
        ? 'cloud-offline-outline'
        : pendingChanges > 0 || sync.state === 'syncing'
          ? 'cloud-upload-outline'
          : 'cloud-done-outline';
  const label =
    sync.state === 'local'
      ? 'Konto und Einstellungen'
      : sync.state === 'error'
        ? 'Konto, Synchronisierung fehlgeschlagen'
        : 'Konto, synchronisiert';
  return (
    <Pressable
      onPress={() => router.push('/account')}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        ui.iconButton,
        pressed && ui.pressed,
      ]}>
      <Icon name={icon} size={22} color={sync.state === 'error' ? c.overdue : c.text} />
    </Pressable>
  );
}

export function Fab({ onPress }: { onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Neue Aufgabe anlegen"
      style={({ pressed }) => [styles.fab, { backgroundColor: c.accent }, pressed && ui.pressed]}>
      <Icon name="add" size={32} color={c.onAccent} />
    </Pressable>
  );
}

export function EmptyState({ title, text }: { title: string; text: string }) {
  const c = useColors();
  return (
    <View style={styles.empty}>
      <Icon name="checkmark-done-circle-outline" size={48} color={c.textMuted} />
      <Text style={[type.headline, { color: c.text, textAlign: 'center' }]}>{title}</Text>
      <Text style={[type.body, { color: c.textMuted, textAlign: 'center' }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: 140 },
  column: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', gap: space.md },
  headerRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, minHeight: 56 },
  headerButtons: { flexDirection: 'row', alignItems: 'center', gap: 2, marginRight: -8 },
  fab: {
    position: 'absolute',
    right: space.xl,
    bottom: space.xl,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 6px 18px rgba(15, 30, 90, 0.28)',
  },
  empty: { alignItems: 'center', gap: space.sm, paddingVertical: 48, paddingHorizontal: space.lg },
});
