import { useCallback, useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Download, Mic, RefreshCw, Trash2, Volume2, WifiOff } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { translateText } from '@/lib/translate';
import { DICTIONARY } from '@/data/dictionary';
import { useApp } from '@/lib/context';
import { LANGUAGES, langOf, type VocabItem } from '@/lib/types';
import { useSpeech, useTts } from '@/lib/hooks';
import { EmptyState, InlineError, LanguagePicker, Modal, ScreenHeader, Spinner } from '@/components/ui';

interface LearnWord {
  word: string;
  translation: string;
  example: string;
  exampleTranslation: string;
}

const PREMIUM_PACK_CODES = ['hi', 'te', 'ta', 'kn', 'ml', 'zh', 'ar', 'ru'];

export default function LearnScreen({ onBack }: { onBack: () => void }) {
  const { profile, canTranslate } = useApp();
  const [learnLang, setLearnLang] = useState(profile?.target_language ?? 'es');
  const [tab, setTab] = useState<'daily' | 'practice' | 'packs'>('daily');
  const [words, setWords] = useState<LearnWord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [myVocab, setMyVocab] = useState<VocabItem[]>([]);
  const rate = profile?.speech_rate ?? 1;
  const { speak, stopSpeak, speaking } = useTts(rate);

  const native = profile?.native_language ?? 'en';
  const premium = profile?.premium ?? false;

  const loadDaily = useCallback(async () => {
    setLoading(true);
    setError(null);
    setWords([]);
    try {
      const entryList = Object.entries(DICTIONARY);
      const total = entryList.length;
      const offset = Math.floor(Math.random() * total);
      const picks: LearnWord[] = [];
      for (let i = 0; i < Math.min(6, total); i++) {
        const [english, translations] = entryList[(offset + i) % total];
        const target = translations[learnLang];
        if (!target) continue;
        picks.push({
          word: target,
          translation: english,
          example: learnLang === 'en' ? english : target,
          exampleTranslation: english,
        });
      }
      if (picks.length === 0) {
        setError(`Daily words are not yet available in ${langOf(learnLang).name}. Try another language.`);
        return;
      }
      await new Promise((r) => setTimeout(r, 1000));
      setWords(picks);
    } catch {
      setError('Could not load today’s vocabulary. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [learnLang, native, premium]);

  useEffect(() => {
    if (tab === 'daily' && words.length === 0 && !loading) loadDaily();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const saveWord = async (w: LearnWord) => {
    setError(null);
    const { error: err } = await supabase.from('vocabulary').insert({
      word: w.word,
      translation: w.translation,
      example: w.example,
      example_translation: w.exampleTranslation,
      language: learnLang,
      native_language: native,
    });
    if (err) {
      if (err.code === '23505') setError('That word is already in your vocabulary.');
      else setError('Could not save the word. Please try again.');
      return;
    }
    setSavedIds((s) => [...s, w.word]);
    setMyVocab((v) => [
      {
        id: `local-${w.word}`,
        word: w.word,
        translation: w.translation,
        example: w.example,
        example_translation: w.exampleTranslation,
        language: learnLang,
        native_language: native,
        created_at: new Date().toISOString(),
      },
      ...v,
    ]);
  };

  const loadVocab = useCallback(async () => {
    const { data, error: err } = await supabase
      .from('vocabulary')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (err) setError('Could not load your saved words.');
    else setMyVocab((data as VocabItem[]) ?? []);
  }, []);

  useEffect(() => {
    if (tab === 'practice') loadVocab();
  }, [tab, loadVocab]);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-28">
      <ScreenHeader icon={<BookOpen className="h-6 w-6" />} title="Learn & Practise" subtitle="Daily vocabulary · pronunciation · offline packs" onBack={onBack} />

      <div className="mb-5 flex items-center gap-2">
        <div className="flex-1">
          <LanguagePicker value={learnLang} onChange={(c) => { setLearnLang(c); setWords([]); }} label="Learn language" />
        </div>
        {tab === 'daily' && (
          <button onClick={loadDaily} disabled={loading} className="btn-ghost h-[46px] px-4" aria-label="Refresh words">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        )}
      </div>

      <div className="mb-5 flex rounded-2xl bg-ink-100 p-1 text-sm font-semibold dark:bg-ink-800">
        {(
          [
            ['daily', 'Daily words'],
            ['practice', 'My words'],
            ['packs', 'Offline packs'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex-1 rounded-xl py-2.5 transition ${tab === id ? 'bg-white text-ink-900 shadow dark:bg-ink-900 dark:text-white' : 'text-ink-500 dark:text-ink-400'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'daily' && (
        <>
          <InlineError message={error} />
          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="skeleton h-24 w-full" />
              ))}
            </div>
          ) : words.length > 0 ? (
            <div className="space-y-3">
              {words.map((w) => (
                <div key={w.word} className="card p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xl font-bold text-ink-900 dark:text-white">{w.word}</p>
                      <p className="text-sm text-teal-600 dark:text-teal-300">{w.translation}</p>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <button
                        onClick={() => (speaking ? stopSpeak() : speak(w.word, learnLang, rate))}
                        className="rounded-xl p-2 text-ink-400 hover:text-teal-500"
                        aria-label={`Hear ${w.word}`}
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => saveWord(w)}
                        disabled={savedIds.includes(w.word)}
                        className={`rounded-xl p-2 transition ${savedIds.includes(w.word) ? 'text-emerald-500' : 'text-ink-400 hover:text-emerald-500'}`}
                        aria-label="Save word"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 rounded-2xl bg-ink-50 p-3 text-sm dark:bg-ink-800/70">
                    <p className="text-ink-800 dark:text-ink-100">{w.example}</p>
                    <p className="text-ink-500 dark:text-ink-400">{w.exampleTranslation}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </>
      )}

      {tab === 'practice' && (
        <PracticeTab
          words={myVocab}
          language={learnLang}
          rate={rate}
          speak={speak}
          stopSpeak={stopSpeak}
          speaking={speaking}
          onError={setError}
        />
      )}

      {tab === 'packs' && <OfflinePacks premium={premium} langCode={learnLang} />}
    </div>
  );
}

/* ═══════════════ Pronunciation practice ═══════════════ */

function PracticeTab({
  words,
  language,
  rate,
  speak,
  stopSpeak,
  speaking,
  onError,
}: {
  words: VocabItem[];
  language: string;
  rate: number;
  speak: (t: string, l: string, r: number) => void;
  stopSpeak: () => void;
  speaking: boolean;
  onError: (m: string | null) => void;
}) {
  const [activeWord, setActiveWord] = useState<VocabItem | null>(null);
  const [score, setScore] = useState<{ score: number; feedback: string; missed: string[] } | null>(null);
  const [checking, setChecking] = useState(false);

  const { listening, start, stop } = useSpeech({
    lang: language,
    onFinal: async (transcript) => {
      if (!activeWord) return;
      setChecking(true);
      try {
        const res = await callEdgeFunction<{ score: number; feedback: string; missed: string[] }>('ai-translate', {
          mode: 'check_pronunciation',
          text: transcript,
          phrase: activeWord.word,
          language,
        });
        setScore(res);
      } catch (err) {
        onError(err instanceof Error ? err.message : 'Could not check the pronunciation.');
      } finally {
        setChecking(false);
      }
    },
    onError,
  });

  if (words.length === 0) {
    return <EmptyState icon={<BookOpen className="h-8 w-8" />} title="No saved words yet" hint="Save words from the Daily words tab, then practise saying them here." />;
  }

  return (
    <div className="space-y-3">
      <InlineError message={null} />
      {activeWord && (
        <div className="card border-teal-300 p-5 dark:border-teal-500/40">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">Say this in {langOf(language).name}</p>
          <p className="mt-1 text-2xl font-bold text-ink-900 dark:text-white">{activeWord.word}</p>
          <p className="text-sm text-ink-500 dark:text-ink-400">{activeWord.translation}</p>
          <div className="mt-4 flex items-center gap-2">
            <button
              onClick={() => {
                onError(null);
                setScore(null);
                if (listening) {
                  stop();
                } else {
                  start();
                }
              }}
              className={`btn-primary flex-1 ${listening ? 'from-rose-500 to-red-600' : ''}`}
            >
              <Mic className="h-4 w-4" /> {listening ? 'Stop' : 'Try it'}
            </button>
            <button onClick={() => (speaking ? stopSpeak() : speak(activeWord.word, language, rate))} className="btn-ghost h-[46px] px-4" aria-label="Hear example">
              <Volume2 className="h-4 w-4" />
            </button>
            <button onClick={() => { setActiveWord(null); setScore(null); }} className="btn-ghost h-[46px] px-4">
              Close
            </button>
          </div>
          {listening && <p className="mt-3 text-center text-xs text-teal-600 dark:text-teal-300">Listening… speak now</p>}
          {checking && (
            <p className="mt-3 flex items-center justify-center gap-2 text-xs text-ink-500">
              <Spinner className="h-3.5 w-3.5" /> Checking your pronunciation…
            </p>
          )}
          {score && (
            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
              <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-300">{score.score}%</p>
              <p className="mt-1 text-sm text-ink-700 dark:text-ink-200">{score.feedback}</p>
              {score.missed?.length > 0 && (
                <p className="mt-1 text-xs text-ink-500">Practice: {score.missed.join(', ')}</p>
              )}
            </div>
          )}
        </div>
      )}
      {words.map((w) => (
        <button
          key={w.id}
          onClick={() => {
            setActiveWord(w);
            setScore(null);
          }}
          className="card flex w-full items-center justify-between p-4 text-left transition hover:border-teal-300 active:scale-[0.99]"
        >
          <span>
            <span className="block font-bold text-ink-900 dark:text-white">{w.word}</span>
            <span className="block text-sm text-ink-500 dark:text-ink-400">{w.translation}</span>
          </span>
          <Mic className="h-4 w-4 text-teal-500" />
        </button>
      ))}
    </div>
  );
}

/* ═══════════════ Offline packs ═══════════════ */

function OfflinePacks({ premium, langCode }: { premium: boolean; langCode: string }) {
  const [downloaded, setDownloaded] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('lingua-packs') ?? '[]');
    } catch {
      return [];
    }
  });
  const [notice, setNotice] = useState<string | null>(null);

  const persist = (codes: string[]) => {
    setDownloaded(codes);
    localStorage.setItem('lingua-packs', JSON.stringify(codes));
  };

  const toggle = (code: string) => {
    if (downloaded.includes(code)) {
      persist(downloaded.filter((c) => c !== code));
    } else {
      if (PREMIUM_PACK_CODES.includes(code) && !premium) {
        setNotice('That pack is part of Premium. Upgrade on the Profile screen to unlock it.');
        return;
      }
      persist([...downloaded, code]);
      setNotice('Pack prepared. Offline model files are delivered with the native app build — on the web preview the pack is registered but translation still requires a connection.');
    }
  };

  return (
    <div>
      <div className="mb-4 rounded-3xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
        <p className="mb-1 flex items-center gap-1.5 font-bold">
          <WifiOff className="h-4 w-4" /> Honest status
        </p>
        Offline translation needs on-device language models, which ship with the native Android/iOS builds
        (Marvia / ML Kit style). Here you can already manage which packs your device will carry.
      </div>
      <div className="mb-4">{notice && <InlineError message={notice} />}</div>
      <div className="space-y-2">
        {LANGUAGES.map((l) => {
          const isPremium = PREMIUM_PACK_CODES.includes(l.code);
          const has = downloaded.includes(l.code);
          return (
            <div key={l.code} className="card flex items-center gap-3 p-4">
              <span className="text-xl">{l.flag}</span>
              <div className="flex-1">
                <p className="text-sm font-bold text-ink-900 dark:text-white">
                  {l.name} {isPremium && !premium && <span className="ml-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-600">Premium</span>}
                </p>
                <p className="text-xs text-ink-500 dark:text-ink-400">{has ? 'Downloaded for offline use' : 'Available to download'}</p>
              </div>
              <button onClick={() => toggle(l.code)} className={has ? 'btn-ghost text-xs' : 'btn-primary px-4 py-2 text-xs'}>
                {has ? (
                  <>
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" /> Download
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
