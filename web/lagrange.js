// Only drawing, controls and timing. All states, potentials, roots and contour
// edge intersections come from the same C functions as the terminal output.
import { createCoach } from './coach.js';
import { setLang, startLang } from './i18n.js';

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
const names = [
  'x',
  'y',
  'vx',
  'vy',
  'time',
  'c',
  'c0',
  'error',
  'mu',
  'level',
  'segments',
  'status',
  'preset',
  'ix',
  'iy',
  'growth1',
  'growth4',
  'wShort',
  'wLong',
  'routh',
  'hill',
];
/** @type {LagrangeModule | null} */
let engine = null;
/** @type {Record<string, number> | null} */
let state = null;
let paused = true,
  last = 0,
  elapsed = 0,
  preset = 0,
  level = 0,
  inertial = false,
  /** @type {number[][]} */
  trail = [],
  /** @type {number[][]} */
  history = [],
  /** @type {number[][]} */
  segments = [],
  /** @type {boolean[]} */
  mask = [];
/** The loaded C engine; the controls stay disabled until it is. */
function core() {
  if (!engine) throw new Error('the C engine is not loaded');
  return engine;
}
/** The lab's values by name; `names` follows enum LabValue in src/lagrange.h. */
const fields = () => Object.fromEntries(names.map((name, i) => [name, core()._lab_value(i)]));
function reset(start = false) {
  const engine = core();
  engine._lab_set_level(level);
  engine._lab_reset(preset);
  state = fields();
  paused = !start;
  elapsed = 0;
  trail = [[state.x, state.y, state.ix, state.iy]];
  history = [[0, 0]];
  segments = Array.from({ length: state.segments }, (_, i) => [
    engine._lab_segment_x1(i),
    engine._lab_segment_y1(i),
    engine._lab_segment_x2(i),
    engine._lab_segment_y2(i),
  ]);
  mask = Array.from(
    { length: 80 * 80 },
    (_, i) =>
      engine._lab_allowed(
        -1.7 + (((i % 80) + 0.5) * 3.4) / 80,
        -1.7 + ((Math.floor(i / 80) + 0.5) * 3.4) / 80,
      ) < 0,
  );
  $('points').replaceChildren();
  for (let i = 1; i <= 5; i++) {
    const row = document.createElement('tr');
    for (const text of [
      `L${i}`,
      ...[engine._lab_point_x(i), engine._lab_point_y(i), engine._lab_point_c(i)].map((v) =>
        v.toFixed(6),
      ),
    ]) {
      const cell = document.createElement('td');
      cell.textContent = text;
      row.append(cell);
    }
    $('points').append(row);
  }
  update();
  draw();
}
function update() {
  if (!state) return;
  $('l4').setAttribute('aria-pressed', String(preset === 0));
  $('l1').setAttribute('aria-pressed', String(preset === 1));
  $('pause').textContent = state.status
    ? 'Stopped'
    : paused
      ? state.time
        ? 'Resume'
        : 'Start'
      : 'Pause';
  $as('pause', HTMLButtonElement).disabled = Boolean(state.status);
  $('experiment').textContent = preset ? 'Through the L1 gateway.' : 'A little nudge at L4.';
  $('guidance').textContent = preset
    ? 'The traveller starts to the left of L1, moving right. Watch it pass the gateway; the primaries stay fixed in this rotating view.'
    : 'The displaced traveller loops near L4. Let it run, then compare the open and closed boundaries around L1.';
  $('run-status').textContent =
    state.status === 1
      ? 'Stopped before a close encounter exceeds the accuracy budget. Reset to try again.'
      : state.status === 2
        ? '60 T observation complete. Reset to start again.'
        : paused
          ? 'Ready / time paused'
          : 'Coasting / no thrust';
  $('time').textContent = state.time.toFixed(2);
  $('c').textContent = state.c.toFixed(9);
  $('boundary-c').textContent = state.level.toFixed(9);
  $('max-error').textContent = state.error.toExponential(2);
  $('mu').textContent = state.mu.toFixed(9);
  $('mass-out').textContent = state.mu.toFixed(4);
  const stable = state.growth4 === 0;
  $('stability').textContent = stable
    ? `μ is below Routh's limit ${state.routh.toFixed(5)}: L4 and L5 are linearly stable.`
    : `μ is above Routh's limit ${state.routh.toFixed(5)}: a nudge at L4 spirals away, e-folding every ${(1 / state.growth4).toFixed(1)} T.`;
  $('periods').textContent = stable
    ? `${((2 * Math.PI) / state.wShort).toFixed(2)} · ${((2 * Math.PI) / state.wLong).toFixed(2)}`
    : 'none (unstable)';
  $('growth4').textContent = state.growth4.toFixed(4);
  $('growth1').textContent = state.growth1.toFixed(4);
  $('hill').textContent = state.hill.toFixed(4);
  $('view').textContent = inertial ? 'View: inertial frame' : 'View: rotating frame';
  $('view').setAttribute('aria-pressed', String(inertial));
  $('frame').textContent = inertial
    ? 'Inertial · the pair turns once per 2π T'
    : 'Rotating with the pair · separation 1 L';
  $('error').textContent = `max |ΔC| ${state.error.toExponential(2)}`;
  $('comparison').textContent = level
    ? 'Comparison only: grey regions use the selected boundary C. The amber traveller keeps its own C, shown in the data panel.'
    : 'The boundary uses the traveller’s initial C; it cannot enter the grey regions while C is conserved.';
}
/** @param {string} id */
function context(id) {
  const canvas = $as(id, HTMLCanvasElement),
    box = canvas.getBoundingClientRect(),
    dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(box.width * dpr);
  canvas.height = Math.round(box.height * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error(`no 2D context for #${id}`);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.font = '14px ui-monospace,monospace';
  return { ctx, w: box.width, h: box.height };
}
function draw() {
  if (!state) return;
  const engine = core();
  const { ctx, w, h } = context('map'),
    scale = Math.min(w - 48, h - 48) / 3.4;
  /** @type {(x: number, y: number) => [number, number]} */
  const flat = (x, y) => [w / 2 + x * scale, h / 2 - y * scale];
  // View transform only: the rotating picture is turned by the elapsed angle n t.
  const cos = Math.cos(inertial ? state.time : 0),
    sin = Math.sin(inertial ? state.time : 0);
  /** @type {(x: number, y: number) => [number, number]} */
  const point = (x, y) => flat(x * cos - y * sin, x * sin + y * cos);
  for (let i = 0; i < mask.length; i++)
    if (mask[i]) {
      const [x, y] = point(
          -1.7 + (((i % 80) + 0.5) * 3.4) / 80,
          -1.7 + ((Math.floor(i / 80) + 0.5) * 3.4) / 80,
        ),
        side = (3.4 / 80) * scale + 1;
      ctx.fillStyle = '#626b874c';
      ctx.fillRect(x - side / 2, y - side / 2, side, side);
    }
  ctx.strokeStyle = '#354b5b';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(12, h / 2);
  ctx.lineTo(w - 12, h / 2);
  ctx.moveTo(w / 2, 12);
  ctx.lineTo(w / 2, h - 12);
  ctx.stroke();
  ctx.fillStyle = '#b3c1cc';
  ctx.fillText(inertial ? 'X / L' : 'x / L', w - 52, h / 2 + 18);
  ctx.fillText(inertial ? 'Y / L' : 'y / L', w / 2 + 8, 18);
  ctx.strokeStyle = '#8ddbe3';
  ctx.beginPath();
  for (const [x1, y1, x2, y2] of segments) {
    ctx.moveTo(...point(x1, y1));
    ctx.lineTo(...point(x2, y2));
  }
  ctx.stroke();
  ctx.strokeStyle = '#efbd84';
  ctx.lineWidth = 2;
  ctx.beginPath();
  trail.forEach(([x, y, ix, iy], i) => {
    const p = inertial ? flat(ix, iy) : flat(x, y);
    if (i) ctx.lineTo(...p);
    else ctx.moveTo(...p);
  });
  ctx.stroke();
  for (let i = 1; i <= 5; i++) {
    const [x, y] = point(engine._lab_point_x(i), engine._lab_point_y(i));
    ctx.strokeStyle = '#eee9df';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 4, y);
    ctx.lineTo(x + 4, y);
    ctx.moveTo(x, y - 4);
    ctx.lineTo(x, y + 4);
    ctx.stroke();
    ctx.fillStyle = '#eee9df';
    ctx.fillText(`L${i}`, x + 5, y - 8);
  }
  /** @type {[number, number, string][]} */
  const bodies = [
    [-state.mu, 7, '#efbd84'],
    [1 - state.mu, 5, '#b5a2ee'],
  ];
  for (const [x, r, color] of bodies) {
    const p = point(x, 0);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(...p, r, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.fillStyle = '#efbd84';
  ctx.beginPath();
  ctx.arc(...(inertial ? flat(state.ix, state.iy) : flat(state.x, state.y)), 4, 0, 2 * Math.PI);
  ctx.fill();
  const chart = context('jacobi'),
    c = chart.ctx,
    W = chart.w,
    H = chart.h;
  const xmax = Math.max(1, state.time),
    yrange = Math.max(1e-14, state.error * 1.2);
  c.fillStyle = '#b3c1cc';
  c.fillText(`ΔC / (L²/T²) · ±${yrange.toExponential(1)}`, 12, 20);
  c.fillText('0', 12, H / 2 + 4);
  c.fillText(`t: 0 → ${state.time.toFixed(2)} T`, 12, H - 10);
  c.strokeStyle = '#354b5b';
  c.beginPath();
  c.moveTo(40, H / 2);
  c.lineTo(W - 12, H / 2);
  c.stroke();
  c.strokeStyle = '#8ddbe3';
  c.beginPath();
  history.forEach(([t, d], i) => {
    const x = 40 + (t / xmax) * (W - 56),
      y = H / 2 - (d / yrange) * (H / 2 - 32);
    if (i) c.lineTo(x, y);
    else c.moveTo(x, y);
  });
  c.stroke();
}
/** @param {number} now */
function frame(now) {
  if (engine && state && !paused && !state.status) {
    elapsed += Math.min((now - last) / 1000, 0.1);
    while (elapsed >= 0.04 && !state.status) {
      engine._lab_tick(1);
      const next = fields();
      state = next;
      elapsed -= 0.04;
      trail.push([next.x, next.y, next.ix, next.iy]);
      history.push([next.time, next.c - next.c0]);
    }
    if (state.status) paused = true;
    update();
    draw();
  }
  coachFrame();
  last = now;
  requestAnimationFrame(frame);
}
// ------------------------------------------------------------------ the lab's walk-through (#76, docs/tutorial.md)
// Each step waits for your own input (a preset, a pause, the view, the neck level); nothing here presses a control
// or sets a C value, and the stop rule stays the C's. Read marks last for this tab only.
const coach = createCoach();
const used = { preset: false, paused: false, view: false, level: false };
/** @type {import('./coach.js').Step[]} */
const labSteps = [
  { target: '.presets', key: 'lab-pick', done: () => used.preset },
  { target: '#pause', key: 'lab-pause', done: () => used.paused },
  { target: '#view', key: 'lab-view', done: () => used.view },
  { target: '#level', key: 'lab-level', done: () => used.level },
];
function coachFrame() {
  if (!state) return;
  coach.teach('lab', labSteps);
  const now = performance.now();
  if (state.status) coach.tellOnce('lab-stop', now);
  coach.tick(now, false);
}
$('coach-skip').onclick = () => coach.skip();
function pause() {
  if (!engine) return;
  paused = true;
  elapsed = 0;
  update();
}
$('l4').onclick = () => {
  used.preset = true;
  preset = 0;
  reset(true);
};
$('l1').onclick = () => {
  used.preset = true;
  preset = 1;
  reset(true);
};
$('pause').onclick = () => {
  paused = !paused;
  if (paused && state && state.time > 0) used.paused = true;
  elapsed = 0;
  update();
};
$('reset').onclick = () => reset(false);
$('mass').oninput = () => {
  core()._lab_set_mu(Number($as('mass', HTMLInputElement).value));
  reset(false);
};
$('view').onclick = () => {
  used.view = true;
  inertial = !inertial;
  update();
  draw();
};
$('level').onchange = () => {
  used.level = true;
  level = Number($as('level', HTMLSelectElement).value);
  reset(false);
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
window.addEventListener('blur', pause);
window.addEventListener('resize', draw);
Object.defineProperty(window, 'lagrangeView', {
  value: Object.freeze({
    get snapshot() {
      return state
        ? {
            ...state,
            paused,
            inertial,
            levelIndex: level,
            points: Array.from({ length: 5 }, (_, i) => [
              core()._lab_point_x(i + 1),
              core()._lab_point_y(i + 1),
            ]),
            trailLength: trail.length,
            coach: coach.view(),
          }
        : null;
    },
  }),
});
setLang(startLang());
Promise.resolve()
  .then(() => createLagrange())
  .then((module) => {
    engine = module;
    reset();
    for (const id of ['l4', 'l1', 'pause', 'reset', 'level', 'mass', 'view']) {
      const control = $(id);
      if (
        control instanceof HTMLButtonElement ||
        control instanceof HTMLInputElement ||
        control instanceof HTMLSelectElement
      )
        control.disabled = false;
    }
    requestAnimationFrame(frame);
  })
  .catch(() => {
    $('run-status').textContent = 'Could not load the C engine. Reload to retry.';
  });
