import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, PhoneCall, PhoneOff, ShieldCheck, Volume2, Video } from 'lucide-react';
import { translateText, delay } from '@/lib/translate';
import { useApp, useSaveTranslation } from '@/lib/context';
import { langOf } from '@/lib/types';
import { useSpeech, useTts } from '@/lib/hooks';
import { InlineError, LanguageSwapRow, ScreenHeader, Spinner } from '@/components/ui';

interface Caption {
  side: 'me' | 'them';
  original: string;
  translated: string;
}

/**
 * In-app call translation interface. Captions are generated on this device only:
 * the microphone only runs while the user taps "speak", and nothing is recorded
 * or shared without the user pressing a button.
 */
export default function CallTranslatorScreen({ onBack }: { onBack: () => void }) {
  const { profile, canTranslate } = useApp();
  const [myLang, setMyLang] = useState(profile?.native_language ?? 'en');
  const [peerLang, setPeerLang] = useState(profile?.target_language ?? 'es');
  const [inCall, setInCall] = useState(false);
  const [captions, setCaptions] = useState<Caption[]>([]);
  const [activeSide, setActiveSide] = useState<'me' | 'them' | null>(null);
  const [interim, setInterim] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const rate = profile?.speech_rate ?? 1;

  const saveTranslation = useSaveTranslation();
  const { speak, stopSpeak, speaking } = useTts(rate);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!inCall) return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [inCall]);

  const translateCaption = useCallback(
    async (side: 'me' | 'them', text: string) => {
      const from = side === 'me' ? myLang : peerLang;
      const to = side === 'me' ? peerLang : myLang;
      setBusy(true);
      setError(null);
      try {
        if (!canTranslate()) {
          setError('You have used all free translations for today. Go Premium for unlimited translations.');
          return;
        }
        const [res] = await Promise.all([translateText(text, from, to), delay(1000)]);
        setCaptions((c) => [...c, { side, original: text, translated: res.translation }]);
        speak(res.translation, to, rate);
        await saveTranslation({
          source_text: text,
          translated_text: res.translation,
          source_language: from,
          target_language: to,
          detected_language: from === 'auto' ? '' : from,
          feature: 'call',
        });
      } catch {
        setError('Translation failed, check internet');
      } finally {
        setBusy(false);
      }
    },
    [myLang, peerLang, rate, speak, saveTranslation, canTranslate]
  );

  const { start, stop } = useSpeech({
    lang: activeSide === 'them' ? peerLang : myLang,
    continuous: false,
    onFinal: (text) => {
      const side = activeSide ?? 'me';
      setActiveSide(null);
      setInterim('');
      translateCaption(side, text);
    },
    onError: setError,
  });

  const pushToTalk = (side: 'me' | 'them') => {
    stopSpeak();
    setError(null);
    if (busy) return;
    if (activeSide === side) {
      stop();
      setActiveSide(null);
    } else {
      setActiveSide(side);
      start();
    }
  };

  const endCall = () => {
    stop();
    stopSpeak();
    setActiveSide(null);
    setInCall(false);
    setCaptions([]);
    setSeconds(0);
    setError(null);
  };

  useEffect(() => () => stop(), [stop]);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [captions, busy]);

  const mmss = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-28">
      <ScreenHeader icon={<PhoneCall className="h-6 w-6" />} title="Live Call Translator" subtitle="In-app calls with two-way translated captions" onBack={onBack} />

      {!inCall ? (
        <>
          <div className="card mb-5 p-5">
            <p className="mb-1 text-sm font-bold text-ink-900 dark:text-white">Choose languages</p>
            <p className="mb-4 text-xs text-ink-500 dark:text-ink-400">
              You speak one language, the other person speaks the other. Captions appear in both.
            </p>
            <LanguageSwapRow source={myLang} target={peerLang} onSource={setMyLang} onTarget={setPeerLang} onSwap={() => { setMyLang(peerLang); setPeerLang(myLang); }} />
          </div>

          <div className="card mb-5 flex flex-col items-center gap-4 p-8">
            <div className="relative">
              <span className="absolute inset-0 rounded-full bg-teal-500/25 animate-pulse-ring" />
              <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-sky-600 text-white shadow-xl shadow-teal-500/30">
                <Video className="h-10 w-10" />
              </div>
            </div>
            <p className="text-center text-sm text-ink-500 dark:text-ink-400">
              Start an in-app call. Live captions are translated both ways while you talk.
            </p>
            <button
              onClick={() => {
                setInCall(true);
                setSeconds(0);
                setCaptions([]);
              }}
              className="btn-primary px-8 py-3.5"
            >
              <PhoneCall className="h-5 w-5" /> Start call
            </button>
          </div>

          <div className="rounded-3xl border border-ink-200 bg-ink-50 p-4 text-xs leading-relaxed text-ink-500 dark:border-ink-800 dark:bg-ink-900 dark:text-ink-400">
            <p className="mb-1 flex items-center gap-1.5 font-semibold text-ink-700 dark:text-ink-200">
              <ShieldCheck className="h-4 w-4 text-teal-500" /> Privacy first
            </p>
            This app never records or intercepts phone calls. Captions are generated only inside this in-app call,
            only while you press the speak button, and are translated on our secure server.
          </div>
        </>
      ) : (
        <>
          {/* Call UI */}
          <div className="card mb-4 overflow-hidden bg-gradient-to-br from-ink-800 to-ink-950 p-6 text-center text-white">
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-sky-600 text-2xl font-bold shadow-xl">
              {langOf(peerLang).flag}
            </div>
            <p className="text-lg font-bold">In-app call · {langOf(peerLang).name}</p>
            <p className="mt-1 flex items-center justify-center gap-2 text-sm text-teal-300">
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-teal-400" /> Connected · {mmss}
            </p>
            <button
              onClick={endCall}
              className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-rose-600 px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-600/30 transition hover:bg-rose-500 active:scale-95"
            >
              <PhoneOff className="h-5 w-5" /> End call
            </button>
          </div>

          {/* Captions */}
          <div className="card mb-4 max-h-[45vh] space-y-3 overflow-y-auto p-5">
            {captions.length === 0 && !interim && (
              <p className="py-8 text-center text-sm text-ink-400">
                Captions appear here as you speak. Press and hold a button below.
              </p>
            )}
            {captions.map((c, i) => (
              <div key={i} className={`rounded-2xl px-4 py-3 ${c.side === 'me' ? 'bg-teal-50 dark:bg-teal-500/10' : 'bg-sky-50 dark:bg-sky-500/10'}`}>
                <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">{c.side === 'me' ? 'You' : 'Other person'}</p>
                <p className="mt-0.5 text-sm text-ink-600 dark:text-ink-300">{c.original}</p>
                <p className="mt-1 text-base font-semibold text-ink-900 dark:text-white">{c.translated}</p>
              </div>
            ))}
            {interim && (
              <div className="rounded-2xl bg-ink-100 px-4 py-3 dark:bg-ink-800">
                <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">{activeSide === 'me' ? 'You' : 'Other person'} · speaking</p>
                <p className="mt-0.5 text-sm italic text-ink-500 dark:text-ink-400">{interim}…</p>
              </div>
            )}
            {busy && (
              <div className="flex items-center gap-2 text-sm text-ink-500">
                <Spinner className="h-4 w-4" /> Translating caption…
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <InlineError message={error} />

          {/* Push to talk */}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              onClick={() => pushToTalk('me')}
              className={`card flex flex-col items-center gap-2 p-5 transition active:scale-[0.97] ${
                activeSide === 'me' ? 'border-teal-400 ring-2 ring-teal-400/30' : ''
              }`}
            >
              <span className={`flex h-12 w-12 items-center justify-center rounded-full text-white ${activeSide === 'me' ? 'bg-gradient-to-br from-teal-500 to-emerald-600 animate-bounce-slow' : 'bg-ink-400'}`}>
                <Mic className="h-6 w-6" />
              </span>
              <span className="text-sm font-bold text-ink-900 dark:text-white">Speak {langOf(myLang).name}</span>
              <span className="text-[11px] text-ink-400">{activeSide === 'me' ? 'Listening… tap to stop' : 'Tap, then talk'}</span>
            </button>
            <button
              onClick={() => pushToTalk('them')}
              className={`card flex flex-col items-center gap-2 p-5 transition active:scale-[0.97] ${
                activeSide === 'them' ? 'border-sky-400 ring-2 ring-sky-400/30' : ''
              }`}
            >
              <span className={`flex h-12 w-12 items-center justify-center rounded-full text-white ${activeSide === 'them' ? 'bg-gradient-to-br from-sky-500 to-blue-600 animate-bounce-slow' : 'bg-ink-400'}`}>
                <Volume2 className="h-6 w-6" />
              </span>
              <span className="text-sm font-bold text-ink-900 dark:text-white">Other side · {langOf(peerLang).name}</span>
              <span className="text-[11px] text-ink-400">{activeSide === 'them' ? 'Listening… tap to stop' : 'Tap for their speech'}</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
