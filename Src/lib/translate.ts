import { lookupFrom, lookupTo, normalizePhrase, DICTIONARY } from '@/data/dictionary';

const MYMEMORY_URL = 'https://api.mymemory.translated.net/get';

/* MyMemory expects ISO 639-1 codes; a few of ours need a locale variant. */
const MM_CODES: Record<string, string> = {
  zh: 'zh-CN',
};

function mmCode(code: string): string {
  return MM_CODES[code] ?? code;
}

function splitChunks(text: string, max: number): string[] {
  if (text.length <= max) return [text];
  const chunks: string[] = [];
  let rest = text;
  while (rest.length > max) {
    let cut = -1;
    for (const sep of ['. ', '.\n', '! ', '? ', '\n', ' ']) {
      const idx = rest.lastIndexOf(sep, max);
      if (idx > max * 0.5) {
        cut = idx + sep.length;
        break;
      }
    }
    if (cut <= 0) cut = max;
    chunks.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  if (rest.trim()) chunks.push(rest);
  return chunks;
}

async function myMemoryChunk(chunk: string, langpair: string): Promise<string> {
  const url = `${MYMEMORY_URL}?q=${encodeURIComponent(chunk)}&langpair=${encodeURIComponent(langpair)}`;
  let res: Response;
  try {
    res = await fetch(url);
  } catch {
    throw new Error('Translation failed, check internet');
  }
  if (!res.ok) throw new Error('Translation failed, check internet');

  let data: {
    responseStatus?: number;
    responseData?: { translatedText?: string };
  };
  try {
    data = await res.json();
  } catch {
    throw new Error('Translation failed, check internet');
  }

  const translated = data.responseData?.translatedText;
  if (
    !translated ||
    !translated.trim() ||
    (typeof data.responseStatus === 'number' && data.responseStatus !== 200) ||
    /^MYMEMORY WARNING/i.test(translated)
  ) {
    throw new Error('Translation failed, check internet');
  }
  return translated;
}

export async function translateWithMyMemory(
  text: string,
  source: string,
  target: string
): Promise<string> {
  const langpair = `${source === 'auto' ? 'auto' : mmCode(source)}|${mmCode(target)}`;
  const chunks = splitChunks(text, 450);
  const results: string[] = [];
  for (const chunk of chunks) {
    results.push(await myMemoryChunk(chunk, langpair));
  }
  return results.join(' ');
}

/* ═══════════════ Offline dictionary fallback ═══════════════ */

function wordByWord(text: string, target: string): string | null {
  const words = normalizePhrase(text).split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  const out: string[] = [];
  for (const w of words) {
    const hit = lookupTo(w, target);
    if (!hit) return null;
    out.push(hit);
  }
  return out.join(' ');
}

export function offlineTranslate(text: string, source: string, target: string): string | null {
  const src = source === 'auto' ? 'en' : source;
  if (src === target) return text;
  if (src === 'en') {
    return lookupTo(text, target) ?? wordByWord(text, target);
  }
  if (target === 'en') {
    return lookupFrom(text, src);
  }
  // Non-English pair: match the source value in the dictionary, return the target value.
  const needle = normalizePhrase(text);
  for (const entry of Object.values(DICTIONARY)) {
    const from = entry[src];
    if (from && normalizePhrase(from) === needle) {
      return entry[target] ?? null;
    }
  }
  return null;
}

export interface TranslateResult {
  translation: string;
  offline: boolean;
}

/**
 * Translate via the free MyMemory API (no key). If the network or the service
 * fails, fall back to the built-in offline dictionary. Only throws when both
 * paths fail.
 */
export async function translateText(
  text: string,
  source: string,
  target: string
): Promise<TranslateResult> {
  try {
    const translation = await translateWithMyMemory(text, source, target);
    return { translation, offline: false };
  } catch {
    const fallback = offlineTranslate(text, source, target);
    if (fallback !== null && fallback.trim()) {
      return { translation: fallback, offline: true };
    }
    throw new Error('Translation failed, check internet');
  }
}

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
