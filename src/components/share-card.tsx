import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';

import { useStore } from '@/store/task-store';
import { useAuth } from '@/sync/auth-provider';
import { listPeople, removeMember, shareList, type ListPerson, type ShareRole } from '@/sync/sharing';
import { isCloudConfigured } from '@/sync/supabase';
import { radius, space, type } from '@/theme/tokens';
import { useColors } from '@/theme/use-theme';

import { Button, Icon, IconButton, PillGroup } from './ui';

const ROLE_LABEL: Record<ListPerson['role'], string> = { owner: 'Besitzer', editor: 'Darf bearbeiten', viewer: 'Darf nur ansehen' };

/** Who has access to a list, and inviting more people by e-mail. */
export function ShareCard({ listId, isOwner }: { listId: string; isOwner: boolean }) {
  const c = useColors();
  const { session } = useAuth();
  const { syncNow } = useStore();
  const [people, setPeople] = useState<ListPerson[] | null>(null);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<ShareRole>('editor');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);

  const load = useCallback(async () => {
    const r = await listPeople(listId);
    setPeople(r.people);
    if (r.error) setMsg({ text: r.error, error: true });
  }, [listId]);

  useEffect(() => {
    if (!session) return;
    // The list must exist on the server before it can be shared.
    syncNow().then(load);
  }, [session, load, syncNow]);

  const card = [styles.card, { backgroundColor: c.surface, borderColor: c.border }];

  if (!isCloudConfigured || !session) {
    return (
      <View style={card}>
        <Text style={[type.headline, { color: c.text }]}>Liste teilen</Text>
        <Text style={[type.body, { color: c.textMuted }]}>
          Zum Teilen brauchst du ein Konto mit Synchronisierung. Danach kannst du andere Personen per E-Mail einladen.
        </Text>
        <Button label="Zum Konto" variant="secondary" icon="person-circle-outline" onPress={() => router.push('/account')} />
      </View>
    );
  }

  const invite = async () => {
    if (!email.includes('@')) {
      setMsg({ text: 'Bitte eine E-Mail-Adresse eingeben.', error: true });
      return;
    }
    setBusy(true);
    setMsg(null);
    const error = await shareList(listId, email, role);
    setBusy(false);
    if (error) setMsg({ text: error, error: true });
    else {
      setMsg({ text: `${email.trim()} hat jetzt Zugriff auf diese Liste.`, error: false });
      setEmail('');
      load();
    }
  };

  const remove = async (p: ListPerson) => {
    const error = await removeMember(listId, p.userId);
    if (error) setMsg({ text: error, error: true });
    else load();
  };

  const others = (people ?? []).filter((p) => p.userId !== session.user.id);

  return (
    <View style={card}>
      <Text style={[type.headline, { color: c.text }]}>Geteilt mit</Text>
      {people === null ? (
        <ActivityIndicator color={c.accent} />
      ) : others.length === 0 ? (
        <Text style={[type.body, { color: c.textMuted }]}>Nur du.</Text>
      ) : (
        others.map((p) => (
          <View key={p.userId} style={styles.person}>
            <Icon name={p.isOwner ? 'person-circle' : 'person-circle-outline'} size={28} color={c.textMuted} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[type.bodyStrong, { color: c.text }]} numberOfLines={1}>
                {p.email}
              </Text>
              <Text style={[type.meta, { color: c.textMuted }]}>{ROLE_LABEL[p.role]}</Text>
            </View>
            {isOwner && !p.isOwner ? (
              <IconButton icon="close" label={`${p.email} entfernen`} onPress={() => remove(p)} bordered={false} />
            ) : null}
          </View>
        ))
      )}

      {isOwner ? (
        <>
          <Text nativeID="share-email" style={[type.label, { color: c.textMuted, marginTop: space.sm }]}>
            Person einladen
          </Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            onSubmitEditing={invite}
            placeholder="E-Mail-Adresse"
            placeholderTextColor={c.textMuted}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            accessibilityLabel="E-Mail-Adresse der Person"
            accessibilityLabelledBy="share-email"
            style={[styles.input, { color: c.text, borderColor: c.borderStrong, backgroundColor: c.background }]}
          />
          <PillGroup
            label="Rechte"
            value={role}
            onChange={setRole}
            options={[
              { value: 'editor', label: 'Darf bearbeiten' },
              { value: 'viewer', label: 'Darf nur ansehen' },
            ]}
          />
          <Button label={busy ? 'Wird geteilt …' : 'Einladen'} icon="person-add-outline" onPress={invite} disabled={busy || !email.trim()} />
          <Text style={[type.meta, { color: c.textMuted }]}>
            Die Person braucht ein eigenes Konto in der App. Danach sieht sie die Liste bei sich unter „Listen“.
          </Text>
        </>
      ) : null}
      {msg ? <Text style={[type.meta, { color: msg.error ? c.danger : c.text }]}>{msg.text}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, borderWidth: 1, padding: space.lg, gap: space.md },
  person: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  input: { height: 50, borderRadius: radius.md, borderWidth: 1.5, paddingHorizontal: 14, fontSize: 17 },
});
