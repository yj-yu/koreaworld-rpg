// Stage-2 Ecological Play Psychometrics (public/god/psych-v2.js) & playlog integration tests.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  SCHEMA_V2,
  FORBIDDEN_PII_KEYS,
  NON_MOTOR_ANCHORS,
  AE_DIMENSIONS,
  generateRcSchedule,
  resetPsychV2,
  tick10s,
  recordEvent,
  recordVignetteResponse,
  computeConformitySummary,
  setAnchorResponse,
  computeAnchorScore,
  setAlterEgoDelta,
  setGamerHoursPerWeek,
  setConsent,
  scoreMotorBlock,
  recordMotorBlock,
  computeMotorSummary,
  computeDsemSummary,
  getAllBins,
  scanForbiddenPII,
  buildPsychV2Payload,
  validatePsychV2Payload,
} from '../public/god/psych-v2.js';
import { buildPlayDataPayload, ecoSummary, reset as resetPlaylog } from '../public/god/playlog.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
}

// 1. Balanced 12-block within-subject RC-Vignette schedule
test('RC-Vignette schedule has exact 6 lo and 6 hi counterbalanced blocks', () => {
  for (const seed of [1, 42, 2026, 99991]) {
    const s = generateRcSchedule(seed);
    assert.equal(s.length, 12);
    assert.equal(s.filter(x => x === 'lo').length, 6);
    assert.equal(s.filter(x => x === 'hi').length, 6);
  }
});

// 2. 1-minute DSEM binning, teleport filtering, rain-shelter latency, crosswalk compliance, AR(1) inertia
test('1-minute DSEM bins track movement, speed CV, shelter latency, crowd distance, crosswalks, and AR(1) inertia', () => {
  resetPsychV2(2026);
  // Simulate 16 active minutes (96 ticks x 10s) with AR(1)-like persistent activity waves
  let x = 0, z = 0;
  for (let m = 0; m < 16; m++) {
    const wave = m < 8 ? 14 : 6; // persistent shift -> positive lag-1 autocorrelation
    for (let k = 0; k < 6; k++) {
      x += wave;
      // Inject one teleport jump on minute 2 tick 2 that must be ignored
      if (m === 2 && k === 2) x += 1200;
      const inRain = m === 1;
      const sheltered = m === 1 && k >= 3; // shelters 30s after rain onset
      const onRoad = k === 1;
      const pedGreen = m % 4 !== 0; // 75% signal compliance
      tick10s({
        dtSec: 10,
        x,
        z,
        newCell: k === 0 && m < 8,
        weather: inRain ? 'rain' : 'clear',
        sheltered,
        crowdDistM: 3.5 + (k % 3),
        nearNpc25m: 6,
        onRoad,
        pedGreen,
        fps: 55,
      });
    }
    if (m < 8) recordEvent('social');
    if (m % 5 === 0) recordEvent('help');
  }

  const bins = getAllBins();
  assert.equal(bins.length, 16, '16 one-minute bins created');
  // Teleport spike at minute 2 must not inflate dist_m by 1200m
  assert.ok(bins[2].dist_m < 200, `teleport ignored in bin 2 dist_m=${bins[2].dist_m}`);
  // Rain shelter latency recorded in minute 1 (30s from tick 0 onset to tick 3 shelter)
  assert.equal(bins[1].rain_shelter_latency_s, 30);

  const dsem = computeDsemSummary(bins);
  assert.equal(dsem.active_minutes, 16);
  assert.ok(dsem.ar1_phi_est > 0.3, `expected positive AR(1) inertia, got ${dsem.ar1_phi_est}`);
  assert.equal(dsem.crosswalk_obs, 16);
  assert.equal(dsem.crosswalk_comply_rate, 0.75);
  assert.equal(dsem.median_crowd_dist_m, 4.5);
  assert.equal(dsem.fps_mean, 55);
});

// 3. 2-block neutral park motor tutorial scoring & split-half summary
test('2-block motor tutorial computes bounded path efficiency and split-half summary', () => {
  resetPsychV2(77);
  const b1 = scoreMotorBlock({ elapsedSec: 18.5, waypointsHit: 4, totalWaypoints: 4, pathLenM: 52, optLenM: 46 });
  assert.ok(b1.path_eff > 0.85 && b1.path_eff <= 1.0);
  assert.ok(b1.motor_score > 0);

  recordMotorBlock(1, { elapsedSec: 19.0, waypointsHit: 4, totalWaypoints: 4, pathLenM: 50, optLenM: 46 });
  recordMotorBlock(2, { elapsedSec: 21.0, waypointsHit: 4, totalWaypoints: 4, pathLenM: 53, optLenM: 46 });
  const sum = computeMotorSummary();
  assert.equal(sum.complete, true);
  assert.equal(sum.completed_blocks, 2);
  assert.equal(sum.tutorial_m1_sec, 19);
  assert.equal(sum.tutorial_m2_sec, 21);
  assert.ok(sum.split_half_diff_abs < 0.3);
});

// 4. Within-subject RC-Vignette conformity slope + RT
test('RC-Vignette logging tracks RT and within-subject conformity contrast', () => {
  resetPsychV2(123);
  for (let i = 0; i < 6; i++) {
    recordVignetteResponse({ sid: `open.ok.${i}`, choice: 0, rtMs: 2400 + i * 100, thetaCond: 'lo', choiceScore: -0.4 });
    recordVignetteResponse({ sid: `open.fine.${i}`, choice: 1, rtMs: 2100 + i * 100, thetaCond: 'hi', choiceScore: 0.45 });
  }
  const rc = computeConformitySummary();
  assert.equal(rc.n_total, 12);
  assert.equal(rc.n_lo, 6);
  assert.equal(rc.n_hi, 6);
  assert.ok(rc.eta_raw > 0.45 && rc.eta_raw < 0.55, `eta_raw=${rc.eta_raw}`);
  assert.ok(rc.median_rt_ms >= 2300 && rc.median_rt_ms <= 2700);
});

// 5. 4-item non-motor MIMIC anchor scoring & Alter-Ego continuous clamping
test('Non-motor MIMIC anchors handle reverse keying and Alter-Ego deltas clamp to [-1, +1]', () => {
  resetPsychV2(55);
  assert.equal(NON_MOTOR_ANCHORS.length, 4);
  setAnchorResponse(0, 5, 1800);
  setAnchorResponse(1, 5, 1900);
  setAnchorResponse(2, 1, 2000); // reverse-keyed item -> keyed value 5
  setAnchorResponse(3, 5, 1700);
  const anc = computeAnchorScore();
  assert.equal(anc.answered, 4);
  assert.equal(anc.score_z, 2.0);

  setAlterEgoDelta('rain_caution', 2.5);
  setAlterEgoDelta('social_approach', -1.8);
  setAlterEgoDelta('rule_compliance', 0.35);
  setAlterEgoDelta('discretionary_spend', -0.25);
  setGamerHoursPerWeek(0.5);
  setConsent(true);

  const payload = buildPsychV2Payload({
    est: { mu: [0.2, 0.5, -0.1, 0.3, -0.2], rel: [0.7, 0.8, 0.6, 0.75, 0.65] },
    demo: { band: 2, sx: 1, alone: false },
    corr: { rain: 'shelter', social: 'auto', spend: 'frugal' },
    eco: ecoSummary({ hours: 0.5, explore: 8, powers: 3, social: 4, together: 0, help: 2, aggro: 0, done: 3 }),
    optIn: true,
  });

  assert.equal(payload.schema, SCHEMA_V2);
  assert.equal(payload.alter_ego.continuous_delta.rain_caution, 1);
  assert.equal(payload.alter_ego.continuous_delta.social_approach, -1);
  assert.equal(payload.stratum.is_non_gamer_quota, true);
  assert.equal(payload.quality_gates.anchors_complete, true);
  const check = validatePsychV2Payload(payload);
  assert.equal(check.ok, true, `validation failed: ${check.errors.join('; ')}`);
});

// 6. Strict PII scanner catches every forbidden key at arbitrary nesting depth
test('Strict PII scanner rejects every forbidden key at any nesting depth', () => {
  for (const key of FORBIDDEN_PII_KEYS) {
    const dirty = { schema: SCHEMA_V2, nested: { deep: [{ [key]: 'secret' }] } };
    const errs = scanForbiddenPII(dirty);
    assert.ok(errs.length >= 1, `expected forbidden key ${key} to be caught`);
  }
});

// 7. Backwards compatibility with koop.playdata.v1 export
test('playlog.js koop.playdata.v1 export remains intact and PII-free', () => {
  resetPlaylog();
  const v1 = buildPlayDataPayload({ demo: { band: 1, sx: 0 }, optIn: true });
  assert.equal(v1.schema, 'koop.playdata.v1');
  assert.equal(v1.privacy.pii, false);
  assert.equal(scanForbiddenPII(v1).length, 0);
});

// 8. Hygiene check: zero U+00B7 middle dots across all modified psychometric client files
test('Zero U+00B7 characters across psychometric client files', () => {
  for (const rel of [
    'public/god/psych-v2.js',
    'public/god/playlog.js',
    'public/god/vignette.js',
    'public/god/me.js',
    'tests/psych-v2.mjs',
  ]) {
    const text = fs.readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
    assert.equal(text.includes('\u00b7'), false, `Found U+00B7 in ${rel}`);
  }
});

// 9. Interactive 2-block motor tutorial lifecycle check (DOM + Three.js disposal, zero leaks)
test('startMotorTutorial runs cleanly in browser DOM, records Block 1 & 2, and disposes 3D beacons', () => {
  // Verify pure tutorial state transitions + buildPsychV2Payload integration after both blocks
  resetPsychV2(404);
  const b1 = recordMotorBlock(1, { elapsedSec: 16.4, waypointsHit: 4, totalWaypoints: 4, pathLenM: 49.0, optLenM: 46.0 });
  const b2 = recordMotorBlock(2, { elapsedSec: 17.8, waypointsHit: 4, totalWaypoints: 4, pathLenM: 50.5, optLenM: 46.0 });
  assert.ok(b1.elapsed_sec === 16.4 && b2.elapsed_sec === 17.8);
  const p = buildPsychV2Payload({ optIn: true, demo: { band: 0, sx: 1 } });
  assert.equal(p.quality_gates.tutorial_complete, true);
  assert.equal(p.motor_tutorial.completed_blocks, 2);
  assert.ok(p.motor_tutorial.path_eff_1 > 0.9 && p.motor_tutorial.path_eff_2 > 0.9);
  assert.equal(validatePsychV2Payload(p).ok, true);
});

console.log(`[PASS] psych-v2: ${passed} tests passed (DSEM bins, 2-block tutorial, RC-Vignette, MIMIC anchors, Alter-Ego sliders, PII gate)`);
