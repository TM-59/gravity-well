// The Ice Run's moments of success and the gauge of the leg in progress (#70, #71, docs/feedback.md).
// Drawing only: every value comes from the C voyage (src/voyage.c) through app.js. Nothing here changes
// the orbit, the fuel, the target or the judgement, and no random numbers are used.
import { obs } from './i18n.js';

/** How long the leg-cleared burst fills the chart, in seconds of the page clock. */
export const BURST_SECONDS = 2.4;
/** Fuel at which the gauge ring is full (the same scale as the tank bar of the flight data panel). */
const FULL_TANK = 0.8;
/** The C clears a leg when the semi-major axis is within this share of the target (CLEAR_A). */
const RING_BAND = 0.04;

const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The leg-cleared burst over the whole chart: a green wash, rings spreading from the target ring, ice
 * shards and the leg number in large type. With reduced motion the wash and the words stand still.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ w: number, h: number, cx: number, cy: number, ring: number }} at chart size, star, ring radius
 * @param {number} age seconds since the leg was cleared
 * @param {number} leg legs cleared so far (1..4; Lamp Quay has its own ending)
 */
export function drawBurst(ctx, { w, h, cx, cy, ring }, age, leg) {
  if (age < 0 || age > BURST_SECONDS) return;
  const still = reduceMotion(),
    k = age / BURST_SECONDS,
    fade = still ? 1 - k * 0.5 : 1 - k;
  ctx.save();
  ctx.fillStyle = `rgba(159, 224, 168, ${0.28 * fade})`;
  ctx.fillRect(0, 0, w, h);
  if (!still) {
    for (let i = 0; i < 3; i++) {
      const grow = ring + (k * 2.2 - i * 0.18) * Math.max(w, h) * 0.5;
      if (grow <= ring) continue;
      ctx.strokeStyle = `rgba(159, 224, 168, ${0.7 * fade})`;
      ctx.lineWidth = 6 - i * 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, grow, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Ice shards on golden-angle spokes: the same picture every time.
    for (let i = 0; i < 36; i++) {
      const angle = i * 2.399963,
        reach = ring + (40 + (i % 6) * 22) * Math.min(1, k * 2.5),
        x = cx + Math.cos(angle) * reach,
        y = cy + Math.sin(angle) * reach;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle + k * 6);
      ctx.fillStyle = i % 3 ? `rgba(220, 244, 255, ${fade})` : `rgba(141, 219, 227, ${fade})`;
      ctx.fillRect(-2, -7, 4, 14);
      ctx.restore();
    }
  }
  const title = obs('burst-cleared').replace('{n}', String(leg)),
    pop = still ? 1 : 1 + 0.25 * Math.max(0, 1 - k * 4);
  // The largest type that keeps the words inside 90 % of the chart, even at the height of the pop.
  ctx.font = '700 72px ui-sans-serif,system-ui,sans-serif';
  const size = Math.max(16, Math.min(72, (72 * w * 0.9) / (ctx.measureText(title).width * 1.25)));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.font = `700 ${Math.round(size * pop)}px ui-sans-serif,system-ui,sans-serif`;
  ctx.globalAlpha = Math.min(1, fade * 1.6);
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#06110c';
  ctx.strokeText(title, w / 2, h / 2 - size * 0.35);
  ctx.fillStyle = '#d9ffdf';
  ctx.fillText(title, w / 2, h / 2 - size * 0.35);
  ctx.font = `600 ${Math.round(Math.max(16, size * 0.36))}px ui-sans-serif,system-ui,sans-serif`;
  const sub = obs('burst-matched');
  ctx.lineWidth = 6;
  ctx.strokeText(sub, w / 2, h / 2 + size * 0.6);
  ctx.fillStyle = '#9fe0a8';
  ctx.fillText(sub, w / 2, h / 2 + size * 0.6);
  ctx.restore();
}

/**
 * @typedef {object} Gauge
 * @property {number} fuel tank, delta-v in L/T (C)
 * @property {number} redLine the tank's red line (C)
 * @property {number} target the leg's target ring radius in L (C)
 * @property {number} apoRead apoapsis as the wobbling gauges read it (C)
 * @property {number} periRead periapsis as the wobbling gauges read it (C)
 * @property {number} wobble relative wobble of the readout (C)
 * @property {number} matchError match error in L/T (C)
 * @property {number} leg legs cleared so far (C)
 * @property {number} held T grappled to the pod (C)
 * @property {number} holdNeed T the pod needs (C, 0 when there is no pod)
 */

/**
 * Where the corner gauge sits on a chart `w` wide: the dark disc (radius + 4) and the row of leg pips.
 * @param {number} w chart width in CSS px
 */
export const gaugeBox = (w) => ({ x: w - 86, y: 6, w: 80, h: 92 });

/**
 * The corner gauge of a leg in progress, in the chart's top-right corner: the outer ring is the tank
 * (with its red line), the inner ring how close the read orbit is to the target ring (green inside the
 * band the C clears on; the pale arc is the readout's wobble), the centre the match error, and five pips
 * the legs. It reads the gauges' values, which wobble; the true orbit stays the C's own business.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w chart width in CSS px
 * @param {Gauge} g
 * @returns {{ x: number, y: number, size: number }} where the gauge is drawn
 */
export function drawGauge(ctx, w, g) {
  const size = 72,
    r = size / 2,
    x = w - size - 10,
    y = 10,
    cx = x + r,
    cy = y + r;
  const start = -Math.PI / 2,
    turn = Math.PI * 2,
    tank = Math.max(0, Math.min(1, g.fuel / FULL_TANK)),
    red = g.fuel < g.redLine;
  ctx.save();
  ctx.fillStyle = '#0a141bd9';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 4, 0, turn);
  ctx.fill();
  /** @param {number} radius @param {number} from @param {number} to @param {string} colour @param {number} width */
  const arc = (radius, from, to, colour, width) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, start + from * turn, start + to * turn);
    ctx.stroke();
  };
  arc(r - 3, 0, 1, '#ffffff1a', 6);
  arc(r - 3, 0, tank, red ? '#e07d52' : '#8ddbe3', 6);
  const line = Math.min(1, g.redLine / FULL_TANK);
  arc(r - 3, line - 0.006, line + 0.006, '#ffb38a', 10);
  // Inner ring: 1 when the read semi-major axis sits on the target, 0 at 25 % away.
  const a = (g.apoRead + Math.max(0, g.periRead)) / 2,
    off = Math.abs(a - g.target) / g.target,
    fit = Math.max(0, 1 - off / 0.25),
    inBand = off < RING_BAND;
  arc(r - 12, 0, 1, '#ffffff14', 5);
  arc(r - 12, 0, fit, inBand ? '#9fe0a8' : '#d2af83', 5);
  const shake = Math.min(1, g.wobble / 0.25);
  if (shake > 0.01)
    arc(r - 12, Math.max(0, fit - shake / 2), Math.min(1, fit + shake / 2), '#ffffff40', 2);
  if (g.holdNeed > 0) arc(r - 18, 0, Math.min(1, g.held / g.holdNeed), '#f5d19e', 3);
  ctx.fillStyle = '#eee9df';
  ctx.font = '600 14px ui-monospace,monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(g.matchError.toFixed(2), cx, cy);
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(x + 8 + i * 14, y + size + 12, 4, 0, turn);
    ctx.fillStyle = i < g.leg ? '#9fe0a8' : '#ffffff26';
    ctx.fill();
  }
  ctx.restore();
  return { x, y, size };
}

/**
 * The frame of the chart while the engine burns (cyan) or the tank is in the red (amber). Steady with
 * reduced motion, a slow pulse otherwise.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {'burn' | 'red' | null} kind
 * @param {number} now seconds of the page clock
 */
export function drawFrame(ctx, w, h, kind, now) {
  if (!kind) return;
  const pulse = reduceMotion() ? 0.7 : 0.55 + 0.3 * Math.sin(now * 6);
  ctx.save();
  ctx.strokeStyle =
    kind === 'burn' ? `rgba(141, 219, 227, ${pulse})` : `rgba(224, 125, 82, ${pulse})`;
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);
  ctx.restore();
}
