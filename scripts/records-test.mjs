// Unit and real-WASM automated playthrough test for Gravity Well records and 5-stage title hero.
// Run: node scripts/records-test.mjs (requires `make web` for dist/orbit.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { OBS } from '../web/i18n.js';
import {
  buttonLabel,
  completionPercent,
  createRecordsState,
  encodeRecords,
  ITEMS,
  observeFlight,
  observeVoyage,
  parseRecords,
  RECORDS_KEY,
  recordsViewModel,
  SHELVES,
  TITLE_STAGE_COUNT,
  titleStage,
  titleStageAsset,
  unlockIds,
} from '../web/records.js';

const SCENE_IDS = ['dock', 'route', 'beacon', 'flare', 'ilse', 'silence', 'quay'];

// 1. Catalog integrity and i18n coverage
assert.equal(ITEMS.length, 15);
assert.equal(SHELVES.length, 4);
assert.equal(new Set(ITEMS.map((i) => i.id)).size, ITEMS.length);
assert.equal(RECORDS_KEY, 'gravity-well.collection.v1');
for (const item of ITEMS) {
  for (const lang of /** @type {const} */ (['en', 'ja'])) {
    for (const part of ['title', 'desc', 'hint']) {
      const key = `rec-${item.id}-${part}`;
      assert(OBS[lang][key] && OBS[lang][key].length > 0, `missing ${lang}:${key}`);
    }
  }
}

// 2. Percentage bounds: 0% fresh, <= 99% with 1 missing, 100% complete
{
  const fresh = createRecordsState();
  assert.equal(completionPercent(fresh), 0);
  assert.equal(titleStage(fresh), 0);
  assert.equal(buttonLabel(fresh, 'en'), 'Records 0%');

  const allIds = ITEMS.map((i) => i.id);
  for (const omit of allIds) {
    const s = createRecordsState();
    unlockIds(
      s,
      allIds.filter((id) => id !== omit),
    );
    assert(completionPercent(s) <= 99, `missing ${omit} must be <= 99%`);
    assert(completionPercent(s) >= 90);
  }
  const full = createRecordsState();
  unlockIds(full, allIds);
  assert.equal(completionPercent(full), 100);
  assert.equal(titleStage(full), TITLE_STAGE_COUNT - 1);
}

// 3. Redaction: locked cards never leak real titles or descriptions in EN or JA
{
  const fresh = createRecordsState();
  for (const lang of /** @type {const} */ (['en', 'ja'])) {
    const vm = recordsViewModel(fresh, lang);
    const serialized = JSON.stringify(vm);
    for (const item of ITEMS) {
      const realTitle = OBS[lang][`rec-${item.id}-title`];
      const realDesc = OBS[lang][`rec-${item.id}-desc`];
      assert(!serialized.includes(realTitle), `locked ${lang} leaked title: ${realTitle}`);
      assert(!serialized.includes(realDesc), `locked ${lang} leaked desc: ${realDesc}`);
    }
    for (const sh of vm.shelves) {
      for (const card of sh.items) {
        assert.equal(card.unlocked, false);
        assert.equal(card.title, '???');
      }
    }
  }
}

// 4. Persistence: unknown IDs survive, malformed JSON degrades safely
{
  const raw = JSON.stringify({
    v: 1,
    unlocked: ['scene.dock', 'future.gw.v9', 'ending.held'],
    unseen: ['scene.dock', 'unknown.unseen'],
  });
  const parsed = parseRecords(raw);
  assert.equal(parsed.unlocked.size, 2);
  assert.deepEqual(parsed.unknown, ['future.gw.v9']);
  const reparsed = parseRecords(encodeRecords(parsed));
  assert.deepEqual(reparsed.unknown, ['future.gw.v9']);
  assert.equal(reparsed.unlocked.has('scene.dock'), true);
  assert.equal(reparsed.unlocked.has('ending.held'), true);

  for (const bad of ['', '{broken', 'null', '42', '{"unlocked":123}']) {
    const s = parseRecords(bad);
    assert.equal(completionPercent(s), 0);
  }
}

// 5. Title stages progress monotonically 0 -> 4
{
  const s = createRecordsState();
  const stages = [titleStage(s)];
  unlockIds(s, ['scene.dock']);
  stages.push(titleStage(s));
  unlockIds(s, ['scene.route', 'route.lark', 'scene.beacon']);
  stages.push(titleStage(s));
  unlockIds(s, ['scene.flare', 'scene.ilse']);
  stages.push(titleStage(s));
  unlockIds(s, ['scene.silence', 'scene.quay', 'ending.turned']);
  stages.push(titleStage(s));
  assert.deepEqual(stages, [0, 1, 2, 3, 4]);
  for (let i = 0; i < TITLE_STAGE_COUNT; i += 1) {
    assert.equal(titleStageAsset(i), `art/title-stage-${i}.jpg`);
  }
}

// 6. Real compiled WASM automated playthrough reaches 100% (15 / 15)
const require = createRequire(import.meta.url);
const createOrbit = require(path.resolve('dist/orbit.js'));
const wasmBinary = readFileSync(path.resolve('dist/orbit.wasm'));
const engine = await createOrbit({ wasmBinary });

/**
 * Drives one full Ice Run using the real C/WASM integrator.
 * @param {ReturnType<typeof createRecordsState>} records
 * @param {{ routeChoice: number; ilseChoice: number }} plan
 */
function playVoyage(records, plan) {
  engine._vw_reset();
  let phase = 0; // 0 transfer, 1 coast, 2 match
  let out = true;
  let lastLeg = -1;
  let lastTows = -1;
  let rise = 0;
  let coast = 0;
  let idle = 0;
  let guard = 0;
  while (guard < 60000) {
    guard += 1;
    const sceneIdx = engine._vw_value(11);
    const leg = engine._vw_value(10);
    const route = engine._vw_value(21);
    const ending = engine._vw_value(25);
    const tows = engine._vw_value(13);
    const sceneId = sceneIdx >= 0 ? (SCENE_IDS[sceneIdx] ?? null) : null;
    observeVoyage(records, { sceneId, leg, route, ending, tows });

    if (sceneId === 'quay') return { tows, ending };
    if (sceneIdx >= 0) {
      let opt = 0;
      if (sceneId === 'route') opt = plan.routeChoice;
      else if (sceneId === 'ilse') opt = plan.ilseChoice;
      engine._vw_answer(opt);
      continue;
    }

    if (leg !== lastLeg || tows !== lastTows) {
      lastLeg = leg;
      lastTows = tows;
      phase = 0;
      rise = 0;
      coast = 0;
      idle = 0;
    }
    const r = engine._vw_value(6);
    const target = engine._vw_value(15);
    const apoRead = engine._vw_value(16);
    const periRead = engine._vw_value(17);
    const matchError = engine._vw_value(20);
    const a = engine._vw_value(29);
    const e = engine._vw_value(30);
    const radial = engine._vw_value(32);
    const holdNeed = engine._vw_value(37);
    const cue = engine._vw_value(40);

    let cmd = 0;
    if (
      holdNeed > 0 &&
      Math.abs(a - target) < 0.04 * target &&
      e < 0.04 &&
      (phase !== 2 || matchError < 0.012)
    ) {
      phase = 0;
      cmd = 0;
    } else if (phase === 0) {
      out = target > r;
      const done = cue === 1 || (out ? apoRead >= target * 1.005 : periRead <= target * 0.995);
      if (done) {
        phase = 1;
        rise = 0;
        coast = 0;
        idle = 0;
        cmd = 0;
      } else {
        cmd = out ? 1 : 2;
      }
    } else if (phase === 1) {
      if (Math.abs(radial) > rise) rise = Math.abs(radial);
      const atRing = cue === 2 || (out ? r >= target * 0.99 : r <= target * 1.01);
      const turned = rise > 0.01 && (out ? radial < -0.002 : radial > 0.002);
      coast += 1;
      if (!atRing && rise < 0.003) idle += 1;
      if (!atRing && ((rise < 0.003 && idle > 25) || coast > 75)) {
        phase = 0;
        idle = 0;
        cmd = 0;
      } else if (atRing || turned) {
        phase = 2;
        cmd = 3;
      } else {
        cmd = 0;
      }
    } else {
      if (matchError < 0.012) {
        phase = 0;
        cmd = 0;
      } else {
        cmd = 3;
      }
    }
    engine._vw_command(cmd);
    engine._vw_tick(1);
  }
  throw new Error(
    `voyage did not reach quay (leg=${engine._vw_value(10)}, scene=${engine._vw_value(11)})`,
  );
}

{
  const playState = createRecordsState();
  // Route 1: Lark + turn back for pod
  const r1 = playVoyage(playState, { routeChoice: 0, ilseChoice: 0 });
  assert.equal(r1.ending, 0);
  // Route 2: Wick + hold heading (also zero tows!)
  const r2 = playVoyage(playState, { routeChoice: 1, ilseChoice: 1 });
  assert.equal(r2.ending, 1);

  // Hohmann demo to completion
  engine._flight_reset(1);
  for (let i = 0; i < 600 && engine._flight_value(13) === 0; i += 1) {
    engine._flight_tick(1);
  }
  observeFlight(playState, {
    mode: engine._flight_value(16),
    status: engine._flight_value(13),
    dv: engine._flight_value(15),
  });

  // Manual flight burn
  engine._flight_reset(0);
  engine._flight_throttle(1);
  engine._flight_tick(80);
  engine._flight_throttle(0);
  observeFlight(playState, {
    mode: engine._flight_value(16),
    status: engine._flight_value(13),
    dv: engine._flight_value(15),
  });

  const missing = ITEMS.map((i) => i.id).filter((id) => !playState.unlocked.has(id));
  assert.deepEqual(missing, [], `unreachable records in playthrough: ${missing.join(', ')}`);
  assert.equal(completionPercent(playState), 100);
  assert.equal(titleStage(playState), 4);
}

console.log(
  'PASS records: 15/15 catalog, bounds, redaction, persistence, 5 stages, real WASM 100%',
);
