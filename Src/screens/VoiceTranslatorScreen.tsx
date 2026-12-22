import { useCallback, useEffect, useState } from 'react';
import { Mic, MicOff, Square, Volume2 } from 'lucide-react';
import { translateText, delay } from '@/lib/translate';
import { useApp, useSaveTranslation, useToggleFavorite } from '@/lib/context';
import { langOf } from '@/lib/types';
import { copyText, shareText, useSpeech, useTts } from '@/lib/hooks';
import { InlineError, LanguageSwapRow, ScreenHeader, Spinner } from '@/components/ui';

export default function VoiceTranslatorScreen({ onBack }: { onBack: () => void }) {
  const { profile, updateProfile, canTranslate } = useApp();
  const [source, setSource] = useState(profile?.source_language ?? 'auto');
  const [target, setTarget] = useState(profile?.target_language ?? 'en');
  const [lastOriginal, setLastOriginal] = useState('');
  const [lastTranslated, setLastTranslated] = useState('');
  const [detected, setDetected] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const rate = profile?.speech_rate ?? 1;

  const saveTranslation = useSaveTranslation();
  const toggleFavorite = useToggleFavorite();
  const { speak, stopSpeak, speaking } = useTts(rate);

  const translateText = useCallback(
    async (text: string) => {
      setLastOriginal(text);
      setLastTranslated('');
      setTranslating(true);
      setError(null);
      setSaved(false);
      try {
        if (!canTranslate()) {
          setError('You have used all free translations for today. Go Premium for unlimited translations.');
          return;
        }
        const [res] = await Promise.all([translateText(text, source, target), delay(1000)]);
        setLastTranslated(res.translation);
        setDetected(source === 'auto' ? null : source);
        speak(res.translation, target, rate);
        await saveTranslation({
          source_text: text,
          translated_text: res.translation,
          source_language: source,
          target_language: target,
          detected_language: source === 'auto' ? '' : source,
          feature: 'voice',
        });
      } catch {
        setError('Translation failed, check internet');
      } finally {
        setTranslating(false);
      }
    },
    [source, target, rate, speak, saveTranslation]
  );

  const { listening, interim, start, stop, supported } = useSpeech({
    lang: source === 'auto' ? 'en' : source,
    continuous: false,
    onFinal: translateText,
    onError: setError,
  });

  useEffect(() => {
    if (profile && (profile.source_language !== source || profile.target_language !== target)) {
      updateProfile({ source_language: source, target_language: target }).catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, target]);

  const micTapped = async () => {
    setError(null);
    if (!canTranslate()) {
      setError('You have used all free translations for today. Go Premium for unlimited translations.');
      return;
    }
    stopSpeak();
    if (listening) {
      stop();
    } else {
      setLastOriginal('');
      setLastTranslated('');
      start();
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-28">
      <ScreenHeader icon={<Mic className="h-6 w-6" />} title="Voice Translator" subtitle="Speak — get instant spoken translation" onBack={onBack} />

      <div className="mb-6">
        <LanguageSwapRow
          source={source}
          target={target}
          onSource={setSource}
          onTarget={setTarget}
          onSwap={() => {
            const s = source;
            setSource(target);
            setTarget(s === 'auto' ? 'en' : s);
          }}
          includeAuto
        />
      </div>

      {/* Mic button */}
      <div className="card mb-6 flex flex-col items-center gap-6 px-6 py-10">
        <div className="relative flex items-center justify-center">
          {listening && (
            <>
              <span className="absolute h-24 w-24 rounded-full bg-teal-500/30 animate-pulse-ring" />
              <span className="absolute h-24 w-24 rounded-full bg-teal-500/20 animate-pulse-ring" style={{ animationDelay: '0.6s' }} />
            </>
          )}
          <button
            onClick={micTapped}
            disabled={translating}
            className={`relative flex h-24 w-24 items-center justify-center rounded-full text-white shadow-xl transition active:scale-95 disabled:opacity-60 ${
              listening
                ? 'bg-gradient-to-br from-rose-500 to-red-600 shadow-rose-500/30'
                : 'bg-gradient-to-br from-teal-500 to-sky-600 shadow-teal-500/30'
            }`}
            aria-label={listening ? 'Stop listening' : 'Start listening'}
          >
            {listening ? <Square className="h-8 w-8" /> : <Mic className="h-10 w-10" />}
          </button>
        </div>

        <p className="text-center text-sm font-medium text-ink-500 dark:text-ink-400">
          {listening
            ? 'Listening… tap to stop'
            : translating
              ? 'Translating…'
              : supported
                ? 'Tap the microphone and start speaking'
                : 'Speech recognition needs Chrome, Edge or Safari'}
        </p>
        {interim && <p className="max-w-full text-center text-sm italic text-ink-400">“{interim}”</p>}
        {listening && (
          <button onClick={stop} className="btn-ghost text-xs">
            <MicOff className="h-4 w-4" /> Stop
          </button>
        )}
      </div>

      <InlineError message={error} />

      {/* Result */}
      {(lastOriginal || lastTranslated) && (
        <div className="card animate-fade-up p-5">
          {lastOriginal && (
            <div className="mb-4 border-b border-ink-100 pb-4 dark:border-ink-800">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-ink-400">
                {detected && source === 'auto' ? `Detected · ${langOf(detected).name}` : langOf(source === 'auto' ? detected ?? 'en' : source).name}
              </p>
              <p className="text-lg text-ink-800 dark:text-ink-100">{lastOriginal}</p>
            </div>
          )}
          {translating ? (
            <div className="flex items-center gap-3 text-sm text-ink-500">
              <Spinner className="h-4 w-4" /> Translating…
            </div>
          ) : (
            lastTranslated && (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                    {langOf(target).name}
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => (speaking ? stopSpeak() : speak(lastTranslated, target, rate))}
                      className={`rounded-xl p-2 transition active:scale-90 ${speaking ? 'text-teal-500' : 'text-ink-400 hover:text-teal-500'}`}
                      aria-label="Play translation"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={async () => {
                        const ok = await copyText(lastTranslated);
                        if (!ok) setError('Could not copy to clipboard.');
                      }}
                      className="rounded-xl p-2 text-ink-400 transition hover:text-teal-500 active:scale-90"
                      aria-label="Copy"
                    >
                      <CopyIcon />
                    </button>
                    <button
                      onClick={() => shareText(lastTranslated)}
                      className="rounded-xl p-2 text-ink-400 transition hover:text-sky-500 active:scale-90"
                      aria-label="Share"
                    >
                      <ShareIcon />
                    </button>
                    <button
                      onClick={async () => {
                        try {
                          await toggleFavorite({
                            source_text: lastOriginal,
                            translated_text: lastTranslated,
                            source_language: source === 'auto' ? detected ?? 'auto' : source,
                            target_language: target,
                          });
                          setSaved(true);
                        } catch {
                          setError('Could not save to favourites.');
                        }
                      }}
                      className={`rounded-xl p-2 transition active:scale-90 ${saved ? 'text-amber-400' : 'text-ink-400 hover:text-amber-400'}`}
                      aria-label="Save to favourites"
                    >
                      <StarIcon />
                    </button>
                  </div>
                </div>
                <p className="text-2xl font-semibold leading-snug text-ink-900 dark:text-white">{lastTranslated}</p>
                <div className="mt-4 flex items-center gap-2">
                  <span className="text-xs text-ink-400">Speech speed</span>
                  {[0.7, 1, 1.3].map((r) => (
                    <button
                      key={r}
                      onClick={() => updateProfile({ speech_rate: r }).catch(() => undefined)}
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                        Math.abs((profile?.speech_rate ?? 1) - r) < 0.01
                          ? 'bg-teal-500/15 text-teal-600 dark:text-teal-300'
                          : 'text-ink-400 hover:text-ink-600 dark:hover:text-ink-200'
                      }`}
                    >
                      {r === 0.7 ? 'Slow' : r === 1 ? 'Normal' : 'Fast'}
                    </button>
                  ))}
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}

function CopyIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="14" height="14" x="8" y="8" rx="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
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

function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}
