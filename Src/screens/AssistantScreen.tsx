import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, CheckCircle2, Send, Sparkles, Volume2 } from 'lucide-react';
import { callEdgeFunction } from '@/lib/supabase';
import { useApp } from '@/lib/context';
import { langOf } from '@/lib/types';
import { useSpeech, useTts } from '@/lib/hooks';
import { InlineError, LanguagePicker, Modal, ScreenHeader, Spinner } from '@/components/ui';

interface Msg {
  role: 'user' | 'assistant';
  content: string;
}

const SUGGESTIONS = [
  'How do I order food politely in Japanese?',
  'Correct my sentence: "Yesterday I go to market"',
  'Explain the difference between por and para in Spanish',
  'Teach me 5 greetings in Korean',
];

export default function AssistantScreen({ onBack }: { onBack: () => void }) {
  const { profile, canTranslate } = useApp();
  const [chatLang, setChatLang] = useState(profile?.native_language ?? 'en');
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toolOpen, setToolOpen] = useState<null | 'explain' | 'correct' | 'natural' | 'pronunciation'>(null);
  const [toolInput, setToolInput] = useState('');
  const [toolResult, setToolResult] = useState<Record<string, unknown> | null>(null);
  const [toolBusy, setToolBusy] = useState(false);
  const rate = profile?.speech_rate ?? 1;
  const { speak, stopSpeak, speaking } = useTts(rate);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  const send = useCallback(
    async (text: string) => {
      const clean = text.trim();
      if (!clean || busy) return;
      if (!canTranslate()) {
        setError('You have used all free translations for today. Go Premium for unlimited use.');
        return;
      }
      setDraft('');
      setError(null);
      const next: Msg[] = [...messages, { role: 'user', content: clean }];
      setMessages(next);
      setBusy(true);
      try {
        const res = await callEdgeFunction<{ reply: string }>('ai-translate', {
          mode: 'chat',
          messages: next,
          language: chatLang,
        });
        setMessages((m) => [...m, { role: 'assistant', content: res.reply }]);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'The assistant is unavailable. Please try again.');
      } finally {
        setBusy(false);
      }
    },
    [messages, busy, chatLang, canTranslate]
  );

  const runTool = async (mode: string) => {
    if (!toolInput.trim()) return;
    setToolBusy(true);
    setToolResult(null);
    setError(null);
    try {
      const res = await callEdgeFunction<Record<string, unknown>>('ai-translate', {
        mode,
        text: toolInput.trim(),
        source: chatLang,
        target: profile?.native_language ?? 'en',
        language: chatLang,
        phrase: toolInput.trim(),
      });
      setToolResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The request failed. Please try again.');
    } finally {
      setToolBusy(false);
    }
  };

  const openTool = (tool: 'explain' | 'correct' | 'natural' | 'pronunciation') => {
    setToolOpen(tool);
    setToolInput('');
    setToolResult(null);
    setError(null);
  };

  const toolTitles: Record<string, string> = {
    explain: 'Explain a word',
    correct: 'Grammar check',
    natural: 'Natural sentences',
    pronunciation: 'Pronunciation guide',
  };

  return (
    <div className="mx-auto flex h-[calc(100dvh-4rem)] w-full max-w-2xl flex-col px-4 pb-20">
      <ScreenHeader
        icon={<Sparkles className="h-6 w-6" />}
        title="AI Language Assistant"
        subtitle="Word help · grammar · natural phrases · pronunciation"
        onBack={onBack}
        right={
          <div className="w-36">
            <LanguagePicker value={chatLang} onChange={setChatLang} compact />
          </div>
        }
      />

      {/* Quick tools */}
      <div className="mb-3 grid grid-cols-2 gap-2">
        {(['explain', 'correct', 'natural', 'pronunciation'] as const).map((t) => (
          <button
            key={t}
            onClick={() => openTool(t)}
            className="rounded-2xl border border-ink-200 bg-white px-3 py-2.5 text-xs font-semibold text-ink-700 transition hover:border-fuchsia-400 hover:text-fuchsia-600 active:scale-[0.98] dark:border-ink-700 dark:bg-ink-900 dark:text-ink-200"
          >
            {toolTitles[t]}
          </button>
        ))}
      </div>

      {/* Chat */}
      <div className="card flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="py-6 text-center">
            <Sparkles className="mx-auto mb-3 h-10 w-10 text-fuchsia-500" />
            <p className="text-sm font-semibold text-ink-800 dark:text-ink-100">Ask me anything about languages</p>
            <div className="mt-4 space-y-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="block w-full rounded-2xl border border-ink-200 px-4 py-2.5 text-left text-xs text-ink-600 transition hover:border-fuchsia-400 dark:border-ink-700 dark:text-ink-300"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] whitespace-pre-wrap rounded-3xl px-4 py-3 text-sm leading-relaxed ${
                m.role === 'user'
                  ? 'bg-gradient-to-br from-fuchsia-500 to-rose-600 text-white'
                  : 'bg-ink-100 text-ink-900 dark:bg-ink-800 dark:text-white'
              }`}
            >
              {m.content}
              {m.role === 'assistant' && (
                <button
                  onClick={() => (speaking ? stopSpeak() : speak(m.content, chatLang, rate))}
                  className="mt-2 flex items-center gap-1 text-xs font-medium text-fuchsia-600 dark:text-fuchsia-300"
                >
                  <Volume2 className="h-3.5 w-3.5" /> Read aloud
                </button>
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex items-center gap-2 text-sm text-ink-500">
            <Spinner className="h-4 w-4" /> Thinking…
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="mt-3">
        <InlineError message={error} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
        className="mt-3 flex items-center gap-2"
      >
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`Ask in ${langOf(chatLang).name}…`} className="input flex-1" />
        <button type="submit" disabled={!draft.trim() || busy} className="btn-primary h-12 w-12 rounded-2xl bg-gradient-to-r from-fuchsia-500 to-rose-600 p-0 shadow-fuchsia-500/25" aria-label="Send">
          <Send className="h-5 w-5" />
        </button>
      </form>

      {/* Tool modal */}
      <Modal open={toolOpen !== null} onClose={() => setToolOpen(null)}>
        {toolOpen && (
          <>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-lg font-bold text-ink-900 dark:text-white">
                <BookOpen className="h-5 w-5 text-fuchsia-500" /> {toolTitles[toolOpen]}
              </h3>
              <button onClick={() => setToolOpen(null)} className="rounded-full p-2 text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800" aria-label="Close">
                <XIcon />
              </button>
            </div>
            <textarea
              value={toolInput}
              onChange={(e) => setToolInput(e.target.value)}
              rows={3}
              className="input mb-3 resize-none"
              placeholder={
                toolOpen === 'explain'
                  ? 'Type a word or phrase to explain…'
                  : toolOpen === 'correct'
                    ? 'Paste a sentence to grammar-check…'
                    : toolOpen === 'natural'
                      ? 'Paste a sentence to make it sound natural…'
                      : 'Type a word or sentence for pronunciation help…'
              }
            />
            <button onClick={() => runTool(toolOpen)} disabled={toolBusy || !toolInput.trim()} className="btn-primary w-full bg-gradient-to-r from-fuchsia-500 to-rose-600 shadow-fuchsia-500/25">
              {toolBusy ? <Spinner className="h-5 w-5" /> : 'Run'}
            </button>
            <div className="mt-4">
              <InlineError message={error} />
              {toolBusy && (
                <div className="space-y-2">
                  <div className="skeleton h-4 w-full" />
                  <div className="skeleton h-4 w-2/3" />
                </div>
              )}
              {toolResult && <ToolResult mode={toolOpen} result={toolResult} lang={chatLang} onSpeak={speak} rate={rate} />}
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}

function ToolResult({
  mode,
  result,
  lang,
  onSpeak,
  rate,
}: {
  mode: string;
  result: Record<string, unknown>;
  lang: string;
  onSpeak: (text: string, lang: string, rate: number) => void;
  rate: number;
}) {
  const arr = (v: unknown): string[] => (Array.isArray(v) ? v.map(String).filter(Boolean) : []);
  const str = (v: unknown): string => (typeof v === 'string' ? v : '');

  if (mode === 'explain') {
    const examples = Array.isArray(result.examples) ? (result.examples as Array<{ text?: string; translation?: string }>) : [];
    return (
      <div className="space-y-3 text-sm">
        <div className="flex items-baseline gap-3">
          <p className="text-xl font-bold text-ink-900 dark:text-white">{str(result.word)}</p>
          {str(result.phonetic) && <p className="text-sm text-ink-400">{str(result.phonetic)}</p>}
        </div>
        {str(result.partOfSpeech) && <p className="text-xs font-semibold uppercase tracking-wider text-fuchsia-500">{str(result.partOfSpeech)}</p>}
        <ul className="list-disc space-y-1 pl-5 text-ink-700 dark:text-ink-200">
          {arr(result.meanings).map((m, i) => (
            <li key={i}>{m}</li>
          ))}
        </ul>
        {examples.map((ex, i) => (
          <div key={i} className="rounded-2xl bg-ink-50 p-3 dark:bg-ink-800">
            <p className="font-medium text-ink-800 dark:text-ink-100">{ex.text}</p>
            <p className="text-ink-500 dark:text-ink-400">{ex.translation}</p>
          </div>
        ))}
        {arr(result.synonyms).length > 0 && (
          <p className="text-xs text-ink-400">Similar: {arr(result.synonyms).join(', ')}</p>
        )}
        {str(result.word) && (
          <button onClick={() => onSpeak(str(result.word), lang, rate)} className="btn-ghost w-full">
            <Volume2 className="h-4 w-4" /> Hear it
          </button>
        )}
      </div>
    );
  }

  if (mode === 'correct' || mode === 'natural') {
    const key = mode === 'correct' ? 'corrected' : 'natural';
    const alts = Array.isArray(result.alternatives) ? (result.alternatives as Array<{ text?: string; tone?: string }>) : [];
    return (
      <div className="space-y-3 text-sm">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
          <p className="text-base font-semibold text-ink-900 dark:text-white">{str(result[key])}</p>
        </div>
        {(str(result.explanation) || str(result.note)) && (
          <p className="flex items-start gap-2 text-ink-600 dark:text-ink-300">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
            {str(result.explanation) || str(result.note)}
          </p>
        )}
        {arr(result.notes).map((n, i) => (
          <p key={i} className="text-xs text-ink-500">• {n}</p>
        ))}
        {alts.map((a, i) => (
          <div key={i} className="rounded-2xl bg-ink-50 p-3 dark:bg-ink-800">
            <p className="text-xs font-bold uppercase tracking-wider text-ink-400">{str(a.tone) || 'Option'}</p>
            <p className="mt-0.5 text-ink-800 dark:text-ink-100">{a.text}</p>
          </div>
        ))}
        {str(result[key]) && (
          <button onClick={() => onSpeak(str(result[key]), lang, rate)} className="btn-ghost w-full">
            <Volume2 className="h-4 w-4" /> Hear it
          </button>
        )}
      </div>
    );
  }

  if (mode === 'pronunciation') {
    return (
      <div className="space-y-3 text-sm">
        {str(result.phonetic) && (
          <div className="rounded-2xl bg-ink-50 p-3 dark:bg-ink-800">
            <p className="text-xs font-bold uppercase tracking-wider text-ink-400">IPA</p>
            <p className="text-lg font-semibold text-ink-900 dark:text-white">{str(result.phonetic)}</p>
          </div>
        )}
        {str(result.respelling) && (
          <div className="rounded-2xl bg-ink-50 p-3 dark:bg-ink-800">
            <p className="text-xs font-bold uppercase tracking-wider text-ink-400">Say it like</p>
            <p className="text-lg font-semibold text-ink-900 dark:text-white">{str(result.respelling)}</p>
          </div>
        )}
        {arr(result.tips).map((t, i) => (
          <p key={i} className="flex items-start gap-2 text-ink-600 dark:text-ink-300">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-500" /> {t}
          </p>
        ))}
        <button onClick={() => onSpeak(mode === 'pronunciation' ? str(result.word) || '' : '', lang, rate)} className="hidden" />
      </div>
    );
  }

  return null;
}

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}


