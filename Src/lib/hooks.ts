import { useCallback, useEffect, useRef, useState } from 'react';
import { langOf } from './types';

/* ═══════════════ Speech recognition ═══════════════ */

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export const speechSupported = () => getRecognitionCtor() !== null;

interface UseSpeechOptions {
  lang: string;
  continuous?: boolean;
  onFinal?: (transcript: string) => void;
  onError?: (message: string) => void;
}

export function useSpeech({ lang, continuous = false, onFinal, onError }: UseSpeechOptions) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const onFinalRef = useRef(onFinal);
  const onErrorRef = useRef(onError);
  onFinalRef.current = onFinal;
  onErrorRef.current = onError;
  const stoppedManually = useRef(false);

  const stop = useCallback(() => {
    stoppedManually.current = true;
    recRef.current?.stop();
  }, []);

  const start = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      onErrorRef.current?.(
        'Speech recognition is not supported in this browser. Please use Chrome, Edge or Safari.'
      );
      return;
    }
    if (recRef.current) {
      recRef.current.abort();
      recRef.current = null;
    }
    stoppedManually.current = false;
    const rec = new Ctor();
    rec.lang = langOf(lang).bcp47;
    rec.continuous = continuous;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (e) => {
      let interimText = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        if (result.isFinal) {
          const text = result[0].transcript.trim();
          if (text) onFinalRef.current?.(text);
        } else {
          interimText += result[0].transcript;
        }
      }
      setInterim(interimText);
    };

    rec.onerror = (e) => {
      setListening(false);
      setInterim('');
      if (e.error === 'no-speech') {
        onErrorRef.current?.('I could not hear anything. Please try again.');
      } else if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        onErrorRef.current?.('Microphone access was denied. Please allow it in your browser settings.');
      } else if (e.error !== 'aborted') {
        onErrorRef.current?.('Speech recognition failed. Please try again.');
      }
    };

    rec.onend = () => {
      setListening(false);
      setInterim('');
      if (!stoppedManually.current && continuous) {
        try {
          rec.start();
        } catch {
          /* already started */
        }
      }
    };

    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      onErrorRef.current?.('Could not start the microphone. Please try again.');
    }
  }, [lang, continuous]);

  useEffect(
    () => () => {
      stoppedManually.current = true;
      recRef.current?.abort();
    },
    []
  );

  return { listening, interim, start, stop, supported: speechSupported() };
}

/* ═══════════════ Text to speech ═══════════════ */

export function useTts(defaultRate = 1) {
  const [speaking, setSpeaking] = useState(false);
  const voiceRef = useRef<{ lang: string; rate: number; text: string } | null>(null);

  const speak = useCallback(
    (text: string, langCode: string, rate = defaultRate) => {
      if (!('speechSynthesis' in window) || !text.trim()) return;
      window.speechSynthesis.cancel();
      const bcp47 = langOf(langCode).bcp47;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = bcp47;
      u.rate = rate;
      const voices = window.speechSynthesis.getVoices();
      const voice =
        voices.find((v) => v.lang.replace('_', '-') === bcp47) ??
        voices.find((v) => v.lang.replace('_', '-').startsWith(langCode));
      if (voice) u.voice = voice;
      u.onstart = () => setSpeaking(true);
      u.onend = () => setSpeaking(false);
      u.onerror = () => setSpeaking(false);
      voiceRef.current = { lang: langCode, rate, text };
      window.speechSynthesis.speak(u);
    },
    [defaultRate]
  );

  const stopSpeak = useCallback(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  useEffect(() => () => stopSpeak(), [stopSpeak]);

  return { speaking, speak, stopSpeak };
}

/* ═══════════════ Helpers ═══════════════ */

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export async function shareText(text: string): Promise<void> {
  if (navigator.share) {
    try {
      await navigator.share({ text });
    } catch {
      /* user cancelled */
    }
  } else {
    await copyText(text);
  }
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the file'));
    reader.readAsDataURL(file);
  });
}
