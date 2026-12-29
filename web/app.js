/* Only presentation lives here. Every state value and integration step is C. */
import { BgmPlayer, cue } from './bgm.js';
import { BURST_SECONDS, drawBurst, drawFrame, drawGauge, gaugeBox } from './celebrate.js';
import { createCoach } from './coach.js';
import { icons, text } from './help_text.js';
import { startHowTo } from './howto.js';
import { fallback, getLang, obs, onLang, say, setLang, startLang } from './i18n.js';
import {
  buttonLabel,
  completionPercent,
  ITEMS,
  loadRecords,
  mountRecordsModal,
  observeFlight,
  observeVoyage,
  saveRecords,
  TITLE_STAGE_COUNT,
  titleStage,
  titleStageAsset,
} from './records.js';
import { SCENES_JA, SPEAKERS_JA } from './story-ja.js';

/** @param {string} id */
const $ = (id) => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`missing #${id}`);
  return element;
};
/**
 * @template {HTMLElement} T
 * @param {string} id
 * @param {{ new (): T, name: string }} type
 * @returns {T}
 */
const $as = (id, type) => {
  const element = $(id);
  if (!(element instanceof type)) throw new Error(`#${id} is not a ${type.name}`);
  return element;
};
/** @param {HTMLCanvasElement} canvas */
const context2d = (canvas) => {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('no 2D canvas context');
  return context;
};
const fieldNames = [
  'x',
  'y',
  'vx',
  'vy',
  'time',
  'heading',
  'radius',
  'speed',
  'energy',
  'mx',
  'my',
  'distance',
  'relative',
  'status',
  'phase',
  'dv',
  'mode',
  'burn1',
  'burn2',
  'end',
];
// The Ice Run (src/voyage.c): same order as enum VoyageValue.
const voyageFields = [
  'x',
  'y',
  'vx',
  'vy',
  'time',
  'heading',
  'radius',
  'speed',
  'fuel',
  'red',
  'leg',
  'scene',
  'banner',
  'tows',
  'from',
  'target',
  'apo',
  'peri',
  'apoRead',
  'periRead',
  'matchError',
  'route',
  'turned',
  'count',
  'wobble',
  'ending',
  'loud',
  'heavy',
  'command',
  'a',
  'e',
  'periAngle',
  'radial',
  'mx',
  'my',
  'redLine',
  'held',
  'holdNeed',
  'boil',
  'drift',
  'cue',
];
const canvas = $as('map', HTMLCanvasElement),
  ctx = context2d(canvas);
const sprite = new Image();
sprite.src = 'art/tug-sprite.png';
/** @type {OrbitModule | null} */
let engine = null;
/** @type {Record<string, number> | null} */
let state = null;
let paused = true,
  accumulator = 0,
  lastTime = 0,
  /** @type {number[][]} */
  trail = [],
  voyage = false,
  shownScene = -2,
  // The leg-cleared burst (#70): starts when the C's LEG CLEARED banner first shows on the chart.
  burstAt = -BURST_SECONDS,
  burstLeg = 0,
  bannerSeen = false;
/** Where the last frame drew the chart, for automated checks (#85). */
const layout = {
  cx: 0,
  cy: 0,
  reach: 0,
  /** @type {{ x: number, y: number, w: number, h: number } | null} */
  gauge: null,
};
/** @type {Set<string>} */
const keys = new Set();
/** @type {Map<number, string>} */
const pointers = new Map();
/** @type {HeavyEntry[]} */
const heavyLog = [];
/** @param {string} selector */
const buttons = (selector) =>
  [...document.querySelectorAll(selector)].filter(
    (element) => element instanceof HTMLButtonElement,
  );
const controlButtons = buttons('[data-control]');
const voyageButtons = buttons('[data-voyage]');
/** The loaded C engine; the controls stay disabled until it is. */
function core() {
  if (!engine) throw new Error('the orbital engine is not loaded');
  return engine;
}
const read = () => {
  const engine = core();
  return voyage
    ? Object.fromEntries(voyageFields.map((name, i) => [name, engine._vw_value(i)]))
    : Object.fromEntries(fieldNames.map((name, i) => [name, engine._flight_value(i)]));
};
/** @param {string | undefined} name */
const pressed = (name) =>
  name !== undefined && (keys.has(name) || [...pointers.values()].includes(name));

// ------------------------------------------------------------------ The Ice Run: words
// Scenes open where the C voyage says (src/voyage.c); the words live here. Index = VS_* in src/voyage.h.
/**
 * @typedef {object} Scene
 * @property {string} id
 * @property {string} title
 * @property {string[][]} [lines]
 * @property {string[][]} [heldLines]
 * @property {string[][]} [endings]
 * @property {string[]} options
 * @property {boolean} [heavy]
 * @property {string} [note]
 */
/** @type {Scene[]} */
const SCENES = [
  {
    id: 'dock',
    title: 'Inner Dock, last shift',
    lines: [
      ['Ilse', "That's the last of the ice in your hold. Lamp Quay drinks it or nobody does."],
      [
        'Ilse',
        "I've put in what the dock can spare. It isn't much. Two burns, not three. Every extra burn is water you didn't deliver.",
      ],
      [
        'Ilse',
        "The reserve pod stays here with me. Somebody keeps the pumps turning until you're clear.",
      ],
      [
        'Ilse',
        "I'll call your burns while you're in range. Go on, Wren. The ring at one and a half.",
      ],
    ],
    note: 'Hold RAISE until the dashed orbit touches the green ring, coast to it, then hold MATCH until the orbit is round.',
    options: ['Cast off'],
  },
  {
    id: 'route',
    title: 'Two buoys still lit',
    lines: [
      [
        'Pell',
        'Wren, Lamp Quay. Pell on the board. Our tanks dropped below the marks this morning. The kids are on half cups.',
      ],
      [
        'Pell',
        "Two buoys are still lit on your way out. Lark is close, but the evacuation ships drained it. Wick is way up the well, and its keeper says he'll fire his spare fuel down to you if you come his way.",
      ],
      ['Ilse', 'Close is quick. Far is fuel. Pick one and stop looking at the other.'],
    ],
    options: [
      'Make for Lark, the near buoy (short climb)',
      'Climb to Wick, the far buoy (long climb, fuel sent down)',
    ],
  },
  {
    id: 'beacon',
    title: 'A lamp on the Quay',
    lines: [
      ['Pell', "I see you! You're on the board, Wren. A real blip, not a guess!"],
      [
        'Pell',
        "I'm lighting the first lamp on the Quay. One for every tank that comes home. Two more hops and yours is the second.",
      ],
      ['Ilse', "Take what's in the buoy's cache. Don't thank it."],
    ],
    note: 'The cache goes into your tank. With it, the flare is less likely to boil you dry and leave you drifting for a drone.',
    options: ['Take the cache aboard'],
  },
  {
    id: 'flare',
    title: 'Three weeks early',
    heavy: true,
    lines: [
      ['Ilse', 'Wren. Look sunward.'],
      ['Pell', "That isn't a sunrise. They said three weeks. They told us three weeks!"],
      [
        'Ilse',
        "Shouting won't cool it. Drop down to the ring at one point eight while the front is still coming. When it reaches us your tank will boil off and the readout will jump. Don't trust a number that won't sit still.",
      ],
    ],
    options: ['Drop below the front'],
  },
  {
    id: 'ilse',
    title: "The dock's last call",
    heavy: true,
    lines: [
      ['Ilse', 'Wren. The dock is inside the flare. The hull is past the red line and climbing.'],
      [
        'Ilse',
        "No. I'm not coming. The pumps need a hand on them or the reserve boils away, and I'm the hand.",
      ],
      [
        'Ilse',
        "I've sent the reserve pod down to the ring at one point six. Fetch it or don't. You'll be later to the Quay if you do, and I'll be on this channel a little longer. That's all it buys you.",
      ],
      ['Pell', "Ilse, there's room here! There's room, we can make room, we can—"],
      ['Ilse', 'Pell. Count the cups.'],
    ],
    options: [
      'Turn back for her pod (a detour, then a wait while it pumps)',
      'Hold the heading for Lamp Quay',
    ],
  },
  {
    id: 'silence',
    title: 'Static',
    heavy: true,
    lines: [
      [
        'Ilse',
        "Pod's in your hands. Two burns now. Not three. It's warm in here, Wren. Tell Pell to light it anyway.",
      ],
      ['', 'The channel hisses. Nobody calls the next burn.'],
      ['You', 'Two burns. Not three.'],
    ],
    heldLines: [
      ['Ilse', "Wren, the pod's gone past you, never mind it. Two burns. Not th—"],
      ['', 'The channel hisses. Nobody calls the next burn.'],
      ['You', 'Two burns. Not three.'],
    ],
    note: 'From here, nobody steadies your readout. If the tank runs dry, only Lamp Quay can reach you, and its tug drags you back to the start of the leg.',
    options: ['Fly on'],
  },
  {
    id: 'quay',
    title: 'Lamp Quay',
    endings: [
      [
        'Lamp Quay takes your hold of ice. Pell meets you at the lock with a lamp in each hand.',
        '"One for the tank," Pell says, "and one for the dock." The second lamp goes in the window that faces the star.',
        "Ilse's empty pod is still clamped to your hull. You can repeat every word she said on the way down to it.",
      ],
      [
        'Lamp Quay takes your hold of ice. You came in early, and the kids get full cups tonight.',
        "Pell lights the second lamp and doesn't say anything for a long time.",
        'Your log has her last call cut off in the middle of a word, somewhere behind you in the static. You count your own burns now.',
      ],
    ],
    options: ['Start again'],
  },
];

/**
 * The words of `s` in the page's language: the English original, or its Japanese translation (#80).
 * @param {Scene} s
 */
function wordsOf(s) {
  return getLang() === 'ja' ? (SCENES_JA[s.id] ?? s) : s;
}
/**
 * Every place where the Japanese scenes do not pair one to one with the English (a missing scene, line,
 * ending or answer, or an empty translation). Empty means every scene and answer is translated.
 */
function untranslated() {
  /** @type {string[]} */
  const gaps = [];
  for (const s of SCENES) {
    const ja = SCENES_JA[s.id];
    if (!ja) {
      gaps.push(`${s.id}: no scene`);
      continue;
    }
    if (!ja.title) gaps.push(`${s.id}: title`);
    /** @type {['lines' | 'heldLines' | 'endings', number][]} */
    const lists = [
      ['lines', s.lines?.length ?? 0],
      ['heldLines', s.heldLines?.length ?? 0],
      ['endings', s.endings?.length ?? 0],
    ];
    for (const [name, count] of lists)
      if ((ja[name]?.length ?? 0) !== count) gaps.push(`${s.id}: ${name}`);
    for (const [i, [who, words]] of (s.lines ?? []).entries()) {
      const line = ja.lines?.[i];
      if (!line || line[0] !== who || !line[1]) gaps.push(`${s.id}: line ${i}`);
      else if (words === line[1]) gaps.push(`${s.id}: line ${i} not translated`);
    }
    for (const [i, ending] of (s.endings ?? []).entries())
      if ((ja.endings?.[i]?.length ?? 0) !== ending.length) gaps.push(`${s.id}: ending ${i}`);
    if (ja.options.length !== s.options.length) gaps.push(`${s.id}: answers`);
    if (Boolean(ja.note) !== Boolean(s.note)) gaps.push(`${s.id}: note`);
    if (who(s, ja)) gaps.push(`${s.id}: speaker`);
  }
  return gaps;
}
/**
 * A speaker of `s` with no Japanese name.
 * @param {Scene} s
 * @param {import('./story-ja.js').SceneWords} ja
 */
function who(s, ja) {
  return [...(s.lines ?? []), ...(s.heldLines ?? []), ...(ja.lines ?? [])].some(
    ([name]) => name !== '' && !SPEAKERS_JA[name],
  );
}

// ------------------------------------------------------------------ shared controls
function clearControls() {
  keys.clear();
  pointers.clear();
  for (const button of [...controlButtons, ...voyageButtons]) {
    button.setAttribute('aria-pressed', 'false');
  }
}
function reflectControls() {
  for (const button of controlButtons) {
    button.setAttribute('aria-pressed', String(pressed(button.dataset.control)));
  }
  for (const button of voyageButtons) {
    button.setAttribute('aria-pressed', String(pressed(button.dataset.voyage)));
  }
}
const finished = () => (voyage ? state && state.leg >= 5 : Boolean(state?.status));
/** @param {boolean} value */
function pause(value) {
  if (!value) $('welcome').hidden = true;
  paused = value;
  accumulator = 0;
  clearControls();
  say($('pause'), finished() ? 'p-complete' : paused ? 'p-resume' : 'p-pause');
  $as('pause', HTMLButtonElement).disabled = Boolean(finished());
  $('pause').setAttribute('aria-pressed', String(paused));
  update();
}
/** @param {boolean} isVoyage */
function setMode(isVoyage) {
  voyage = isVoyage;
  document.body.dataset.mode = voyage ? 'voyage' : 'flight';
  $('flight-data').hidden = voyage;
  $('voyage-data').hidden = !voyage;
  $('flight-controls').hidden = voyage;
  $('voyage-controls').hidden = !voyage;
  say($('legend-moon'), voyage ? 'legend-moon-ref' : 'legend-moon');
}
/** @param {number} mode 0 manual flight, 1 Hohmann demo, 2 The Ice Run */
function reset(mode, start = true) {
  setMode(mode === 2);
  if (voyage) core()._vw_reset();
  else core()._flight_reset(mode);
  const now = read();
  state = now;
  trail = [[now.x, now.y]];
  shownScene = -2;
  burstAt = -BURST_SECONDS;
  bannerSeen = false;
  heavyLog.length = 0;
  $as('rate', HTMLSelectElement).value = mode === 1 ? '4' : '1';
  for (const button of controlButtons) {
    button.disabled = mode === 1;
  }
  pause(!start);
  showScene();
  draw();
}

// ------------------------------------------------------------------ scenes
/** True while a language switch redraws the open scene: it is the same scene, not a new one. */
let relabeling = false;
function showScene() {
  const box = $('scene');
  const index = voyage && state ? state.scene : -1;
  if (index === shownScene) return;
  shownScene = index;
  if (index < 0 || !state) {
    box.hidden = true;
    return;
  }
  const s = SCENES[index];
  clearControls();
  box.hidden = false;
  box.className = s.heavy ? 'heavy' : s.endings ? 'ending' : '';
  box.dataset.scene = s.id;
  if (s.heavy && !relabeling)
    heavyLog.push({
      id: s.id,
      banner: state.banner,
      loud: state.loud,
      bannerShown: !$('banner').hidden,
    });
  const words = wordsOf(s);
  fallback(box, false);
  $('scene-title').textContent = words.title;
  const text = $('scene-text');
  text.replaceChildren();
  const result = legResult(s);
  if (result) text.append(result);
  const lines = words.endings
    ? words.endings[state.ending === 0 ? 0 : 1].map((line) => ['', line])
    : words.heldLines && state.turned === 1
      ? words.heldLines
      : (words.lines ?? []);
  for (const [speaker, line] of lines) {
    const p = document.createElement('p');
    if (speaker) {
      const b = document.createElement('b');
      b.textContent = getLang() === 'ja' ? (SPEAKERS_JA[speaker] ?? speaker) : speaker;
      p.append(b, ' ');
    } else p.className = 'narration';
    p.append(line);
    text.append(p);
  }
  // B3 (#75): the first conversation says how to close it, the first choice that the choice is the player's.
  const hint = s.options.length > 1 ? 'coach-choose' : 'coach-close';
  if (!sceneHints.has(hint)) {
    sceneHints.add(hint);
    const p = document.createElement('p');
    p.className = 'note coach-hint';
    p.lang = getLang();
    p.textContent = obs(hint);
    text.append(p);
  }
  if (words.note) {
    const p = document.createElement('p');
    p.className = 'note';
    p.textContent = words.note;
    text.append(p);
  }
  const options = $('scene-options');
  options.replaceChildren();
  words.options.forEach((label, option) => {
    const button = document.createElement('button');
    button.textContent = label;
    if (!option) button.className = 'primary';
    button.onclick = () => answer(option);
    options.append(button);
  });
  $('banner').hidden = true;
  box.scrollTop = 0;
  const first = options.firstElementChild;
  if (first instanceof HTMLElement) first.focus({ preventScroll: true });
}
// Scenes that open because a leg was cleared (src/voyage.c clear_leg), and the summary at their top (#72).
const CLEAR_SCENES = ['route', 'beacon', 'ilse', 'silence', 'quay'];
/**
 * The leg's result at the top of the scene it opened: large and green after an ordinary leg, a single
 * plain line under a heavy scene (no colour of success), and the whole run stacked up at Lamp Quay.
 * Tows are listed as what they are, failures that cost the run, never as achievements.
 * @param {Scene} s
 */
function legResult(s) {
  if (!state || !CLEAR_SCENES.includes(s.id)) return null;
  const box = document.createElement('div');
  box.id = 'scene-result';
  box.lang = getLang();
  const n = String(Math.min(state.leg, 5));
  if (s.heavy) {
    box.className = 'quiet';
    box.textContent = obs('res-reached').replace('{n}', n);
    return box;
  }
  const quay = s.id === 'quay';
  box.className = quay ? 'quay' : 'cleared';
  const head = document.createElement('p');
  head.className = 'result-head';
  head.textContent = quay ? obs('res-quay') : obs('res-leg').replace('{n}', n);
  const pips = document.createElement('p');
  pips.className = 'result-pips';
  pips.setAttribute('aria-hidden', 'true');
  pips.textContent = '●'.repeat(Number(n)) + '○'.repeat(5 - Number(n));
  const list = document.createElement('dl');
  /** @type {[string, string, string, boolean][]} icon, label key, value, cost */
  const rows = [
    ['◔', 'res-tank', `${state.fuel.toFixed(3)} L/T`, false],
    ['⟲', 'res-tows', String(state.tows), state.tows > 0],
    ['▼', 'res-red', `${state.red.toFixed(1)} T`, state.red > 0],
  ];
  if (quay) rows.push(['◷', 'res-clock', `${state.time.toFixed(1)} T`, false]);
  for (const [icon, key, value, cost] of rows) {
    const row = document.createElement('div');
    if (cost) row.className = 'cost';
    const dt = document.createElement('dt');
    dt.textContent = `${icon} ${obs(key)}`;
    const dd = document.createElement('dd');
    dd.textContent = value;
    row.append(dt, dd);
    list.append(row);
  }
  box.append(head, pips, list);
  return box;
}
/** @param {number} option */
function answer(option) {
  if (!voyage || !state || state.scene < 0) return;
  if (state.scene === 6) {
    reset(2, false);
    return;
  }
  core()._vw_answer(option);
  const now = read();
  state = now;
  showScene();
  pause(now.scene >= 0);
  update();
  draw();
}

// ------------------------------------------------------------------ readouts
/**
 * @param {string} id
 * @param {number} value
 * @param {number} decimals
 */
function fmt(id, value, decimals) {
  $(id).textContent = value.toFixed(decimals).replace('-', '−');
}
function update() {
  if (!state) return;
  if (voyage) return updateVoyage();
  /** @type {[string, number, number][]} */
  const readouts = [
    ['radius', state.radius, 3],
    ['speed', state.speed, 3],
    ['energy', state.energy, 4],
    ['distance', state.distance, 3],
    ['relative', state.relative, 3],
    ['elapsed', state.time, 2],
    ['delta-v', state.dv, 4],
  ];
  for (const [id, value, decimals] of readouts) fmt(id, value, decimals);
  const demo = Boolean(state.mode),
    phase = state.phase;
  say($('mode-label'), demo ? 'mode-demo' : 'mode-manual');
  say($('mission-title'), demo ? 'm-demo-title' : 'm-flight-title');
  say($('mission-copy'), demo ? 'm-demo-copy' : 'm-flight-copy');
  say($('step-label'), demo ? `step-demo-${phase}` : 'step-manual');
  say($('guidance'), demo ? `g-demo-${phase}` : 'g-manual');
  const burning =
    !paused &&
    (demo
      ? (phase === 1 && state.time - state.burn1 < 0.28) ||
        (phase === 2 && state.time - state.burn2 < 0.28)
      : pressed('burn'));
  $('status').dataset.state = state.status ? 'stop' : burning ? 'burn' : 'coast';
  const statusKey = state.status
    ? ['', 's-impact', 's-rendezvous', 's-transfer'][state.status]
    : paused
      ? 's-paused'
      : burning
        ? demo
          ? 's-impulse'
          : 's-burn'
        : demo
          ? 's-demo-coast'
          : 's-manual-coast';
  say($('status'), statusKey);
  $('banner').hidden = true;
  afterRecordChange(
    observeFlight(recordsState, { mode: state.mode, status: state.status, dv: state.dv }),
  );
}
function updateVoyage() {
  if (!state) return;
  const leg = Math.min(state.leg, 4),
    red = state.fuel < state.redLine;
  fmt('v-fuel', state.fuel, 3);
  fmt('v-red', state.red, 1);
  $('v-tows').textContent = String(state.tows);
  fmt('v-target', state.target, 2);
  fmt('v-apo', state.apoRead, 3);
  fmt('v-peri', state.periRead, 3);
  fmt('v-clock', state.time, 1);
  fmt('v-match', state.matchError, 3);
  $('fuel-row').dataset.red = String(red);
  $('fuel-bar').style.width = `${Math.max(0, Math.min(100, (state.fuel / 0.8) * 100))}%`;
  say($('mode-label'), 'mode-voyage');
  say($('mission-title'), state.leg >= 5 ? 'm-quay-title' : 'm-voyage-title');
  say($('mission-copy'), 'm-voyage-copy');
  say($('step-label'), state.leg >= 5 ? 'leg-done' : `leg-${leg}`);
  const pod = state.holdNeed > 0;
  say(
    $('guidance'),
    state.leg >= 5
      ? 'vg-over'
      : state.drift > 0
        ? 'vg-drift'
        : pod && state.held > 0
          ? 'vg-grappled'
          : pod
            ? 'vg-pod'
            : 'vg-ring',
    { held: state.held.toFixed(1), need: state.holdNeed.toFixed(0) },
  );
  const burning = !paused && state.command > 0 && state.drift <= 0;
  $('status').dataset.state = state.leg >= 5 ? 'stop' : burning ? 'burn' : red ? 'stop' : 'coast';
  const statusKey =
    state.leg >= 5
      ? 'vs-complete'
      : state.scene >= 0
        ? 'vs-channel'
        : paused
          ? 's-paused'
          : state.drift > 0
            ? 'vs-dry'
            : burning
              ? ['', 'vs-raise', 'vs-lower', 'vs-match'][state.command]
              : red
                ? 'vs-red'
                : 'vs-coast';
  say($('status'), statusKey);
  // The C voyage clears the banner when a heavy scene opens; a scene on screen always hides it.
  const banner = $('banner');
  banner.hidden = !state.banner || state.scene >= 0;
  say(
    banner,
    state.banner === 1
      ? 'vb-clear'
      : state.banner === 3
        ? 'vb-miss'
        : state.count
          ? 'vb-drone'
          : 'vb-tow',
  );
  banner.dataset.kind = state.banner === 1 ? 'clear' : 'fail';
  afterRecordChange(
    observeVoyage(recordsState, {
      sceneId: state.scene >= 0 ? (SCENES[state.scene]?.id ?? null) : null,
      leg: state.leg,
      route: state.route,
      ending: state.ending,
      tows: state.tows,
    }),
  );
}

// ------------------------------------------------------------------ drawing
/**
 * @param {number} x1
 * @param {number} y1
 * @param {number} x2
 * @param {number} y2
 * @param {string} colour
 */
function line(x1, y1, x2, y2, colour, width = 1) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
function draw() {
  if (!state) return;
  const box = canvas.getBoundingClientRect(),
    dpr = Math.min(devicePixelRatio || 1, 2);
  const width = Math.round(box.width * dpr),
    height = Math.round(box.height * dpr);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const w = box.width,
    h = box.height;
  ctx.clearRect(0, 0, w, h);
  const reach = voyage
    ? Math.max(state.radius, state.target, Math.min(state.apoRead, 4))
    : state.radius;
  const extent = Math.max(3.7, Math.ceil(reach * 1.15));
  const cx = w / 2,
    cy = h / 2;
  let scale = Math.min(w - 60, h - 60) / (extent * 2);
  // #85: while the corner gauge is up, the drawn circle stops short of it (only the display scale shrinks).
  if (voyage && state.leg < 5 && state.scene < 0) {
    const g = gaugeBox(w),
      nx = Math.max(g.x, Math.min(cx, g.x + g.w)),
      ny = Math.max(g.y, Math.min(cy, g.y + g.h));
    scale = Math.min(scale, Math.hypot(cx - nx, cy - ny) / extent);
  }
  /** @type {(x: number, y: number) => [number, number]} */
  const point = (x, y) => [cx + x * scale, cy - y * scale];
  layout.cx = cx;
  layout.cy = cy;
  layout.reach = extent * scale;
  if (!voyage) layout.gauge = null;
  const grid = Math.max(1, Math.ceil(extent / 6));
  const note = `${obs(extent > 3.7 ? 'note-auto' : 'note-fixed')} · ${obs('note-grid').replace('{n}', String(grid))}`;
  if ($('plot-note').textContent !== note) $('plot-note').textContent = note;
  fallback($('plot-note'), false);
  for (let i = -Math.floor(extent / grid); i <= Math.floor(extent / grid); i++) {
    const offset = i * grid * scale;
    line(cx + offset, 0, cx + offset, h, '#8fb6c20d');
    line(0, cy + offset, w, cy + offset, '#8fb6c20d');
  }
  ctx.font = '14px ui-monospace,monospace';
  ctx.fillStyle = '#91a5b5';
  ctx.fillText('+Y', cx + 7, 20);
  ctx.fillText('+X', w - 27, cy - 7);
  line(cx, 25, cx, h - 25, '#7797a32c');
  line(25, cy, w - 25, cy, '#7797a32c');
  [1, 2, 3].forEach((r) => {
    ctx.setLineDash(r === 3 ? [2, 5] : [5, 6]);
    ctx.strokeStyle = r === 3 ? '#b8b3e34a' : '#92b3c13d';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#9bb0bd';
    ctx.fillText(`r = ${r}`, cx + r * scale * Math.SQRT1_2 + 5, cy - r * scale * Math.SQRT1_2 - 4);
  });
  if (voyage && state.leg < 5) drawVoyageRings(cx, cy, scale, point);
  if (trail.length > 1) {
    ctx.beginPath();
    trail.forEach(([x, y], i) => {
      const p = point(x, y);
      if (i) ctx.lineTo(...p);
      else ctx.moveTo(...p);
    });
    ctx.strokeStyle = '#efbd84';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 22);
  glow.addColorStop(0, '#e8ba7566');
  glow.addColorStop(1, '#e8ba7500');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 22, cy - 22, 44, 44);
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#f5d19e';
  ctx.fill();
  ctx.fillStyle = '#eac994';
  ctx.fillText(obs('c-star'), cx - 34, cy + 22);
  const [mx, my] = point(state.mx, state.my);
  ctx.beginPath();
  ctx.arc(mx, my, 6, 0, Math.PI * 2);
  ctx.strokeStyle = '#d5d1f6';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#d5d1f6';
  const labelX = Math.max(8, Math.min(w - 150, mx + 12));
  ctx.fillText(
    obs(voyage || state.mode ? 'c-moon-ref' : 'c-moon-rdv'),
    labelX,
    Math.max(35, my - 10),
  );
  const [sx, sy] = point(state.x, state.y),
    rotation = Math.PI / 2 - state.heading;
  // Velocity is independent of the texture's nose heading. Vector = v * 0.45 T.
  const dx = state.vx * scale * 0.45,
    dy = -state.vy * scale * 0.45,
    angle = Math.atan2(dy, dx);
  line(sx, sy, sx + dx, sy + dy, '#8ddbe3', 1.7);
  line(
    sx + dx,
    sy + dy,
    sx + dx - 6 * Math.cos(angle - 0.5),
    sy + dy - 6 * Math.sin(angle - 0.5),
    '#8ddbe3',
    1.7,
  );
  line(
    sx + dx,
    sy + dy,
    sx + dx - 6 * Math.cos(angle + 0.5),
    sy + dy - 6 * Math.sin(angle + 0.5),
    '#8ddbe3',
    1.7,
  );
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(rotation);
  if (sprite.complete && sprite.naturalWidth) {
    // Aspect ratio is retained; the sprite is an illustration, not a physical size.
    const size = 38,
      ratio = sprite.naturalWidth / sprite.naturalHeight;
    ctx.drawImage(sprite, (-size * ratio) / 2, -size / 2, size * ratio, size);
  } else {
    ctx.strokeStyle = '#eee9df';
    ctx.lineWidth = 2;
    ctx.strokeRect(-4, -4, 8, 8);
  }
  const flame = voyage
    ? !paused && state.command > 0 && state.drift <= 0 && state.fuel > 0
    : !paused && !state.mode && pressed('burn');
  if (flame) {
    line(-3, 15, 0, 25, '#efbd84', 3);
    line(3, 15, 0, 25, '#8ddbe3', 1);
  }
  ctx.restore();
  ctx.fillStyle = '#eee9df';
  ctx.fillText(obs('c-tug'), sx + 20, sy - 12);
  if (voyage) drawVoyageMoments(w, h, cx, cy, scale);
}
/**
 * The Ice Run's layer of success and progress (web/celebrate.js, docs/feedback.md): the burn or red-tank
 * frame and the corner gauge while a leg is flown, then the leg-cleared burst over the whole chart.
 * @param {number} w
 * @param {number} h
 * @param {number} cx
 * @param {number} cy
 * @param {number} scale
 */
function drawVoyageMoments(w, h, cx, cy, scale) {
  if (!state) return;
  const now = performance.now() / 1000,
    flying = state.leg < 5 && state.scene < 0;
  if (flying) {
    const burning = !paused && state.command > 0 && state.drift <= 0 && state.fuel > 0;
    drawFrame(ctx, w, h, burning ? 'burn' : state.fuel < state.redLine ? 'red' : null, now);
    drawGauge(ctx, w, {
      fuel: state.fuel,
      redLine: state.redLine,
      target: state.target,
      apoRead: state.apoRead,
      periRead: state.periRead,
      wobble: state.wobble,
      matchError: state.matchError,
      leg: state.leg,
      held: state.held,
      holdNeed: state.holdNeed,
    });
    layout.gauge = gaugeBox(w);
  } else layout.gauge = null;
  const cleared = state.banner === 1 && state.scene < 0;
  // A scene takes the whole chart: a burst still running stops rather than play on behind it or after it.
  if (state.scene >= 0) burstAt = -BURST_SECONDS;
  if (cleared && !bannerSeen) {
    burstAt = now;
    burstLeg = state.leg;
  }
  bannerSeen = cleared;
  drawBurst(ctx, { w, h, cx, cy, ring: state.target * scale }, now - burstAt, burstLeg);
}
/**
 * @param {number} cx
 * @param {number} cy
 * @param {number} scale
 * @param {(x: number, y: number) => [number, number]} point
 */
function drawVoyageRings(cx, cy, scale, point) {
  if (!state) return;
  // The target ring, and the orbit the gauges read (apoapsis/periapsis readouts, wobbling when nobody steadies them).
  ctx.setLineDash([7, 5]);
  ctx.strokeStyle = '#9fe0a8';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, state.target * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#9fe0a8';
  const label = obs(
    state.holdNeed > 0
      ? 'ring-pod'
      : state.leg === 4
        ? 'ring-quay'
        : state.leg === 1
          ? 'ring-buoy'
          : 'ring-target',
  );
  ctx.fillText(
    `${label} r = ${state.target.toFixed(2)}`,
    cx - state.target * scale * Math.SQRT1_2 - 4,
    cy + state.target * scale * Math.SQRT1_2 + 14,
  );
  const apo = state.apoRead,
    peri = Math.max(0.05, state.periRead);
  if (!(apo > 0 && apo < 50)) return;
  const a = (apo + peri) / 2,
    e = (apo - peri) / (apo + peri),
    p = a * (1 - e * e),
    w0 = state.periAngle;
  ctx.beginPath();
  for (let k = 0; k <= 160; k++) {
    const th = (k / 160) * Math.PI * 2,
      r = p / (1 + e * Math.cos(th - w0));
    const [x, y] = point(r * Math.cos(th), r * Math.sin(th));
    if (k) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.setLineDash([3, 4]);
  ctx.strokeStyle = '#8ddbe3aa';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.setLineDash([]);
}

// ------------------------------------------------------------------ loop and input
/** @param {number} now */
function frame(now) {
  if (!lastTime) lastTime = now;
  if (engine && state && !paused && !finished() && !(voyage && state.scene >= 0)) {
    accumulator +=
      Math.min((now - lastTime) / 1000, 0.1) * Number($as('rate', HTMLSelectElement).value);
    while (accumulator >= 0.04 && !finished() && !(voyage && state.scene >= 0)) {
      if (voyage) {
        const command = pressed('raise') ? 1 : pressed('lower') ? 2 : pressed('match') ? 3 : 0;
        if (command) commandsSeen.add(command);
        const tows = state.tows;
        engine._vw_command(command);
        engine._vw_tick(1);
        const next = read();
        state = next;
        if (next.tows !== tows) trail.length = 0;
      } else {
        const turn = Number(pressed('left')) - Number(pressed('right'));
        engine._flight_steer(turn);
        engine._flight_throttle(Number(pressed('burn')));
        engine._flight_tick(1);
        state = read();
      }
      const at = state;
      trail.push([at.x, at.y]);
      if (trail.length > 2000) trail.shift();
      accumulator -= 0.04;
    }
    if (voyage && state.scene >= 0) {
      showScene();
      pause(true);
    } else if (finished()) pause(true);
  }
  lastTime = now;
  update();
  draw();
  coachFrame();
  musicFrame();
  requestAnimationFrame(frame);
}
/** @type {Record<string, string>} */
const keyMap = {
  a: 'left',
  ArrowLeft: 'left',
  d: 'right',
  ArrowRight: 'right',
  w: 'burn',
  ArrowUp: 'burn',
};
/** @type {Record<string, string>} */
const voyageKeys = {
  w: 'raise',
  ArrowUp: 'raise',
  s: 'lower',
  ArrowDown: 'lower',
  m: 'match',
  ' ': 'match',
};
/** @param {EventTarget | null} target */
const tagOf = (target) => (target instanceof Element ? target.tagName : '');
document.addEventListener('keydown', (event) => {
  if (!engine || (/^(SELECT|INPUT|BUTTON)$/.test(tagOf(event.target)) && event.key === ' ')) return;
  if (!engine || !state || /^(SELECT|INPUT)$/.test(tagOf(event.target))) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (voyage) {
    if (state.scene >= 0) return;
    if (voyageKeys[key]) {
      event.preventDefault();
      keys.add(voyageKeys[key]);
      reflectControls();
    }
  } else if (keyMap[key] && !state.mode) {
    event.preventDefault();
    keys.add(keyMap[key]);
    reflectControls();
  }
  if (key === 'p' && !event.repeat && !finished() && !(voyage && state.scene >= 0)) pause(!paused);
});
document.addEventListener('keyup', (event) => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  keys.delete(keyMap[key]);
  keys.delete(voyageKeys[key]);
  reflectControls();
});
/**
 * @param {HTMLButtonElement} button
 * @param {string | undefined} name
 */
function holdButton(button, name) {
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('pointerdown', (event) => {
    if (!engine || !state || !name || paused || finished()) return;
    if (voyage ? state.scene >= 0 : state.mode) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, name);
    reflectControls();
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, (event) => {
      if (event instanceof PointerEvent) pointers.delete(event.pointerId);
      reflectControls();
    });
  }
}
for (const button of controlButtons) {
  holdButton(button, button.dataset.control);
}
for (const button of voyageButtons) {
  holdButton(button, button.dataset.voyage);
}
window.addEventListener('blur', () => {
  if (engine) pause(true);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && engine) pause(true);
});
// On a short screen (a phone held sideways) bring the whole chart into view once a flight is chosen.
/** @param {number} mode */
const choose = (mode) => {
  $('welcome').hidden = true;
  reset(mode);
  if (innerHeight < 560) document.querySelector('.chart')?.scrollIntoView({ block: 'start' });
};
$('voyage').onclick = () => choose(2);
$('welcome-start').onclick = () => choose(2);
$('pilot').onclick = () => choose(0);
$('demo').onclick = () => choose(1);
$('pause').onclick = () => {
  if (!finished() && !(voyage && state && state.scene >= 0)) pause(!paused);
};
$('reset').onclick = () => {
  resets++;
  reset(voyage ? 2 : (state?.mode ?? 0), false);
};
$('voyage-reset').onclick = () => {
  resets++;
  reset(2, false);
};
$('rate').onchange = () => {
  accumulator = 0;
};
// ------------------------------------------------------------------ the first-time walk-through (docs/tutorial.md)
// B1 #73 manual flight, B2 #74 the Hohmann demonstration, B3 #75 the Ice Run. Each step waits for the C engine
// to report your input or the demonstration's own impulse; nothing here presses a control or sets a C value.
const coach = createCoach();
/** @type {Set<number>} commands (1 raise, 2 lower, 3 match) sent to the C voyage in this tab */
const commandsSeen = new Set();
/** @type {Set<string>} the scene hints already shown in this tab */
const sceneHints = new Set();
let resets = 0;
/** The heading and Δv the current lesson started from, and when Δv last changed (for the coast step). */
const mark = { heading: 0, resets: 0, dv: 0, dvTime: 0 };
/**
 * @param {[string, string, () => boolean][]} rows target, dictionary key, done
 * @returns {import('./coach.js').Step[]}
 */
const steps = (rows) => rows.map(([target, key, done]) => ({ target, key, done }));
const turned = () => {
  if (!state) return false;
  const d = state.heading - mark.heading;
  return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) > 0.5;
};
const flightSteps = steps([
  ['[data-control="left"]', 'coach-f-turn', turned],
  ['[data-control="burn"]', 'coach-f-burn', () => Boolean(state && state.dv > 0.005)],
  [
    '#map',
    'coach-f-drift',
    () => Boolean(state && state.dv > 0.005 && state.time - mark.dvTime > 2),
  ],
  ['#reset', 'coach-f-reset', () => resets > mark.resets],
]);
const demoSteps = steps([
  ['#map', 'coach-d-first', () => Boolean(state?.mode) && (state?.phase ?? 0) >= 1],
  ['#map', 'coach-d-coast', () => Boolean(state?.mode) && (state?.phase ?? 0) >= 2],
  ['#map', 'coach-d-second', () => Boolean(state?.mode) && state?.status === 3],
  ['#reset', 'coach-d-reset', () => resets > mark.resets],
]);
const voyageSteps = steps([
  ['[data-voyage="raise"]', 'coach-v-raise', () => commandsSeen.has(1) || commandsSeen.has(2)],
  [
    '#map',
    'coach-v-coast',
    () =>
      Boolean(
        state && state.command === 0 && Math.abs(state.radius - state.target) < 0.05 * state.target,
      ),
  ],
  ['[data-voyage="match"]', 'coach-v-match', () => commandsSeen.has(3)],
]);
/**
 * Starts `name` unless it is running or was read in this tab, remembering the heading and the resets it
 * started from.
 * @param {string} name
 * @param {import('./coach.js').Step[]} list
 */
function begin(name, list) {
  if (!state || coach.view().lesson === name || coach.wasRead(name)) return;
  mark.heading = state.heading;
  mark.resets = resets;
  coach.teach(name, list);
}
function coachFrame() {
  if (!state) return;
  if (state.dv !== mark.dv) {
    mark.dv = state.dv;
    mark.dvTime = state.time;
  }
  const welcome = !$('welcome').hidden,
    scene = voyage && state.scene >= 0;
  if (!welcome && !scene) {
    if (voyage && state.leg < 5) begin('voyage', voyageSteps);
    else if (!voyage && state.mode) begin('demo', demoSteps);
    else if (!voyage && !paused) begin('flight', flightSteps);
  }
  const now = performance.now();
  if (voyage && !scene && state.leg < 5) {
    if (state.fuel < state.redLine) coach.tellOnce('first-red', now);
    if (state.drift > 0) coach.tellOnce('first-drift', now);
    else if (state.tows > 0) coach.tellOnce('first-tow', now);
  }
  coach.tick(now, welcome || scene);
}
$('coach-skip').onclick = () => coach.skip();
// B5 (#77): the how-to-play page reads the same lessons; "Practise again" only forgets the read mark.
/** @param {import('./coach.js').Step[]} list */
const keysOf = (list) => list.map((step) => step.key);
const howto = startHowTo(coach, [
  ['flight', keysOf(flightSteps)],
  ['demo', keysOf(demoSteps)],
  ['voyage', keysOf(voyageSteps)],
]);
onLang(() => {
  if ($as('howto', HTMLDialogElement).open) howto.paint();
});
// ------------------------------------------------------------------ how to play
// help.js draws the page (a shared file, copied unchanged), help_text.js has its words. The flight
// waits while the page is open and goes on only if it was running before.
let flying = false;
const help = window.TmHelp.mount({
  text,
  icons,
  lang: getLang,
  setLang,
  button: () => $('help'),
  pause: (on) => {
    if (on) flying = Boolean(engine) && !paused;
    if (flying) pause(on);
  },
  place: () => [
    voyage,
    state?.leg,
    state?.scene,
    $('welcome').hidden,
    $as('rate', HTMLSelectElement).value,
    getLang(),
  ],
  clock: () => state?.time ?? 0,
  play: () => {
    choose(2);
    const answer = $('scene-options').firstElementChild;
    if (answer instanceof HTMLElement) answer.click();
  },
  extra: [
    {
      text: { ja: '手順の札をもう一度見る', en: 'See the step-by-step cards again' },
      run: () => $('howto-open').click(),
    },
  ],
});
$('help').addEventListener('click', help.open);
// ------------------------------------------------------------------ records and evolving hero (#131)
const recordsState = loadRecords();
let activeTitleStage = titleStage(recordsState);
let activeArtSrc = titleStageAsset(activeTitleStage);
const heroArt = $as('hero-art', HTMLImageElement);
const heroArtNext = $as('hero-art-next', HTMLImageElement);

/**
 * Loads one hero stage image lazily (only the active stage is fetched on startup).
 * @param {number} stage
 * @param {boolean} animate
 * @returns {Promise<void>}
 */
function applyTitleStage(stage, animate) {
  const clamped = Math.max(0, Math.min(TITLE_STAGE_COUNT - 1, Math.floor(stage)));
  const src = titleStageAsset(clamped);
  const img = new Image();
  img.src = src;
  return img
    .decode()
    .then(() => {
      activeTitleStage = clamped;
      activeArtSrc = src;
      if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches || !heroArt.src) {
        heroArtNext.classList.remove('fade-in');
        heroArt.src = src;
      } else {
        heroArtNext.src = src;
        heroArtNext.classList.remove('fade-in');
        void heroArtNext.offsetWidth;
        heroArtNext.classList.add('fade-in');
        setTimeout(() => {
          heroArt.src = src;
          heroArtNext.classList.remove('fade-in');
        }, 1450);
      }
      syncRecordsView();
    })
    .catch(() => {
      if (!heroArt.src) heroArt.src = src;
      syncRecordsView();
    });
}
void applyTitleStage(activeTitleStage, false);

function syncRecordsButtons() {
  const label = buttonLabel(recordsState, getLang());
  const fresh = recordsState.unseen.size > 0;
  for (const btn of buttons('.records-open')) {
    btn.textContent = label;
    btn.classList.toggle('fresh', fresh);
  }
}

let recordsFlying = false;
const recordsModal = mountRecordsModal({
  state: recordsState,
  getLang,
  onPause: (on) => {
    if (on) recordsFlying = Boolean(engine) && !paused;
    if (recordsFlying) pause(on);
  },
  onViewed: () => {
    syncRecordsButtons();
    syncRecordsView();
  },
});

function syncRecordsView() {
  window.recordsView = {
    percent: completionPercent(recordsState),
    unlocked: recordsState.unlocked.size,
    total: ITEMS.length,
    stage: activeTitleStage,
    stageCount: TITLE_STAGE_COUNT,
    artSrc: activeArtSrc,
    open: () => recordsModal.open(),
    close: () => recordsModal.close(),
    previewStage: (stage) => applyTitleStage(stage, false),
  };
}

/** @param {boolean} changed */
function afterRecordChange(changed) {
  if (!changed) return;
  saveRecords(recordsState);
  syncRecordsButtons();
  const nextStage = titleStage(recordsState);
  if (nextStage > activeTitleStage) {
    void applyTitleStage(nextStage, true);
  }
  syncRecordsView();
}

for (const btn of buttons('.records-open')) {
  btn.addEventListener('click', () => recordsModal.open());
}
syncRecordsButtons();
syncRecordsView();
// ------------------------------------------------------------------ music (docs/bgm.md)
// Ballad on the welcome, manual flight and the demonstration, a pulse track while flying a leg of
// the Ice Run, quiet music under a scene and its own track at Lamp Quay. Nothing loads before the
// first press. M is the Ice Run's match burn, so N toggles the music.
const music = new BgmPlayer();
const muteButton = $as('mute', HTMLButtonElement);
let muted = false;
/** @param {boolean} value */
function setMuted(value) {
  muted = value;
  muteButton.setAttribute('aria-pressed', String(muted));
  muteButton.setAttribute('aria-label', obs(muted ? 'play' : 'mute'));
  muteButton.title = obs(muted ? 'mute-off' : 'mute-on');
}
muteButton.onclick = () => setMuted(!muted);
// ------------------------------------------------------------------ languages (docs/i18n.md)
// One switch for the whole page. Screens not yet moved to the dictionary stay English (marked lang="en").
const langButton = $as('lang', HTMLButtonElement);
onLang(() => {
  if (!voyage || !state || state.scene < 0) return;
  relabeling = true;
  shownScene = -2;
  showScene();
  relabeling = false;
});
onLang((lang) => {
  $as('lab-link', HTMLAnchorElement).href =
    lang === 'ja' ? 'lagrange.html?lang=ja' : 'lagrange.html';
  langButton.textContent = obs('lang');
  langButton.lang = lang === 'en' ? 'ja' : 'en';
  langButton.setAttribute('aria-label', obs('lang-label'));
  setMuted(muted);
  syncRecordsButtons();
  recordsModal.refresh();
});
langButton.onclick = () => setLang(getLang() === 'en' ? 'ja' : 'en');
setLang(startLang());
window.addEventListener('pointerdown', () => music.unlock(), true);
window.addEventListener(
  'keydown',
  (event) => {
    music.unlock();
    if (
      event.key.toLowerCase() === 'n' &&
      !event.repeat &&
      !/^(SELECT|INPUT)$/.test(tagOf(event.target))
    )
      setMuted(!muted);
  },
  true,
);
const musicCue = () => {
  const s = voyage && state && state.scene >= 0 ? SCENES[state.scene] : null;
  return cue({
    voyage,
    scene: s ? s.id : null,
    heavy: Boolean(s?.heavy),
    paused,
    over: Boolean(voyage && finished()),
  });
};
function musicFrame() {
  music.set(musicCue(), muted);
}
Object.defineProperty(window, 'musicView', {
  get: () => ({ cue: musicCue(), ...music.state() }),
});
// Read-only observations for automated verification and scientific inspection.
Object.defineProperty(window, 'orbitView', {
  value: Object.freeze({
    get snapshot() {
      if (!state) return null;
      const scene = voyage && state.scene >= 0 ? SCENES[state.scene].id : null;
      return {
        ...state,
        paused,
        voyage,
        scene,
        artReady: sprite.complete && sprite.naturalWidth > 0,
        bannerShown: !$('banner').hidden,
        bannerText: $('banner').textContent,
        heavyLog: heavyLog.map((h) => ({ ...h })),
        sceneText: $('scene').hidden ? '' : $('scene-text').textContent,
        burst: performance.now() / 1000 - burstAt < BURST_SECONDS,
        coach: coach.view(),
        untranslated: untranslated(),
        layout: { ...layout, gauge: layout.gauge && { ...layout.gauge } },
        result: $('scene').hidden
          ? null
          : (document.getElementById('scene-result')?.className ?? null),
      };
    },
  }),
});
// Common test hook of the playability gate. Read-only.
// Logical units are the canvas's CSS pixels, so a point is (clientX - canvas.left, clientY - canvas.top).
// DOM words and buttons are measured by the gate directly; the canvas labels are measured through fillText.
/** @param {Element | null} el */
function fromCanvas(el) {
  if (!el || (el instanceof HTMLElement && el.hidden) || !el.getClientRects().length) return null;
  const c = canvas.getBoundingClientRect(),
    r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2 - c.left, y: r.top + r.height / 2 - c.top };
}
window.__tmGate = {
  version: 1,
  get logical() {
    const r = canvas.getBoundingClientRect();
    return { w: r.width || 1, h: r.height || 1 };
  },
  scene: () =>
    !state
      ? 'loading'
      : !$('welcome').hidden
        ? 'title'
        : voyage && state.scene >= 0
          ? `scene:${SCENES[state.scene].id}`
          : finished()
            ? 'done'
            : paused
              ? 'paused'
              : 'play',
  // The first goal: the ice run's first conversation answered (Ilse's dock scene closed, the tug cast off).
  goal: () => Boolean(voyage && state && (state.leg > 0 || (state.scene < 0 && state.count > 0))),
  objective: () => $('mission-title').textContent,
  texts: () => [],
  targets: () => [],
  // The run is a transfer between rings, not a walk: there is no screen direction to steer.
  player: () => null,
  // Where a player who reads the screen would tap next: the welcome card, the open scene's first answer, or Resume.
  hint: () => {
    if (!state) return null;
    if (!$('welcome').hidden) return fromCanvas($('welcome-start'));
    if (voyage && state.scene >= 0) return fromCanvas($('scene-options').firstElementChild);
    if (paused && !finished()) return fromCanvas($('pause'));
    return null;
  },
};
Promise.resolve()
  .then(() => createOrbit())
  .then((module) => {
    engine = module;
    reset(0, false);
    for (const id of [
      'voyage',
      'welcome-start',
      'pilot',
      'demo',
      'pause',
      'reset',
      'voyage-reset',
    ]) {
      $as(id, HTMLButtonElement).disabled = false;
    }
    requestAnimationFrame(frame);
  })
  .catch(() => {
    $('status').dataset.state = 'stop';
    say($('status'), 's-failed');
  });
