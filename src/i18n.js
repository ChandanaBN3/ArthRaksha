// ArthRaksha Internationalization (i18n)
// Supports: English (en), Hindi (hi), Kannada (kn), Tamil (ta), Telugu (te)

import { en } from './locales/en.js'
import { hi } from './locales/hi.js'
import { kn } from './locales/kn.js'
import { ta } from './locales/ta.js'
import { te } from './locales/te.js'

export const translations = {
  en,
  hi,
  kn,
  ta,
  te,
}

/**
 * Translate a key to the given language, falling back to English.
 * Supports optional interpolation parameter object, e.g. { count: 5 }.
 * @param {string} key - The translation key
 * @param {string} lang - Language code (en, hi, kn, ta, te)
 * @param {Object} [params] - Key-value map for parameter replacements
 * @returns {string} The translated string
 */
export function t(key, lang = 'en', params = null) {
  const langData = translations[lang] || translations['en']
  let str = langData[key] ?? translations['en']?.[key] ?? key
  if (params && typeof str === 'string') {
    Object.entries(params).forEach(([k, v]) => {
      str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), v)
    })
  }
  return str
}

export const LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
]
