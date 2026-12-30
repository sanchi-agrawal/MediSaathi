// English / हिंदी, using the website's own Hindi copy (copied unchanged into
// src/web/i18n by scripts/sync-web.mjs). translate() follows the website's
// language.ts exactly: only interface copy is translated; medical source text
// (OCR, medicine names, server facts) is never passed through it.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import * as web from '@/web/i18n';
import { mobileHindi } from './mobileHindi';

export type Language = 'en' | 'hi';
const KEY = 'medisaathi.interface-language'; // same key as the website

export const hindi: Record<string, string> = { ...web.baseHindi };
for (const dictionary of web.ORDERED_DICTIONARIES) Object.assign(hindi, dictionary);
// Copy that exists only in the app (reminders, camera, offline planner).
Object.assign(hindi, mobileHindi);

let current: Language = 'en';
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

AsyncStorage.getItem(KEY).then(
  (v) => {
    if (v === 'hi' && current !== 'hi') {
      current = 'hi';
      notify();
    }
  },
  () => {},
);

export function setLanguage(language: Language) {
  current = language;
  AsyncStorage.setItem(KEY, language).catch(() => {});
  notify();
}

export function getLanguage() {
  return current;
}

/** Same behaviour as the website's translate(): exact-match lookup, {0} placeholders, whitespace kept. */
export function translate(text: unknown, values: readonly unknown[] = []): string {
  const source = text == null ? '' : String(text);
  const trimmed = source.trim();
  const copy = current === 'hi' && Object.hasOwn(hindi, trimmed) ? hindi[trimmed] : trimmed;
  const formatted = copy.replace(/\{(\d+)\}/g, (_m, i) => String(values[Number(i)] ?? ''));
  return (source.match(/^\s*/)?.[0] ?? '') + formatted + (source.match(/\s*$/)?.[0] ?? '');
}

/** Website's translateError(): Hindi text for known error categories, the server message in English. */
export function translateError(category: string | undefined, message: string): string {
  if (current === 'en') return message;
  const source = `${category ?? 'api_error'}: ${message}`;
  if (Object.hasOwn(hindi, source.trim())) return translate(source);
  const safe = category && /^[a-z_]{1,64}$/.test(category) ? category : null;
  return (
    (safe && Object.hasOwn(web.errorHindi, safe)
      ? web.errorHindi[safe]
      : 'अनुरोध पूरा नहीं हुआ। कोई नया सफल परिणाम स्वीकार नहीं किया गया। वर्तमान स्थिति जाँचकर अनुमति होने पर फिर प्रयास करें।') +
    (safe ? ` (${safe})` : '')
  );
}

export function useLanguage() {
  const language = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
  );
  return { language, setLanguage, t: translate };
}

/** Website's translateReason(): unknown machine codes are shown as "unresolved signal" in Hindi. */
/** Plain English for the AI reader's uncertainty codes (Hindi comes from the website's workflowHindi). */
const REASON_EN: Record<string, string> = {
  blurred: 'blurred photo',
  glare: 'glare covers the text',
  clipped: 'part of the text is cut off',
  unreadable: 'text not readable',
  unclear_layout: 'unclear text order',
  mixed_content: 'mixed content in the photo',
  unclear_medicine_association: 'unclear which medicine this is for',
  ambiguous_dose: 'dose is ambiguous',
  variable_dose: 'dose varies',
  tapering_instruction: 'tapering dose',
  conflicting_source_text: 'the written text conflicts',
  unsupported_source_value: 'a value is not supported by the written text',
  missing_source_text: 'written text missing',
  dose_not_explicit: 'dose not written explicitly',
  missing_information: 'information is missing',
  duration_range: 'duration written as a range',
  frequency_requires_clarification: 'frequency needs clarification',
  variable_or_tapering_instruction: 'varying or tapering dose',
};

export function translateReason(value: string): string {
  if (current === 'en' && Object.hasOwn(REASON_EN, value)) return REASON_EN[value];
  if (current !== 'hi' || Object.hasOwn(hindi, value)) return translate(value);
  return /^[a-z][a-z0-9_]+$/.test(value) ? `अनसुलझा संकेत (${value})` : value;
}
