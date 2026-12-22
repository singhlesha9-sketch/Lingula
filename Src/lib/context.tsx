import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { supabase } from './supabase';
import { FREE_TIER_LIMIT, type Profile } from './types';

interface AppContextValue {
  session: boolean | null;
  profile: Profile | null;
  loading: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<Profile>) => Promise<void>;
  canTranslate: () => boolean;
  recordUsage: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<boolean | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    const { data, error: err } = await supabase
      .from('profiles')
      .select('*')
      .maybeSingle();
    if (err) {
      setError('Could not load your profile.');
    } else {
      setProfile((data as Profile) ?? null);
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(!!data.session);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(!!s);
      if (!s) setProfile(null);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session === null) return;
    if (session) {
      loadProfile().finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [session, loadProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    if (err) throw new Error(err.message);
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, displayName: string) => {
      const { error: err } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: displayName } },
      });
      if (err) throw new Error(err.message);
    },
    []
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setProfile(null);
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<Profile>) => {
      if (!profile) return;
      const { data, error: err } = await supabase
        .from('profiles')
        .update(patch)
        .eq('user_id', profile.user_id)
        .select()
        .maybeSingle();
      if (err) throw new Error(err.message);
      if (data) setProfile(data as Profile);
    },
    [profile]
  );

  const canTranslate = useCallback(() => {
    if (!profile) return false;
    return profile.premium || profile.free_translations_used < FREE_TIER_LIMIT;
  }, [profile]);

  const recordUsage = useCallback(async () => {
    if (!profile || profile.premium) return;
    const next = profile.free_translations_used + 1;
    setProfile({ ...profile, free_translations_used: next });
    await supabase
      .from('profiles')
      .update({ free_translations_used: next })
      .eq('user_id', profile.user_id);
  }, [profile]);

  const refreshProfile = useCallback(async () => {
    await loadProfile();
  }, [loadProfile]);

  const value = useMemo(
    () => ({
      session,
      profile,
      loading,
      error,
      signIn,
      signUp,
      signOut,
      updateProfile,
      canTranslate,
      recordUsage,
      refreshProfile,
    }),
    [session, profile, loading, error, signIn, signUp, signOut, updateProfile, canTranslate, recordUsage, refreshProfile]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

export function useSaveTranslation() {
  return useCallback(
    async (entry: {
      source_text: string;
      translated_text: string;
      source_language: string;
      target_language: string;
      detected_language?: string;
      feature: string;
    }) => {
      const { error } = await supabase.from('translation_history').insert({
        source_text: entry.source_text,
        translated_text: entry.translated_text,
        source_language: entry.source_language,
        target_language: entry.target_language,
        detected_language: entry.detected_language ?? '',
        feature: entry.feature,
      });
      if (error) throw new Error(error.message);
    },
    []
  );
}

export function useToggleFavorite() {
  return useCallback(
    async (entry: {
      source_text: string;
      translated_text: string;
      source_language: string;
      target_language: string;
      history_id?: string;
    }) => {
      const { error } = await supabase.from('favorites').upsert(
        {
          source_text: entry.source_text,
          translated_text: entry.translated_text,
          source_language: entry.source_language,
          target_language: entry.target_language,
          history_id: entry.history_id ?? null,
        },
        { onConflict: 'user_id,source_text,target_language' }
      );
      if (error) throw new Error(error.message);
    },
    []
  );
}
