import { supabase } from './supabase';

export type ShareRole = 'editor' | 'viewer';

export interface ListPerson {
  userId: string;
  email: string;
  role: 'owner' | ShareRole;
  isOwner: boolean;
}

function message(e: { message?: string } | null): string {
  const m = e?.message ?? '';
  if (/user_not_found/.test(m)) return 'Unter dieser E-Mail gibt es noch kein Konto. Die Person muss sich zuerst in der App registrieren.';
  if (/is_self/.test(m)) return 'Das bist du selbst.';
  if (/not_owner/.test(m)) return 'Nur wer die Liste angelegt hat, kann sie teilen.';
  if (/network|fetch/i.test(m)) return 'Keine Verbindung. Bitte später erneut versuchen.';
  if (/function .* does not exist|could not find the function/i.test(m))
    return 'Die Datenbank ist noch nicht auf dem neuesten Stand. Bitte die zweite SQL-Datei aus dem Ordner supabase/migrations ausführen.';
  return m || 'Unbekannter Fehler';
}

export async function shareList(listId: string, email: string, role: ShareRole): Promise<string | null> {
  if (!supabase) return 'Teilen geht erst, wenn die Synchronisierung eingerichtet ist.';
  const { error } = await supabase.rpc('share_list', { p_list: listId, p_email: email.trim(), p_role: role });
  return error ? message(error) : null;
}

export async function listPeople(listId: string): Promise<{ people: ListPerson[]; error: string | null }> {
  if (!supabase) return { people: [], error: null };
  const { data, error } = await supabase.rpc('list_people', { p_list: listId });
  if (error) return { people: [], error: message(error) };
  const people = ((data ?? []) as { user_id: string; email: string; role: ListPerson['role']; is_owner: boolean }[]).map((r) => ({
    userId: r.user_id,
    email: r.email,
    role: r.role,
    isOwner: r.is_owner,
  }));
  return { people, error: null };
}

/** The owner removes someone, or a member leaves (userId = own id). */
export async function removeMember(listId: string, userId: string): Promise<string | null> {
  if (!supabase) return null;
  const { error } = await supabase.from('list_members').delete().eq('list_id', listId).eq('user_id', userId);
  return error ? message(error) : null;
}
