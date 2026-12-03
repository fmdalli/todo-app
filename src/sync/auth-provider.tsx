import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { supabase } from './supabase';

interface AuthContextValue {
  session: Session | null;
  /** True until the stored session has been read. */
  loading: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Supabase error messages are English; show the common ones in German. */
function translate(message: string): string {
  if (/invalid login credentials/i.test(message)) return 'E-Mail oder Passwort ist falsch.';
  if (/already registered/i.test(message)) return 'Für diese E-Mail gibt es schon ein Konto. Bitte anmelden.';
  if (/email not confirmed/i.test(message)) return 'Bitte bestätige zuerst deine E-Mail-Adresse.';
  if (/password should be at least/i.test(message)) return 'Das Passwort muss mindestens 6 Zeichen lang sein.';
  if (/network|fetch/i.test(message)) return 'Keine Verbindung. Bitte später erneut versuchen.';
  return message;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(supabase !== null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const value: AuthContextValue = {
    session,
    loading,
    async signIn(email, password) {
      if (!supabase) return 'Cloud-Sync ist noch nicht eingerichtet.';
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      return error ? translate(error.message) : null;
    },
    async signUp(email, password) {
      if (!supabase) return 'Cloud-Sync ist noch nicht eingerichtet.';
      const { error } = await supabase.auth.signUp({ email: email.trim(), password });
      return error ? translate(error.message) : null;
    },
    async signOut() {
      await supabase?.auth.signOut();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
