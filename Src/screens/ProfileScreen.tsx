import { useState } from 'react';
import {
  BadgeCheck,
  Cloud,
  Crown,
  Globe,
  Mail,
  Moon,
  ShieldCheck,
  LogOut,
  Sun,
  Volume2,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useApp } from '@/lib/context';
import { FREE_TIER_LIMIT, LANGUAGES, langOf } from '@/lib/types';
import { InlineError, LanguagePicker, Modal, Spinner } from '@/components/ui';
import type { Tab } from '@/lib/types';

export default function ProfileScreen({ onNavigate }: { onNavigate: (t: Tab) => void }) {
  const { profile, updateProfile, signOut, refreshProfile } = useApp();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState(profile?.email ?? '');
  const [resetSent, setResetSent] = useState(false);
  const [paywall, setPaywall] = useState(false);

  if (!profile) return null;

  const toggleTheme = () => {
    updateProfile({ theme: profile.theme === 'dark' ? 'light' : 'dark' }).catch(() =>
      setError('Could not save the theme preference.')
    );
  };

  const sendReset = async () => {
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.resetPasswordForEmail(resetEmail.trim());
    setBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    setResetSent(true);
  };

  const startReward = () => {
    setNotice(
      'Rewarded ads are delivered by the Google AdMob SDK inside the native Android/iOS builds. In this web preview the ad slot is reserved; premium limits are unchanged.'
    );
  };

  const used = profile.free_translations_used;
  const remaining = Math.max(FREE_TIER_LIMIT - used, 0);
  const pct = Math.min((used / FREE_TIER_LIMIT) * 100, 100);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-28 pt-6">
      {/* Header card */}
      <div className="card mb-5 overflow-hidden bg-gradient-to-br from-teal-500 to-sky-700 p-6 text-white">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-white/20 text-2xl font-extrabold backdrop-blur">
            {(profile.display_name || profile.email || '?').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 truncate text-lg font-bold">
              {profile.display_name || 'Learner'}
              {profile.premium && <BadgeCheck className="h-5 w-5 shrink-0 text-amber-300" />}
            </p>
            <p className="truncate text-sm text-white/70">{profile.email}</p>
            <p className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-white/60">
              {profile.premium ? 'Premium plan' : 'Free plan'}
            </p>
          </div>
        </div>

        {!profile.premium && (
          <div className="mt-5">
            <div className="mb-1 flex justify-between text-xs font-semibold text-white/80">
              <span>Daily free translations</span>
              <span>
                {used}/{FREE_TIER_LIMIT}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-white transition-all" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button onClick={() => setPaywall(true)} className="rounded-2xl bg-white py-2.5 text-sm font-bold text-teal-700 transition hover:bg-white/90 active:scale-[0.98]">
                <Crown className="mr-1.5 inline h-4 w-4" /> Go Premium
              </button>
              <button onClick={startReward} className="rounded-2xl bg-white/15 py-2.5 text-sm font-bold backdrop-blur transition hover:bg-white/25 active:scale-[0.98]">
                Watch ad for +1
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Preferences */}
      <div className="card mb-5 divide-y divide-ink-100 dark:divide-ink-800">
        <p className="px-5 pt-4 text-xs font-bold uppercase tracking-wider text-ink-400">Preferences</p>

        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <Globe className="h-5 w-5 text-teal-500" />
            <div>
              <p className="text-sm font-semibold text-ink-900 dark:text-white">My language</p>
              <p className="text-xs text-ink-500 dark:text-ink-400">Used across the app</p>
            </div>
          </div>
          <div className="w-40">
            <LanguagePicker
              value={profile.native_language}
              onChange={(c) => updateProfile({ native_language: c }).catch(() => setError('Could not save.'))}
              compact
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <Sun className="h-5 w-5 text-amber-500" />
            <div>
              <p className="text-sm font-semibold text-ink-900 dark:text-white">Appearance</p>
              <p className="text-xs text-ink-500 dark:text-ink-400">{profile.theme === 'dark' ? 'Dark mode' : 'Light mode'}</p>
            </div>
          </div>
          <button
            onClick={toggleTheme}
            className="relative h-8 w-14 rounded-full bg-ink-300 transition dark:bg-ink-700"
            aria-label="Toggle dark mode"
          >
            <span
              className={`absolute top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white shadow transition-all dark:bg-ink-900 ${
                profile.theme === 'dark' ? 'left-7' : 'left-1'
              }`}
            >
              {profile.theme === 'dark' ? <Moon className="h-3.5 w-3.5 text-ink-100" /> : <Sun className="h-3.5 w-3.5 text-amber-500" />}
            </span>
          </button>
        </div>

        <div className="px-5 py-4">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Volume2 className="h-5 w-5 text-sky-500" />
              <div>
                <p className="text-sm font-semibold text-ink-900 dark:text-white">Speech speed</p>
                <p className="text-xs text-ink-500 dark:text-ink-400">{(profile.speech_rate * 100).toFixed(0)}%</p>
              </div>
            </div>
          </div>
          <input
            type="range"
            min={0.5}
            max={1.5}
            step={0.1}
            value={profile.speech_rate}
            onChange={(e) => updateProfile({ speech_rate: Number(e.target.value) }).catch(() => undefined)}
            className="w-full accent-teal-500"
            aria-label="Speech speed"
          />
        </div>

        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <Mail className="h-5 w-5 text-rose-500" />
            <div>
              <p className="text-sm font-semibold text-ink-900 dark:text-white">Password</p>
              <p className="text-xs text-ink-500 dark:text-ink-400">Send a reset link by email</p>
            </div>
          </div>
          <button onClick={() => setResetOpen(true)} className="btn-ghost text-xs">
            Reset
          </button>
        </div>
      </div>

      {/* Quick links */}
      <div className="card mb-5 divide-y divide-ink-100 dark:divide-ink-800">
        <button onClick={() => onNavigate('learn')} className="flex w-full items-center gap-3 px-5 py-4 text-left transition hover:bg-ink-50 dark:hover:bg-ink-800/60">
          <Cloud className="h-5 w-5 text-teal-500" />
          <span className="flex-1 text-sm font-semibold text-ink-900 dark:text-white">Offline language packs</span>
          <Chevron />
        </button>
        <button onClick={() => onNavigate('history')} className="flex w-full items-center gap-3 px-5 py-4 text-left transition hover:bg-ink-50 dark:hover:bg-ink-800/60">
          <Globe className="h-5 w-5 text-sky-500" />
          <span className="flex-1 text-sm font-semibold text-ink-900 dark:text-white">History & favourites</span>
          <Chevron />
        </button>
      </div>

      {/* Monetization note */}
      <div className="mb-5 rounded-3xl border border-ink-200 bg-ink-50 p-4 text-xs leading-relaxed text-ink-500 dark:border-ink-800 dark:bg-ink-900 dark:text-ink-400">
        <p className="mb-1 flex items-center gap-1.5 font-bold text-ink-700 dark:text-ink-200">
          <ShieldCheck className="h-4 w-4 text-teal-500" /> How monetization works
        </p>
        Banner, rewarded and interstitial ads run through the Google AdMob SDK in the native Android and iOS
        builds. On the web these slots are honest placeholders. Premium upgrades are validated by a secure
        payment provider — this prototype never fakes a successful payment.
      </div>

      <InlineError message={error} />
      {notice && (
        <div className="mb-5 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300">
          {notice}
        </div>
      )}

      <button
        onClick={async () => {
          try {
            await signOut();
          } catch {
            setError('Could not sign out. Please try again.');
          }
        }}
        className="btn-ghost w-full border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-300 dark:hover:bg-rose-500/10"
      >
        <LogOut className="h-4 w-4" /> Sign out
      </button>

      {/* Reset modal */}
      <Modal open={resetOpen} onClose={() => setResetOpen(false)}>
        <h3 className="mb-1 text-lg font-bold text-ink-900 dark:text-white">Reset password</h3>
        <p className="mb-4 text-sm text-ink-500 dark:text-ink-400">
          We will email you a link to choose a new password.
        </p>
        {resetSent ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
            Reset link sent. Check your inbox (and spam folder).
          </div>
        ) : (
          <>
            <input
              type="email"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="Email address"
              className="input mb-3"
            />
            <button onClick={sendReset} disabled={busy || !resetEmail.trim()} className="btn-primary w-full">
              {busy ? <Spinner className="h-5 w-5" /> : 'Send reset link'}
            </button>
          </>
        )}
        <div className="mt-3">
          <InlineError message={error} />
        </div>
      </Modal>

      {/* Paywall modal */}
      <Modal open={paywall} onClose={() => setPaywall(false)}>
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg shadow-amber-500/30">
            <Crown className="h-8 w-8" />
          </div>
          <h3 className="text-xl font-extrabold text-ink-900 dark:text-white">LINGUA CONNECT Premium</h3>
          <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">Unlimited, ad-free translating</p>
        </div>
        <ul className="my-5 space-y-3 text-sm text-ink-700 dark:text-ink-200">
          {[
            'Unlimited translations on every feature',
            'Completely ad-free experience',
            'Advanced AI assistant (formal, casual and idiomatic modes)',
            'All offline language packs included',
            'Priority translation quality and speed',
          ].map((f) => (
            <li key={f} className="flex items-start gap-2">
              <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-500" /> {f}
            </li>
          ))}
        </ul>
        <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          Subscriptions are processed by a secure payment provider (App Store / Google Play billing on mobile).
          This web prototype shows the offer but does not simulate a purchase — checkout activates with your
          payment account.
        </div>
        <button onClick={() => setPaywall(false)} className="btn-ghost w-full">
          Maybe later
        </button>
      </Modal>
    </div>
  );
}

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 text-ink-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

