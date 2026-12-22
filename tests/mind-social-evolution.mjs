#!/usr/bin/env node
// Unit and live HTTP tests for citizen psyche grounding, macro world-brief ingestion,
// background social encounters, opinion diffusion, sentiment aggregation, and atomic checkpoints.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  TOPIC_IDS,
  loadPsycheParams,
  computeMindPsyche,
  initMindOpinions,
  ingestWorldBrief,
  runSocialRound,
  aggregateSentiment,
} from '../research/seoulsim/society/social-loop.mjs';
import { MindService, serve } from '../research/seoulsim/society/mind-service.mjs';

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

// 1. Psyche grounding (Big5, loneliness, stress, weather sensitivity, fallback)
{
  const pA = computeMindPsyche('cit:1001', { age: 34, job: '회사원', sex: '여', ties: 1, region: 'seoul:gangnam' }, { gameDay: 10, weather: 'clear', weekend: false });
  const pA2 = computeMindPsyche('cit:1001', { age: 34, job: '회사원', sex: '여', ties: 1, region: 'seoul:gangnam' }, { gameDay: 10, weather: 'clear', weekend: false });
  assert.deepEqual(pA, pA2, 'computeMindPsyche is deterministic');
  assert.equal(pA.estimated, true, 'psyche carries estimated: true');
  assert.equal(pA.b5.length, 5, 'Big Five vector has 5 dimensions');
  assert.ok(pA.ls >= 0 && pA.ls <= 10, 'life satisfaction in [0, 10]');
  assert.equal(typeof pA.lonely, 'boolean');
  assert.equal(typeof pA.iso, 'boolean');
  assert.equal(typeof pA.stress, 'boolean');
  assert.ok(pA.jeong >= 0 && pA.jeong <= 100 && pA.nunchi >= 0 && pA.nunchi <= 100);
  assert.ok(pA.traits.openness > 0 && pA.traits.openness < 1);
  assert.ok(pA.traits.agreeableness > 0 && pA.traits.agreeableness < 1);
  assert.ok(pA.traits.conscientiousness > 0 && pA.traits.conscientiousness < 1);

  // Weather sensitivity: heat and rain lower positive affect (and heat raises negative affect)
  const pClear = computeMindPsyche('cit:weather-1', { age: 42, job: '자영업', sex: '남', ties: 2 }, { gameDay: 12, weather: { rain: false, heat: false, dust: false }, weekend: false });
  const pRain = computeMindPsyche('cit:weather-1', { age: 42, job: '자영업', sex: '남', ties: 2 }, { gameDay: 12, weather: { rain: true }, weekend: false });
  const pHeat = computeMindPsyche('cit:weather-1', { age: 42, job: '자영업', sex: '남', ties: 2 }, { gameDay: 12, weather: { heat: true }, weekend: false });
  const pDust = computeMindPsyche('cit:weather-1', { age: 42, job: '자영업', sex: '남', ties: 2 }, { gameDay: 12, weather: { dust: true }, weekend: false });
  assert.ok(pRain.pa <= pClear.pa && pRain.pa < pClear.pa + 0.01, 'rain does not increase PA');
  assert.ok(pHeat.pa <= pClear.pa && pHeat.na >= pClear.na, 'heat lowers PA and raises NA');
  assert.ok(pDust.pa <= pClear.pa, 'fine dust lowers PA');

  // Graceful fallback when psyche.json path is absent
  const fbParams = loadPsycheParams(path.join(ROOT, 'public/data/npc/nonexistent-psyche.json'));
  assert.equal(fbParams.estimated, true);
  const pFb = computeMindPsyche('cit:fb', { age: 29, job: '학생' }, { gameDay: 3 }, { params: fbParams });
  assert.equal(pFb.estimated, true);

  // Initial opinions cover tax, local, jobs, wfh + diffusion TOPICS in [-1, 1]
  const ops = initMindOpinions('cit:1001', 34, pA.traits);
  assert.equal(ops.estimated, true, 'opinions carry estimated flag');
  for (const k of ['tax', 'local', 'jobs', 'wfh', 'redevelop', 'bike', 'remote']) {
    assert.ok(TOPIC_IDS.includes(k), `topic ${k} registered`);
    assert.ok(Number.isFinite(ops[k]) && ops[k] >= -1 && ops[k] <= 1, `opinion ${k} in [-1, 1]`);
  }
}

// 2. World brief ingestion + deduplication (no memory flood on repeated polls)
{
  const ms = new MindService({ hot: 500 });
  for (let i = 0; i < 12; i++) {
    ms.mind(`wb:${i}`, { age: 25 + i * 3, job: '회사원', region: i < 6 ? 'seoul:gangnam' : 'busan:haeundae', place: '강남역' });
  }
  const beforeOp = ms.hot.get('wb:0').opinions.tax;
  const brief = {
    gameDay: 5,
    week: 1,
    weather: { heat: true, feelsC: 35, label: '폭염' },
    topNewsKo: '물가 상승과 세금 개편 논의 확대',
    topNewsEn: 'Inflation and tax reform debate expands',
    cpiYoY: 4.1,
    unemployment: 4.4,
    seoulSat: 5.8,
    nationSat: 5.9,
    news: [
      { id: 'news-tax-1', text: '세금과 복지 확대 예산안 국회 제출', topic: 'tax', bias: 0.65, salience: 7 },
      { id: 'news-jobs-1', text: '청년 일자리 지원 확대 발표', topic: 'jobs', bias: 0.5, salience: 6 },
    ],
  };

  const r1 = ms.applyWorldBrief(brief);
  assert.ok(r1.injectedNews >= 2, 'new headlines injected on first poll');
  assert.equal(r1.affectedMinds, 12, 'all 12 hot minds affected');
  const memCount1 = ms.hot.get('wb:0').mem.items.length;
  const mood1 = ms.hot.get('wb:0').mood;
  assert.ok(memCount1 >= 2, 'news written to MemoryStream');
  assert.ok(mood1 < 0, 'high CPI + unemployment + heat gently shifts mood downward');

  // Poll the exact same brief 5 times: zero new news injections, no memory flood, no mood drift!
  for (let p = 0; p < 5; p++) {
    const rp = ms.applyWorldBrief(brief);
    assert.equal(rp.injectedNews, 0, 'duplicate headlines deduplicated');
  }
  assert.equal(ms.hot.get('wb:0').mem.items.length, memCount1, 'no memory flood on repeated polls');
  assert.equal(ms.hot.get('wb:0').mood, mood1, 'mood stays stable on identical repeated polls');

  // Verify mediaPull moved at least one mind's tax opinion toward bias
  const movedAny = [...ms.hot.values()].some(m => {
    const init = initMindOpinions(m.id, m.p.age, m.psyche.traits).tax;
    return Math.abs(m.opinions.tax - init) > 1e-6;
  });
  assert.ok(movedAny || beforeOp !== ms.hot.get('wb:0').opinions.tax, 'mediaPull nudged citizen opinions');

  // Verify seenNews remains bounded <= 200 even after 260 distinct headlines
  const state = { seenNews: new Set(), maxRecipients: 4 };
  for (let i = 0; i < 260; i++) {
    ingestWorldBrief(ms.hot, { gameDay: 6 + i, news: [{ id: `bulk-${i}`, text: `속보 테스트 기사 번호 ${i}` }] }, state);
  }
  assert.ok(state.seenNews.size <= 200, `seenNews stays bounded <= 200 (got ${state.seenNews.size})`);
}

// 3. Background social encounter round: ties (cap 16), Deffuant convergence, cascade news spread, loneliness relief
{
  const ms = new MindService({ hot: 500 });
  // Find at least one naturally lonely citizen id deterministically
  let lonelyId = null;
  for (let k = 0; k < 200; k++) {
    const cand = `lon:${k}`;
    const ps = computeMindPsyche(cand, { age: 38, job: '회사원', fz: 1, ties: 0 }, { gameDay: 2 });
    if (ps.lonely) { lonelyId = cand; break; }
  }
  assert.ok(lonelyId, 'found a deterministically lonely citizen');

  // Create pair A (knows breaking news) and B (lonely, does not know news) in the same locality
  const a = ms.mind('soc:a', { age: 32, job: '회사원', region: 'seoul:mapo', place: '홍대입구', activity: 'out', fz: 2 });
  const b = ms.mind(lonelyId, { age: 38, job: '회사원', region: 'seoul:mapo', place: '홍대입구', activity: 'out', fz: 1 });
  // Ensure their opinions on 'local' are within eps so Deffuant must converge
  a.opinions.local = 0.2;
  b.opinions.local = 0.5;
  const distBefore = Math.abs(a.opinions.local - b.opinions.local);
  // Seed breaking news on A only
  a.knownNews.push({ id: 'local-fest-1', text: '이번 주말 마포 거리 공연이 열린다', topic: 'local', bias: 0.5, t: 10 });
  const bMoodBefore = b.mood;
  const bPaBefore = b.psyche.pa;
  assert.equal(b.psyche.lonely, true);

  let spreadHappened = false;
  let lastRes = null;
  for (let r = 0; r < 4; r++) {
    lastRes = ms.socialTick(12 + r, { maxPairs: 16, eps: 0.45, seed: 7 + r });
    if (b.knownNews.some(x => x.id === 'local-fest-1')) spreadHappened = true;
  }

  assert.ok(lastRes.pairs >= 1, 'encounter pairs formed');
  assert.ok(lastRes.tieUpdates >= 1, 'mutual ties updated');
  assert.ok(a.ties[lonelyId] > 0 && b.ties['soc:a'] > 0, 'mutual tie strength recorded');
  const distAfter = Math.abs(a.opinions.local - b.opinions.local);
  assert.ok(distAfter < distBefore, `Deffuant converged opinions (${distBefore} -> ${distAfter})`);
  assert.ok(spreadHappened, 'independent cascade spread news from A to B');
  assert.ok(b.mem.items.some(x => x.text.includes('근처 이웃에게') && x.text.includes('마포 거리 공연')), 'B recorded Korean neighbor-news memory');
  assert.ok(b.mood > bMoodBefore, 'lonely citizen mood improved after social encounter');
  assert.ok(b.psyche.sit === 'relief' || b.psyche.pa > bPaBefore, 'lonely citizen received social relief');

  // Verify tie cap <= 16 strongest ties per citizen
  const hub = ms.mind('soc:hub', { age: 40, job: '자영업', region: 'seoul:jongno', place: '광화문', activity: 'out' });
  for (let i = 0; i < 24; i++) {
    hub.ties[`peer:${i}`] = +(0.1 + (i % 10) * 0.08).toFixed(3);
  }
  ms.mind('soc:peer-new', { age: 41, job: '자영업', region: 'seoul:jongno', place: '광화문', activity: 'out' });
  runSocialRound(new Map([['soc:hub', hub], ['soc:peer-new', ms.hot.get('soc:peer-new')]]), { t: 20, maxPairs: 4, seed: 99 });
  assert.ok(Object.keys(hub.ties).length <= 16, `ties capped at 16 (got ${Object.keys(hub.ties).length})`);
}

// 4. Sentiment aggregation by region
{
  const ms = new MindService({ hot: 100 });
  for (let i = 0; i < 8; i++) ms.mind(`s:${i}`, { age: 25 + i * 4, job: '회사원', region: 'seoul:gangnam', place: '강남' });
  for (let i = 0; i < 6; i++) ms.mind(`b:${i}`, { age: 30 + i * 5, job: '자영업', region: 'busan:haeundae', place: '해운대' });
  ms.socialTick(5, { maxPairs: 16, seed: 3 });

  const sent = aggregateSentiment(ms.hot);
  assert.equal(sent.sampleCount, 14);
  assert.equal(sent.estimated, true);
  assert.ok(sent.meanLifeSat > 0 && sent.meanLifeSat <= 10);
  assert.ok(sent.lonelyRate >= 0 && sent.lonelyRate <= 1);
  assert.ok(sent.stressRate >= 0 && sent.stressRate <= 1);
  assert.ok(sent.avgTies > 0);
  assert.ok(sent.topicSupport.tax && Number.isFinite(sent.topicSupport.tax.mean));
  assert.ok(sent.topicSupport.redevelop && Number.isFinite(sent.topicSupport.redevelop.supportShare));
  assert.equal(sent.byRegion['seoul:gangnam'].count, 8);
  assert.equal(sent.byRegion['busan:haeundae'].count, 6);
}

// 5. Atomic checkpoint save & reload + backward compatibility with legacy cold JSONL
{
  const dir = mkTmpDir('mind-ckpt-');
  const ckpt = path.join(dir, 'nested', 'minds.jsonl');

  // 5a. Save preserves memories, ties, opinions, knownNews without clearing hot set
  const m1 = new MindService({ hot: 100, stateFile: ckpt });
  m1.observe('c:1', 1, '강남역에서 오래된 친구를 만나 반가웠다', 'meet', ['c:2'], 8, { region: 'seoul:gangnam', place: '강남역', activity: 'out' });
  m1.observe('c:2', 1, '오늘 날씨가 선선해서 걷기 좋다', 'obs', [], 6, { region: 'seoul:gangnam', place: '강남역', activity: 'out' });
  m1.applyWorldBrief({ gameDay: 4, topNewsKo: '수도권 광역버스 증차 결정', weather: 'clear' });
  m1.socialTick(10, { maxPairs: 8, seed: 11 });
  const savedOp = m1.hot.get('c:1').opinions.local;
  const savedTies = { ...m1.hot.get('c:1').ties };

  const sv = m1.save(ckpt);
  assert.equal(sv.ok, true);
  assert.equal(sv.count, 2);
  assert.equal(m1.hot.size, 2, 'save is non-destructive to hot set');
  assert.equal(m1.checkpointCount, 1);

  const m2 = new MindService({ hot: 100 });
  const ld = m2.load(ckpt);
  assert.equal(ld.loaded, 2);
  const restored = m2.mind('c:1');
  assert.ok(restored.mem.items.some(x => x.text.includes('오래된 친구')), 'memories survive checkpoint reload');
  assert.deepEqual(restored.ties, savedTies, 'ties survive checkpoint reload');
  assert.equal(restored.opinions.local, savedOp, 'opinions survive checkpoint reload');
  assert.ok(restored.knownNews.length >= 1, 'knownNews survives checkpoint reload');

  // 5b. Missing and empty files handled safely
  assert.equal(m2.load(path.join(dir, 'does-not-exist.jsonl')).skipped, true);
  const emptyFile = path.join(dir, 'empty.jsonl');
  fs.writeFileSync(emptyFile, '\n  \n');
  assert.equal(m2.load(emptyFile).loaded, 0);

  // 5c. Legacy cold file format ([id, { mood, mem }]) loads cleanly
  const legacyFile = path.join(dir, 'legacy.jsonl');
  fs.writeFileSync(legacyFile, JSON.stringify(['legacy:7', { mood: 0.35, mem: [[2, '시장에서 과일을 샀다', 'obs', [], 5]] }]) + '\n');
  const m3 = new MindService({ hot: 50 });
  assert.equal(m3.load(legacyFile).loaded, 1);
  const leg = m3.mind('legacy:7');
  assert.equal(leg.mood, 0.35);
  assert.ok(leg.mem.items.some(x => x.text.includes('시장에서 과일을 샀다')));
  assert.equal(leg.psyche.estimated, true);
  assert.ok(Number.isFinite(leg.opinions.tax));
}

// 6. Live HTTP test of all endpoints + CLI --state-file / --stop-on-stdin-close flush
{
  const dir = mkTmpDir('mind-http-');
  const ckpt = path.join(dir, 'http-state.jsonl');
  const ms = new MindService({ hot: 200, stateFile: ckpt });
  const srv = await serve(ms, 0, { stateFile: ckpt });
  const base = `http://127.0.0.1:${srv.address().port}`;
  const get = p => fetch(base + p).then(r => r.json());
  const post = (p, o = {}) => fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) }).then(r => r.json());

  try {
    const hz = await get('/healthz');
    assert.equal(hz.ok, true);
    assert.equal(hz.hasWorldBrief, false);

    const obs = await post('/observe', { id: 'h:1', t: 1, text: '동네 카페에서 반가운 이웃을 만났다', importance: 6, profile: { region: 'seoul:jongno', place: '종로', activity: 'out' } });
    assert.equal(obs.ok, true);
    await post('/observe', { id: 'h:2', t: 1, text: '오늘 종로 거리가 활기차다', importance: 5, profile: { region: 'seoul:jongno', place: '종로', activity: 'out' } });

    const wb = await post('/world-brief', {
      gameDay: 7,
      week: 1,
      weather: { rain: true, label: '비' },
      topNewsKo: '종로 도심 보행로 정비 사업 시작',
      topNewsEn: 'Jongno pedestrian walkway upgrade begins',
      cpiYoY: 2.8,
      unemployment: 3.2,
      seoulSat: 6.4,
      nationSat: 6.3,
    });
    assert.equal(wb.injectedNews, 1);
    assert.equal(wb.affectedMinds, 2);

    const st = await post('/social-tick', { t: 14, maxPairs: 16, seed: 42 });
    assert.equal(st.round, 1);
    assert.equal(st.pairs, 1);
    assert.equal(st.estimated, true);

    const tk = await post('/tick', { t: 15, ids: ['h:1', 'h:2'], profiles: { 'h:1': { activity: 'out' }, 'h:2': { activity: 'work' } } });
    assert.ok(tk['h:1'].thought && tk['h:2'].thought);
    assert.ok(!FORBIDDEN_RE.test(tk['h:1'].thought + tk['h:2'].thought));

    const ch = await post('/chat', { id: 'h:1', t: 16, text: '안녕하세요, 오늘 날씨가 어때요?' });
    assert.ok(ch.reply && ch.reply.includes('비'), 'chat fallback reflects active rainy worldBrief');
    assert.ok(!FORBIDDEN_RE.test(ch.reply));

    const snap = await get('/snapshot?ids=h:1,h:2');
    assert.ok(snap['h:1'].memories >= 3 && snap['h:1'].ties >= 1);

    const sent = await get('/sentiment');
    assert.equal(sent.sampleCount, 2);
    assert.equal(sent.estimated, true);
    assert.equal(sent.socialRounds, 1);
    assert.equal(sent.worldBrief.weather, '비');
    assert.equal(sent.byRegion['seoul:jongno'].count, 2);

    const cp = await post('/checkpoint', {});
    assert.equal(cp.ok, true);
    assert.equal(cp.saved, true);
    assert.equal(cp.count, 2);
    assert.ok(fs.existsSync(ckpt), 'checkpoint file written');

    const stats = await get('/stats');
    assert.equal(stats.hot, 2);
    assert.equal(stats.socialRounds, 1);
    assert.equal(stats.encounters, 1);
    assert.equal(stats.hasWorldBrief, true);
    assert.equal(stats.checkpointCount, 1);
  } finally {
    srv.close();
  }

  // CLI smoke: spawn with --state-file and --stop-on-stdin-close, verify clean flush & exit 0
  const cliState = path.join(dir, 'cli-state.jsonl');
  const child = spawn(process.execPath, [
    path.join(ROOT, 'research/seoulsim/society/mind-service.mjs'),
    '--port', '0',
    '--state-file', cliState,
    '--checkpoint-every', '60',
    '--social-every', '0',
    '--stop-on-stdin-close',
  ], { stdio: ['pipe', 'pipe', 'pipe'] });

  const port = await new Promise((resolve, reject) => {
    let out = '';
    const timer = setTimeout(() => reject(new Error('CLI mind-service start timeout')), 5000);
    child.stdout.on('data', d => {
      out += d.toString();
      const m = out.match(/mind service on :(\d+) \(pooled:rule\)/);
      if (m) { clearTimeout(timer); resolve(+m[1]); }
    });
    child.on('exit', c => { clearTimeout(timer); reject(new Error('CLI exited early: ' + c)); });
  });

  await fetch(`http://127.0.0.1:${port}/observe`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id: 'cli:1', t: 1, text: '퇴근길에 노을이 예뻤다', importance: 5 }),
  });
  child.stdin.end();
  const exitCode = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => { child.kill('SIGKILL'); reject(new Error('CLI stop timeout')); }, 5000);
    child.on('exit', code => { clearTimeout(timer); resolve(code); });
  });
  assert.equal(exitCode, 0, 'CLI exited cleanly on stdin close');
  assert.ok(fs.existsSync(cliState) && fs.readFileSync(cliState, 'utf8').includes('cli:1'), 'CLI flushed stateFile on shutdown');
}

// 7. Zero forbidden punctuation (U+2013, U+2014, U+00B7) across all touched files
{
  const files = [
    path.join(ROOT, 'research/seoulsim/society/social-loop.mjs'),
    path.join(ROOT, 'research/seoulsim/society/mind-service.mjs'),
    path.join(ROOT, 'tests/mind-social-evolution.mjs'),
  ];
  for (const f of files) {
    const content = fs.readFileSync(f, 'utf8');
    assert.ok(!FORBIDDEN_RE.test(content), `no forbidden punctuation in ${path.relative(ROOT, f)}`);
  }
}

console.log(`mind-social-evolution ok (${Date.now() - t0} ms)`);
