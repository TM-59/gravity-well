// The observatory's words in English and Japanese (#69). A key with no Japanese entry falls back to
// English, and the element is marked lang="en" so a Japanese page never announces English text as
// Japanese. Each screen moves its words here in its own child of #37 (docs/i18n.md). Nothing is stored.

/** @typedef {'en' | 'ja'} Lang */

/** @type {Record<Lang, Record<string, string>>} */
export const OBS = {
  en: {
    lang: '日本語',
    'lang-label': 'Switch the observatory to Japanese',
    home: 'Gravity Well home',
    mastnote: 'AN ORBITAL MECHANICS OBSERVATORY',
    local: 'LOCAL SIMULATION',
    mute: 'Mute music',
    play: 'Play music',
    'mute-on': 'Music on · N mutes',
    'mute-off': 'Music off · N plays',
    'burst-cleared': 'LEG {n} / 5 CLEARED',
    'burst-matched': 'ON THE RING · ORBIT MATCHED',
    'res-leg': 'LEG {n} / 5 CLEARED',
    'res-reached': 'Leg {n} / 5 reached',
    'res-quay': 'THE ICE RUN · 5 / 5 LEGS FLOWN',
    'res-tank': 'Tank left',
    'res-tows': 'Tows (each one a failure)',
    'res-red': 'In the red',
    'res-clock': 'Mission clock',
    'legend-gauge':
      'Corner gauge: tank (outer, red line) · ring fit (inner) · match error L/T (centre) · legs',
  },
  ja: {
    lang: 'English',
    'lang-label': '観測所を英語に切り替える',
    home: 'Gravity Well のはじめへ',
    mastnote: '軌道力学の観測所',
    local: 'この端末で計算',
    mute: '音楽を消す',
    play: '音楽を流す',
    'mute-on': '音楽あり · N で消す',
    'mute-off': '音楽なし · N で流す',
    'burst-cleared': '区間 {n} / 5 達成',
    'burst-matched': '目標輪に乗った · 軌道が一致',
    'res-leg': '区間 {n} / 5 達成',
    'res-reached': '区間 {n} / 5 に到達',
    'res-quay': '氷の航行 · 5 / 5 区間を飛んだ',
    'res-tank': 'タンクの残り',
    'res-tows': '救援(1 回ごとに失敗)',
    'res-red': '赤の時間',
    'res-clock': '航行の時計',
    'legend-gauge':
      '隅の計器: タンク(外の輪・赤の線)・目標輪との近さ(内の輪)・一致の誤差 L/T(中央)・区間',
  },
};

/** @type {Lang} */
let current = 'en';
/** @type {((lang: Lang) => void)[]} */
const listeners = [];

export const getLang = () => current;

/**
 * The word for `key` in the current language, or the English word when it has no translation yet.
 * @param {string} key
 */
export function obs(key) {
  return OBS[current][key] ?? OBS.en[key] ?? key;
}

/**
 * Whether `key` has its own word in the current language (false: the English fallback is shown).
 * @param {string} key
 */
export const translated = (key) => key in OBS[current];

/**
 * Runs `listener` after every language switch (screens that write their own words redraw them).
 * @param {(lang: Lang) => void} listener
 */
export function onLang(listener) {
  listeners.push(listener);
}

/**
 * Marks `el` lang="en" while the page is Japanese and `english` says its words are still English.
 * @param {HTMLElement} el
 * @param {boolean} english
 */
export function fallback(el, english) {
  if (current === 'en' || !english) el.removeAttribute('lang');
  else el.lang = 'en';
}

/**
 * Words every [data-i18n] element; [data-i18n-aria] sets aria-label. Sections that wait for their own
 * child Issue carry [data-i18n-fallback] and are marked lang="en" while the page is Japanese.
 * @param {ParentNode} root
 */
function paint(root) {
  for (const el of root.querySelectorAll('[data-i18n]')) {
    if (!(el instanceof HTMLElement)) continue;
    const key = el.dataset.i18n ?? '';
    el.textContent = obs(key);
    fallback(el, !translated(key));
  }
  for (const el of root.querySelectorAll('[data-i18n-aria]')) {
    if (el instanceof HTMLElement) el.setAttribute('aria-label', obs(el.dataset.i18nAria ?? ''));
  }
  for (const el of root.querySelectorAll('[data-i18n-fallback]'))
    if (el instanceof HTMLElement) fallback(el, true);
}

/**
 * Switches the observatory to `lang`: html lang, the dictionary words, the fallback marks, then the
 * listeners. Nothing is stored: a reload starts from the ?lang= of the address.
 * @param {Lang} lang
 */
export function setLang(lang) {
  current = lang;
  document.documentElement.lang = lang;
  paint(document);
  for (const listener of listeners) listener(lang);
}

/** The language a page starts in: ?lang=ja, otherwise English. */
export const startLang = () =>
  /** @type {Lang} */ (new URLSearchParams(location.search).get('lang') === 'ja' ? 'ja' : 'en');
