import { useEffect, useState } from 'react';
import { AppProvider, useApp } from '@/lib/context';
import { supabase } from '@/lib/supabase';
import type { Tab } from '@/lib/types';
import AuthScreen from '@/screens/AuthScreen';
import HomeScreen from '@/screens/HomeScreen';
import VoiceTranslatorScreen from '@/screens/VoiceTranslatorScreen';
import TextTranslatorScreen from '@/screens/TextTranslatorScreen';
import CameraTranslatorScreen from '@/screens/CameraTranslatorScreen';
import ConversationScreen from '@/screens/ConversationScreen';
import MessageTranslatorScreen from '@/screens/MessageTranslatorScreen';
import CallTranslatorScreen from '@/screens/CallTranslatorScreen';
import AssistantScreen from '@/screens/AssistantScreen';
import HistoryScreen from '@/screens/HistoryScreen';
import LearnScreen from '@/screens/LearnScreen';
import ProfileScreen from '@/screens/ProfileScreen';
import { AdBanner, BottomNav, Splash } from '@/components/Shell';

function Shell() {
  const { session, loading, profile } = useApp();
  const [tab, setTab] = useState<Tab>('home');

  useEffect(() => {
    const root = document.documentElement;
    const dark = profile ? profile.theme === 'dark' : true;
    root.classList.toggle('dark', dark);
    root.style.colorScheme = dark ? 'dark' : 'light';
  }, [profile?.theme]);

  if (loading || session === null) return <Splash />;
  if (!session) return <AuthScreen />;

  const goHome = () => setTab('home');

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-ink-50 via-white to-ink-100 text-ink-900 transition-colors dark:from-ink-950 dark:via-ink-950 dark:to-ink-900 dark:text-ink-50">
      <main className="flex-1">
        {tab === 'home' && <HomeScreen onNavigate={setTab} />}
        {tab === 'voice' && <VoiceTranslatorScreen onBack={goHome} />}
        {tab === 'text' && <TextTranslatorScreen onBack={goHome} />}
        {tab === 'camera' && <CameraTranslatorScreen onBack={goHome} />}
        {tab === 'conversation' && <ConversationScreen onBack={goHome} />}
        {tab === 'call' && <CallTranslatorScreen onBack={goHome} />}
        {tab === 'messages' && <MessageTranslatorScreen onBack={goHome} />}
        {tab === 'assistant' && <AssistantScreen onBack={goHome} />}
        {tab === 'history' && <HistoryScreen onBack={goHome} />}
        {tab === 'learn' && <LearnScreen onBack={goHome} />}
        {tab === 'profile' && <ProfileScreen onNavigate={setTab} />}
      </main>

      {!profile?.premium && tab !== 'profile' && <AdBanner />}
      <BottomNav tab={tab} onNavigate={setTab} />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}

export { supabase };
