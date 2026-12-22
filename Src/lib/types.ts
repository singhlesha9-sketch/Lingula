export type Tab =
  | 'home'
  | 'voice'
  | 'call'
  | 'messages'
  | 'text'
  | 'camera'
  | 'conversation'
  | 'assistant'
  | 'history'
  | 'learn'
  | 'profile';

export interface Language {
  code: string;
  name: string;
  native: string;
  flag: string;
  bcp47: string;
}

export const LANGUAGES: Language[] = [
  { code: 'en', name: 'English', native: 'English', flag: '🇬🇧', bcp47: 'en-US' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', flag: '🇮🇳', bcp47: 'hi-IN' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', flag: '🇮🇳', bcp47: 'te-IN' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', flag: '🇮🇳', bcp47: 'ta-IN' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', flag: '🇮🇳', bcp47: 'kn-IN' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', flag: '🇮🇳', bcp47: 'ml-IN' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', flag: '🇧🇩', bcp47: 'bn-BD' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', flag: '🇮🇳', bcp47: 'mr-IN' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', flag: '🇮🇳', bcp47: 'gu-IN' },
  { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', flag: '🇮🇳', bcp47: 'pa-IN' },
  { code: 'es', name: 'Spanish', native: 'Español', flag: '🇪🇸', bcp47: 'es-ES' },
  { code: 'fr', name: 'French', native: 'Français', flag: '🇫🇷', bcp47: 'fr-FR' },
  { code: 'de', name: 'German', native: 'Deutsch', flag: '🇩🇪', bcp47: 'de-DE' },
  { code: 'ja', name: 'Japanese', native: '日本語', flag: '🇯🇵', bcp47: 'ja-JP' },
  { code: 'zh', name: 'Chinese', native: '中文', flag: '🇨🇳', bcp47: 'zh-CN' },
  { code: 'ko', name: 'Korean', native: '한국어', flag: '🇰🇷', bcp47: 'ko-KR' },
  { code: 'ar', name: 'Arabic', native: 'العربية', flag: '🇸🇦', bcp47: 'ar-SA' },
  { code: 'pt', name: 'Portuguese', native: 'Português', flag: '🇧🇷', bcp47: 'pt-BR' },
  { code: 'ru', name: 'Russian', native: 'Русский', flag: '🇷🇺', bcp47: 'ru-RU' },
  { code: 'it', name: 'Italian', native: 'Italiano', flag: '🇮🇹', bcp47: 'it-IT' },
];

export const AUTO_LANGUAGE: Language = {
  code: 'auto',
  name: 'Detect language',
  native: 'Automatic',
  flag: '🌐',
  bcp47: 'en-US',
};

export function langOf(code: string): Language {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}

export interface HistoryItem {
  id: string;
  source_text: string;
  translated_text: string;
  source_language: string;
  target_language: string;
  detected_language: string;
  feature: string;
  created_at: string;
}

export interface FavoriteItem {
  id: string;
  source_text: string;
  translated_text: string;
  source_language: string;
  target_language: string;
  created_at: string;
}

export interface VocabItem {
  id: string;
  word: string;
  translation: string;
  example: string;
  example_translation: string;
  language: string;
  native_language: string;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  room: string;
  user_id: string;
  display_name: string;
  original_text: string;
  original_language: string;
  translated_text: string;
  translated_language: string;
  detected_language: string;
  created_at: string;
}

export interface Profile {
  id: string;
  user_id: string;
  email: string;
  display_name: string;
  native_language: string;
  source_language: string;
  target_language: string;
  theme: string;
  speech_rate: number;
  premium: boolean;
  free_translations_used: number;
  free_translations_reset_at: string;
}

export const FREE_TIER_LIMIT = 15;
