import { BookOpen, Home, Languages, Mic, User } from 'lucide-react';
import { useApp } from '@/lib/context';
import type { Tab } from '@/lib/types';

export function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-ink-950">
      <div className="flex h-20 w-20 animate-bounce-slow items-center justify-center rounded-[1.75rem] bg-gradient-to-br from-teal-400 to-sky-600 shadow-2xl shadow-teal-500/30">
        <Languages className="h-10 w-10 text-white" />
      </div>
      <p className="text-sm font-bold tracking-[0.3em] text-ink-400">LINGUA CONNECT</p>
    </div>
  );
}

const NAV: Array<{ id: Tab; label: string; icon: React.ReactNode }> = [
  { id: 'home', label: 'Home', icon: <Home className="h-5 w-5" /> },
  { id: 'voice', label: 'Voice', icon: <Mic className="h-5 w-5" /> },
  { id: 'text', label: 'Translate', icon: <Languages className="h-5 w-5" /> },
  { id: 'learn', label: 'Learn', icon: <BookOpen className="h-5 w-5" /> },
  { id: 'profile', label: 'Profile', icon: <User className="h-5 w-5" /> },
];

export function BottomNav({ tab, onNavigate }: { tab: Tab; onNavigate: (t: Tab) => void }) {
  return (
    <nav className="sticky bottom-0 z-40 border-t border-ink-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-ink-800 dark:bg-ink-950/95">
      <div className="mx-auto flex max-w-3xl">
        {NAV.map((n) => {
          const active = tab === n.id;
          return (
            <button
              key={n.id}
              onClick={() => onNavigate(n.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold transition ${
                active ? 'text-teal-600 dark:text-teal-400' : 'text-ink-400 hover:text-ink-600 dark:hover:text-ink-200'
              }`}
            >
              <span className={`rounded-xl px-3 py-1 transition ${active ? 'bg-teal-500/10' : ''}`}>{n.icon}</span>
              {n.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

/**
 * Ad slot. On the web build this is an empty, honestly-labelled placeholder.
 * In the native Android/iOS builds the Capacitor AdMob plugin renders a real
 * Google AdMob banner here (see the monetization notes in the Profile screen).
 */
export function AdBanner() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-1 pt-2">
      <div className="flex h-14 items-center justify-center rounded-2xl border border-dashed border-ink-300 bg-ink-100/60 text-[11px] font-medium text-ink-400 dark:border-ink-700 dark:bg-ink-900/60">
        Advertisement — Google AdMob banner slot (free plan). Go Premium to remove ads.
      </div>
    </div>
  );
}

export function useFreeTierGate() {
  const { profile } = useApp();
  return !profile?.premium;
}
