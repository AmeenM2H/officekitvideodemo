import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, Profile, UserRole } from '../lib/supabase';

const SESSION_KEY = 'officekit_admin_session';

export interface AdminSession {
  token: string;
  profile: Profile;
}

interface AuthContextType {
  session: AdminSession | null;
  profile: Profile | null;
  role: UserRole | null;
  isAdmin: boolean;
  loading: boolean;
  sessionToken: string | null;
  signIn: (email: string, password: string) => Promise<{ error: string | null; isAdmin: boolean }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function loadStoredSession(): AdminSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdminSession;
    if (!parsed?.token || !parsed?.profile?.id) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveSession(session: AdminSession | null) {
  if (session) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSession(loadStoredSession());
    setLoading(false);
  }, []);

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.rpc('admin_login', {
      p_email: email.trim(),
      p_password: password,
    });

    if (error) {
      return { error: error.message, isAdmin: false };
    }

    const result = data as {
      ok: boolean;
      error?: string;
      token?: string;
      profile?: Profile;
    };

    if (!result?.ok || !result.token || !result.profile) {
      return { error: result?.error || 'Invalid email or password', isAdmin: false };
    }

    if (result.profile.role !== 'admin') {
      return { error: 'This account does not have admin access.', isAdmin: false };
    }

    const newSession: AdminSession = {
      token: result.token,
      profile: result.profile,
    };

    setSession(newSession);
    saveSession(newSession);
    return { error: null, isAdmin: true };
  };

  const signOut = async () => {
    if (session?.token) {
      await supabase.rpc('admin_logout', { p_token: session.token });
    }
    setSession(null);
    saveSession(null);
  };

  const profile = session?.profile ?? null;

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        role: profile?.role ?? null,
        isAdmin: profile?.role === 'admin',
        loading,
        sessionToken: session?.token ?? null,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
