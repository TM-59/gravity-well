/* Local only: exercise the real WASM with keyboard/pointer input and capture it. */
/** @type {typeof import('playwright')} */
const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { chromium } = playwright;
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const root = path.resolve('dist');
/** @type {Record<string, string>} */
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};
const server = http.createServer((req, res) => {
  const file = path.resolve(
    root,
    `.${decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname)}`,
  );
  const target = file === root ? path.join(root, 'index.html') : file;
  if (!target.startsWith(root + path.sep)) {
    res.writeHead(403).end();
    return;
  }
  fs.readFile(target, (error, data) => {
    if (error) res.writeHead(404).end();
    else {
      res.setHeader('Content-Type', mime[path.extname(target)] || 'application/octet-stream');
      res.end(data);
    }
  });
});
/** @type {import('playwright').Browser | undefined} */
let browser;
let checks = 0;
/**
 * @param {unknown} condition
 * @param {string} message
 */
const check = (condition, message) => {
  assert.ok(condition, message);
  checks++;
};
/** @param {import('playwright').Page} page */
const observe = async (page) => {
  const snapshot = await page.evaluate(() => window.orbitView?.snapshot ?? null);
  if (!snapshot) throw new Error('the observatory has no snapshot yet');
  return snapshot;
};
/** @param {import('playwright').Locator} locator */
const boxOf = async (locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error('the element is not visible');
  return box;
};
/**
 * @param {import('playwright').Page} page
 * @param {string} url
 */
async function ready(page, url) {
  await page.goto(url);
  await page.waitForFunction(() => window.orbitView?.snapshot?.artReady);
  await page.clock.install({ time: CLOCK_ORIGIN });
}
// #87: every page's fake clock starts here, so the frame grid (16 ms from the origin) is the same in every run.
const CLOCK_ORIGIN = Date.UTC(2026, 0, 1);
/**
 * Stops the fake clock on the frame grid at least 200 ms ahead: from here it moves only by runFor, and the first
 * frame always sees the capped 0.1 s step, so the same inputs give the same flight on a busy machine too.
 * @param {import('playwright').Page} page
 */
async function freeze(page) {
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(CLOCK_ORIGIN + 16 * Math.ceil((now - CLOCK_ORIGIN + 200) / 16));
}
/**
 * An open scene is captured with its picture in place, not halfway through the fade.
 * @param {import('playwright').Page} page
 */
async function settle(page) {
  if (!(await page.locator('#scene').isVisible())) return;
  await page.locator('#scene-art.ready').waitFor({ state: 'attached' });
  await page.evaluate(() => {
    for (const motion of document.getElementById('scene')?.getAnimations({ subtree: true }) ?? [])
      motion.finish();
  });
}
/**
 * @param {import('playwright').Page} page
 * @param {string} name
 */
async function capture(page, name) {
  await settle(page);
  const open = await page.locator('#scene').isVisible();
  await page.screenshot({
    path: `docs/images/${name}.jpg`,
    type: 'jpeg',
    quality: 88,
    // An open scene covers the screen, not the page.
    fullPage: !open,
  });
}
/* A pilot that only reads the screen's numbers and Ilse's count: Raise/Lower until the far side of the orbit touches the
 * ring (or her "cut"), coast to the ring (or her "now"), Match until the error is tiny; on the pod's ring, engine off. */
/**
 * Goes to the last page of the open scene, where its answers are.
 * @param {import('playwright').Page} page
 * @param {boolean} [skip] in one press; otherwise page after page with Next
 */
async function toAnswers(page, skip = true) {
  const button = page.locator(skip ? '#scene-options .skip' : '#scene-options .next');
  while (await button.count()) await button.click();
}
/**
 * @param {import('playwright').Page} page
 * @param {{ route: number, ilse: number, shots: boolean }} plan
 */
async function flyIceRun(page, { route, ilse, shots }) {
  await page.getByRole('button', { name: 'Fly the ice run' }).click();
  await page.selectOption('#rate', '4');
  // #87: while the autopilot flies, the page clock moves only when it calls runFor, so the same inputs
  // give the same flight on a busy machine too.
  await freeze(page);
  const still = await page.evaluate(() => performance.now());
  await new Promise((resolve) => setTimeout(resolve, 300));
  check(
    (await page.evaluate(() => performance.now())) === still,
    'the page clock stands still between autopilot steps',
  );
  /** @type {(string | null)[]} */
  const order = [];
  /** @type {'raise' | 'lower' | 'match' | null} */
  let held = null;
  let phase = 'transfer',
    heavyQuiet = 0,
    guard = 0,
    shot = 0,
    leg = -1,
    tows = 0,
    coast = 0,
    dir = true;
  const keyFor = { raise: 'w', lower: 's', match: 'm' };
  /** @param {'raise' | 'lower' | 'match' | null} name */
  const set = async (name) => {
    if (held === name) return;
    if (held) await page.keyboard.up(keyFor[held]);
    held = name;
    if (name) await page.keyboard.down(keyFor[name]);
  };
  for (;;) {
    const v = await observe(page);
    if (process.env.SMOKE_DEBUG && guard % 50 === 0)
      console.log(
        JSON.stringify({
          guard,
          phase,
          held,
          scene: v.scene,
          paused: v.paused,
          leg: v.leg,
          t: v.time,
          r: v.radius,
          tg: v.target,
          a: v.a,
          e: v.e,
          apo: v.apoRead,
          peri: v.periRead,
          cue: v.cue,
          count: v.count,
          me: v.matchError,
          fuel: v.fuel,
          cmd: v.command,
          drift: v.drift,
        }),
      );
    if (++guard >= 3000) check(false, 'ice run finishes');
    if (v.scene) {
      await set(null);
      if (order[order.length - 1] !== v.scene) {
        order.push(v.scene);
        if (v.scene === 'flare' || v.scene === 'ilse' || v.scene === 'silence') {
          const quiet =
            !v.bannerShown && v.banner === 0 && (await page.locator('#scene.heavy').isVisible());
          if (shots && v.scene === 'ilse') await capture(page, 'ice-run-bottom');
          if (v.scene !== 'flare')
            check(v.result === 'quiet', 'a heavy scene shows the leg as one plain line');
          await toAnswers(page);
          await page
            .locator('#scene-options .answer')
            .nth(v.scene === 'ilse' ? ilse : 0)
            .click();
          await page.clock.runFor(200);
          const after = await observe(page);
          if (quiet && after.loud === v.loud && !(after.bannerShown && after.banner === 1))
            heavyQuiet++;
          continue;
        }
        if (v.scene === 'quay') {
          check(v.result === 'quay', 'Lamp Quay stacks up the whole run');
          if (shots) await capture(page, 'ice-run-ending');
          await page.clock.resume();
          return {
            order,
            ending: v.ending,
            endingText: v.story?.all ?? '',
            heavyQuiet,
            time: v.time,
          };
        }
        if (v.scene === 'route' || v.scene === 'beacon')
          check(v.result === 'cleared', 'an ordinary leg opens its scene with the result');
        if (shots && v.scene === 'route') await capture(page, 'ice-run-choice');
        // The dock is read with Next, one voice a page; the others jump to their answers (#133).
        await toAnswers(page, v.scene !== 'dock');
        await page
          .locator('#scene-options .answer')
          .nth(v.scene === 'route' ? route : 0)
          .click();
        if (v.scene === 'route' || v.scene === 'beacon') {
          await page.clock.runFor(300);
          // After the buoy the flare (a heavy scene) takes the screen: no burst over it.
          const after = await observe(page);
          if (after.scene === 'flare') check(!after.burst, 'no burst over a heavy scene');
          else check(after.burst, 'the cleared leg bursts over the chart');
          if (shots && v.scene === 'route') await capture(page, 'ice-run-cleared');
        }
        phase = 'transfer';
        continue;
      }
    }
    if (v.paused && !v.scene) await page.locator('#pause').click();
    const out = v.target > v.radius,
      onRing = Math.abs(v.a - v.target) < 0.04 * v.target && v.e < 0.04;
    if (v.leg !== leg || v.tows !== tows) {
      leg = v.leg;
      tows = v.tows;
      phase = 'transfer';
    }
    if (v.drift > 0 || v.held > 0) await set(null);
    else if (phase === 'transfer') {
      dir = out;
      const done =
        v.cue === 1 || (!v.count && (dir ? v.apoRead >= v.target : v.periRead <= v.target));
      if (done) {
        phase = 'coast';
        coast = 0;
        await set(null);
      } else await set(dir ? 'raise' : 'lower');
    } else if (phase === 'coast') {
      coast++;
      if (
        v.cue === 2 ||
        Math.abs(v.radius - v.target) < 0.02 * v.target ||
        (dir ? v.radial < -0.01 : v.radial > 0.01)
      ) {
        phase = 'match';
        await set('match');
      } else if (coast > 20) {
        phase = 'transfer';
        await set(null);
      } else await set(null);
    } else if (v.matchError < 0.002) {
      phase = onRing && v.holdNeed > 0 ? 'wait' : 'transfer';
      await set(null);
    } else await set('match');
    if (shots && !shot && v.leg === 1 && phase === 'coast') {
      shot = 1;
      await capture(page, 'ice-run');
    }
    await page.clock.runFor(40);
  }
}
async function run() {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(undefined)));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('the server has no port');
  const origin = `http://127.0.0.1:${address.port}`;
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  /** @type {string[]} */
  const errors = [],
    /** @type {string[]} */
    external = [];
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1,
  });
  context.on('page', (page) => {
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('request', (req) => {
      if (!req.url().startsWith(origin) && !req.url().startsWith('data:')) external.push(req.url());
    });
  });
  const page = await context.newPage();
  await ready(page, `${origin}/`);
  check((await observe(page)).paused, 'starts paused');
  await capture(page, 'observatory');
  // On a flowing clock the velocity turns too while the machine is busy between the click and the key.
  await freeze(page);
  await page.getByRole('button', { name: 'Take control' }).click();
  await page.keyboard.down('a');
  await page.clock.runFor(400);
  await page.keyboard.up('a');
  const turned = await observe(page);
  check(
    Math.abs(turned.heading - Math.atan2(turned.vy, turned.vx)) > 0.3,
    'heading is independent of velocity',
  );
  await page.keyboard.down('w');
  await page.clock.runFor(1200);
  await page.keyboard.up('w');
  const manual = await observe(page);
  check(manual.dv > 0.02, 'keyboard thrust reaches the C engine');
  check(
    (await page.getByLabel('Hold to burn').getAttribute('aria-pressed')) === 'false',
    'key release clears thrust',
  );
  await page.keyboard.press('p');
  const paused = await observe(page);
  await page.clock.runFor(500);
  check((await observe(page)).time === paused.time, 'P freezes time');
  await capture(page, 'manual-flight');
  await page.getByRole('button', { name: 'Watch a Hohmann transfer' }).click();
  await page.clock.runFor(1100);
  check((await observe(page)).phase === 1, 'first impulse reached through real UI');
  await capture(page, 'transfer');
  await page.clock.runFor(5000);
  const final = await observe(page);
  check(final.status === 3, 'demo completes');
  check(Math.abs(final.radius - 2) < 0.002, 'WASM transfer reaches target radius');
  check(final.dv > 0.28 && final.dv < 0.29, 'two impulses applied');
  await capture(page, 'circularized');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  const reset = await observe(page);
  check(reset.time === 0 && reset.dv === 0 && reset.paused, 'reset clears demo and pauses');
  check(
    await page.locator('body').evaluate((el) => el.scrollWidth <= innerWidth),
    'desktop has no overflow',
  );
  // The Ice Run: fly all five legs with real keys, read only what the screen reads, answer every scene with real clicks.
  const ice = await flyIceRun(page, { route: 1, ilse: 0, shots: true });
  check(ice.order.length === 7, 'ice run finishes');
  check(
    ice.ending === 0 && ice.order.join() === 'dock,route,beacon,flare,ilse,silence,quay',
    'ice run, turned back: every scene in order',
  );
  check(ice.heavyQuiet === 3, 'heavy scenes shown on a dark panel with no banner, before or after');
  check(/empty pod is still clamped/.test(ice.endingText ?? ''), 'the turned-back ending is shown');
  check(
    (await observe(page)).coach.seen.includes('voyage'),
    'the ice run lesson finishes on real raise, coast and match',
  );
  await toAnswers(page);
  await page.getByRole('button', { name: 'Leave for free flight' }).click();
  check(
    !(await page.locator('#scene').isVisible()) && (await observe(page)).mode === 0,
    'the ending has a way back to free flight',
  );
  const held = await flyIceRun(page, { route: 0, ilse: 1, shots: false });
  check(
    held.ending === 1 && /last call cut off/.test(held.endingText ?? ''),
    'ice run, held the heading: the other ending',
  );
  check(held.time < ice.time, 'holding the heading arrives on an earlier clock');
  await toAnswers(page);
  await page.getByRole('button', { name: 'Start again' }).click();
  check(
    (await observe(page)).time === 0 && (await observe(page)).scene === 'dock',
    'start again returns to the dock',
  );
  // Narrow viewport + touch-generated Pointer Events. A cancelled touch must not stick.
  const mobile = await context.newPage();
  await mobile.setViewportSize({ width: 390, height: 844 });
  await ready(mobile, `${origin}/`);
  await mobile.getByRole('button', { name: 'Take control' }).click();
  const button = mobile.getByLabel('Hold to burn');
  await button.scrollIntoViewIfNeeded();
  const box = await boxOf(button);
  const client = await context.newCDPSession(mobile);
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
  });
  await mobile.clock.runFor(600);
  check((await observe(mobile)).dv > 0.005, 'touch thrust reaches the C engine');
  await client.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  check((await button.getAttribute('aria-pressed')) === 'false', 'cancelled touch clears thrust');
  const dv = (await observe(mobile)).dv;
  await mobile.clock.runFor(300);
  check((await observe(mobile)).dv === dv, 'no thrust after touch cancellation');
  await mobile.getByRole('button', { name: 'Pause', exact: true }).click();
  check(
    await mobile.locator('body').evaluate((el) => el.scrollWidth <= innerWidth),
    'mobile has no horizontal overflow',
  );
  await mobile.getByRole('button', { name: 'Fly the ice run' }).click();
  check(await mobile.locator('#scene').isVisible(), 'the dock scene opens on a phone');
  await mobile.evaluate(() => document.querySelector('.chart')?.scrollIntoView());
  await capture(mobile, 'mobile-ice-run');
  for (const el of await mobile.locator('#scene-options button').all()) {
    const rect = await boxOf(el);
    check(rect.height >= 44, 'scene answer at least 44 px tall');
  }
  const sizes = await mobile
    .locator('#scene-text p')
    .evaluateAll((ps) => ps.map((p) => parseFloat(getComputedStyle(p).fontSize)));
  check(Math.min(...sizes) >= 13, 'scene text readable on a phone');
  await toAnswers(mobile);
  await mobile.locator('#scene-options .answer').first().click();
  // #85: on a narrow chart (a phone held sideways) the corner gauge stays outside the drawn circle.
  await mobile.setViewportSize({ width: 667, height: 375 });
  await mobile.clock.runFor(300);
  const layout = (await observe(mobile)).layout;
  // #86: held sideways, every control shows its whole name.
  const cut = await mobile
    .locator('#voyage-controls button')
    .evaluateAll((list) => list.filter((b) => b.scrollWidth > b.clientWidth + 1).length);
  check(cut === 0, 'no control name is cut off on a phone held sideways');
  await mobile.setViewportSize({ width: 390, height: 844 });
  check(layout.gauge !== null, 'the corner gauge is drawn on a phone');
  if (layout.gauge) {
    const { x, y, w, h } = layout.gauge,
      nx = Math.max(x, Math.min(layout.cx, x + w)),
      ny = Math.max(y, Math.min(layout.cy, y + h));
    check(
      Math.hypot(layout.cx - nx, layout.cy - ny) >= layout.reach - 0.5,
      'the corner gauge does not cover the chart on a phone held sideways',
    );
  }
  for (const el of await mobile.locator('#voyage-controls button').all()) {
    const rect = await boxOf(el);
    check(rect.width >= 44 && rect.height >= 44, 'ice run control at least 44 px');
  }
  await mobile.getByRole('button', { name: 'Take control' }).click();
  for (const el of await mobile.locator('#flight-controls button').all()) {
    const rect = await boxOf(el);
    check(rect.width >= 44 && rect.height >= 44, 'touch target at least 44 px');
  }
  await mobile.evaluate(() => scrollTo(0, 0));
  await capture(mobile, 'mobile');
  await mobile.close();
  // The walk-through (#73–#75, docs/tutorial.md): each card waits for real input that reaches the C engine.
  const learn = await context.newPage();
  await ready(learn, `${origin}/`);
  await learn.getByRole('button', { name: 'Take control' }).click();
  await learn.clock.runFor(100);
  check(await learn.locator('#coach').isVisible(), 'the first flight shows the coach card');
  check(
    await learn.locator('[data-control="left"].coach-target').isVisible(),
    'the first card lights the turn control',
  );
  check((await observe(learn)).coach.step === 0, 'the card waits until you turn');
  await learn.clock.runFor(2000);
  check((await observe(learn)).coach.step === 0, 'waiting alone does not move the card');
  await learn.keyboard.down('a');
  await learn.clock.runFor(900);
  await learn.keyboard.up('a');
  await learn.clock.runFor(900);
  check((await observe(learn)).coach.step === 1, 'a real turn moves to the burn card');
  await learn.keyboard.down('w');
  await learn.clock.runFor(900);
  await learn.keyboard.up('w');
  await learn.clock.runFor(3500);
  check((await observe(learn)).coach.step === 3, 'a burn and a coast move to the reset card');
  await learn.locator('#reset').click();
  await learn.clock.runFor(900);
  check((await observe(learn)).coach.seen.includes('flight'), 'reset finishes the flight lesson');
  check(await learn.locator('#coach').isHidden(), 'a finished lesson leaves the chart');
  await learn.getByRole('button', { name: 'Watch a Hohmann transfer' }).click();
  await learn.clock.runFor(200);
  check((await observe(learn)).coach.lesson === 'demo', 'the demonstration has its own lesson');
  await learn.locator('#coach-skip').click();
  await learn.clock.runFor(200);
  check(
    (await observe(learn)).coach.seen.includes('demo') &&
      (await learn.locator('#coach').isHidden()),
    'Skip ends a lesson and remembers it for the tab',
  );
  // The How to play button beside Pause stops the flight, and closing the page leaves everything as it was.
  const pauseWord = await learn.locator('#pause').textContent();
  await learn.locator('#help').click();
  check(await learn.locator('#tmhelp').isVisible(), 'How to play opens the page');
  const heldAt = (await observe(learn)).time;
  check((await learn.locator('#tmhelp svg').count()) === 5, 'the page shows one picture per step');
  await learn.clock.runFor(2000);
  check((await observe(learn)).time === heldAt, 'the flight waits while the page is open');
  await learn.keyboard.press('Escape');
  await learn.clock.runFor(100);
  check(await learn.locator('#tmhelp').isHidden(), 'Escape closes the page');
  check(
    (await learn.locator('#pause').textContent()) === pauseWord,
    'closing the page resumes a running flight',
  );
  // B5 (#77): the step-by-step cards page shows what was read and lets a lesson run again, touching nothing else.
  await learn.locator('#howto-open').click();
  check(await learn.locator('#howto').isVisible(), 'the step-by-step cards page opens');
  check(
    (await learn.locator('[data-lesson="flight"] .howto-state.read').count()) === 1 &&
      (await learn.locator('[data-lesson="voyage"] .howto-state.read').count()) === 0,
    'the page marks read and unread lessons for this tab',
  );
  check(
    (await learn.locator('[data-lesson="voyage"] li').count()) === 3,
    'the page lists every step of a lesson',
  );
  const before = await observe(learn);
  await learn.locator('.howto-practise[data-lesson="flight"]').click();
  check(await learn.locator('#howto').isHidden(), 'practise again closes the page');
  const after = await observe(learn);
  check(
    !after.coach.seen.includes('flight') &&
      after.time >= before.time &&
      after.dv === before.dv &&
      after.mode === before.mode &&
      after.paused === before.paused,
    'practise again only forgets the read mark',
  );
  await learn.getByRole('button', { name: 'Take control' }).click();
  await learn.clock.runFor(200);
  check((await observe(learn)).coach.lesson === 'flight', 'the practised lesson runs once more');
  await learn.reload();
  await learn.waitForFunction(() => window.orbitView?.snapshot);
  check((await observe(learn)).coach.seen.length === 0, 'what was read is not stored');
  await learn.close();
  // Languages (#69, docs/i18n.md): ?lang=ja words the moved parts in Japanese, marks the rest English,
  // and the switch returns to English. Nothing is stored, so a plain reload is English again.
  const ja = await context.newPage();
  await ready(ja, `${origin}/?lang=ja`);
  check((await ja.getAttribute('html', 'lang')) === 'ja', 'the page is Japanese under ?lang=ja');
  check(
    (await ja.textContent('.mastnote')) === '軌道力学の観測所',
    'the observatory words in Japanese',
  );
  check(
    (await ja.getAttribute('#mute', 'aria-label')) === '音楽を消す',
    'the mute name in Japanese',
  );
  check(
    (await ja.locator('main [lang="en"]').count()) === 0,
    'every panel of the observatory is Japanese (C1–C4)',
  );
  check(
    (await observe(ja)).untranslated.length === 0,
    'every scene, line and answer pairs one to one in Japanese',
  );
  // C1 #78 and C2 #79: the flight, demonstration and Ice Run words, each marked Japanese inside the English section.
  check((await ja.textContent('#chart-title')) === '軌道の平面', 'the chart title in Japanese');
  check(
    (await ja.getAttribute('#chart-title', 'lang')) === 'ja',
    'a translated word names its language',
  );
  check((await ja.textContent('[data-i18n="t-radius"]')) === '半径', 'the flight data in Japanese');
  await ja.getByRole('button', { name: '自分で操縦する' }).click();
  await ja.clock.runFor(100);
  check(
    (await ja.textContent('#step-label')) === '手動航行',
    'the manual flight strip in Japanese',
  );
  check(
    (await ja.textContent('[data-i18n="ctl-thrust"]')) === '噴射',
    'the burn control in Japanese',
  );
  await ja.getByRole('button', { name: 'Hohmann の移り方を見る' }).click();
  await ja.clock.runFor(100);
  check(
    (await ja.textContent('#mission-title')) === '2 回の噴射で、新しい軌道へ。',
    'the demonstration in Japanese',
  );
  await ja.getByRole('button', { name: '氷の航行を飛ぶ' }).click();
  // C3 #80 and C4 #81: the scene, its speaker and its answer in Japanese, the scene stops until it is pressed.
  check(
    (await ja.textContent('#scene-title')) === '内側の港、最後の当番',
    'the scene title in Japanese',
  );
  check((await ja.textContent('#scene-text b')) === 'イルゼ', 'the speaker in Japanese');
  check((await ja.getAttribute('#scene', 'lang')) === 'ja', 'the scene names its language');
  const waiting = (await observe(ja)).time;
  await ja.clock.runFor(1000);
  check((await observe(ja)).time === waiting, 'a Japanese scene still waits for its answer');
  await ja.click('#lang');
  check(
    (await ja.textContent('#scene-title')) === 'Inner Dock, last shift',
    'the open scene switches language',
  );
  check((await observe(ja)).heavyLog.length === 0, 'switching language does not reopen the scene');
  // The log lists what has been read, and the switch keeps the line on screen (#133).
  await ja.click('#scene-options .next');
  await ja.click('#scene-log');
  check(
    (await ja.locator('#scene-history .row').count()) === 2,
    'the log lists the two lines read',
  );
  await ja.click('#scene-log');
  await ja.click('#lang');
  check((await observe(ja)).story?.all.includes('噴射は 2 回') ?? false, 'the pages in Japanese');
  check(/港が出せる分/.test((await observe(ja)).sceneText ?? ''), 'the same line stays on screen');
  await toAnswers(ja);
  check(
    (await ja.locator('#scene-options .answer').first().textContent()) === '港を離れる',
    'the answer in Japanese',
  );
  await ja.locator('#scene-options .answer').first().click();
  await ja.clock.runFor(100);
  check(
    (await ja.textContent('#step-label')) === '区間 1 / 5 · 港を出る',
    'the leg name in Japanese',
  );
  check(
    (await ja.textContent('[data-i18n="ctl-match"]')) === '合わせる',
    'the Ice Run controls in Japanese',
  );
  check(
    (await ja.textContent('[data-i18n="v-match"]')) === '一致の誤差',
    'the Ice Run HUD in Japanese',
  );
  check(
    (await ja.textContent('#mission-title')) === '氷を運び出す。',
    'the Ice Run mission text in Japanese',
  );
  await ja.click('#lang');
  check((await ja.getAttribute('html', 'lang')) === 'en', 'switching back restores English');
  check(
    (await ja.textContent('.mastnote')) === 'AN ORBITAL MECHANICS OBSERVATORY',
    'switching back restores the English words',
  );
  check(
    (await ja.getAttribute('.workspace', 'lang')) === null,
    'English page has no fallback marks',
  );
  await ja.click('#lang');
  await ja.reload();
  await ja.waitForFunction(() => window.orbitView?.snapshot);
  check(
    (await ja.getAttribute('html', 'lang')) === 'ja',
    'the language comes from the address only',
  );
  await ja.goto(`${origin}/`);
  await ja.waitForFunction(() => window.orbitView?.snapshot);
  check((await ja.getAttribute('html', 'lang')) === 'en', 'the language is not stored');
  await ja.close();
  // Artwork is optional for simulation. Block both assets; then engine failures are explicit.
  const fallback = await context.newPage();
  await fallback.route('**/art/**', (route) => route.fulfill({ status: 200, body: '' }));
  await fallback.goto(`${origin}/`);
  await fallback.waitForFunction(() => window.orbitView?.snapshot);
  await fallback.clock.install();
  await fallback.getByRole('button', { name: 'Take control' }).click();
  await fallback.clock.runFor(200);
  check((await observe(fallback)).time > 0, 'missing artwork keeps simulation usable');
  await fallback.close();
  check(errors.length === 0, `browser errors: ${errors.join('; ')}`);
  check(external.length === 0, `external requests: ${external.length}`);
  const result = {
    checks,
    errors: errors.length,
    externalRequests: external.length,
    manual: {
      time: manual.time,
      deltaV: manual.dv,
      heading: turned.heading,
      velocityAngle: Math.atan2(turned.vy, turned.vx),
    },
    transfer: { radius: final.radius, deltaV: final.dv, time: final.time, status: final.status },
    screenshots: fs
      .readdirSync('docs/images')
      .filter((x) => /\.(jpg|png)$/.test(x))
      .sort(),
  };
  fs.writeFileSync('docs/validation.json', `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result, null, 2));
}
run()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (browser) await browser.close();
    server.close();
  });
