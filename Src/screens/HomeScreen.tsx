import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  Clock,
  History as HistoryIcon,
  Languages,
  MessageSquareText,
  Mic,
  PhoneCall,
  Sparkles,
  Users,
} from 'lucide-react';
import { useApp } from '@/lib/context';
import { FREE_TIER_LIMIT, langOf } from '@/lib/types';
import { LanguageSwapRow } from '@/components/ui';

export type HomeTarget =
  | 'voice'
  | 'call'
  | 'messages'
  | 'text'
  | 'camera'
  | 'conversation'
  | 'assistant'
  | 'history'
  | 'learn'
  | 'profile';

const FEATURES: Array<{
  id: HomeTarget;
  title: string;
  desc: string;
  icon: React.ReactNode;
  gradient: string;
  wide?: boolean;
}> = [
  {
    id: 'voice',
    title: 'Voice Translator',
    desc: 'Real-time two-way speech translation',
    icon: <Mic className="h-6 w-6" />,
    gradient: 'from-teal-500 to-emerald-600',
  },
  {
    id: 'call',
    title: 'Live Call Translator',
    desc: 'Translated captions during calls',
    icon: <PhoneCall className="h-6 w-6" />,
    gradient: 'from-sky-500 to-blue-600',
  },
  {
    id: 'messages',
    title: 'Message Translator',
    desc: 'Multilingual chat with auto-translation',
    icon: <MessageSquareText className="h-6 w-6" />,
    gradient: 'from-indigo-500 to-violet-600',
  },
  {
    id: 'text',
    title: 'Text Translator',
    desc: 'Type, paste & translate instantly',
    icon: <Languages className="h-6 w-6" />,
    gradient: 'from-orange-500 to-amber-600',
  },
  {
    id: 'camera',
    title: 'Camera Translator',
    desc: 'Menus, signs & documents via OCR',
    icon: <Camera className="h-6 w-6" />,
    gradient: 'from-rose-500 to-pink-600',
  },
  {
    id: 'conversation',
    title: 'Conversation Mode',
    desc: 'Two-person face-to-face translation',
    icon: <Users className="h-6 w-6" />,
    gradient: 'from-cyan-500 to-teal-600',
  },
  {
    id: 'assistant',
    title: 'AI Language Assistant',
    desc: 'Grammar, phrases & pronunciation help',
    icon: <Sparkles className="h-6 w-6" />,
    gradient: 'from-fuchsia-500 to-rose-600',
  },
  {
    id: 'history',
    title: 'History & Favourites',
    desc: 'Your saved translations',
    icon: <HistoryIcon className="h-6 w-6" />,
    gradient: 'from-ink-500 to-ink-700',
  },
];

const TIP = 'Point your camera at a menu abroad and get an instant translation.';

export default function HomeScreen({ onNavigate }: { onNavigate: (t: HomeTarget) => void }) {
  const { profile } = useApp();
  const [source, setSource] = useState(profile?.source_language ?? 'auto');
  const [target, setTarget] = useState(profile?.target_language ?? 'en');
  const [tipIndex, setTipIndex] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    timerRef.current = window.setInterval(() => setTipIndex((i) => (i + 1) % 3), 5200);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const sourceLabel = source === 'auto' ? 'Detect language' : langOf(source).name;
  const targetLabel = langOf(target).name;
  const tips = [
    `Tip: your pair is ${sourceLabel} → ${targetLabel}. Change it below any time.`,
    'In a call? Open Live Call Translator for two-way captions.',
    TIP,
  ];

  const used = profile?.free_translations_used ?? 0;
  const remaining = Math.max(FREE_TIER_LIMIT - used, 0);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-28 pt-6">
      {/* Greeting */}
      <div className="mb-6 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-600 dark:text-teal-400">
            {new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening'}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink-900 dark:text-white">
            {profile?.display_name || 'Welcome'}
          </h1>
          <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">
            {profile?.premium ? 'Premium · unlimited translations' : `${remaining} free translations left today`}
          </p>
        </div>
        <button
          onClick={() => onNavigate('learn')}
          className="rounded-2xl border border-ink-200 bg-white p-3 text-amber-500 shadow-sm transition hover:border-amber-300 active:scale-95 dark:border-ink-700 dark:bg-ink-900"
          aria-label="Daily vocabulary"
        >
          <BookOpen className="h-5 w-5" />
        </button>
      </div>

      {/* Language pair card */}
      <div className="card mb-6 bg-gradient-to-br from-teal-500 to-sky-700 p-5 text-white shadow-xl shadow-teal-900/20">
        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-white/70">Your languages</p>
        <LanguageSwapRow source={source} target={target} onSource={setSource} onTarget={setTarget} onSwap={() => { const s = source; setSource(target === 'auto' ? 'en' : target); setTarget(s === 'auto' ? 'en' : s); }} includeAuto />
        <button
          onClick={() => onNavigate('text')}
          className="mt-4 w-full rounded-2xl bg-white/15 py-3 text-sm font-semibold backdrop-blur transition hover:bg-white/25 active:scale-[0.98]"
        >
          Start translating
        </button>
      </div>

      {/* Feature grid */}
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="text-sm font-bold uppercase tracking-wider text-ink-500 dark:text-ink-400">All features</h2>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {FEATURES.map((f) => (
          <button
            key={f.id}
            onClick={() => onNavigate(f.id)}
            className="card group flex flex-col items-start gap-3 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98]"
          >
            <span className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${f.gradient} text-white shadow-md`}>
              {f.icon}
            </span>
            <span>
              <span className="block text-sm font-bold text-ink-900 dark:text-white">{f.title}</span>
              <span className="mt-0.5 block text-xs leading-snug text-ink-500 dark:text-ink-400">{f.desc}</span>
            </span>
          </button>
        ))}
        <button
          onClick={() => onNavigate('learn')}
          className="card group flex flex-col items-start gap-3 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98]"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md">
            <BookOpen className="h-6 w-6" />
          </span>
          <span>
            <span className="block text-sm font-bold text-ink-900 dark:text-white">Learn & Practise</span>
            <span className="mt-0.5 block text-xs leading-snug text-ink-500 dark:text-ink-400">Daily words & pronunciation</span>
          </span>
        </button>
        <button
          onClick={() => onNavigate('profile')}
          className="card group flex flex-col items-start gap-3 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98]"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-sky-600 text-white shadow-md">
            <Clock className="h-6 w-6" />
          </span>
          <span>
            <span className="block text-sm font-bold text-ink-900 dark:text-white">Go Premium</span>
            <span className="mt-0.5 block text-xs leading-snug text-ink-500 dark:text-ink-400">Ad-free, unlimited, offline packs</span>
          </span>
        </button>
      </div>

      {/* Rotating tip */}
      <div key={tipIndex} className="mt-6 rounded-3xl border border-teal-200/60 bg-teal-50/60 p-4 text-sm text-teal-800 animate-fade-up dark:border-teal-500/20 dark:bg-teal-500/10 dark:text-teal-200">
        {tips[tipIndex]}
      </div>
    </div>
  );
}
