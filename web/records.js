// Records catalog, independent persistence, redacted view model, modal overlay, and 5-stage hero
// progression for Gravity Well. Pure geometric inline SVG icons (no emoji).
import { OBS } from './i18n.js';

export const RECORDS_KEY = 'gravity-well.collection.v1';
export const TITLE_STAGE_COUNT = 5;

/** @typedef {'en' | 'ja'} Lang */
/** @typedef {'scenes' | 'endings' | 'routes' | 'feats'} ShelfId */
/** @typedef {'beacon' | 'quay' | 'buoy' | 'orbit'} IconKind */

/**
 * @typedef {object} RecordDef
 * @property {string} id
 * @property {ShelfId} shelf
 * @property {IconKind} icon
 * @property {boolean} spoiler
 */

/**
 * @typedef {object} RecordsState
 * @property {Set<string>} unlocked
 * @property {Set<string>} unseen
 * @property {string[]} unknown
 */

/** @type {readonly { id: ShelfId; titleKey: string }[]} */
export const SHELVES = [
  { id: 'scenes', titleKey: 'rec-shelf-scenes' },
  { id: 'endings', titleKey: 'rec-shelf-endings' },
  { id: 'routes', titleKey: 'rec-shelf-routes' },
  { id: 'feats', titleKey: 'rec-shelf-feats' },
];

/** @type {readonly RecordDef[]} */
export const ITEMS = [
  { id: 'scene.dock', shelf: 'scenes', icon: 'beacon', spoiler: false },
  { id: 'scene.route', shelf: 'scenes', icon: 'beacon', spoiler: false },
  { id: 'scene.beacon', shelf: 'scenes', icon: 'beacon', spoiler: false },
  { id: 'scene.flare', shelf: 'scenes', icon: 'beacon', spoiler: true },
  { id: 'scene.ilse', shelf: 'scenes', icon: 'beacon', spoiler: true },
  { id: 'scene.silence', shelf: 'scenes', icon: 'beacon', spoiler: true },
  { id: 'scene.quay', shelf: 'scenes', icon: 'beacon', spoiler: false },
  { id: 'ending.turned', shelf: 'endings', icon: 'quay', spoiler: false },
  { id: 'ending.held', shelf: 'endings', icon: 'quay', spoiler: false },
  { id: 'route.lark', shelf: 'routes', icon: 'buoy', spoiler: false },
  { id: 'route.wick', shelf: 'routes', icon: 'buoy', spoiler: false },
  { id: 'feat.first_leg', shelf: 'feats', icon: 'orbit', spoiler: false },
  { id: 'feat.clean_run', shelf: 'feats', icon: 'orbit', spoiler: false },
  { id: 'feat.hohmann', shelf: 'feats', icon: 'orbit', spoiler: false },
  { id: 'feat.manual_burn', shelf: 'feats', icon: 'orbit', spoiler: false },
];

const KNOWN_IDS = new Set(ITEMS.map((item) => item.id));

/**
 * @param {Lang} lang
 * @param {string} key
 * @returns {string}
 */
function word(lang, key) {
  return OBS[lang][key] ?? OBS.en[key] ?? key;
}

/** @returns {RecordsState} */
export function createRecordsState() {
  return { unlocked: new Set(), unseen: new Set(), unknown: [] };
}

/**
 * @param {string | null | undefined} raw
 * @returns {RecordsState}
 */
export function parseRecords(raw) {
  const state = createRecordsState();
  if (!raw) return state;
  /** @type {unknown} */
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return state;
  }
  if (!parsed || typeof parsed !== 'object') return state;
  const obj = /** @type {{ unlocked?: unknown; unseen?: unknown }} */ (parsed);
  if (Array.isArray(obj.unlocked)) {
    for (const id of obj.unlocked) {
      if (typeof id !== 'string') continue;
      if (KNOWN_IDS.has(id)) state.unlocked.add(id);
      else if (!state.unknown.includes(id)) state.unknown.push(id);
    }
  }
  if (Array.isArray(obj.unseen)) {
    for (const id of obj.unseen) {
      if (typeof id === 'string' && state.unlocked.has(id)) state.unseen.add(id);
    }
  }
  return state;
}

/**
 * @param {RecordsState} state
 * @returns {string}
 */
export function encodeRecords(state) {
  return JSON.stringify({
    v: 1,
    unlocked: [...state.unlocked, ...state.unknown],
    unseen: [...state.unseen],
  });
}

/**
 * @param {RecordsState} state
 * @param {string[]} ids
 * @returns {boolean}
 */
export function unlockIds(state, ids) {
  let changed = false;
  for (const id of ids) {
    if (!KNOWN_IDS.has(id) || state.unlocked.has(id)) continue;
    state.unlocked.add(id);
    state.unseen.add(id);
    changed = true;
  }
  return changed;
}

/**
 * @param {RecordsState} state
 * @returns {boolean}
 */
export function markViewed(state) {
  if (state.unseen.size === 0) return false;
  state.unseen.clear();
  return true;
}

/**
 * @param {RecordsState} state
 * @returns {number}
 */
export function completionPercent(state) {
  const total = ITEMS.length;
  if (total === 0) return 0;
  const got = state.unlocked.size;
  if (got >= total) return 100;
  return Math.min(99, Math.floor((got * 100) / total));
}

/**
 * Computes the 5-stage evolving title hero index (0..4) strictly from collection state.
 * @param {RecordsState} state
 * @returns {number}
 */
export function titleStage(state) {
  const pct = completionPercent(state);
  const u = state.unlocked;
  if (u.has('ending.turned') || u.has('ending.held') || pct >= 85) return 4;
  if (u.has('scene.flare') || u.has('scene.ilse') || u.has('scene.silence') || pct >= 55) return 3;
  if (u.has('scene.beacon') || u.has('route.lark') || u.has('route.wick') || pct >= 25) return 2;
  if (u.size >= 1) return 1;
  return 0;
}

/**
 * @param {number} stage
 * @returns {string}
 */
export function titleStageAsset(stage) {
  const clamped = Math.max(0, Math.min(TITLE_STAGE_COUNT - 1, Math.floor(stage)));
  return `art/title-stage-${clamped}.jpg`;
}

/**
 * Observes The Ice Run state.
 * @param {RecordsState} state
 * @param {{ sceneId: string | null; leg: number; route: number; ending: number; tows: number }} snap
 * @returns {boolean}
 */
export function observeVoyage(state, snap) {
  /** @type {string[]} */
  const hit = [];
  if (snap.sceneId && KNOWN_IDS.has(`scene.${snap.sceneId}`)) hit.push(`scene.${snap.sceneId}`);
  if (snap.leg >= 1) hit.push('feat.first_leg');
  if (snap.leg >= 2 || snap.sceneId === 'beacon' || snap.sceneId === 'flare') {
    if (snap.route === 0) hit.push('route.lark');
    else if (snap.route === 1) hit.push('route.wick');
  }
  if (snap.sceneId === 'quay') {
    hit.push(snap.ending === 0 ? 'ending.turned' : 'ending.held');
    if (snap.tows === 0) hit.push('feat.clean_run');
  }
  return unlockIds(state, hit);
}

/**
 * Observes free flight / Hohmann demo state.
 * @param {RecordsState} state
 * @param {{ mode: number; status: number; dv: number }} snap
 * @returns {boolean}
 */
export function observeFlight(state, snap) {
  /** @type {string[]} */
  const hit = [];
  if (snap.mode === 1 && snap.status === 3) hit.push('feat.hohmann');
  if (snap.mode === 0 && snap.dv >= 0.05) hit.push('feat.manual_burn');
  return unlockIds(state, hit);
}

/**
 * @param {RecordsState} state
 * @param {Lang} lang
 * @returns {string}
 */
export function buttonLabel(state, lang) {
  return word(lang, 'rec-btn').replace('{pct}', String(completionPercent(state)));
}

/**
 * @param {RecordsState} state
 * @param {Lang} lang
 */
export function recordsViewModel(state, lang) {
  const pct = completionPercent(state);
  const got = state.unlocked.size;
  const total = ITEMS.length;
  const shelves = SHELVES.map((sh) => {
    const defs = ITEMS.filter((item) => item.shelf === sh.id);
    const items = defs.map((def) => {
      const unlocked = state.unlocked.has(def.id);
      if (!unlocked) {
        const hint = word(lang, `rec-${def.id}-hint`);
        return {
          id: def.id,
          icon: def.icon,
          unlocked: false,
          isNew: false,
          title: '???',
          text: hint,
          aria: word(lang, 'rec-locked-aria').replace('{hint}', hint),
        };
      }
      const title = word(lang, `rec-${def.id}-title`);
      const desc = word(lang, `rec-${def.id}-desc`);
      return {
        id: def.id,
        icon: def.icon,
        unlocked: true,
        isNew: state.unseen.has(def.id),
        title,
        text: desc,
        aria: word(lang, 'rec-unlocked-aria').replace('{title}', title).replace('{desc}', desc),
      };
    });
    const shelfGot = items.filter((card) => card.unlocked).length;
    const shelfPct =
      items.length === 0
        ? 0
        : shelfGot >= items.length
          ? 100
          : Math.min(99, Math.floor((shelfGot * 100) / items.length));
    return {
      id: sh.id,
      title: word(lang, sh.titleKey),
      got: shelfGot,
      total: items.length,
      pct: shelfPct,
      items,
    };
  });
  return {
    lang,
    title: word(lang, 'rec-title'),
    close: word(lang, 'rec-close'),
    newLabel: word(lang, 'rec-new'),
    pct,
    got,
    total,
    stage: titleStage(state),
    stageCount: TITLE_STAGE_COUNT,
    shelves,
  };
}

/** @returns {RecordsState} */
export function loadRecords() {
  try {
    return parseRecords(localStorage.getItem(RECORDS_KEY));
  } catch {
    return createRecordsState();
  }
}

/** @param {RecordsState} state */
export function saveRecords(state) {
  try {
    localStorage.setItem(RECORDS_KEY, encodeRecords(state));
  } catch {
    // Storage unavailable; continue normally.
  }
}

/** @param {string} s */
function esc(s) {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * Pure geometric inline SVG silhouette + padlock (no emoji).
 * @param {IconKind} kind
 * @param {boolean} unlocked
 */
function iconSvg(kind, unlocked) {
  const fg = unlocked ? '#e6eef4' : '#0b141e';
  const acc = unlocked ? '#6ad7f2' : '#0b141e';
  const warm = unlocked ? '#e5a44d' : '#0b141e';
  let body = '';
  if (kind === 'beacon') {
    body =
      `<circle cx="20" cy="20" r="10" fill="none" stroke="${fg}" stroke-width="2.4"/>` +
      `<circle cx="20" cy="20" r="4" fill="${warm}"/>`;
  } else if (kind === 'quay') {
    body =
      `<rect x="9" y="25" width="22" height="5" rx="2" fill="${fg}"/>` +
      `<circle cx="15" cy="17" r="4" fill="${warm}"/><circle cx="25" cy="17" r="4" fill="${warm}"/>`;
  } else if (kind === 'buoy') {
    body =
      `<path d="M20 8l8 12-8 12-8-12z" fill="none" stroke="${fg}" stroke-width="2.4" stroke-linejoin="round"/>` +
      `<circle cx="20" cy="20" r="3.5" fill="${acc}"/>`;
  } else {
    body =
      `<ellipse cx="20" cy="20" rx="13" ry="7" fill="none" stroke="${acc}" stroke-width="2.4" transform="rotate(-24 20 20)"/>` +
      `<circle cx="20" cy="20" r="3.5" fill="${warm}"/><circle cx="30" cy="15" r="2.6" fill="${fg}"/>`;
  }
  const lock = unlocked
    ? ''
    : '<rect x="25" y="24" width="11" height="10" rx="2" fill="#0b141e" stroke="#dbe8f0" stroke-width="1.5"/>' +
      '<path d="M27.5 24v-2.6a3 3 0 0 1 6 0V24" fill="none" stroke="#dbe8f0" stroke-width="1.5"/>';
  return `<svg class="gwrec-svg" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">${body}${lock}</svg>`;
}

/**
 * @param {{
 *   state: RecordsState;
 *   getLang: () => Lang;
 *   onPause: (paused: boolean) => void;
 *   onViewed: () => void;
 * }} opts
 */
export function mountRecordsModal(opts) {
  const overlay = document.createElement('div');
  overlay.id = 'gw-records';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.hidden = true;
  document.body.append(overlay);

  let isOpen = false;
  /** @type {HTMLElement | null} */
  let opener = null;

  function render() {
    const data = recordsViewModel(opts.state, opts.getLang());
    overlay.lang = data.lang;
    overlay.setAttribute('aria-label', data.title);
    let html =
      `<div class="gwrec-inner">` +
      `<div class="gwrec-sticky">` +
      `<div class="gwrec-bar"><h2 class="gwrec-h">${esc(data.title)}</h2>` +
      `<div class="gwrec-summary-inline"><span class="gwrec-pct">${data.pct}%</span>` +
      `<span class="gwrec-count">${data.got} / ${data.total}</span></div>` +
      `<button type="button" class="gwrec-close">${esc(data.close)}</button></div>` +
      `<div class="gwrec-meter" role="progressbar" aria-valuenow="${data.pct}" aria-valuemin="0" aria-valuemax="100">` +
      `<span class="gwrec-fill" style="width:${data.pct}%"></span></div>` +
      `</div>`;
    for (const sh of data.shelves) {
      html +=
        `<section class="gwrec-shelf" data-shelf="${esc(sh.id)}">` +
        `<div class="gwrec-shelf-head"><h3>${esc(sh.title)}</h3>` +
        `<span class="gwrec-shelf-stat">${sh.got} / ${sh.total} · ${sh.pct}%</span></div>` +
        `<div class="gwrec-meter gwrec-shelf-meter" aria-hidden="true"><span class="gwrec-fill" style="width:${sh.pct}%"></span></div>` +
        `<ul class="gwrec-grid">`;
      for (const card of sh.items) {
        const lk = card.unlocked ? '' : ' locked';
        html +=
          `<li class="gwrec-card${lk}" data-record-id="${esc(card.id)}" aria-label="${esc(card.aria)}">` +
          `<div class="gwrec-icon${lk}">${iconSvg(card.icon, card.unlocked)}</div>` +
          `<div class="gwrec-body"><div class="gwrec-title-row"><span class="gwrec-title">${esc(card.title)}</span>` +
          (card.isNew ? `<span class="gwrec-new">${esc(data.newLabel)}</span>` : '') +
          `</div><p class="gwrec-text">${esc(card.text)}</p></div></li>`;
      }
      html += '</ul></section>';
    }
    html += '</div>';
    overlay.innerHTML = html;
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    overlay.hidden = true;
    opts.onPause(false);
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  }

  function open() {
    if (isOpen) {
      close();
      return;
    }
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    isOpen = true;
    opts.onPause(true);
    render();
    overlay.hidden = false;
    overlay.scrollTop = 0;
    const closeBtn = overlay.querySelector('.gwrec-close');
    if (closeBtn instanceof HTMLElement) closeBtn.focus({ preventScroll: true });
    if (markViewed(opts.state)) {
      saveRecords(opts.state);
      opts.onViewed();
    }
  }

  overlay.addEventListener('click', (e) => {
    const target = e.target;
    if (target === overlay || (target instanceof Element && target.closest('.gwrec-close'))) {
      close();
    }
  });
  window.addEventListener('keydown', (e) => {
    if (isOpen && e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  });

  return {
    open,
    close,
    refresh: () => {
      if (isOpen) render();
    },
    isOpen: () => isOpen,
  };
}
