import { useCallback, useEffect, useState } from 'react';
import { Clock, History, Star, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { langOf, type FavoriteItem, type HistoryItem } from '@/lib/types';
import { useTts } from '@/lib/hooks';
import { EmptyState, InlineError, ScreenHeader, Spinner } from '@/components/ui';

export default function HistoryScreen({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState<'history' | 'favorites'>('history');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { speak, stopSpeak, speaking } = useTts();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (tab === 'history') {
        const { data, error: err } = await supabase
          .from('translation_history')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100);
        if (err) throw err;
        setHistory((data as HistoryItem[]) ?? []);
      } else {
        const { data, error: err } = await supabase
          .from('favorites')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100);
        if (err) throw err;
        setFavorites((data as FavoriteItem[]) ?? []);
      }
    } catch {
      setError('Could not load your saved translations. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  const removeHistory = async (id: string) => {
    setHistory((h) => h.filter((x) => x.id !== id));
    const { error: err } = await supabase.from('translation_history').delete().eq('id', id);
    if (err) {
      setError('Could not delete that entry.');
      load();
    }
  };

  const removeFavorite = async (id: string) => {
    setFavorites((f) => f.filter((x) => x.id !== id));
    const { error: err } = await supabase.from('favorites').delete().eq('id', id);
    if (err) {
      setError('Could not remove that favourite.');
      load();
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-28">
      <ScreenHeader icon={<History className="h-6 w-6" />} title="History & Favourites" subtitle="Everything you translate is saved here" onBack={onBack} />

      <div className="mb-5 flex rounded-2xl bg-ink-100 p-1 text-sm font-semibold dark:bg-ink-800">
        {(
          [
            ['history', 'History', <Clock key="h" className="h-4 w-4" />],
            ['favorites', 'Favourites', <Star key="s" className="h-4 w-4" />],
          ] as const
        ).map(([id, label, icon]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 transition ${
              tab === id ? 'bg-white text-ink-900 shadow dark:bg-ink-900 dark:text-white' : 'text-ink-500 dark:text-ink-400'
            }`}
          >
            {icon} {label}
          </button>
        ))}
      </div>

      <InlineError message={error} />

      {loading ? (
        <div className="flex justify-center py-16 text-ink-400">
          <Spinner className="h-7 w-7" />
        </div>
      ) : tab === 'history' ? (
        history.length === 0 ? (
          <EmptyState icon={<History className="h-8 w-8" />} title="No history yet" hint="Translations from any feature appear here automatically." />
        ) : (
          <div className="space-y-3">
            {history.map((h) => (
              <div key={h.id} className="card p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="rounded-full bg-teal-500/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-300">
                    {h.feature}
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] text-ink-400">
                      {langOf(h.detected_language || h.source_language).flag} → {langOf(h.target_language).flag} ·{' '}
                      {new Date(h.created_at).toLocaleDateString()}
                    </span>
                    <button onClick={() => removeHistory(h.id)} className="rounded-lg p-1.5 text-ink-400 hover:text-rose-500" aria-label="Delete">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-ink-500 dark:text-ink-400">{h.source_text}</p>
                <p className="mt-1 text-base font-semibold text-ink-900 dark:text-white">{h.translated_text}</p>
                <button
                  onClick={() => (speaking ? stopSpeak() : speak(h.translated_text, h.target_language))}
                  className="mt-2 flex items-center gap-1 text-xs font-medium text-teal-600 dark:text-teal-300"
                >
                  <VolumeIcon /> Play
                </button>
              </div>
            ))}
          </div>
        )
      ) : favorites.length === 0 ? (
        <EmptyState icon={<Star className="h-8 w-8" />} title="No favourites yet" hint="Tap the star on any translation to keep it here." />
      ) : (
        <div className="space-y-3">
          {favorites.map((f) => (
            <div key={f.id} className="card p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1 text-[11px] font-semibold text-ink-400">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  {langOf(f.source_language).flag} → {langOf(f.target_language).flag}
                </span>
                <button onClick={() => removeFavorite(f.id)} className="rounded-lg p-1.5 text-ink-400 hover:text-rose-500" aria-label="Remove favourite">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="text-sm text-ink-500 dark:text-ink-400">{f.source_text}</p>
              <p className="mt-1 text-base font-semibold text-ink-900 dark:text-white">{f.translated_text}</p>
              <button
                onClick={() => (speaking ? stopSpeak() : speak(f.translated_text, f.target_language))}
                className="mt-2 flex items-center gap-1 text-xs font-medium text-teal-600 dark:text-teal-300"
              >
                <VolumeIcon /> Play
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function VolumeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5 6 9H2v6h4l5 4V5z" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
    </svg>
  );
}
