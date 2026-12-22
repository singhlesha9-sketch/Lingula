import { useCallback, useEffect, useRef, useState } from 'react';
import { Hand, Mic, Square, Users, Volume2 } from 'lucide-react';
import { translateText, delay } from '@/lib/translate';
import { useApp, useSaveTranslation } from '@/lib/context';
import { langOf } from '@/lib/types';
import { useSpeech, useTts } from '@/lib/hooks';
import { InlineError, LanguagePicker, LanguageSwapRow, ScreenHeader, Spinner } from '@/components/ui';

interface Turn {
  speaker: 'A' | 'B';
  original: string;
  translated: string;
}

export default function ConversationScreen({ onBack }: { onBack: () => void }) {
  const { profile, canTranslate } = useApp();
  const [langA, setLangA] = useState(profile?.native_language ?? 'en');
  const [langB, setLangB] = useState(profile?.target_language === langA ? 'es' : profile?.target_language ?? 'es');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [active, setActive] = useState<'A' | 'B' | null>(null);
  const [interim, setInterim] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [handsFree, setHandsFree] = useState(false);
  const rate = profile?.speech_rate ?? 1;

  const saveTranslation = useSaveTranslation();
  const { speak, stopSpeak, speaking } = useTts(rate);
  const bottomRef = useRef<HTMLDivElement>(null);

  const translateTurn = useCallback(
    async (speaker: 'A' | 'B', text: string) => {
      const from = speaker === 'A' ? langA : langB;
      const to = speaker === 'A' ? langB : langA;
      setBusy(true);
      setError(null);
      try {
        if (!canTranslate()) {
          setError('You have used all free translations for today. Go Premium for unlimited translations.');
          return;
        }
        const [res] = await Promise.all([translateText(text, from, to), delay(1000)]);
        setTurns((t) => [...t, { speaker, original: text, translated: res.translation }]);
        speak(res.translation, to, rate);
        await saveTranslation({
          source_text: text,
          translated_text: res.translation,
          source_language: from,
          target_language: to,
          detected_language: from === 'auto' ? '' : from,
          feature: 'conversation',
        });
      } catch {
        setError('Translation failed, check internet');
      } finally {
        setBusy(false);
      }
    },
    [langA, langB, rate, speak, saveTranslation, canTranslate]
  );

  const { start, stop } = useSpeech({
    lang: active === 'B' ? langB : langA,
    continuous: false,
    onFinal: (text) => {
      const speaker = active ?? 'A';
      setInterim('');
      if (handsFree) {
        translateTurn(speaker, text);
      } else {
        setActive(null);
        translateTurn(speaker, text);
      }
    },
    onError: (msg) => {
      setError(msg);
      setHandsFree(false);
    },
  });

  const tapMic = (speaker: 'A' | 'B') => {
    stopSpeak();
    setError(null);
    if (busy) return;
    if (active === speaker) {
      stop();
      setActive(null);
      setHandsFree(false);
    } else {
      setActive(speaker);
      start();
    }
  };

  useEffect(() => () => stop(), [stop]);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns, busy]);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-32">
      <ScreenHeader
        icon={<Users className="h-6 w-6" />}
        title="Conversation Mode"
        subtitle="Two people · two languages · one conversation"
        onBack={onBack}
        right={
          <button
            onClick={() => {
              const next = !handsFree;
              setHandsFree(next);
              if (!next && active) {
                stop();
                setActive(null);
              }
            }}
            className={`rounded-2xl border p-2.5 transition active:scale-90 ${
              handsFree
                ? 'border-teal-400 bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-300'
                : 'border-ink-200 bg-white text-ink-500 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-400'
            }`}
            title="Hands-free mode: keeps listening after each sentence"
            aria-label="Toggle hands-free"
          >
            <Hand className="h-5 w-5" />
          </button>
        }
      />

      <div className="mb-5 card p-4">
        <div className="mb-3 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-ink-400">
          <span>Person A</span>
          <span>Person B</span>
        </div>
        <LanguageSwapRow
          source={langA}
          target={langB}
          onSource={setLangA}
          onTarget={setLangB}
          onSwap={() => {
            setLangA(langB);
            setLangB(langA);
          }}
        />
      </div>

      {/* Transcript */}
      <div className="card mb-5 min-h-[220px] space-y-4 p-5">
        {turns.length === 0 && !interim && !busy && (
          <p className="py-10 text-center text-sm text-ink-400">
            Tap a microphone below and start talking.
            <br />
            Each sentence is translated and read aloud for the other person.
          </p>
        )}
        {turns.map((t, i) => (
          <div key={i} className={`flex flex-col ${t.speaker === 'A' ? 'items-start' : 'items-end'}`}>
            <div
              className={`max-w-[85%] rounded-3xl px-4 py-3 ${
                t.speaker === 'A'
                  ? 'bg-teal-50 text-ink-900 dark:bg-teal-500/10 dark:text-white'
                  : 'bg-sky-50 text-ink-900 dark:bg-sky-500/10 dark:text-white'
              }`}
            >
              <p className="text-base leading-snug">{t.original}</p>
              <p className="mt-2 border-t border-ink-200/60 pt-2 text-base font-semibold leading-snug dark:border-white/10">
                {t.translated}
              </p>
              <button
                onClick={() => (speaking ? stopSpeak() : speak(t.translated, t.speaker === 'A' ? langB : langA, rate))}
                className="mt-2 flex items-center gap-1 text-xs font-medium text-teal-600 dark:text-teal-300"
              >
                <Volume2 className="h-3.5 w-3.5" /> Play
              </button>
            </div>
            <span className="mt-1 px-1 text-[11px] text-ink-400">
              Person {t.speaker} · {langOf(t.speaker === 'A' ? langA : langB).name} → {langOf(t.speaker === 'A' ? langB : langA).name}
            </span>
          </div>
        ))}
        {interim && (
          <div className={`flex ${active === 'A' ? 'justify-start' : 'justify-end'}`}>
            <p className="max-w-[85%] rounded-3xl bg-ink-100 px-4 py-3 text-base italic text-ink-500 dark:bg-ink-800 dark:text-ink-400">
              {interim}…
            </p>
          </div>
        )}
        {busy && (
          <div className="flex items-center gap-2 text-sm text-ink-500">
            <Spinner className="h-4 w-4" /> Translating…
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <InlineError message={error} />

      {/* Dual mics */}
      <div className="fixed inset-x-0 bottom-16 z-20 mx-auto flex max-w-2xl items-center justify-center gap-8 px-6 py-3">
        <MicButton
          label={`Speak ${langOf(langA).name}`}
          langName={langOf(langA).name}
          flag={langOf(langA).flag}
          active={active === 'A'}
          color="teal"
          disabled={busy || (active === 'B' && !!active)}
          onPress={() => tapMic('A')}
        />
        <MicButton
          label={`Speak ${langOf(langB).name}`}
          langName={langOf(langB).name}
          flag={langOf(langB).flag}
          active={active === 'B'}
          color="sky"
          disabled={busy || (active === 'A' && !!active)}
          onPress={() => tapMic('B')}
        />
      </div>
    </div>
  );
}

function MicButton({
  label,
  langName,
  flag,
  active,
  color,
  disabled,
  onPress,
}: {
  label: string;
  langName: string;
  flag: string;
  active: boolean;
  color: 'teal' | 'sky';
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-2">
      <button
        onClick={onPress}
        disabled={disabled}
        aria-label={label}
        className={`relative flex h-20 w-20 items-center justify-center rounded-full text-white shadow-xl transition active:scale-95 disabled:opacity-40 ${
          active
            ? color === 'teal'
              ? 'bg-gradient-to-br from-teal-500 to-emerald-600 shadow-teal-500/40'
              : 'bg-gradient-to-br from-sky-500 to-blue-600 shadow-sky-500/40'
            : 'bg-ink-700 shadow-ink-900/30 dark:bg-ink-800'
        }`}
      >
        {active && <span className="absolute inset-0 rounded-full bg-white/20 animate-pulse-ring" />}
        {active ? <Square className="h-7 w-7" /> : <Mic className="h-8 w-8" />}
      </button>
      <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-ink-600 shadow dark:bg-ink-900 dark:text-ink-300">
        {flag} {langName}
      </span>
    </div>
  );
}
