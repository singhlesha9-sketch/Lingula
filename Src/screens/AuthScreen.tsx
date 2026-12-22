import { useState } from 'react';
import { Languages, Loader2, ShieldCheck } from 'lucide-react';
import { useApp } from '@/lib/context';
import { InlineError } from '@/components/ui';

export default function AuthScreen() {
  const { signIn, signUp } = useApp();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter your email and a password.');
      return;
    }
    if (mode === 'signup' && password.length < 6) {
      setError('Please choose a password with at least 6 characters.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signin') {
        await signIn(email.trim(), password);
      } else {
        await signUp(email.trim(), password, displayName.trim() || email.trim().split('@')[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-ink-950 px-4 py-10">
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-teal-500/20 blur-3xl animate-float" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-sky-600/20 blur-3xl animate-float" style={{ animationDelay: '2s' }} />

      <div className="relative w-full max-w-md animate-fade-up">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-[1.75rem] bg-gradient-to-br from-teal-400 to-sky-600 shadow-2xl shadow-teal-500/30">
            <Languages className="h-10 w-10 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            LINGUA <span className="bg-gradient-to-r from-teal-300 to-sky-400 bg-clip-text text-transparent">CONNECT</span>
          </h1>
          <p className="mt-2 text-sm text-ink-400">AI Translator — voice, calls, messages, text & images</p>
        </div>

        <form onSubmit={submit} className="rounded-3xl border border-ink-800 bg-ink-900/80 p-6 shadow-2xl backdrop-blur">
          <div className="mb-5 flex rounded-2xl bg-ink-800 p-1 text-sm font-semibold">
            {(['signin', 'signup'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setError(null);
                }}
                className={`flex-1 rounded-xl py-2.5 transition ${
                  mode === m ? 'bg-gradient-to-r from-teal-500 to-sky-600 text-white shadow' : 'text-ink-400 hover:text-ink-200'
                }`}
              >
                {m === 'signin' ? 'Sign in' : 'Create account'}
              </button>
            ))}
          </div>

          {mode === 'signup' && (
            <input
              className="input mb-3"
              placeholder="Your name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              autoComplete="name"
            />
          )}
          <input
            className="input mb-3"
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
          <input
            className="input mb-4"
            type="password"
            placeholder={mode === 'signup' ? 'Create a password (6+ characters)' : 'Password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            required
          />

          <InlineError message={error} />

          <button type="submit" disabled={busy} className="btn-primary mt-4 w-full py-3.5">
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : mode === 'signin' ? 'Sign in' : 'Create account'}
          </button>

          <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-ink-500">
            <ShieldCheck className="h-3.5 w-3.5" />
            Your conversations and data stay private and encrypted in transit.
          </p>
        </form>
      </div>
    </div>
  );
}
