#!/usr/bin/env node
// Unit and live HTTP tests for Simile-style citizen interview grounding, behavioral economics games,
// KOSIS age-band post-stratification panel surveys, anti-variance-compression diagnostics,
// bounded Korean population calibration, and checkpoint persistence in MindService.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  INTERVIEW_QUESTIONS,
  KOSIS_AGE_WEIGHTS,
  BEHAVIORAL_GAMES,
  buildCitizenGrounding,
  groundCitizenWithBrain,
  runCitizenPanel,
  applyCalibrationNudge,
  defaultCalibrationState,
} from '../research/seoulsim/society/simile-grounding.mjs';
import { MindService, serve } from '../research/seoulsim/society/mind-service.mjs';
import { computeMindPsyche, TOPIC_IDS } from '../research/seoulsim/society/social-loop.mjs';
import { LLMBrain } from '../research/seoulsim/society/llm.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const FORBIDDEN_RE = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']');
const t0 = Date.now();
const tmpDirs = [];

function mkTmpDir(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tmpDirs.push(dir);
  return dir;
}

process.on('exit', () => {
  for (const d of tmpDirs) {
    try { fs.rmSync(d, { recursive: true, force: true }); } catch {}
  }
});

// 1. Deterministic interview grounding + 3 expert reflections + optional transcripts[id] + anchor memories
{
  assert.equal(INTERVIEW_QUESTIONS.length, 10, '10-item Korean life-story interview script');
  const prof = {
    name: '김서연',
    age: 33,
    sex: '여',
    job: '회사원',
    region: 'seoul:mapo',
    fz: 1,
    commH: 1.6,
    workH: 52,
    inc: 320,
  };
  const ps = computeMindPsyche('g:1', prof, { gameDay: 10 });
  const g1 = buildCitizenGrounding('g:1', prof, ps);
  const g2 = buildCitizenGrounding('g:1', prof, ps);
  assert.deepEqual(g1, g2, 'buildCitizenGrounding is deterministic');
  assert.equal(g1.estimated, true, 'synthetic grounding carries estimated: true');
  assert.equal(g1.source, 'synthetic');
  assert.equal(g1.transcript.length, 10, 'synthetic transcript has 10 Q&A entries');
  assert.ok(g1.expertReflections.psychologist.length > 10);
  assert.ok(g1.expertReflections.economist.length > 10);
  assert.ok(g1.expertReflections.sociologist.length > 10);
  assert.ok(g1.doc.includes('## 인터뷰') && g1.doc.includes('## 전문가 성찰'));
  assert.equal(g1.anchorMemories.length, 3, '3 concise biographical anchor memories');
  assert.ok(g1.anchorMemories.every(m => m.importance >= 6 && m.importance <= 7));
  assert.ok(g1.biasProfile.lossAversion >= 0.2 && g1.biasProfile.lossAversion <= 0.95);
  assert.ok(g1.biasProfile.statusQuoBias >= 0.15 && g1.biasProfile.statusQuoBias <= 0.95);
  assert.ok(g1.biasProfile.trustPrior >= 0.1 && g1.biasProfile.trustPrior <= 0.95);
  assert.ok(!FORBIDDEN_RE.test(g1.doc), 'grounding doc has no banned punctuation');

  // Optional consented real transcript drop-in via options.transcripts[id]
  const providedTranscript = [
    { q: 'life', text: '살아온 이야기', a: '부산에서 자라 서울 마포구에서 일하고 있습니다.' },
    { q: 'housing', text: '주거 환경', a: '지하철역이 가까워 편하지만 월세가 부담됩니다.' },
    { q: 'trust', text: '대인 신뢰', a: '동네 단골 가게 사장님들과는 서로 잘 믿고 지냅니다.' },
  ];
  const gp = buildCitizenGrounding('g:real-1', prof, ps, { transcripts: { 'g:real-1': providedTranscript } });
  assert.equal(gp.source, 'provided', 'provided transcript switches source to provided');
  assert.equal(gp.estimated, true);
  assert.equal(gp.transcript.length, 3);
  assert.ok(gp.doc.includes('부산에서 자라 서울 마포구에서 일하고 있습니다.'));

  // Optional LLM brain grounding with punctuation scrubbing and valid reflections
  const dash = String.fromCharCode(0x2014);
  const fakeFetch = async (_url, init) => {
    const req = JSON.parse(init.body);
    const sys = req.messages[0].content;
    if (sys.includes('three expert perspectives')) {
      return {
        json: async () => ({
          choices: [{
            message: {
              content: JSON.stringify({
                psychologist: '신중하고 성실한 편' + dash + '통근 피로가 있음.',
                economist: '고정비 관리에 집중하는 1인 가구.',
                sociologist: '동네 이웃과 적당한 거리를 유지함.',
              }),
            },
          }],
        }),
      };
    }
    return {
      json: async () => ({
        choices: [{ message: { content: JSON.stringify({ answer: '마포구에서 일하며 지냅니다' + dash + '출퇴근이 조금 길어요.' }) } }],
      }),
    };
  };
  const llmBrain = new LLMBrain({ fetchFn: fakeFetch });
  const gLlm = await groundCitizenWithBrain('g:llm-1', prof, ps, llmBrain);
  assert.equal(gLlm.estimated, true);
  assert.ok(gLlm.transcript[0].a.includes('마포구에서 일하며 지냅니다,출퇴근이 조금 길어요.'));
  assert.ok(!FORBIDDEN_RE.test(gLlm.doc), 'LLM grounding scrubs banned punctuation');

  // Anchor memories seeded ONCE into MindService and NOT duplicated on touch or demotion/re-promotion
  const ms = new MindService({ hot: 2, transcripts: { 'g:real-1': providedTranscript } });
  const m1 = ms.mind('g:real-1', prof);
  assert.equal(m1.grounding.source, 'provided');
  const bioCount1 = m1.mem.items.filter(x => x.kind === 'bio').length;
  assert.equal(bioCount1, 3, 'anchorMemories seeded once on initial promotion');
  assert.equal(m1.mem.acc, 0, 'anchor seeding does not prematurely accumulate reflection score');

  // Touching hot mind does not duplicate anchor memories
  ms.mind('g:real-1');
  assert.equal(m1.mem.items.filter(x => x.kind === 'bio').length, 3, 'no duplicates on touch');

  // Demote by promoting 2 more minds, then re-promote: still 3 bio memories and provided transcript preserved
  ms.mind('g:other-1', { age: 45, job: '자영업' });
  ms.mind('g:other-2', { age: 62, job: '은퇴' });
  assert.ok(ms.cold.has('g:real-1'), 'g:real-1 demoted to cold');
  const m1Re = ms.mind('g:real-1', prof);
  assert.equal(m1Re.mem.items.filter(x => x.kind === 'bio').length, 3, 'no duplicate anchor memories after re-promotion');
  assert.equal(m1Re.grounding.source, 'provided', 'provided transcript survives cold demotion');

  // Rule chat draws subtly on grounded interview story when asked about neighborhood/work/money
  const chHousing = await ms.chat('g:real-1', 10, '요즘 사시는 동네와 월세 부담은 어떠세요?');
  assert.ok(chHousing.reply.includes('월세'), `expected interview-grounded reply, got: ${chHousing.reply}`);
  assert.ok(!FORBIDDEN_RE.test(chHousing.reply));
}

// 2. Stratified citizen panel survey (36 diverse citizens, KOSIS weights, behavioral games, diversity, normalizedAccuracy)
{
  const ms = new MindService({ hot: 200 });
  // Intentionally skew sample young (22 young adults in 18-29, 3-4 in each older band) so raw != KOSIS-weighted
  const ages = [
    ...Array.from({ length: 22 }, (_, i) => 20 + (i % 9)),
    32, 35, 38,
    42, 46, 49,
    51, 55, 58,
    63, 67, 71, 75, 79,
  ];
  const jobs = ['회사원', '학생', '자영업', '간호사', '교사', '은퇴'];
  const regions = ['seoul:gangnam', 'seoul:mapo', 'seoul:jongno', 'busan:haeundae', 'daegu:suseong'];

  for (let i = 0; i < ages.length; i++) {
    const id = `pan:${i}`;
    const age = ages[i];
    const m = ms.mind(id, {
      age,
      sex: i % 2 === 0 ? '여' : '남',
      job: age >= 63 ? '은퇴' : age < 23 ? '학생' : jobs[i % 5],
      region: regions[i % regions.length],
      fz: 1 + (i % 4),
      commH: age >= 63 ? 0 : +(0.5 + (i % 4) * 0.4).toFixed(1),
      workH: age >= 63 ? 0 : 40 + (i % 4) * 5,
      inc: age < 30 ? 280 : age >= 60 ? 310 : 540,
    });
    // Create realistic age gradient on life_sat and wfh opinion so KOSIS weighting measurably shifts away from young skew
    if (age < 30) {
      m.opinions.wfh = +(0.55 + (i % 5) * 0.08).toFixed(3);
    } else if (age >= 60) {
      m.opinions.wfh = +(-0.55 - (i % 4) * 0.08).toFixed(3);
    }
  }

  // Verify standalone BEHAVIORAL_GAMES bounds
  const sampleMind = ms.hot.get('pan:0');
  const dVal = BEHAVIORAL_GAMES.dictator_share.evaluate(sampleMind, 0);
  const pgVal = BEHAVIORAL_GAMES.public_goods_contrib.evaluate(sampleMind, 0);
  const uVal = BEHAVIORAL_GAMES.ultimatum_min_accept.evaluate(sampleMind, 0);
  assert.ok(dVal >= 0 && dVal <= 1, `dictator_share in [0,1]: ${dVal}`);
  assert.ok(pgVal >= 0 && pgVal <= 1, `public_goods_contrib in [0,1]: ${pgVal}`);
  assert.ok(uVal >= 0 && uVal <= 0.5, `ultimatum_min_accept in [0,0.5]: ${uVal}`);

  const panel = ms.runPanelSurvey({ maxSample: 200, seed: 42 });
  assert.equal(panel.ok, true);
  assert.equal(panel.estimated, true);
  assert.equal(panel.sampleCount, ages.length);
  assert.equal(panel.weighting, 'kosis_age_poststrat');
  assert.ok(panel.disclaimer && !FORBIDDEN_RE.test(panel.disclaimer));

  // Verify KOSIS post-stratification weights sum to 1 and match reference adult age shares
  const wSum = Object.values(panel.ageBandWeights).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(wSum - 1) < 1e-3, `KOSIS weights sum to 1 (got ${wSum})`);
  assert.ok(Math.abs(panel.ageBandWeights['60+'] - KOSIS_AGE_WEIGHTS['60+']) < 1e-3);
  // Raw sample is ~61% young (pro-wfh); KOSIS weighted puts 29.5% on 60+ (anti-wfh), so weighted wfh mean < raw wfh mean!
  assert.ok(
    panel.weighted.topicSupport.wfh.mean < panel.raw.topicSupport.wfh.mean - 0.1,
    `KOSIS post-stratification shifts skewed wfh mean (${panel.raw.topicSupport.wfh.mean} -> ${panel.weighted.topicSupport.wfh.mean})`,
  );

  // Verify behavioral game aggregates in valid ranges
  assert.ok(panel.behavioralGames.dictatorShareMean > 0 && panel.behavioralGames.dictatorShareMean < 1);
  assert.ok(panel.behavioralGames.publicGoodsContribMean > 0 && panel.behavioralGames.publicGoodsContribMean < 1);
  assert.ok(panel.behavioralGames.ultimatumMinAcceptMean > 0 && panel.behavioralGames.ultimatumMinAcceptMean <= 0.5);

  // Verify anti-variance-compression / diversity metrics
  assert.ok(panel.diversity.meanOpinionSd > 0.2);
  assert.ok(panel.diversity.minOpinionSd > 0.1);
  assert.ok(panel.diversity.likertEntropyMean > 1.2);
  assert.ok(panel.diversity.sdRatioVsRef > 0.4);
  assert.ok(['low', 'medium', 'high'].includes(panel.diversity.modeCollapseRisk));
  assert.ok(panel.diversity.testRetestConsistency >= 0.4 && panel.diversity.testRetestConsistency <= 1);

  // Verify normalizedAccuracy calculation when truth & retest are supplied
  const truth = {
    trust: Math.round(panel.raw.surveyMeans.trust),
    lonely: Math.round(panel.raw.surveyMeans.lonely),
    stress: Math.round(panel.raw.surveyMeans.stress),
    life_sat: Math.round(panel.raw.surveyMeans.life_sat),
    op_tax: Math.round(panel.raw.surveyMeans.op_tax),
    op_local: Math.round(panel.raw.surveyMeans.op_local),
    op_jobs: Math.round(panel.raw.surveyMeans.op_jobs),
    op_wfh: Math.round(panel.raw.surveyMeans.op_wfh),
  };
  const retest = { ...truth, op_tax: truth.op_tax === 5 ? 4 : truth.op_tax + 1 };
  const panelWithTruth = runCitizenPanel(ms.hot, { seed: 42, truth, retest });
  assert.ok(panelWithTruth.normalizedAccuracy, 'normalizedAccuracy returned when truth + retest provided');
  assert.equal(panelWithTruth.normalizedAccuracy.accuracy, 1);
  assert.ok(panelWithTruth.normalizedAccuracy.selfConsistency > 0.8 && panelWithTruth.normalizedAccuracy.selfConsistency < 1);
  assert.ok(panelWithTruth.normalizedAccuracy.normalized > 1, 'normalized accuracy = acc / selfConsistency');
}

// 3. Bounded Korean-stats calibration nudges + shock dampening + anti-mode-collapse dispersion
{
  // 3a. Unit test applyCalibrationNudge bounds and shock dampening
  const s0 = defaultCalibrationState();
  const extreme = applyCalibrationNudge(s0, {
    moodBiasDelta: 5.0,
    stressBiasDelta: -5.0,
    lonelyBiasDelta: 5.0,
    lifeSatBiasDelta: 10.0,
    varianceFloor: 0.99,
    gain: 1.0,
  });
  assert.equal(extreme.calibration.moodBias, 0.25, 'moodBias clamped to 0.25');
  assert.equal(extreme.calibration.stressBias, -0.20, 'stressBias clamped to -0.20');
  assert.equal(extreme.calibration.lonelyBias, 0.20, 'lonelyBias clamped to 0.20');
  assert.equal(extreme.calibration.lifeSatBias, 1.0, 'lifeSatBias clamped to 1.0');
  assert.equal(extreme.calibration.varianceFloor, 0.50, 'varianceFloor clamped to 0.50');

  const normalStep = applyCalibrationNudge(s0, { lifeSatBiasDelta: 1.0, gain: 0.25, shockDampened: false });
  const shockStep = applyCalibrationNudge(s0, { lifeSatBiasDelta: 1.0, gain: 0.25, shockDampened: true });
  assert.ok(shockStep.applied.lifeSatBias < normalStep.applied.lifeSatBias, 'shockDampened reduces effective calibration gain');

  // 3b. Live MindService calibration: shifts sentiment toward targets, preserves relative order, restores collapsed variance
  const ms = new MindService({ hot: 100 });
  for (let i = 0; i < 24; i++) {
    ms.mind(`cal:${i}`, { age: 22 + i * 2, job: i % 2 === 0 ? '회사원' : '자영업', region: 'seoul:jongno' });
  }
  const beforeSent = ms.sentiment();
  // Capture relative ordering of two citizens with distinct life satisfaction
  const sortedByLs = [...ms.hot.values()].sort((a, b) => a.psyche.ls - b.psyche.ls);
  const lowMind = sortedByLs[0];
  const highMind = sortedByLs[sortedByLs.length - 1];
  assert.ok(highMind.psyche.ls > lowMind.psyche.ls);

  // Artificially collapse 'tax' opinions near 0.10 (sd ~ 0.04) and totally collapse 'local' to exact 0.20 (sd = 0)
  let idx = 0;
  for (const m of ms.hot.values()) {
    m.opinions.tax = +(0.10 + ((idx % 4) - 1.5) * 0.03).toFixed(4);
    m.opinions.local = 0.20;
    idx++;
  }
  const collapsedPanel = ms.runPanelSurvey({ seed: 7 });
  assert.equal(collapsedPanel.diversity.modeCollapseRisk, 'high', 'collapsed opinions trigger high modeCollapseRisk');

  const targetLs = Math.min(9.5, beforeSent.meanLifeSat + 0.8);
  const calRes = ms.applyCalibration({
    targets: {
      meanLifeSat: targetLs,
      meanMood: 0.2,
      stressRate: Math.max(0, beforeSent.stressRate - 0.15),
      lonelyRate: Math.max(0, beforeSent.lonelyRate - 0.10),
    },
    gain: 0.5,
    varianceFloor: 0.32,
  });
  assert.equal(calRes.ok, true);
  assert.equal(calRes.estimated, true);
  assert.ok(calRes.sentiment.meanLifeSat > beforeSent.meanLifeSat, 'meanLifeSat shifted toward target');
  assert.ok(calRes.sentiment.meanMood > beforeSent.meanMood, 'meanMood shifted toward target');
  assert.ok(calRes.sentiment.stressRate <= beforeSent.stressRate, 'stressRate shifted toward target');
  assert.ok(highMind.psyche.ls >= lowMind.psyche.ls, 'individual relative life-sat ordering preserved');

  // Verify anti-mode-collapse expanded variance while keeping mean near 0.10 / 0.20
  assert.equal(calRes.calibration.opinionTopicFloor, 0.18, 'default opinionTopicFloor exposed on calibration');
  assert.equal(calRes.antiCollapseApplied.triggered, true);
  assert.ok(calRes.antiCollapseApplied.floorTopicsCount >= 2, 'collapsed topics trigger per-topic floor telemetry');
  const taxInfo = calRes.antiCollapseApplied.topics.find(x => x.topic === 'tax');
  const localInfo = calRes.antiCollapseApplied.topics.find(x => x.topic === 'local');
  assert.ok(taxInfo && taxInfo.sdAfter > taxInfo.sdBefore && taxInfo.scale <= 1.15, 'tax dispersion gently expanded with bounded scale <= 1.15');
  assert.equal(taxInfo.floorTriggered, true, 'tax below opinionTopicFloor sets floorTriggered');
  assert.ok(typeof taxInfo.priorBlend === 'number' && taxInfo.priorBlend >= 0, 'priorBlend telemetry reported');
  assert.ok(localInfo && localInfo.sdBefore === 0 && localInfo.sdAfter > 0.02, 'totally collapsed topic recovered non-zero dispersion');
  assert.equal(localInfo.floorTriggered, true, 'totally collapsed local sets floorTriggered');
  const taxMeanAfter = [...ms.hot.values()].reduce((a, m) => a + m.opinions.tax, 0) / ms.hot.size;
  assert.ok(Math.abs(taxMeanAfter - 0.10) < 0.02, `anti-collapse preserved tax mean (${taxMeanAfter})`);
}

// 4. Live HTTP endpoints + cold/hot checkpoint persistence
{
  const dir = mkTmpDir('simile-http-');
  const ckpt = path.join(dir, 'simile-state.jsonl');
  const ms = new MindService({ hot: 50, stateFile: ckpt });
  const srv = await serve(ms, 0, { stateFile: ckpt });
  const base = `http://127.0.0.1:${srv.address().port}`;
  const get = async p => {
    const r = await fetch(base + p);
    return { status: r.status, body: await r.json() };
  };
  const post = async (p, o = {}) => {
    const r = await fetch(base + p, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(o),
    });
    return { status: r.status, body: await r.json() };
  };

  try {
    // Missing id on GET /grounding returns 400
    const badG = await get('/grounding');
    assert.equal(badG.status, 400);

    // Seed 10 citizens via /tick
    const ids = Array.from({ length: 10 }, (_, i) => `http:${i}`);
    const profiles = {};
    for (let i = 0; i < ids.length; i++) {
      profiles[ids[i]] = { age: 22 + i * 5, job: i % 2 === 0 ? '회사원' : '자영업', region: 'seoul:gangnam' };
    }
    const tk = await post('/tick', { t: 8, ids, profiles });
    assert.equal(tk.status, 200);

    // GET /grounding?id=http:0
    const gRes = await get('/grounding?id=http:0');
    assert.equal(gRes.status, 200);
    assert.equal(gRes.body.id, 'http:0');
    assert.equal(gRes.body.estimated, true);
    assert.ok(gRes.body.doc && gRes.body.expertReflections?.psychologist);
    assert.ok(!FORBIDDEN_RE.test(gRes.body.doc));

    // GET /panel-survey/latest auto-runs when hot > 0 and no panel cached yet
    const lat1 = await get('/panel-survey/latest');
    assert.equal(lat1.status, 200);
    assert.equal(lat1.body.ok, true);
    assert.equal(lat1.body.sampleCount, 10);

    // POST /panel-survey
    const psRes = await post('/panel-survey', { maxSample: 8, seed: 9 });
    assert.equal(psRes.status, 200);
    assert.equal(psRes.body.ok, true);
    assert.equal(psRes.body.sampleCount, 8);
    assert.equal(psRes.body.weighting, 'kosis_age_poststrat');

    // GET /panel-survey/latest returns the latest panel
    const lat2 = await get('/panel-survey/latest');
    assert.equal(lat2.status, 200);
    assert.equal(lat2.body.sampleCount, 8);

    // POST /calibrate & GET /calibration
    const cal = await post('/calibrate', { lifeSatBiasDelta: 0.4, moodBiasDelta: 0.1, gain: 0.5, varianceFloor: 0.31 });
    assert.equal(cal.status, 200);
    assert.equal(cal.body.ok, true);
    assert.equal(cal.body.calibration.cycles, 1);
    assert.equal(cal.body.calibration.lifeSatBias, 0.2);

    const getCal = await get('/calibration');
    assert.equal(getCal.status, 200);
    assert.equal(getCal.body.ok, true);
    assert.equal(getCal.body.cycles, 1);
    assert.equal(getCal.body.lifeSatBias, 0.2);

    // GET /stats exposes new fields while keeping existing ones
    const st = await get('/stats');
    assert.equal(st.status, 200);
    assert.equal(st.body.hot, 10);
    assert.equal(st.body.calibrationCycles, 1);
    assert.equal(st.body.hasLatestPanel, true);
    assert.equal(st.body.groundedCount, 10);

    // Checkpoint save + reload into fresh MindService without bloating JSONL or duplicating bio memories
    const cp = await post('/checkpoint', {});
    assert.equal(cp.status, 200);
    assert.equal(cp.body.saved, true);
    const rawLines = fs.readFileSync(ckpt, 'utf8').trim().split('\n');
    assert.equal(rawLines.length, 10);
    // Synthetic grounding Markdown must NOT be serialized into JSONL (compact cold storage)
    assert.ok(!rawLines[0].includes('## 인터뷰'), 'synthetic grounding doc is not bloated into JSONL');

    const ms2 = new MindService({ hot: 50 });
    assert.equal(ms2.load(ckpt).loaded, 10);
    const restored = ms2.mind('http:0', profiles['http:0']);
    assert.ok(restored.grounding && restored.grounding.transcript.length === 10);
    assert.equal(restored.mem.items.filter(x => x.kind === 'bio').length, 3, 'checkpoint reload does not duplicate bio anchor memories');
  } finally {
    srv.close();
  }
}

// 5. Zero banned punctuation (U+2013, U+2014, U+00B7) across all 3 touched files
{
  const files = [
    path.join(ROOT, 'research/seoulsim/society/simile-grounding.mjs'),
    path.join(ROOT, 'research/seoulsim/society/mind-service.mjs'),
    path.join(ROOT, 'tests/simile-grounding.mjs'),
  ];
  for (const f of files) {
    const content = fs.readFileSync(f, 'utf8');
    assert.ok(!FORBIDDEN_RE.test(content), `no forbidden punctuation in ${path.relative(ROOT, f)}`);
  }
}

// Check TOPIC_IDS export consistency
assert.ok(TOPIC_IDS.includes('tax') && TOPIC_IDS.includes('wfh'));

console.log(`simile-grounding ok (${Date.now() - t0} ms)`);
