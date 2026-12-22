import { useRef, useState } from 'react';
import { Camera, Image as ImageIcon, ScanLine, Volume2, Copy, Share2 } from 'lucide-react';
import { callEdgeFunction } from '@/lib/supabase';
import { useApp, useSaveTranslation, useToggleFavorite } from '@/lib/context';
import { langOf } from '@/lib/types';
import { fileToBase64, useTts } from '@/lib/hooks';
import { EmptyState, InlineError, LanguagePicker, ScreenHeader, Spinner } from '@/components/ui';

export default function CameraTranslatorScreen({ onBack }: { onBack: () => void }) {
  const { profile, canTranslate } = useApp();
  const [target, setTarget] = useState(profile?.target_language ?? 'en');
  const [preview, setPreview] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState('image/jpeg');
  const [raw, setRaw] = useState<string | null>(null);
  const [translated, setTranslated] = useState<string | null>(null);
  const [detected, setDetected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const rate = profile?.speech_rate ?? 1;

  const saveTranslation = useSaveTranslation();
  const toggleFavorite = useToggleFavorite();
  const { speak, stopSpeak, speaking } = useTts(rate);

  const pick = async (file: File | undefined | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('That image is too large. Please pick one under 8 MB.');
      return;
    }
    setError(null);
    stopSpeak();
    const dataUrl = await fileToBase64(file);
    setPreview(dataUrl);
    setRaw(null);
    setTranslated(null);
    setDetected(null);
    setMimeType(file.type);
    await translateImage(dataUrl, file.type);
  };

  const translateImage = async (dataUrl: string, type: string) => {
    if (!canTranslate()) {
      setError('You have used all free translations for today. Go Premium for unlimited translations.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await callEdgeFunction<{ text: string; translation: string; detected: string }>('ocr', {
        image: dataUrl,
        mimeType: type,
        target,
      });
      if (!res.text.trim() && !res.translation.trim()) {
        setError('No readable text found in this image. Try a clearer, closer photo.');
      }
      setRaw(res.text);
      setTranslated(res.translation);
      setDetected(res.detected);
      await saveTranslation({
        source_text: res.text || '(image)',
        translated_text: res.translation,
        source_language: res.detected || 'auto',
        target_language: target,
        detected_language: res.detected,
        feature: 'camera',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read the image. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-28">
      <ScreenHeader icon={<Camera className="h-6 w-6" />} title="Camera Translator" subtitle="Menus, signboards, documents — translated instantly" onBack={onBack} />

      <div className="mb-5 max-w-[220px]">
        <LanguagePicker value={target} onChange={(c) => { setTarget(c); }} label="Translate into" />
      </div>

      <div className="card overflow-hidden">
        <div className="relative flex aspect-[4/3] items-center justify-center bg-ink-100 dark:bg-ink-800/60">
          {preview ? (
            <>
              <img src={preview} alt="Selected" className="h-full w-full object-contain" />
              {busy && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink-950/60 text-white backdrop-blur-sm">
                  <ScanLine className="h-10 w-10 animate-bounce" />
                  <Spinner className="h-6 w-6" />
                  <p className="text-sm font-medium">Reading & translating…</p>
                </div>
              )}
            </>
          ) : (
            <div className="p-8 text-center text-ink-400">
              <Camera className="mx-auto mb-3 h-12 w-12" />
              <p className="text-sm">Take a photo or choose an image to translate its text</p>
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 p-4">
          <button onClick={() => cameraInputRef.current?.click()} className="btn-primary">
            <Camera className="h-4 w-4" /> Camera
          </button>
          <button onClick={() => galleryInputRef.current?.click()} className="btn-ghost">
            <ImageIcon className="h-4 w-4" /> Gallery
          </button>
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              pick(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              pick(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      <div className="mt-4">
        <InlineError message={error} />
      </div>

      {translated !== null && (
        <div className="mt-4 space-y-4 animate-fade-up">
          {raw?.trim() && (
            <div className="card p-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">
                Recognised text{detected && detected !== 'unknown' ? ` · ${langOf(detected).name}` : ''}
              </p>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-700 dark:text-ink-200">{raw}</p>
            </div>
          )}
          <div className="card bg-gradient-to-br from-teal-500 to-sky-700 p-5 text-white">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-white/70">
                Translation · {langOf(target).name}
              </p>
              <div className="flex items-center gap-1 text-white/80">
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(translated);
                    } catch {
                      setError('Could not copy.');
                    }
                  }}
                  className="rounded-xl p-2 transition hover:bg-white/10 active:scale-90"
                  aria-label="Copy"
                >
                  <Copy className="h-4 w-4" />
                </button>
                <button
                  onClick={() => (speaking ? stopSpeak() : speak(translated, target, rate))}
                  className="rounded-xl p-2 transition hover:bg-white/10 active:scale-90"
                  aria-label="Listen"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
                <button
                  onClick={async () => {
                    try {
                      await toggleFavorite({
                        source_text: raw || '(image)',
                        translated_text: translated,
                        source_language: detected || 'auto',
                        target_language: target,
                      });
                    } catch {
                      setError('Could not save to favourites.');
                    }
                  }}
                  className="rounded-xl p-2 transition hover:bg-white/10 active:scale-90"
                  aria-label="Save to favourites"
                >
                  <StarIcon />
                </button>
                <button
                  onClick={() => {
                    if (navigator.share) navigator.share({ text: translated }).catch(() => undefined);
                    else navigator.clipboard.writeText(translated).catch(() => undefined);
                  }}
                  className="rounded-xl p-2 transition hover:bg-white/10 active:scale-90"
                  aria-label="Share"
                >
                  <Share2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            <p className="whitespace-pre-wrap text-lg font-medium leading-relaxed">{translated || '—'}</p>
          </div>
        </div>
      )}

      {!preview && !busy && (
        <EmptyState
          icon={<ScanLine className="h-8 w-8" />}
          title="Scan anything"
          hint="Menus, signboards, documents and labels in 20+ languages."
        />
      )}
    </div>
  );
}

function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}
