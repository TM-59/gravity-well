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
    'coach-skip': 'Skip',
    'coach-f-turn':
      'Hold A or D (↶ ↷) to turn the nose. The tug turns, but it keeps drifting the same way.',
    'coach-f-burn': 'Hold W (THRUST) to burn. Only a burn changes the velocity arrow (cyan ↗).',
    'coach-f-drift':
      'Let go and coast. The nose and the velocity arrow point different ways; the orbit is computed in C.',
    'coach-f-reset': 'Reset puts the tug back on its first orbit. Try it once.',
    'coach-d-first':
      'Star only here: the moon does not pull. Watch the first impulse stretch the circle into an ellipse.',
    'coach-d-coast': 'Engine off. The tug falls along the ellipse to its farthest point, radius 2.',
    'coach-d-second':
      'The second impulse matches circular speed: a new orbit at radius 2. Both impulses come from the C.',
    'coach-d-reset': 'Reset to watch the two burns again.',
    'coach-v-raise':
      'Hold W (RAISE) until the dashed orbit touches the green ring. S (LOWER) brings it down.',
    'coach-v-coast': 'Let go and coast out to the green ring.',
    'coach-v-match':
      'On the ring, hold M (MATCH) until the orbit is round. M is match; N is the music.',
    'first-red': 'The tank is in the red: every burn now spends ice you were meant to deliver.',
    'first-tow': 'A tow: Lamp Quay sent fuel. It saves the run, and it counts as a failure.',
    'first-drift': 'The engine is dead. A drone with fuel is on its way; wait for it.',
    'coach-close': 'Press the answer to close the conversation and fly on.',
    'coach-choose': 'Two answers: the choice is yours. Nothing picks for you.',
    'lab-pick': 'Pick an experiment: the L4 libration, or a passage through the L1 gateway.',
    'lab-pause': 'The traveller coasts on the C model. Pause it once; the controls never push it.',
    'lab-view':
      'Switch the view to the inertial frame: the same C trajectory, drawn without turning with the pair.',
    'lab-level':
      'Compare the L1 neck: the grey regions use the C you choose; the amber traveller keeps its own C.',
    'lab-stop':
      'The run stopped on its own rule: no step may change C by more than 1e−6, and it ends at 60 T.',
    howto: 'How to play',
    'howto-title': 'How to play',
    'howto-close': 'Close',
    'howto-lead':
      'Each walk-through again, step by step. Practise again shows its cards once more the next time you fly that mode; it never starts, resets or answers anything, and nothing is saved.',
    'howto-read': 'read in this tab',
    'howto-unread': 'not read yet',
    'howto-practise': 'Practise again',
    'howto-lab': 'Open the Lagrange lab: its cards start there',
    'lesson-flight': 'Manual flight · star and moon',
    'lesson-demo': 'Hohmann transfer · star only',
    'lesson-voyage': 'The Ice Run · star only',
    'lesson-lab': 'Lagrange lab · rotating frame',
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
    'coach-skip': '飛ばす',
    'coach-f-turn': 'A か D(↶ ↷)を押し続けて船首を回す。船は回るが、進む向きは変わらない。',
    'coach-f-burn': 'W(噴射)を押し続ける。速度の矢印(青 ↗)を変えるのは噴射だけ。',
    'coach-f-drift': '手を離して慣性で進む。船首と速度の矢印は別の向き。軌道は C が計算する。',
    'coach-f-reset': 'リセットで船は最初の軌道に戻る。1 回試す。',
    'coach-d-first': 'ここは星だけ(月は引かない)。1 回目の噴射で円が楕円に伸びるのを見る。',
    'coach-d-coast': 'エンジンは止まる。船は楕円に沿っていちばん遠い点、半径 2 まで落ちていく。',
    'coach-d-second':
      '2 回目の噴射で円の速さに合わせ、半径 2 の新しい軌道に乗る。2 回とも C の計算。',
    'coach-d-reset': 'リセットすると 2 回の噴射をもう一度見られる。',
    'coach-v-raise': 'W(上げる)を押し続け、点線の軌道を緑の輪に届かせる。S(下げる)で下がる。',
    'coach-v-coast': '手を離して、緑の輪まで慣性で進む。',
    'coach-v-match': '輪の上で M(合わせる)を押し続け、軌道を丸くする。M は合わせる、N は音楽。',
    'first-red': 'タンクが赤に入った。ここからの噴射は、届けるはずの氷を使う。',
    'first-tow': '救援: Lamp Quay が燃料を送った。航行は続くが、失敗として数える。',
    'first-drift': 'エンジンが止まった。燃料を積んだドローンが向かっている。待つ。',
    'coach-close': '答えを押すと会話が閉じ、航行に戻る。',
    'coach-choose': '答えは 2 つ。選ぶのはあなた。何も代わりに選ばない。',
    'lab-pick': '実験を選ぶ: L4 のゆれ(秤動)か、L1 の門を通る道。',
    'lab-pause': '旅人は C のモデルのまま慣性で進む。1 回止めてみる。操作は旅人を押さない。',
    'lab-view': '見方を慣性系に替える: 同じ C の軌道を、2 つの天体と一緒に回らずに描く。',
    'lab-level': 'L1 のくびれを比べる: 灰色の領域は選んだ C、琥珀の旅人は自分の C のまま。',
    'lab-stop': '実行は決まりで止まった: C が 1 歩で 1e−6 より変わる歩みは取らず、60 T で終わる。',
    howto: '遊び方',
    'howto-title': '遊び方',
    'howto-close': '閉じる',
    'howto-lead':
      'それぞれの導入をもう一度、手順ごとに。「もう一度練習」は、次にその航行を選んだ時に札をもう一度出すだけで、何も始めず・戻さず・答えず、何も保存しない。',
    'howto-read': 'このタブで読んだ',
    'howto-unread': 'まだ読んでいない',
    'howto-practise': 'もう一度練習',
    'howto-lab': 'Lagrange の実験室を開く(札はそこで始まる)',
    'lesson-flight': '手動航行 · 星と月',
    'lesson-demo': 'Hohmann の移り方 · 星だけ',
    'lesson-voyage': '氷の航行 · 星だけ',
    'lesson-lab': 'Lagrange の実験室 · 回転座標系',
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
