import { useCallback, useEffect, useState } from 'react';
import { Copy, Languages, Share2, Square, Volume2 } from 'lucide-react';
import { translateWithMyMemory } from '@/lib/translate';
import { useApp, useSaveTranslation, useToggleFavorite } from '@/lib/context';
import { langOf } from '@/lib/types';
import { useSpeech, useTts } from '@/lib/hooks';
import { InlineError, LanguageSwapRow, ScreenHeader, Spinner } from '@/components/ui';

export default function TextTranslatorScreen({ onBack }: { onBack: () => void }) {
  const { profile, updateProfile, canTranslate } = useApp();
  const [source, setSource] = useState(profile?.source_language ?? 'auto');
  const [target, setTarget] = useState(profile?.target_language ?? 'en');
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [detected, setDetected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [favIds, setFavIds] = useState<string[]>([]);
  const rate = profile?.speech_rate ?? 1;

  const saveTranslation = useSaveTranslation();
  const toggleFavorite = useToggleFavorite();
  const { speak, stopSpeak, speaking } = useTts(rate);

  const doTranslate = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      if (!canTranslate()) {
        setError('You have used all free translations for today. Go Premium for unlimited translations.');
        return;
      }
      setBusy(true);
      setError(null);
      stopSpeak();
      try {
        const translation = await translateWithMyMemory(trimmed, source, target);
        setOutput(translation);
        setDetected(source === 'auto' ? null : source);
        setFavIds([]);
        speak(translation, target, rate);
        await saveTranslation({
          source_text: trimmed,
          translated_text: translation,
          source_language: source,
          target_language: target,
          detected_language: source === 'auto' ? '' : source,
          feature: 'text',
        });
      } catch {
        setError('Translation failed, check internet');
      } finally {
        setBusy(false);
      }
    },
    [source, target, rate, speak, stopSpeak, saveTranslation, canTranslate]
  );

  useEffect(() => {
    if (profile && (profile.source_language !== source || profile.target_language !== target)) {
      updateProfile({ source_language: source, target_language: target }).catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, target]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    doTranslate(input);
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-28">
      <ScreenHeader icon={<Languages className="h-6 w-6" />} title="Text Translator" subtitle="Automatic detection · text-to-speech · favourites" onBack={onBack} />

      <div className="mb-5">
        <LanguageSwapRow
          source={source}
          target={target}
          onSource={setSource}
          onTarget={setTarget}
          onSwap={() => {
            const s = source;
            const newTarget = source === 'auto' ? (detected ?? 'en') : source;
            setSource(newTarget);
            setTarget(s === 'auto' ? 'en' : s);
            if (s !== 'auto' && output) {
              setInput(output);
              setOutput(input.trim());
            }
          }}
          includeAuto
        />
      </div>

      <form onSubmit={onSubmit} className="card mb-4 p-4">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={source === 'auto' ? 'Type or paste text — the language is detected automatically…' : `Type or paste text in ${langOf(source).name}…`}
          rows={4}
          className="w-full resize-none bg-transparent text-base leading-relaxed text-ink-900 outline-none placeholder:text-ink-400 dark:text-white dark:placeholder:text-ink-500"
        />
        <div className="mt-3 flex items-center justify-between border-t border-ink-100 pt-3 dark:border-ink-800">
          <span className="text-xs text-ink-400">{input.length}/5000</span>
          <div className="flex gap-2">
            {input && (
              <button
                type="button"
                onClick={() => {
                  setInput('');
                  setOutput('');
                  setDetected(null);
                  stopSpeak();
                }}
                className="btn-ghost px-3 py-2 text-xs"
              >
                Clear
              </button>
            )}
            <button type="submit" disabled={busy || !input.trim()} className="btn-primary px-5 py-2 text-xs">
              {busy ? <Spinner className="h-4 w-4" /> : 'Translate'}
            </button>
          </div>
        </div>
      </form>

      <InlineError message={error} />

      {busy && (
        <div className="card space-y-3 p-5">
          <div className="skeleton h-4 w-3/4" />
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-1/2" />
        </div>
      )}

      {!busy && output && (
        <div className="card animate-fade-up p-5">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              {langOf(target).name}
              {source === 'auto' && detected && (
                <span className="ml-2 font-medium normal-case text-ink-400">from {langOf(detected).name}</span>
              )}
            </p>
            <div className="flex items-center gap-0.5">
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(output);
                  } catch {
                    setError('Could not copy to clipboard.');
                  }
                }}
                className="rounded-xl p-2 text-ink-400 transition hover:text-teal-500 active:scale-90"
                aria-label="Copy translation"
              >
                <Copy className="h-4 w-4" />
              </button>
              <button
                onClick={() => (speaking ? stopSpeak() : speak(output, target, rate))}
                className={`rounded-xl p-2 transition active:scale-90 ${speaking ? 'text-teal-500' : 'text-ink-400 hover:text-teal-500'}`}
                aria-label="Listen"
              >
                <Volume2 className="h-4 w-4" />
              </button>
              <button
                onClick={() => {
                  if (navigator.share) navigator.share({ text: output }).catch(() => undefined);
                  else navigator.clipboard.writeText(output).catch(() => undefined);
                }}
                className="rounded-xl p-2 text-ink-400 transition hover:text-sky-500 active:scale-90"
                aria-label="Share"
              >
                <Share2 className="h-4 w-4" />
              </button>
              <button
                onClick={async () => {
                  try {
                    await toggleFavorite({
                      source_text: input.trim(),
                      translated_text: output,
                      source_language: source === 'auto' ? detected ?? 'auto' : source,
                      target_language: target,
                    });
                    setFavIds([input.trim() + target]);
                  } catch {
                    setError('Could not save to favourites.');
                  }
                }}
                className={`rounded-xl p-2 transition active:scale-90 ${favIds.includes(input.trim() + target) ? 'text-amber-400' : 'text-ink-400 hover:text-amber-400'}`}
                aria-label="Save to favourites"
              >
                <Square className={`h-3.5 w-3.5 ${favIds.includes(input.trim() + target) ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>
          <p className="whitespace-pre-wrap text-lg leading-relaxed text-ink-900 dark:text-white">{output}</p>
          <div className="mt-4 flex items-center gap-2 border-t border-ink-100 pt-3 dark:border-ink-800">
            <span className="text-xs text-ink-400">Speech speed</span>
            {[0.7, 1, 1.3].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => updateProfile({ speech_rate: r }).catch(() => undefined)}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                  Math.abs(rate - r) < 0.01
                    ? 'bg-teal-500/15 text-teal-600 dark:text-teal-300'
                    : 'text-ink-400 hover:text-ink-600 dark:hover:text-ink-200'
                }`}
              >
                {r === 0.7 ? 'Slow' : r === 1 ? 'Normal' : 'Fast'}
              </button>
            ))}
          </div>
        </div>
      )}

      {!busy && !output && (
        <div className="card p-5">
          <p className="text-sm font-semibold text-ink-800 dark:text-ink-100">Quick phrases</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {['Hello! How are you?', 'Where is the train station?', 'How much does this cost?', 'Thank you very much!', 'I need a doctor'].map((p) => (
              <button
                key={p}
                onClick={() => {
                  setInput(p);
                  doTranslate(p);
                }}
                className="rounded-full border border-ink-200 px-3.5 py-1.5 text-xs font-medium text-ink-600 transition hover:border-teal-400 hover:text-teal-600 dark:border-ink-700 dark:text-ink-300"
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
