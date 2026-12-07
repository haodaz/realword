// Languages a practice can use (and switch to mid-call). Codes are BCP-47, as
// ConversationRelay and browsers expect.
// ttsProvider/voice: a native voice for the phone line when the default (an English ElevenLabs voice) would sound foreign.
export const LANGUAGES: { code: string; name: string; native: string; words: RegExp; ttsProvider?: string; voice?: string }[] = [
  { code: "en-US", name: "English (US)", native: "English (US)", words: /\benglish\b|英语|英文|英語/i },
  { code: "en-GB", name: "English (UK)", native: "English (UK)", words: /british english/i },
  { code: "ja-JP", name: "Japanese", native: "日本語", words: /\bjapanese\b|日语|日本語|日文/i },
  { code: "es-ES", name: "Spanish", native: "Español", words: /\bspanish\b|español|西班牙语/i },
  { code: "fr-FR", name: "French", native: "Français", words: /\bfrench\b|français|法语/i },
  { code: "ko-KR", name: "Korean", native: "한국어", words: /\bkorean\b|한국어|韩语/i },
  { code: "zh-CN", name: "Chinese (Mandarin)", native: "中文", words: /\b(chinese|mandarin)\b|中文|普通话/i, ttsProvider: "Google", voice: "cmn-CN-Chirp3-HD-Aoede" },
  { code: "de-DE", name: "German", native: "Deutsch", words: /\bgerman\b|deutsch|德语/i },
];

const SWITCH_RE = /\b(switch|change)\b.{0,20}\b(to|into)\b|\b(speak|talk|continue|do this|practi[cs]e)\b.{0,12}\bin\b|切换|换成|改成|改用|用.{0,5}(说|聊|讲)|で話/i;

/** If the caller asks to switch language ("can we switch to Japanese?"), which one. */
export function requestedLanguage(text: string, current: string) {
  if (!SWITCH_RE.test(text)) return null;
  const hit = LANGUAGES.find((l) => l.words.test(text) && l.code !== current);
  return hit ?? null;
}
