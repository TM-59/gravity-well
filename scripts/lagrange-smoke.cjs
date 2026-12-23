/* Local browser and native/WASM integration checks; no downloads or services. */
const { env } = process;
/** @type {typeof import('playwright')} */
const playwright = require(env.PLAYWRIGHT_MODULE || 'playwright');
const { chromium } = playwright;
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  http = require('node:http'),
  path = require('node:path');
const { execFileSync } = require('node:child_process');
/** @type {typeof createLagrange} The module `make web` builds (dist/ is not tracked). */
const create = require(path.join(__dirname, '../dist/cr3bp.js'));
const root = path.resolve('dist');
/** @type {Record<string, string>} */
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
  '.css': 'text/css',
};
const server = http.createServer((req, res) => {
  const file = path.resolve(root, `.${new URL(req.url ?? '/', 'http://localhost').pathname}`);
  const target = file === root ? path.join(root, 'index.html') : file;
  if (!target.startsWith(root + path.sep)) {
    res.writeHead(403).end();
    return;
  }
  fs.readFile(target, (e, data) => {
    if (e) res.writeHead(404).end();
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
const snap = async (page) => {
  const snapshot = await page.evaluate(() => window.lagrangeView?.snapshot ?? null);
  if (!snapshot) throw new Error('the lab has no snapshot yet');
  return snapshot;
};
async function run() {
  fs.mkdirSync('test-results', { recursive: true });
  const wasm = await create({ wasmBinary: fs.readFileSync('dist/cr3bp.wasm') });
  const native = execFileSync('./test_cr3bp', ['--samples'], { encoding: 'utf8' })
    .trim()
    .split('\n')
    .map((row) => row.split(',').map(Number));
  let row = 0,
    maxDifference = 0;
  for (let p = 0; p < 2; p++) {
    wasm._lab_set_level(0);
    wasm._lab_reset(p);
    for (let i = 0; i < 50; i++) {
      for (let f = 0; f < 21; f++) {
        const a = wasm._lab_value(f),
          b = native[row][f],
          error = Math.abs(a - b) / Math.max(1, Math.abs(b));
        maxDifference = Math.max(maxDifference, error);
        check(error < 1e-10, `native/WASM row ${row} field ${f}`);
      }
      row++;
      wasm._lab_tick(1);
    }
  }
  await new Promise((resolve) => server.listen(0, 'localhost', () => resolve(undefined)));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('the server has no port');
  const origin = `http://localhost:${address.port}`;
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  /** @type {string[]} */
  const errors = [],
    /** @type {string[]} */
    external = [],
    /** @type {{ minFont: number, minTarget: number, path: string }[]} */
    screens = [];
  for (const [width, height] of [
    [1440, 1000],
    [1024, 768],
    [390, 844],
    [844, 390],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: width < 1000,
    });
    const page = await context.newPage();
    /** @param {import('playwright').Locator} locator */
    const activate = (locator) => (width >= 1000 ? locator.click() : locator.tap());
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('request', (r) => {
      if (!r.url().startsWith(origin) && !r.url().startsWith('data:')) external.push(r.url());
    });
    await page.addInitScript(() => {
      /** @type {number[]} */
      const fonts = [];
      window.canvasFonts = fonts;
      const fill = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (...args) {
        fonts.push(parseFloat(this.font));
        return fill.apply(this, args);
      };
    });
    await page.goto(`${origin}/`);
    await activate(page.getByRole('link', { name: 'Explore Lagrange points' }));
    await page.waitForFunction(() => window.lagrangeView?.snapshot);
    await page.clock.install();
    check((await snap(page)).paused, 'starts paused');
    // #76: the lab's walk-through waits for your own preset, pause, view and neck level.
    await page.clock.runFor(100);
    check(await page.locator('#coach').isVisible(), 'the lab shows its walk-through card');
    check(
      await page.locator('.presets.coach-target').isVisible(),
      'the first card lights the presets',
    );
    check((await snap(page)).coach.step === 0, 'the card waits for a preset');
    check((await page.locator('#points tr').count()) === 5, 'five points in the real DOM');
    await activate(page.getByRole('button', { name: 'L4 libration', exact: true }));
    await page.clock.runFor(1500);
    const moved = await snap(page);
    check(moved.time > 1 && moved.error < 1e-6, 'L4 trajectory advances and conserves C');
    await activate(page.getByRole('button', { name: 'Pause', exact: true }));
    const stopped = await snap(page);
    await page.clock.runFor(400);
    check((await snap(page)).time === stopped.time, 'pause freezes C time');
    check((await snap(page)).coach.step === 2, 'a real preset and pause move to the view card');
    await page.selectOption('#level', '1');
    const closed = await snap(page);
    check(
      closed.level > closed.c && closed.paused && closed.time === 0,
      'closed comparison resets and is labelled separately',
    );
    check(
      (await page.locator('#comparison').textContent())?.startsWith('Comparison only'),
      'comparison is not claimed to be the particle C',
    );
    await page.selectOption('#level', '2');
    const open = await snap(page);
    check(
      open.level < closed.level && open.segments !== closed.segments,
      'open comparison changes the C-generated contour',
    );
    await page.selectOption('#level', '0');
    await activate(page.getByRole('button', { name: 'L1 passage', exact: true }));
    await page.clock.runFor(1000);
    const transit = await snap(page);
    check(transit.x > transit.points[0][0] && transit.error < 1e-6, 'actual L1 transit through UI');
    await activate(page.getByRole('button', { name: 'Reset', exact: true }));
    const reset = await snap(page);
    check(reset.time === 0 && reset.error === 0 && reset.paused, 'reset is clean');
    await activate(page.getByRole('button', { name: 'L4 libration', exact: true }));
    await page.clock.runFor(400);
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    const blurred = await snap(page);
    await page.clock.runFor(400);
    check(
      blurred.paused && (await snap(page)).time === blurred.time,
      'blur pauses without stale time',
    );
    // Frame switch: the inertial position comes from C and equals the rotating one turned by t.
    await activate(page.getByRole('button', { name: 'View: rotating frame', exact: true }));
    const turned = await snap(page);
    check(
      turned.inertial && (await page.locator('#view').getAttribute('aria-pressed')) === 'true',
      'inertial view is selected and labelled',
    );
    check(
      Math.hypot(
        turned.ix - (turned.x * Math.cos(turned.time) - turned.y * Math.sin(turned.time)),
        turned.iy - (turned.x * Math.sin(turned.time) + turned.y * Math.cos(turned.time)),
      ) < 1e-12,
      'C inertial position is the rotated rotating position',
    );
    check(
      (await page.locator('#frame').textContent())?.startsWith('Inertial'),
      'plot title names the frame',
    );
    if (width === 1440) {
      await activate(page.getByRole('button', { name: 'Resume', exact: true }));
      await page.clock.runFor(12000);
      await activate(page.getByRole('button', { name: 'Pause', exact: true }));
      check((await snap(page)).time > 10, 'the run continues in the inertial view');
      await page.screenshot({
        path: 'docs/images/lagrange-inertial-1440x1000.png',
        fullPage: true,
      });
    }
    await activate(page.getByRole('button', { name: 'View: inertial frame', exact: true }));
    check(!(await snap(page)).inertial, 'back to the rotating view');
    // Mass-ratio slider with real keys: above Routh's limit L4 is unstable and a nudge leaves.
    await page.locator('#mass').focus();
    await page.keyboard.press('End');
    const heavy = await snap(page);
    check(
      heavy.mu === 0.5 && heavy.growth4 > 0 && heavy.time === 0 && heavy.paused,
      'slider sets the C mass fraction and resets the run',
    );
    check(
      Math.abs(heavy.points[0][0]) < 1e-12 && Math.abs(heavy.points[3][0]) < 1e-12,
      'equal masses: L1 and L4 sit on the symmetry axis',
    );
    check(
      (await page.locator('#stability').textContent())?.includes('above Routh'),
      'unstable L4 is stated',
    );
    await activate(page.getByRole('button', { name: 'L4 libration', exact: true }));
    await page.clock.runFor(20000);
    const away = await snap(page);
    check(
      Math.hypot(away.x - away.points[3][0], away.y - away.points[3][1]) > 0.3 &&
        away.error <= 1e-6,
      'above Routh the traveller leaves L4',
    );
    await page.locator('#mass').focus();
    await page.keyboard.press('Home');
    const light = await snap(page);
    check(
      light.mu === 0.001 && light.growth4 === 0 && light.wShort > light.wLong,
      'below Routh both L4 modes oscillate',
    );
    check(
      (await page.locator('#stability').textContent())?.includes('below Routh'),
      'stable L4 is stated',
    );
    await page.locator('#mass').focus();
    for (let i = 0; i < 18; i++) await page.keyboard.press('ArrowRight');
    check(Math.abs((await snap(page)).mu - 0.01) < 1e-12, 'slider steps of 0.0005');
    check(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'no horizontal overflow',
    );
    const metrics = await page.evaluate(() => {
      const els = [...document.querySelectorAll('body *')].filter(
        (e) =>
          e.getClientRects().length &&
          [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim()),
      );
      const fonts = els.map((e) => parseFloat(getComputedStyle(e).fontSize));
      // Only controls on screen are tap targets (a hidden coach card or its Skip has no box), as for the text above.
      const targets = [...document.querySelectorAll('button,select,a,input')]
        .filter((e) => e.getClientRects().length)
        .map((e) => {
          const r = e.getBoundingClientRect();
          return [r.width, r.height];
        });
      return {
        minFont: Math.min(...fonts, ...(window.canvasFonts ?? [])),
        minTarget: Math.min(...targets.flat()),
      };
    });
    check(metrics.minFont >= 14, 'all visible DOM and canvas text >=14 CSS px');
    check(metrics.minTarget >= 44, 'all buttons, links, select and slider >=44 CSS px');
    check(
      await page.locator('.table-wrap').evaluate((el) => el.scrollWidth <= el.clientWidth),
      'point coordinates fit without clipping',
    );
    await activate(page.getByRole('button', { name: 'L1 passage', exact: true }));
    await page.clock.runFor(800);
    await activate(page.getByRole('button', { name: 'Pause', exact: true }));
    const shot = `docs/images/lagrange-${width}x${height}.png`;
    await page.screenshot({ path: shot, fullPage: true });
    screens.push({ path: shot, ...metrics });
    await activate(page.getByRole('link', { name: 'Back to free flight and The Ice Run' }));
    await page.waitForFunction(() => window.orbitView?.snapshot);
    check(await page.locator('#welcome').isVisible(), 'return to original observatory');
    await context.close();
  }
  // An unavailable WASM must produce a readable recovery message, not an empty lab.
  const failure = await browser.newPage();
  await failure.route('**/cr3bp.wasm', (r) => r.fulfill({ status: 503, body: 'unavailable' }));
  await failure.goto(`${origin}/lagrange.html`);
  await failure.getByRole('status').filter({ hasText: 'Could not load the C engine' }).waitFor();
  check(await failure.locator('#l4').isDisabled(), 'engine failure keeps controls disabled');
  await failure.close();
  // C5 #82: ?lang=ja words the whole lab, the switch returns to English and the way back keeps the language.
  const ja = await browser.newPage();
  ja.on('pageerror', (e) => errors.push(e.message));
  await ja.goto(`${origin}/lagrange.html?lang=ja`);
  await ja.waitForFunction(() => window.lagrangeView?.snapshot);
  check((await ja.getAttribute('html', 'lang')) === 'ja', 'the lab is Japanese under ?lang=ja');
  check((await ja.textContent('h1')) === '並んで回れる 5 つの場所。', 'the lab title in Japanese');
  check(
    (await ja.textContent('#run-status')) === '準備できた / 時間は止まっている',
    'the run status in Japanese',
  );
  check((await ja.textContent('[data-i18n="lb-c"]')) === '旅人の C', 'the traveller C in Japanese');
  check((await ja.locator('main [lang="en"]').count()) === 0, 'no English section left in the lab');
  check(
    (await ja.getAttribute('#back', 'href')) === './?lang=ja',
    'the way back keeps the language',
  );
  await ja.getByRole('button', { name: 'L1 を通る' }).click();
  check(
    (await ja.textContent('#experiment')) === 'L1 の門を通る。',
    'a Japanese preset runs the same C lab',
  );
  await ja.click('#lang');
  check(
    (await ja.textContent('h1')) === 'Five places to keep pace.',
    'the switch returns the lab to English',
  );
  check((await ja.getAttribute('#back', 'href')) === './', 'the English way back has no language');
  await ja.close();
  check(errors.length === 0, `browser errors: ${errors.join(';')}`);
  check(external.length === 0, 'no external requests');
  const result = {
    checks,
    errors: errors.length,
    externalRequests: external.length,
    nativeWasm: { rows: 100, columns: 21, maxRelativeDifference: maxDifference },
    screens,
  };
  fs.writeFileSync('test-results/lagrange-smoke.json', `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result, null, 2));
}
run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (browser) await browser.close();
    server.close();
  });
