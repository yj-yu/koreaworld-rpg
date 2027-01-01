#!/usr/bin/env node
// Unit and HTTP verification suite for research/seoulsim/social-problems-live.mjs
// and its closed-loop wiring in macro-service.mjs and experiment-runner.mjs.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  SOCIAL_PROBLEMS_SCHEMA,
  MEASURED_ISOLATION_SURVEY_REF,
  loadSocialProblemsData,
  initSocialProblemsState,
  stepSocialProblemsWeek,
  summarizeSocialProblems,
  serializeSocialProblemsState,
  restoreSocialProblemsState,
} from '../research/seoulsim/social-problems-live.mjs';
import { MacroEngine, serveMacro } from '../research/seoulsim/macro-service.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BANNED_PUNCT = /[\u2013\u2014\u00B7]/;

function assertNoNegZero(val, label = 'root') {
  if (typeof val === 'number') {
    assert.ok(Number.isFinite(val), `${label} must be finite, got ${val}`);
    assert.ok(!Object.is(val, -0), `${label} must not be -0`);
    return;
  }
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) assertNoNegZero(val[i], `${label}[${i}]`);
    return;
  }
  if (val && typeof val === 'object') {
    for (const [k, v] of Object.entries(val)) assertNoNegZero(v, `${label}.${k}`);
  }
}

async function run() {
  // 1. Week-0 baseline parity with public/data/social/seoul-social.json
  const data = loadSocialProblemsData(ROOT);
  assert.equal(data.hasJson, true, 'should load real public/data/social/seoul-social.json');
  assert.equal(data.guCount, 25);

  const st0 = initSocialProblemsState(data);
  const snap0 = summarizeSocialProblems(st0);
  assert.equal(snap0.ok, true);
  assert.equal(snap0.schema, SOCIAL_PROBLEMS_SCHEMA);
  assert.equal(snap0.guCount, 25);
  assert.equal(snap0.districts.length, 25);
  assert.equal(snap0.estimated, true);
  assert.ok(snap0.vulnerabilityIndex > 20 && snap0.vulnerabilityIndex < 70);
  assertNoNegZero(snap0, 'snap0');
  assert.ok(!BANNED_PUNCT.test(JSON.stringify(snap0)), 'snapshot must contain zero banned punctuation');

  // Exact week-0 parity across all 7 domains
  assert.equal(snap0.domains.ems.arrivalMeanMin, 5.1);
  assert.equal(snap0.domains.ems.within8Share, 0.972);
  assert.equal(snap0.domains.ems.survivalRate, 0.095);
  assert.equal(snap0.domains.ems.survivalPct, 9.5);
  assert.equal(snap0.domains.ems.bystanderCprRate, 0.338);
  assert.equal(snap0.domains.ems.stations119Official, 120);

  assert.equal(snap0.domains.heat.vulnerable, 407817);
  assert.equal(snap0.domains.heat.uncovered, 21600);
  assert.equal(snap0.domains.heat.uncoveredNight, 407817);
  assert.equal(snap0.domains.heat.officialCoolingShelters, 3770);

  assert.equal(snap0.domains.lonely.alone, 407817);
  assert.equal(snap0.domains.lonely.isolatedSim1Week, 287235);
  assert.equal(snap0.domains.lonely.simNoTieRate1Week, 0.7043);
  assert.equal(snap0.domains.lonely.surveyEquivalentIsolationRate, 0.407);
  assert.equal(snap0.domains.lonely.measuredSurveyIsolation60Plus, 0.407);
  assert.equal(snap0.domains.lonely.measuredSurveyIsolation60PlusMeasured, true);
  assert.equal(snap0.domains.lonely.reconciliationEstimated, true);
  assert.ok(Math.abs(snap0.domains.lonely.reconciliationFactor - 0.57785) < 0.0005);
  assert.equal(snap0.domains.lonely.registeredSoloSeniorsOfficial, 537710);
  assert.equal(snap0.domains.lonely.checkInCapacity, 45000);
  assert.ok(snap0.domains.lonely.reconciliationNote.includes('60+'));
  assert.ok(snap0.domains.lonely.reconciliationNote.includes('65+'));

  assert.equal(snap0.domains.kids.kids, 696662);
  assert.equal(snap0.domains.kids.uncovered, 254167);
  assert.equal(snap0.domains.kids.clinics, 173);
  assert.equal(snap0.domains.kids.incompleteOpenMapData, true);
  assert.equal(snap0.domains.kids.measuredClinics, false);

  assert.equal(snap0.domains.care.kids0to4, 209416);
  assert.equal(snap0.domains.care.centresOfficial, 3902);
  assert.equal(snap0.domains.care.publicSeats, 101352);
  assert.equal(snap0.domains.care.shortChildren, 36355);

  assert.equal(snap0.domains.commute.workers, 5396638);
  assert.equal(snap0.domains.commute.meanMin, 34.6);
  assert.equal(snap0.domains.commute.over60Count, 507368);
  assert.equal(snap0.domains.commute.over60Share, 0.094);
  assert.equal(snap0.domains.commute.measuredSurveyMeanMin, 32.66);
  assert.equal(snap0.domains.commute.measuredSurveyOver60Share, 0.138);

  assert.equal(snap0.domains.flood.exposed, 735528);
  assert.equal(snap0.domains.flood.weak, 105171);
  assert.equal(snap0.domains.flood.weakFar, 25043);
  assert.equal(snap0.domains.flood.semiBasementHouseholdsOfficial, 202741);
  assert.equal(snap0.domains.flood.semiBasementFlood100mmOfficial, 15102);

  // 2. Strict measured vs estimated provenance flags
  const mb = snap0.measuredBaseline;
  assert.equal(mb.emsOhca2025.measured, true);
  assert.equal(mb.heatShelters2025.measured, true);
  assert.equal(mb.seniorIsolation.measured, true);
  assert.equal(mb.seniorIsolation.sim1WeekNoTieMeasured, false);
  assert.equal(mb.seniorIsolation.surveySocialIsolation60PlusRate, MEASURED_ISOLATION_SURVEY_REF.age60PlusRate);
  assert.equal(mb.pediatricClinics.measured, false);
  assert.equal(mb.pediatricClinics.incompleteOpenMapData, true);
  assert.equal(mb.daycareOa20300.measured, true);
  assert.equal(mb.commuteSurvey2025.measured, true);
  assert.equal(mb.semiBasementFlood.measured, true);

  // Built-in fallback when JSON missing
  const tmpEmpty = fs.mkdtempSync(path.join(os.tmpdir(), 'koop-sp-fallback-'));
  try {
    const fbData = loadSocialProblemsData(tmpEmpty);
    assert.equal(fbData.hasJson, false);
    const fbSnap = summarizeSocialProblems(initSocialProblemsState(fbData));
    assert.equal(fbSnap.domains.ems.survivalRate, 0.095);
    assert.equal(fbSnap.domains.lonely.surveyEquivalentIsolationRate, 0.407);
    assert.equal(fbSnap.domains.flood.weakFar, 25043);
  } finally {
    fs.rmSync(tmpEmpty, { recursive: true, force: true });
  }

  // 3. Causal direction under shocks (heatwave, weather, transit_strike, gu-specific)
  const stHeat = initSocialProblemsState(data);
  for (let w = 0; w < 6; w++) {
    stepSocialProblemsWeek(stHeat, { activeShocks: [{ kind: 'heatwave', region: 'all', severity: 0.9 }] });
  }
  const snapHeat = summarizeSocialProblems(stHeat);
  assert.ok(snapHeat.domains.heat.uncovered > snap0.domains.heat.uncovered, 'heatwave must widen daytime heat shelter gap');
  assert.ok(snapHeat.domains.ems.arrivalMeanMin > snap0.domains.ems.arrivalMeanMin, 'heatwave must slow EMS arrival');
  assert.equal(snapHeat.domains.heat.heatwaveAlertActive, true);

  const stFlood = initSocialProblemsState(data);
  for (let w = 0; w < 6; w++) {
    stepSocialProblemsWeek(stFlood, { activeShocks: [{ kind: 'weather', region: '서울', severity: 0.85 }] });
  }
  const snapFlood = summarizeSocialProblems(stFlood);
  assert.ok(snapFlood.domains.flood.weakFar > snap0.domains.flood.weakFar, 'heavy rain must increase flood weakFar');
  assert.equal(snapFlood.domains.flood.flashFloodAlertActive, true);

  const stStrike = initSocialProblemsState(data);
  for (let w = 0; w < 6; w++) {
    stepSocialProblemsWeek(stStrike, { activeShocks: [{ kind: 'transit_strike', region: '서울', severity: 0.8 }] });
  }
  const snapStrike = summarizeSocialProblems(stStrike);
  assert.ok(snapStrike.domains.commute.meanMin > snap0.domains.commute.meanMin + 3, 'transit strike must lengthen commute');
  assert.ok(snapStrike.domains.commute.over60Count > snap0.domains.commute.over60Count, 'transit strike must raise >60min count');
  assert.ok(snapStrike.domains.ems.arrivalMeanMin > snap0.domains.ems.arrivalMeanMin, 'transit strike must slow EMS');
  assert.equal(snapStrike.domains.commute.transitDisruptionActive, true);

  // Gu-specific shock targeting 강남구 only
  const stGuOnly = initSocialProblemsState(data);
  for (let w = 0; w < 4; w++) {
    stepSocialProblemsWeek(stGuOnly, { activeShocks: [{ kind: 'weather', region: '강남구', severity: 0.9 }] });
  }
  const snapGuOnly = summarizeSocialProblems(stGuOnly);
  const gangnamAfter = snapGuOnly.districts.find(d => d.name === '강남구');
  const gangnamBefore = snap0.districts.find(d => d.name === '강남구');
  const jongnoAfter = snapGuOnly.districts.find(d => d.name === '종로구');
  const jongnoBefore = snap0.districts.find(d => d.name === '종로구');
  assert.ok(gangnamAfter.floodWeakFar > gangnamBefore.floodWeakFar, 'gu-specific shock must affect targeted gu');
  assert.equal(jongnoAfter.floodWeakFar, jongnoBefore.floodWeakFar, 'gu-specific shock must not affect untargeted gu');

  // 4. Causal direction under valid policies
  const stPol = initSocialProblemsState(data);
  for (let w = 0; w < 10; w++) {
    stepSocialProblemsWeek(stPol, {
      seoulPolicy: {
        wfh: 0.35,
        housing: 1,
        equity: 0.85,
        fare: -0.15,
        share: { safety: 0.26, health: 0.25, edu: 0.21, transit: 0.17, admin: 0.11 },
      },
      nationPolicy: {
        balance: 0.75,
        share: { welfare: 0.42, health: 0.08, safety: 0.06, soc: 0.08, edu: 0.16, admin: 0.10, defense: 0.05, industry: 0.05 },
      },
      econPolicy: { basicPension: 450000 },
    });
  }
  const snapPol = summarizeSocialProblems(stPol);
  assert.ok(snapPol.domains.ems.survivalRate > snap0.domains.ems.survivalRate, 'safety/health investment must lift EMS survival');
  assert.ok(snapPol.domains.heat.uncovered < snap0.domains.heat.uncovered, 'welfare/health/equity must reduce daytime heat gap');
  assert.ok(snapPol.domains.heat.uncoveredNight < snap0.domains.heat.uncoveredNight, 'welfare/safety/equity must open night shelters');
  assert.ok(snapPol.domains.lonely.surveyEquivalentIsolationRate < snap0.domains.lonely.surveyEquivalentIsolationRate, 'welfare/pension must reduce reconciled senior isolation');
  assert.ok(snapPol.domains.kids.uncovered < snap0.domains.kids.uncovered, 'health/equity must reduce pediatric gap');
  assert.ok(snapPol.domains.care.shortChildren < snap0.domains.care.shortChildren, 'edu/welfare/equity/housing must reduce daycare shortfall');
  assert.ok(snapPol.domains.commute.meanMin < snap0.domains.commute.meanMin, 'WFH/housing/SOC must cut commute time');
  assert.ok(snapPol.domains.flood.weakFar < snap0.domains.flood.weakFar, 'housing/safety/equity must reduce flood evacuation gap');
  assert.ok(snapPol.vulnerabilityIndex < snap0.vulnerabilityIndex - 5, 'comprehensive social policy must meaningfully lower vulnerabilityIndex');

  // 5. Wave 1 cognition coupling (direct micro.cognition and embedded micro.sentiment.cognition + clean absence fallback)
  const stNeutral = initSocialProblemsState(data);
  const stCivic = initSocialProblemsState(data);
  for (let w = 0; w < 8; w++) {
    stepSocialProblemsWeek(stNeutral, { micro: { avgCongestion: 0.1 } });
    stepSocialProblemsWeek(stCivic, {
      micro: {
        avgCongestion: 0.1,
        sentiment: { sampleCount: 40, lonelyRate: 0.14 },
        cognition: {
          sampleCount: 40,
          roleShares: { neighbor_helper: 0.30, senior_care_ally: 0.25 },
          civicNorms: { mutualAid: 0.78, seniorCare: 0.80, civicEngagement: 0.75 },
        },
      },
    });
  }
  const snapNeutral = summarizeSocialProblems(stNeutral);
  const snapCivic = summarizeSocialProblems(stCivic);
  assert.ok(snapCivic.domains.ems.survivalRate > snapNeutral.domains.ems.survivalRate, 'neighbor_helper/mutualAid must improve EMS survival');
  assert.ok(snapCivic.domains.lonely.surveyEquivalentIsolationRate < snapNeutral.domains.lonely.surveyEquivalentIsolationRate, 'senior_care_ally and lower lonelyRate must reduce isolation');
  assert.ok(snapCivic.domains.heat.uncovered < snapNeutral.domains.heat.uncovered, 'senior_care_ally must reduce heat shelter gap');
  assert.ok(snapCivic.domains.flood.weakFar < snapNeutral.domains.flood.weakFar, 'neighbor_helper must improve flood evacuation');
  assert.ok(snapCivic.vulnerabilityIndex < snapNeutral.vulnerabilityIndex);

  // MacroEngine ingestMicro must sanitize cognition from sentiment.cognition AND strip dangerous keys
  const engCog = new MacroEngine({ seed: 2026 });
  const hostileProto = JSON.parse('{"__proto__":{"polluted":1},"neighbor_helper":0.25,"senior_care_ally":0.2}');
  engCog.ingestMicro({
    gameDay: 7,
    sentiment: {
      sampleCount: 20,
      lonelyRate: 0.18,
      cognition: {
        sampleCount: 20,
        roleShares: hostileProto,
        civicNorms: { mutualAid: 0.72, seniorCare: 0.75 },
      },
    },
  });
  assert.equal(({}).polluted, undefined, 'prototype must not be polluted');
  const microSum = engCog.getMicroSummary();
  assert.equal(microSum.cognition.sampleCount, 20);
  assert.equal(microSum.cognition.roleShares.neighbor_helper, 0.25);
  assert.equal(microSum.cognition.civicNorms.seniorCare, 0.75);

  // 6. Compact checkpoint serialization (< 4 KB), round-trip parity, corrupt & legacy checkpoint fallback
  const serialized = serializeSocialProblemsState(stPol);
  const serJson = JSON.stringify(serialized);
  assert.ok(serJson.length < 4000, `checkpoint must stay < 4 KB, got ${serJson.length} B`);
  const restored = restoreSocialProblemsState(JSON.parse(serJson), data);
  const snapRestored = summarizeSocialProblems(restored);
  assert.deepEqual(snapRestored.vulnerabilityIndex, snapPol.vulnerabilityIndex);
  assert.deepEqual(snapRestored.domains.ems.survivalRate, snapPol.domains.ems.survivalRate);
  assert.deepEqual(snapRestored.domains.lonely.surveyEquivalentIsolationRate, snapPol.domains.lonely.surveyEquivalentIsolationRate);

  // Corrupt checkpoint falls back cleanly to week-0 baseline
  const corruptRestored = restoreSocialProblemsState({ schema: 'bad-schema', week: -1, gu: [] }, data);
  assert.equal(corruptRestored.week, 0);
  assert.equal(summarizeSocialProblems(corruptRestored).domains.ems.survivalRate, 0.095);

  // Legacy MacroEngine checkpoint without socialProblemsState loads cleanly
  const eng1 = new MacroEngine({ seed: 2026 });
  eng1.stepWeek(4);
  const ckptFull = eng1.exportCheckpoint();
  assert.ok(ckptFull.socialProblemsState && ckptFull.socialProblemsState.week === 4);
  const legacyCkpt = JSON.parse(JSON.stringify(ckptFull));
  delete legacyCkpt.socialProblemsState;
  const engLegacy = new MacroEngine({ seed: 2026 });
  assert.equal(engLegacy.importCheckpoint(legacyCkpt), true);
  assert.equal(engLegacy.getSocialProblemsSnapshot().week, 0);
  assert.equal(engLegacy.getSocialProblemsSnapshot().domains.ems.survivalRate, 0.095);

  // 7. experiment-runner.mjs placebo A/A produces exact 0 (zero -0) across all ate.socialProblems fields
  const engExp = new MacroEngine({ seed: 2026 });
  const placebo = engExp.runExperiment({
    name: 'Placebo Social AA',
    weeks: 6,
    control: { policy: {} },
    treatment: { policy: {} },
  });
  assert.equal(placebo.ok, true);
  assert.ok(placebo.ate.socialProblems, 'experiment must include ate.socialProblems');
  assert.ok(placebo.control.finalSocialProblems, 'experiment must include control.finalSocialProblems');
  assert.ok(placebo.treatment.finalSocialProblems, 'experiment must include treatment.finalSocialProblems');
  assertNoNegZero(placebo.ate.socialProblems, 'placebo.ate.socialProblems');
  for (const [k, v] of Object.entries(placebo.ate.socialProblems)) {
    assert.equal(v, 0, `placebo A/A ate.socialProblems.${k} must be exact 0, got ${v}`);
  }

  const treatExp = engExp.runExperiment({
    name: 'WFH + Welfare Social Treatment',
    weeks: 8,
    treatment: {
      policy: {
        seoul: { wfh: 0.35, housing: 1, equity: 0.8 },
        nation: { share: { welfare: 0.40, health: 0.07 } },
      },
    },
  });
  assert.equal(treatExp.ok, true);
  assert.ok(treatExp.ate.socialProblems.vulnerabilityIndex < 0, 'social policy treatment must reduce vulnerabilityIndex');
  assert.ok(treatExp.ate.socialProblems.commuteMeanMin < 0, 'WFH/housing treatment must cut commuteMeanMin');
  assert.ok(treatExp.ate.socialProblems.isoSurveyEqRate < 0, 'welfare/equity treatment must cut senior isolation');

  // 8. Live HTTP GET /social-problems (401 without token, 200 with token)
  const token = 'sp-test-token';
  const engHttp = new MacroEngine({ seed: 2026 });
  const srv = await serveMacro(engHttp, { host: '127.0.0.1', port: 0, token });
  try {
    const baseUrl = `http://127.0.0.1:${srv.port}`;
    const r401 = await fetch(`${baseUrl}/social-problems`);
    assert.equal(r401.status, 401);

    const r200 = await fetch(`${baseUrl}/social-problems`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(r200.status, 200);
    const body = await r200.json();
    assert.equal(body.ok, true);
    assert.equal(body.guCount, 25);
    assert.equal(body.domains.ems.survivalPct, 9.5);
    assert.equal(body.domains.lonely.surveyEquivalentIsolationRate, 0.407);
    assert.ok(!BANNED_PUNCT.test(JSON.stringify(body)));

    // 9. Hostile POST /micro with {toString:1} must not throw or return HTTP 500
    const rMicroHostile = await fetch(`${baseUrl}/micro`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        gameDay: { toString: 1 },
        hour: { toString: 1 },
        agents: { toString: 1 },
        avgCongestion: { toString: 1 },
        activities: { work: { toString: 1 }, ' constructor ': 5 },
        hotTiles: [[{ toString: 1 }, 5], { tile: { toString: 1 }, region: { toString: 1 }, count: { toString: 1 } }],
        sentiment: { meanMood: { toString: 1 }, lonelyRate: { toString: 1 }, sampleCount: { toString: 1 } },
        cognition: {
          sampleCount: { toString: 1 },
          replanRate: { toString: 1 },
          roleShares: { neighbor_helper: { toString: 1 }, ' constructor ': 0.5, ' toString ': 0.5 },
        },
      }),
    });
    assert.equal(rMicroHostile.status, 200, 'hostile POST /micro payload must not return 500');
  } finally {
    await srv.close();
  }

  // 10. In-process hostile micro/cognition, padded forbidden keys, and -0 normalization
  const engHostile = new MacroEngine({ seed: 2026 });
  const nullProtoObj = Object.create(null);
  engHostile.ingestMicro({
    gameDay: -0,
    hour: -0,
    agents: -0,
    avgCongestion: -0,
    activities: { work: -0, ' valueOf ': 1, ' hasOwnProperty ': 1 },
    sentiment: { meanMood: -0, lonelyRate: -0, stressRate: -0, sampleCount: -0 },
    cognition: {
      sampleCount: 10,
      replanRate: -0,
      replanCountTotal: -0,
      normSpreadCount: -0,
      roleShares: {
        ' constructor ': 0.5,
        ' toString ': 0.5,
        ' valueOf ': 0.5,
        ' hasOwnProperty ': 0.5,
        ' __proto__ ': 0.5,
        neighbor_helper: -0,
        senior_care_ally: nullProtoObj,
      },
      civicNorms: { ' constructor ': 0.7, mutualAid: -0 },
    },
  });
  const microHostileSum = engHostile.getMicroSummary();
  assertNoNegZero(microHostileSum, 'microHostileSum');
  for (const fk of ['constructor', 'toString', 'valueOf', 'hasOwnProperty', '__proto__']) {
    assert.equal(Object.hasOwn(microHostileSum.cognition.roleShares, fk), false, `roleShares must strip padded ${fk}`);
    assert.equal(Object.hasOwn(microHostileSum.cognition.civicNorms, fk), false, `civicNorms must strip padded ${fk}`);
    assert.equal(Object.hasOwn(microHostileSum.activities, fk), false, `activities must strip padded ${fk}`);
  }
  assert.equal(Object.is(microHostileSum.cognition.replanRate, 0), true);
  assert.equal(Object.is(microHostileSum.cognition.roleShares.neighbor_helper, 0), true);
  assert.equal(Object.hasOwn(microHostileSum.cognition.roleShares, 'senior_care_ally'), false);

  // importCheckpoint with hostile micro.cognition.{toString:1} must not throw
  const hostileCkpt = engHostile.exportCheckpoint();
  hostileCkpt.micro.cognition.sampleCount = { toString: 1 };
  hostileCkpt.micro.cognition.roleShares = { neighbor_helper: { toString: 1 }, ' constructor ': 0.4 };
  assert.equal(engHostile.importCheckpoint(hostileCkpt), true);
  assert.equal(Object.hasOwn(engHostile.getMicroSummary().cognition.roleShares, 'constructor'), false);

  // 11. restoreSocialProblemsState strictly rejects corrupt cells and scalar fields
  const baseSer = serializeSocialProblemsState(stPol);
  for (const badCell of [{ toString: 1 }, Object.create(null), null, '', '5', true, Number.NaN, Number.POSITIVE_INFINITY]) {
    const mutated = JSON.parse(JSON.stringify(baseSer));
    mutated.gu[0][0] = badCell;
    const res = restoreSocialProblemsState(mutated, data);
    assert.equal(res.week, 0, 'invalid gu cell must fall back cleanly to week-0 fresh state');
    assert.equal(summarizeSocialProblems(res).domains.ems.survivalRate, 0.095);
  }
  for (const badField of ['bystanderCpr', 'responderAppShare', 'nightShelterOpenShare', 'checkInCapacity', 'tfrScale', 'week']) {
    for (const badVal of [{ toString: 1 }, null, '', Number.NaN, Number.POSITIVE_INFINITY]) {
      const mutated = JSON.parse(JSON.stringify(baseSer));
      mutated[badField] = badVal;
      const res = restoreSocialProblemsState(mutated, data);
      assert.equal(res.week, 0, `invalid scalar ${badField} must fall back cleanly to week-0 fresh state`);
    }
  }

  // 12. stepSocialProblemsWeek hostile welfare/transit/region and 서울/<gu> matching
  const stSafe = initSocialProblemsState(data);
  stepSocialProblemsWeek(stSafe, {
    seoulPolicy: { welfare: { toString: 1 }, transit: { toString: 1 } },
    activeShocks: [{ kind: 'heatwave', region: { toString: 1 }, severity: 0.8 }],
  });
  assertNoNegZero(summarizeSocialProblems(stSafe), 'stSafe');

  const stPrefix = initSocialProblemsState(data);
  for (let w = 0; w < 4; w++) {
    stepSocialProblemsWeek(stPrefix, {
      activeShocks: [{ kind: 'weather', region: '서울/강남구', severity: 0.9 }],
    });
  }
  const snapPrefix = summarizeSocialProblems(stPrefix);
  assert.ok(
    snapPrefix.districts.find(d => d.name === '강남구').floodWeakFar > gangnamBefore.floodWeakFar,
    '서울/강남구 shock region must match 강남구',
  );
  assert.equal(
    snapPrefix.districts.find(d => d.name === '종로구').floodWeakFar,
    jongnoBefore.floodWeakFar,
    '서울/강남구 shock region must not affect 종로구',
  );

  // 13. District kidsUncovered <= scaledKids and careShortChildren <= scaledCareKids under low/swinging TFR + shocks
  const stTfr = initSocialProblemsState(data);
  const extremeShocks = [
    { kind: 'heatwave', region: 'all', severity: 1.0 },
    { kind: 'weather', region: 'all', severity: 1.0 },
    { kind: 'transit_strike', region: 'all', severity: 1.0 },
  ];
  const badPolicy = {
    seoulPolicy: { equity: 0, wfh: 0, housing: 0, share: { safety: 0.05, health: 0.05, edu: 0.05, transit: 0.05, admin: 0.80 } },
    nationPolicy: { balance: 0, share: { welfare: 0.10, health: 0.01, edu: 0.05, safety: 0.01, soc: 0.01 } },
  };
  for (let w = 0; w < 50; w++) {
    const seoulTfr = w < 20 ? 1.2 : 0.25;
    stepSocialProblemsWeek(stTfr, { ...badPolicy, activeShocks: extremeShocks, demography: { seoulTfr } });
    const snapTfr = summarizeSocialProblems(stTfr);
    assertNoNegZero(snapTfr, `snapTfr_w${w}`);
    for (let i = 0; i < 25; i++) {
      const b = data.gus[i];
      const rawGu = stTfr.gu[i];
      const d = snapTfr.districts[i];
      assert.ok(rawGu.kidsUnc <= b.kidsTotal * stTfr.tfrScale + 1e-9, `w${w} gu ${b.name} raw kidsUnc exceeds scaled cap`);
      assert.ok(rawGu.careShort <= b.careKids * stTfr.tfrScale + 1e-9, `w${w} gu ${b.name} raw careShort exceeds scaled cap`);
      assert.ok(d.kidsUncovered <= Math.round(b.kidsTotal * stTfr.tfrScale), `w${w} gu ${b.name} kidsUncovered exceeds scaledKids`);
      assert.ok(d.careShortChildren <= Math.round(b.careKids * stTfr.tfrScale), `w${w} gu ${b.name} careShortChildren exceeds scaledCareKids`);
    }
  }

  // 14. Non-Seoul regional shocks (부산, 제주, 대구, empty-suffix 서울/) must not leak into Seoul alerts or nightShelterOpenShare
  const stDirectBase = initSocialProblemsState(data);
  stepSocialProblemsWeek(stDirectBase, {});
  const snapDirectBase = summarizeSocialProblems(stDirectBase);

  const nonSeoulRegions = ['부산', '제주', '대구', '서울/', '서울/   '];
  const socialShockKinds = ['heatwave', 'weather', 'transit_strike'];
  for (const region of nonSeoulRegions) {
    for (const kind of socialShockKinds) {
      const stReg = initSocialProblemsState(data);
      stepSocialProblemsWeek(stReg, {
        activeShocks: [{ kind, region, severity: 1.0 }],
      });
      const snapReg = summarizeSocialProblems(stReg);
      assert.deepEqual(
        snapReg,
        snapDirectBase,
        `direct stepSocialProblemsWeek ${region} ${kind} must leave Seoul socialProblems bit-exact identical to baseline`,
      );
    }
  }

  // MacroEngine path: non-Seoul regional shocks must not flip Seoul alerts, nightShelterOpenShare, uncoveredNight, or shock-coupled district metrics
  const engRegBase = new MacroEngine({ seed: 2026 });
  engRegBase.stepWeek(1);
  const spRegBase = engRegBase.getSocialProblemsSnapshot();
  for (const region of ['부산', '제주', '대구', '서울/']) {
    for (const kind of socialShockKinds) {
      const engReg = new MacroEngine({ seed: 2026 });
      engReg.applyShock({ kind, region, severity: 1.0, durationDays: 14 });
      engReg.stepWeek(1);
      const spReg = engReg.getSocialProblemsSnapshot();
      assert.equal(spReg.domains.heat.heatwaveAlertActive, false, `MacroEngine ${region} ${kind} must not trigger Seoul heatwaveAlertActive`);
      assert.equal(spReg.domains.flood.flashFloodAlertActive, false, `MacroEngine ${region} ${kind} must not trigger Seoul flashFloodAlertActive`);
      assert.equal(spReg.domains.commute.transitDisruptionActive, false, `MacroEngine ${region} ${kind} must not trigger Seoul transitDisruptionActive`);
      assert.equal(spReg.domains.heat.nightShelterOpenShare, spRegBase.domains.heat.nightShelterOpenShare);
      assert.equal(spReg.domains.heat.uncoveredNight, spRegBase.domains.heat.uncoveredNight);
      assert.equal(spReg.vulnerabilityIndex, spRegBase.vulnerabilityIndex);
      assert.deepEqual(spReg.domains.ems, spRegBase.domains.ems);
      assert.deepEqual(spReg.domains.heat, spRegBase.domains.heat);
      assert.deepEqual(spReg.domains.lonely, spRegBase.domains.lonely);
      assert.deepEqual(spReg.domains.commute, spRegBase.domains.commute);
      assert.deepEqual(spReg.domains.flood, spRegBase.domains.flood);
      for (let i = 0; i < 25; i++) {
        const dBase = spRegBase.districts[i];
        const dReg = spReg.districts[i];
        for (const f of ['emsArrivalMin', 'emsSurvivalRate', 'heatUncovered', 'isoSimRate', 'isoSurveyEqRate', 'commuteMeanMin', 'commuteOver60', 'floodWeakFar']) {
          assert.equal(dReg[f], dBase[f], `MacroEngine ${region} ${kind} district ${dBase.name}.${f} must match baseline`);
        }
      }
      // For weather and transit_strike (no national demography heatwave stress), entire snapshot is bit-exact identical
      if (kind !== 'heatwave') {
        assert.deepEqual(spReg, spRegBase, `MacroEngine ${region} ${kind} must leave entire Seoul socialProblems snapshot bit-exact identical`);
      }
    }
  }

  // Genuine Seoul gu shock (강남구 and 서울/강남구) must still trigger Seoul alerts
  const stSeoulGu = initSocialProblemsState(data);
  stepSocialProblemsWeek(stSeoulGu, {
    activeShocks: [{ kind: 'heatwave', region: '서울/강남구', severity: 1.0 }],
  });
  const snapSeoulGu = summarizeSocialProblems(stSeoulGu);
  assert.equal(snapSeoulGu.domains.heat.heatwaveAlertActive, true, '서울/강남구 heatwave must activate heatwaveAlertActive');
  assert.ok(snapSeoulGu.domains.heat.nightShelterOpenShare > 0, '서울/강남구 heatwave must open night shelters');

  // 15. >32-char whitespace-padded forbidden keys and hostile applyShock / calibrateNow / importCheckpoint inputs
  const paddedConstructor = 'constructor' + ' '.repeat(25) + 'x';
  const paddedProto = '__proto__' + ' '.repeat(25) + 'x';
  const paddedToString = 'toString' + ' '.repeat(26) + 'z';
  const engPad = new MacroEngine({ seed: 2026 });
  engPad.ingestMicro({
    activities: { [paddedConstructor]: 2, [paddedProto]: 3, [paddedToString]: 4, work: 0.4 },
    cognition: {
      sampleCount: 15,
      roleShares: { [paddedConstructor]: 0.5, [paddedProto]: 0.5, neighbor_helper: 0.2 },
      norms: { [paddedConstructor]: 0.5, mutual_aid: 0.6 },
      civicNorms: { [paddedToString]: 0.5, seniorCare: 0.7 },
    },
  });
  const padMicro = engPad.getMicroSummary();
  for (const fk of ['constructor', '__proto__', 'toString']) {
    assert.equal(Object.hasOwn(padMicro.activities, fk), false, `activities must strip >32-char padded ${fk}`);
    assert.equal(Object.hasOwn(padMicro.cognition.roleShares, fk), false, `roleShares must strip >32-char padded ${fk}`);
    assert.equal(Object.hasOwn(padMicro.cognition.norms, fk), false, `norms must strip >32-char padded ${fk}`);
    assert.equal(Object.hasOwn(padMicro.cognition.civicNorms, fk), false, `civicNorms must strip >32-char padded ${fk}`);
  }
  assert.equal(padMicro.activities.work, 0.4);
  assert.equal(padMicro.cognition.roleShares.neighbor_helper, 0.2);

  // Hostile applyShock, calibrateNow, and importCheckpoint shocks must not throw TypeError
  const shockBadRegion = engPad.applyShock({
    kind: 'heatwave',
    region: { toString: 1 },
    id: { toString: 1 },
    label: { toString: 1 },
    severity: 0.5,
  });
  assert.equal(shockBadRegion.ok, false);
  assert.equal(typeof shockBadRegion.error, 'string');
  const shockBadAction = engPad.applyShock({ action: { toString: 1 }, kind: { toString: 1 } });
  assert.equal(shockBadAction.ok, false);
  const calBadUtc = engPad.calibrateNow({ utcMs: { toString: 1 }, force: true });
  assert.equal(calBadUtc.ok, true);
  assert.ok(Number.isFinite(calBadUtc.utcMs));
  const anchorCpi = Math.round((0.5 * engPad.anchors.economy.bokInflationTargetPct + 0.5 * engPad.anchors.economy.cpiYoYPct) * 1000) / 1000;
  const anchorUnemp = Math.round(engPad.anchors.economy.unemploymentRatePct * 1000) / 1000;
  for (const calOpts of [
    { gainK: { toString: 1 } },
    { targetCpiYoY: { toString: 1 } },
    { targetUnemploymentPct: { toString: 1 } },
    { gainK: Object.create(null) },
    { targetCpiYoY: null, targetUnemploymentPct: null },
  ]) {
    const calRes = engPad.calibrateNow(calOpts);
    assert.equal(calRes.ok, true);
    assertNoNegZero(calRes, 'calRes');
    assert.equal(calRes.city.adjustments[0].measured, anchorCpi, 'calibrateNow must preserve anchor CPI YoY');
    assert.equal(calRes.city.adjustments[1].measured, anchorUnemp, 'calibrateNow must preserve anchor unemployment');
    assert.equal(calRes.nation.adjustments[0].measured, anchorCpi);
    assert.equal(calRes.nation.adjustments[1].measured, anchorUnemp);
  }
  const srvCal = await serveMacro(engPad, { host: '127.0.0.1', port: 0, token: 'sp-cal-tok', checkpointEveryS: 0 });
  try {
    for (const body of [
      { gainK: { toString: 1 } },
      { targetCpiYoY: { toString: 1 } },
      { targetUnemploymentPct: { toString: 1 } },
      { targetCpiYoY: null, targetUnemploymentPct: null },
    ]) {
      const res = await fetch(`http://127.0.0.1:${srvCal.port}/calibrate`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer sp-cal-tok' },
        body: JSON.stringify(body),
      });
      assert.equal(res.status, 200, `POST /calibrate must return 200 (never 500) for ${JSON.stringify(body)}`);
      const payload = await res.json();
      assert.equal(payload.ok, true);
      assert.equal(payload.city.adjustments[0].measured, anchorCpi);
      assert.equal(payload.city.adjustments[1].measured, anchorUnemp);
      assert.equal(payload.nation.adjustments[0].measured, anchorCpi);
      assert.equal(payload.nation.adjustments[1].measured, anchorUnemp);
    }
  } finally {
    await srvCal.close();
  }
  const ckptHostileShock = engPad.exportCheckpoint();
  ckptHostileShock.shocks = [{ kind: 'heatwave', region: { toString: 1 }, id: { toString: 1 }, label: { toString: 1 }, severity: 0.5 }];
  assert.equal(engPad.importCheckpoint(ckptHostileShock), true);
  assert.equal(engPad.shocks[0].region, 'all');
  const ckptHostileEcon = engPad.exportCheckpoint();
  ckptHostileEcon.seoulEconState.agg = { toString: 1 };
  assert.equal(engPad.importCheckpoint(ckptHostileEcon), false);

  // 16. Opposing extreme policy shares (1e308 / -1e308) must stay strictly within domain bounds with zero NaN or 0-collapse
  const stExtremeShare = initSocialProblemsState(data);
  stepSocialProblemsWeek(stExtremeShare, {
    seoulPolicy: {
      share: { safety: 1e308, health: 1e308, edu: 1e308, transit: 1e308, admin: -1e308 },
      welfare: 1e308,
      transit: -1e308,
    },
    nationPolicy: {
      share: { safety: -1e308, health: -1e308, edu: -1e308, welfare: -1e308, soc: -1e308 },
      balance: 1e308,
    },
    econPolicy: { basicPension: 1e308 },
    demography: { seoulTfr: 1e308 },
  });
  const snapExtremeShare = summarizeSocialProblems(stExtremeShare);
  assertNoNegZero(snapExtremeShare, 'snapExtremeShare');
  assert.ok(
    snapExtremeShare.domains.ems.arrivalMeanMin >= 2.5 && snapExtremeShare.domains.ems.arrivalMeanMin <= 14.0,
    `EMS arrivalMeanMin collapsed out of bounds: ${snapExtremeShare.domains.ems.arrivalMeanMin}`,
  );
  assert.ok(
    snapExtremeShare.domains.ems.bystanderCprRate >= 0.20 && snapExtremeShare.domains.ems.bystanderCprRate <= 0.68,
    `EMS bystanderCprRate collapsed out of bounds: ${snapExtremeShare.domains.ems.bystanderCprRate}`,
  );
  assert.ok(
    snapExtremeShare.domains.commute.meanMin >= 16.0 && snapExtremeShare.domains.commute.meanMin <= 75.0,
    `commute.meanMin collapsed out of bounds: ${snapExtremeShare.domains.commute.meanMin}`,
  );
  assert.ok(
    snapExtremeShare.vulnerabilityIndex >= 0 && snapExtremeShare.vulnerabilityIndex <= 100,
    `vulnerabilityIndex out of [0, 100]: ${snapExtremeShare.vulnerabilityIndex}`,
  );

  // 17. Getter TOCTOU and sparse array hardening in restoreSocialProblemsState
  const toctouSer = JSON.parse(JSON.stringify(baseSer));
  let spWeekReads = 0;
  Object.defineProperty(toctouSer, 'week', {
    configurable: true,
    enumerable: true,
    get() {
      spWeekReads += 1;
      return spWeekReads === 1 ? 4 : -99;
    },
  });
  let spCprReads = 0;
  Object.defineProperty(toctouSer, 'bystanderCpr', {
    configurable: true,
    enumerable: true,
    get() {
      spCprReads += 1;
      return spCprReads === 1 ? 0.42 : Number.NaN;
    },
  });
  let spCellReads = 0;
  Object.defineProperty(toctouSer.gu[0], 0, {
    configurable: true,
    enumerable: true,
    get() {
      spCellReads += 1;
      return spCellReads === 1 ? 4.5 : Number.NaN;
    },
  });
  const toctouRestored = restoreSocialProblemsState(toctouSer, data);
  assert.equal(spWeekReads, 1, 'restoreSocialProblemsState must read raw.week exactly once');
  assert.equal(spCprReads, 1, 'restoreSocialProblemsState must read raw.bystanderCpr exactly once');
  assert.equal(spCellReads, 1, 'restoreSocialProblemsState must read raw.gu[0][0] exactly once');
  assert.equal(toctouRestored.week, 4);
  assert.equal(toctouRestored.bystanderCpr, 0.42);
  assert.equal(toctouRestored.gu[0].emsArr, 4.5);

  const sparseSer = JSON.parse(JSON.stringify(baseSer));
  delete sparseSer.gu[3];
  const sparseRestored = restoreSocialProblemsState(sparseSer, data);
  assert.equal(sparseRestored.week, 0, 'sparse raw.gu must fall back cleanly to week-0 fresh state');

  console.log('PASS social-problems-live (7 domains, 25 gus, TODO #5 reconciliation, shocks/policies/Wave-1 cognition, checkpoint/legacy, placebo A/A, regional shock isolation, hardening, HTTP 200/401)');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
