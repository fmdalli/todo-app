import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, Icon, PillGroup } from '@/components/ui';
import { useStore, type ThemePref } from '@/store/task-store';
import { useReminderPermission } from '@/notifications/reminder-manager';
import { supportsActions } from '@/notifications/reminder-service';
import { useAuth } from '@/sync/auth-provider';
import { isCloudConfigured } from '@/sync/supabase';
import { MAX_CONTENT_WIDTH, radius, space, type } from '@/theme/tokens';
import { useColors } from '@/theme/use-theme';

function timeLabel(iso: string | null): string {
  if (!iso) return 'noch nie';
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} Uhr`;
}

export default function AccountScreen() {
  const c = useColors();
  const { session, signIn, signUp, signOut } = useAuth();
  const { themePref, setThemePref, morningTime, setMorningTime, sync, pendingChanges, syncNow, resetLocalData } = useStore();
  const { permission, ask } = useReminderPermission();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const submit = async () => {
    setBusy(true);
    setMessage(null);
    const error = mode === 'signin' ? await signIn(email, password) : await signUp(email, password);
    setBusy(false);
    if (error) setMessage({ text: error, error: true });
    else if (mode === 'signup')
      setMessage({ text: 'Konto angelegt. Falls nötig, bestätige die E-Mail und melde dich dann an.', error: false });
  };

  const logout = async () => {
    await syncNow();
    await signOut();
    await resetLocalData();
  };

  const inputStyle = [styles.input, { color: c.text, borderColor: c.borderStrong, backgroundColor: c.background }];

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: c.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.column}>
            <View style={styles.header}>
              <Text style={[type.title, { color: c.text }]} accessibilityRole="header">
                Konto & Einstellungen
              </Text>
              <Button label="Fertig" variant="secondary" onPress={() => router.back()} style={styles.small} />
            </View>

            <Card>
              <Text style={[type.headline, { color: c.text }]}>Synchronisierung</Text>
              {!isCloudConfigured ? (
                <Text style={[type.body, { color: c.textMuted }]}>
                  Deine Aufgaben werden sicher auf diesem Gerät gespeichert und funktionieren auch offline. Der Abgleich
                  zwischen Handy und Web startet, sobald die Supabase-Zugangsdaten eingetragen sind (siehe README).
                </Text>
              ) : session ? (
                <>
                  <View style={styles.statusRow}>
                    <Icon
                      name={sync.state === 'error' ? 'cloud-offline-outline' : 'cloud-done-outline'}
                      size={22}
                      color={sync.state === 'error' ? c.overdue : c.accent}
                    />
                    <Text style={[type.body, { color: c.text, flex: 1 }]}>
                      Angemeldet als <Text style={{ fontWeight: '700' }}>{session.user.email}</Text>
                    </Text>
                  </View>
                  <Text style={[type.meta, { color: c.textMuted }]}>
                    {sync.state === 'syncing'
                      ? 'Wird synchronisiert …'
                      : sync.state === 'error'
                        ? `Offline oder Fehler: ${sync.error}. Deine Änderungen bleiben gespeichert und werden später übertragen.`
                        : `Zuletzt synchronisiert: ${timeLabel(sync.lastSyncedAt)}`}
                    {pendingChanges > 0 ? ` · ${pendingChanges} Änderung(en) warten` : ''}
                  </Text>
                  <View style={styles.row}>
                    <Button label="Jetzt synchronisieren" icon="sync" onPress={syncNow} style={{ flex: 1 }} />
                    <Button label="Abmelden" variant="secondary" onPress={logout} style={{ flex: 1 }} />
                  </View>
                  <Text style={[type.meta, { color: c.textMuted }]}>
                    Beim Abmelden werden die Daten von diesem Gerät entfernt. In der Cloud bleiben sie erhalten.
                  </Text>
                </>
              ) : (
                <>
                  <Text style={[type.body, { color: c.textMuted }]}>
                    Melde dich an, um deine Aufgaben zwischen Handy und Web abzugleichen. Bisher angelegte Aufgaben werden
                    dabei in dein Konto übernommen.
                  </Text>
                  <PillGroup
                    label="Ich möchte mich"
                    value={mode}
                    onChange={setMode}
                    options={[
                      { value: 'signin', label: 'anmelden' },
                      { value: 'signup', label: 'registrieren' },
                    ]}
                  />
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="E-Mail"
                    placeholderTextColor={c.textMuted}
                    accessibilityLabel="E-Mail"
                    autoCapitalize="none"
                    autoComplete="email"
                    keyboardType="email-address"
                    style={inputStyle}
                  />
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Passwort (mind. 6 Zeichen)"
                    placeholderTextColor={c.textMuted}
                    accessibilityLabel="Passwort"
                    secureTextEntry
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    onSubmitEditing={submit}
                    style={inputStyle}
                  />
                  {message ? (
                    <Text style={[type.meta, { color: message.error ? c.danger : c.text }]} accessibilityLiveRegion="polite">
                      {message.text}
                    </Text>
                  ) : null}
                  <Button
                    label={busy ? 'Bitte warten …' : mode === 'signin' ? 'Anmelden' : 'Konto erstellen'}
                    onPress={submit}
                    disabled={busy || !email.includes('@') || password.length < 6}
                  />
                </>
              )}
            </Card>

            <Card>
              <Text style={[type.headline, { color: c.text }]}>Erinnerungen</Text>
              <View style={styles.statusRow}>
                <Icon
                  name={permission === 'granted' ? 'notifications' : 'notifications-off-outline'}
                  size={22}
                  color={permission === 'granted' ? c.accent : c.textMuted}
                />
                <Text style={[type.body, { color: c.text, flex: 1 }]}>
                  {permission === 'granted'
                    ? 'Mitteilungen sind erlaubt.'
                    : permission === 'denied'
                      ? `Mitteilungen sind ausgeschaltet. Erlaube sie in den Einstellungen ${supportsActions ? 'deines Geräts' : 'deines Browsers'}.`
                      : permission === 'unsupported'
                        ? 'Dieses Gerät oder dieser Browser kann keine Erinnerungen anzeigen.'
                        : 'Mitteilungen sind noch nicht erlaubt.'}
                </Text>
              </View>
              {permission === 'undetermined' ? (
                <Button label="Mitteilungen erlauben" icon="notifications-outline" onPress={ask} />
              ) : null}
              <PillGroup
                label="Uhrzeit für Aufgaben ohne Uhrzeit"
                value={morningTime}
                onChange={setMorningTime}
                options={['07:00', '08:00', '09:00', '10:00', '12:00'].map((t) => ({ value: t, label: `${t} Uhr` }))}
              />
              {!supportsActions ? (
                <Text style={[type.meta, { color: c.textMuted }]}>
                  Im Browser erscheinen Erinnerungen, solange die App in einem Tab offen ist. Zuverlässig auch bei
                  geschlossener App klappt es mit der installierten Handy-App.
                </Text>
              ) : null}
            </Card>

            <Card>
              <PillGroup<ThemePref>
                label="Darstellung"
                value={themePref}
                onChange={setThemePref}
                options={[
                  { value: 'system', label: 'Wie System' },
                  { value: 'light', label: 'Hell' },
                  { value: 'dark', label: 'Dunkel' },
                ]}
              />
            </Card>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: space.xl, paddingBottom: 48 },
  column: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', gap: space.xl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  small: { minHeight: 44, paddingHorizontal: space.lg },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  input: { minHeight: 50, borderRadius: radius.md, borderWidth: 1.5, paddingHorizontal: 14, fontSize: 16 },
});
