import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, Star, X } from 'lucide-react';
import { AUTO_LANGUAGE, LANGUAGES, langOf } from '@/lib/types';
import { useTts } from '@/lib/hooks';

/* ═══════════════ Modal ═══════════════ */

export function Modal({
  open,
  onClose,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        className={`max-h-[92vh] w-full ${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'} overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl animate-fade-up dark:bg-ink-900 sm:rounded-3xl`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

/* ═══════════════ Empty state ═══════════════ */

export function EmptyState({ icon, title, hint }: { icon: React.ReactNode; title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-teal-500/15 to-sky-600/15 text-teal-500">
        {icon}
      </div>
      <p className="font-semibold text-ink-800 dark:text-ink-100">{title}</p>
      <p className="max-w-xs text-sm text-ink-500 dark:text-ink-400">{hint}</p>
    </div>
  );
}

/* ═══════════════ Spinner / toast ═══════════════ */

export function Spinner({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <span
      className={`${className} inline-block animate-spin rounded-full border-2 border-current border-t-transparent`}
      role="status"
      aria-label="Loading"
    />
  );
}

export function InlineError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
      {message}
    </div>
  );
}

/* ═══════════════ Language picker ═══════════════ */

export function LanguagePicker({
  value,
  onChange,
  includeAuto,
  label,
  compact,
}: {
  value: string;
  onChange: (code: string) => void;
  includeAuto?: boolean;
  label?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = value === 'auto' ? AUTO_LANGUAGE : langOf(value);

  const filtered = useMemo(() => {
    const base = includeAuto ? [AUTO_LANGUAGE, ...LANGUAGES] : LANGUAGES;
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (l) => l.name.toLowerCase().includes(q) || l.native.toLowerCase().includes(q) || l.code.includes(q)
    );
  }, [query, includeAuto]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`flex items-center gap-2 rounded-2xl border border-ink-200 bg-white font-medium text-ink-800 transition hover:border-teal-400 active:scale-[0.98] dark:border-ink-700 dark:bg-ink-900 dark:text-ink-100 ${
          compact ? 'px-3 py-2 text-sm' : 'w-full px-4 py-3 text-sm'
        }`}
      >
        <span className="text-lg leading-none">{selected.flag}</span>
        <span className="truncate">{selected.name}</span>
        {label && <span className="sr-only">{label}</span>}
        <ChevronDown className="ml-auto h-4 w-4 text-ink-400" />
      </button>

      <Modal open={open} onClose={() => setOpen(false)}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-ink-900 dark:text-white">Choose language</h3>
          <button
            onClick={() => setOpen(false)}
            className="rounded-full p-2 text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="relative mb-3">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search languages…"
            className="input pl-10"
          />
        </div>
        <div className="max-h-72 space-y-1 overflow-y-auto">
          {filtered.map((l) => (
            <button
              key={l.code}
              onClick={() => {
                onChange(l.code);
                setOpen(false);
                setQuery('');
              }}
              className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition ${
                l.code === value
                  ? 'bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-300'
                  : 'text-ink-800 hover:bg-ink-50 dark:text-ink-100 dark:hover:bg-ink-800'
              }`}
            >
              <span className="text-xl">{l.flag}</span>
              <span className="flex-1">
                <span className="block text-sm font-semibold">{l.name}</span>
                <span className="block text-xs text-ink-500 dark:text-ink-400">{l.native}</span>
              </span>
              {l.code === value && <Check className="h-4 w-4" />}
            </button>
          ))}
          {filtered.length === 0 && (
            <p className="py-6 text-center text-sm text-ink-500">No languages match “{query}”.</p>
          )}
        </div>
      </Modal>
    </>
  );
}

/* ═══════════════ Language swap row ═══════════════ */

export function LanguageSwapRow({
  source,
  target,
  onSource,
  onTarget,
  onSwap,
  includeAuto,
}: {
  source: string;
  target: string;
  onSource: (c: string) => void;
  onTarget: (c: string) => void;
  onSwap: () => void;
  includeAuto?: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1">
        <LanguagePicker value={source} onChange={onSource} includeAuto={includeAuto} />
      </div>
      <button
        onClick={onSwap}
        className="rounded-2xl border border-ink-200 bg-white p-3 text-ink-500 transition hover:border-teal-400 hover:text-teal-600 active:scale-90 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-400"
        aria-label="Swap languages"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 3 4 7l4 4" />
          <path d="M4 7h16" />
          <path d="m16 21 4-4-4-4" />
          <path d="M20 17H4" />
        </svg>
      </button>
      <div className="flex-1">
        <LanguagePicker value={target} onChange={onTarget} />
      </div>
    </div>
  );
}

/* ═══════════════ Favorite button ═══════════════ */

export function FavoriteButton({
  active,
  onClick,
  label = 'Save to favourites',
}: {
  active?: boolean;
  onClick: () => void;
  label?: string;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`rounded-xl p-2 transition active:scale-90 ${
        active
          ? 'text-amber-400'
          : 'text-ink-400 hover:text-amber-400'
      }`}
    >
      <Star className={`h-4 w-4 ${active ? 'fill-current' : ''}`} />
    </button>
  );
}

/* ═══════════════ Result actions (copy / speak / share / save) ═══════════════ */

export function ResultActions({
  text,
  language,
  onCopy,
  onSpeak,
  speaking,
  onShare,
  onSave,
  onFavorite,
  favorited,
}: {
  text: string;
  language: string;
  onCopy: () => void;
  onSpeak: () => void;
  speaking: boolean;
  onShare: () => void;
  onSave?: () => void;
  onFavorite?: () => void;
  favorited?: boolean;
}) {
  const { speak, stopSpeak } = useTts();
  return (
    <div className="flex items-center gap-1">
      <button onClick={onCopy} title="Copy" className="rounded-xl p-2 text-ink-400 transition hover:text-teal-500 active:scale-90">
        <Check className="h-4 w-4" />
      </button>
      <button
        onClick={speaking ? stopSpeak : onSpeak}
        title="Listen"
        className={`rounded-xl p-2 transition active:scale-90 ${speaking ? 'text-teal-500' : 'text-ink-400 hover:text-teal-500'}`}
      >
        {speaking ? <Spinner className="h-4 w-4" /> : <VolumeIcon />}
      </button>
      <button onClick={onShare} title="Share" className="rounded-xl p-2 text-ink-400 transition hover:text-sky-500 active:scale-90">
        <ShareIcon />
      </button>
      {onFavorite && <FavoriteButton active={favorited} onClick={onFavorite} />}
      {onSave && (
        <button onClick={onSave} title="Save to history" className="rounded-xl p-2 text-ink-400 transition hover:text-teal-500 active:scale-90">
          <SaveIcon />
        </button>
      )}
      <span className="sr-only">{language}</span>
    </div>
  );
}

function VolumeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5 6 9H2v6h4l5 4V5z" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.59 13.51 6.83 3.98" />
      <path d="m15.41 6.51-6.82 3.98" />
    </svg>
  );
}

function SaveIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
      <path d="M17 21v-8H7v8" />
      <path d="M7 3v5h8" />
    </svg>
  );
}

/* ═══════════════ Screen header ═══════════════ */

export function ScreenHeader({
  icon,
  title,
  subtitle,
  onBack,
  right,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onBack: () => void;
  right?: React.ReactNode;
}) {
  const timer = useRef<number | null>(null);
  return (
    <div className="sticky top-0 z-30 -mx-4 mb-5 bg-gradient-to-b from-white via-white/95 to-white/80 px-4 pb-3 pt-4 backdrop-blur dark:from-ink-950 dark:via-ink-950/95 dark:to-ink-950/80">
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="rounded-2xl border border-ink-200 bg-white p-2.5 text-ink-600 transition hover:bg-ink-50 active:scale-90 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-300"
          aria-label="Go back"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <div
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-sky-600 text-white shadow-lg shadow-teal-500/25"
          onMouseEnter={() => {
            timer.current = window.setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 600);
          }}
          onMouseLeave={() => {
            if (timer.current) window.clearTimeout(timer.current);
          }}
        >
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold text-ink-900 dark:text-white">{title}</h1>
          <p className="truncate text-xs text-ink-500 dark:text-ink-400">{subtitle}</p>
        </div>
        {right}
      </div>
    </div>
  );
}
