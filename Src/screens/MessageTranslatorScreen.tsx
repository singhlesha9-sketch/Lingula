import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageSquareText, Send, Volume2, Copy } from 'lucide-react';
import { supabase, callEdgeFunction } from '@/lib/supabase';
import { useApp } from '@/lib/context';
import { langOf, type ChatMessage } from '@/lib/types';
import { useTts } from '@/lib/hooks';
import { InlineError, LanguagePicker, ScreenHeader, Spinner } from '@/components/ui';

export default function MessageTranslatorScreen({ onBack }: { onBack: () => void }) {
  const { profile, canTranslate } = useApp();
  const [room, setRoom] = useState(`room-${(profile?.user_id ?? 'x').slice(0, 6)}`);
  const [myLang, setMyLang] = useState(profile?.native_language ?? 'en');
  const [peerLang, setPeerLang] = useState(profile?.target_language ?? 'es');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const rate = profile?.speech_rate ?? 1;
  const { speak, stopSpeak, speaking } = useTts(rate);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLoading(true);
    const q = supabase
      .from('chat_messages')
      .select('*')
      .eq('room', room)
      .order('created_at', { ascending: true })
      .limit(100);

    q.then(({ data, error: err }) => {
      if (err) setError('Could not load messages.');
      else setMessages((data as ChatMessage[]) ?? []);
      setLoading(false);
    });

    const channel = supabase
      .channel(`chat-${room}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `room=eq.${room}` },
        (payload) => {
          setMessages((prev) => (prev.some((m) => m.id === payload.new.id) ? prev : [...prev, payload.new as ChatMessage]));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [room]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const send = useCallback(async () => {
    const text = draft.trim();
    if (!text || sending) return;
    if (!canTranslate()) {
      setError('You have used all free translations for today. Go Premium for unlimited translations.');
      return;
    }
    setSending(true);
    setError(null);
    setDraft('');
    try {
      const res = await callEdgeFunction<{ translation: string; detected: string }>('ai-translate', {
        mode: 'translate',
        text,
        source: myLang,
        target: peerLang,
      });
      const { error: insertError } = await supabase.from('chat_messages').insert({
        room,
        display_name: profile?.display_name ?? '',
        original_text: text,
        original_language: myLang,
        translated_text: res.translation,
        translated_language: peerLang,
        detected_language: res.detected,
      });
      if (insertError) throw new Error(insertError.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the message.');
      setDraft(text);
    } finally {
      setSending(false);
    }
  }, [draft, sending, myLang, peerLang, room, profile, canTranslate]);

  const readAloud = (m: ChatMessage) => {
    if (speaking) {
      stopSpeak();
      return;
    }
    const mine = m.user_id === profile?.user_id;
    speak(mine ? m.original_text : m.translated_text || m.original_text, mine ? m.original_language : m.translated_language, rate);
  };

  return (
    <div className="mx-auto flex h-[calc(100dvh-4rem)] w-full max-w-2xl flex-col px-4 pb-20">
      <ScreenHeader icon={<MessageSquareText className="h-6 w-6" />} title="Message Translator" subtitle="Chat across languages — every message translated" onBack={onBack} />

      <div className="card mb-3 grid grid-cols-2 gap-3 p-4">
        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-400">I write in</p>
          <LanguagePicker value={myLang} onChange={setMyLang} compact />
        </div>
        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-400">They read in</p>
          <LanguagePicker value={peerLang} onChange={setPeerLang} compact />
        </div>
      </div>

      <div className="card flex-1 space-y-4 overflow-y-auto p-4">
        {loading ? (
          <div className="flex h-full items-center justify-center text-ink-400">
            <Spinner className="h-6 w-6" />
          </div>
        ) : messages.length === 0 ? (
          <p className="py-12 text-center text-sm text-ink-400">
            No messages yet. Send the first one — it arrives translated in {langOf(peerLang).name}.
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.user_id === profile?.user_id;
            return (
              <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[85%] rounded-3xl px-4 py-3 ${
                    mine
                      ? 'bg-gradient-to-br from-teal-500 to-sky-600 text-white'
                      : 'bg-ink-100 text-ink-900 dark:bg-ink-800 dark:text-white'
                  }`}
                >
                  {!mine && <p className="mb-1 text-[11px] font-bold uppercase tracking-wide opacity-60">{m.display_name || 'Guest'}</p>}
                  <p className="text-base leading-snug">{mine ? m.original_text : m.translated_text || m.original_text}</p>
                  <p className={`mt-1.5 text-xs leading-snug ${mine ? 'text-white/70' : 'text-ink-400'}`}>
                    {mine ? `Translated: ${m.translated_text}` : `Original: ${m.original_text}`}
                  </p>
                </div>
                <div className="mt-1 flex items-center gap-1 px-1">
                  <span className="text-[11px] text-ink-400">
                    {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <button onClick={() => readAloud(m)} className="rounded-lg p-1 text-ink-400 hover:text-teal-500" aria-label="Read aloud">
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                  {mine && (
                    <button
                      onClick={async () => {
                        try {
                          await supabase.from('chat_messages').delete().eq('id', m.id);
                          setMessages((prev) => prev.filter((x) => x.id !== m.id));
                        } catch {
                          setError('Could not delete the message.');
                        }
                      }}
                      className="rounded-lg p-1 text-ink-400 hover:text-rose-500"
                      aria-label="Delete message"
                    >
                      <DeleteIcon />
                    </button>
                  )}
                  <button
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(mine ? m.original_text : m.translated_text || m.original_text);
                      } catch {
                        setError('Could not copy.');
                      }
                    }}
                    className="rounded-lg p-1 text-ink-400 hover:text-teal-500"
                    aria-label="Copy"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="mt-3">
        <InlineError message={error} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="mt-3 flex items-center gap-2"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Message in ${langOf(myLang).name}…`}
          className="input flex-1"
        />
        <button type="submit" disabled={!draft.trim() || sending} className="btn-primary h-12 w-12 rounded-2xl p-0" aria-label="Send">
          {sending ? <Spinner className="h-5 w-5" /> : <Send className="h-5 w-5" />}
        </button>
      </form>
    </div>
  );
}

function DeleteIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  );
}
