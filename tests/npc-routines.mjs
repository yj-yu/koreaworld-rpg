// 시민 하루 일과(routines.json), 활동별 대사 풀, 브라우저 내장 AI(tier3) 연결 회귀 검사.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { attachRoutine, varyDay } from '../public/npc/work-day.js';
import { commuteMode, modeCommute, commuteKm, walkCommute, carEvening } from '../public/npc/commute-time.js';
import { hashString } from '../public/npc/core.js';
import {
  setNpcTemplates, planAt, computeSpawnWeight, NemotronBridge, evaluateHonorificCompliance, fmtTpl, stepTrack,
} from '../public/npc/core.js';

const J = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const T = J('public/data/npc/templates.json'), C = J('public/data/npc/seoul-citizens.json').citizens;
const R = J('public/data/npc/routines.json');
setNpcTemplates(T);

// 1. 굽기 결과가 결정적이고 저장본과 같다.
const before = fs.readFileSync('public/data/npc/routines.json', 'utf8');
execFileSync(process.execPath, ['scripts/bake-npc-routines.mjs'], { stdio: 'ignore' });
assert.equal(fs.readFileSync('public/data/npc/routines.json', 'utf8'), before, 'routines.json must match scripts/bake-npc-routines.mjs output');

// 2. 모든 시민의 계획이 0~24시를 빈틈없이 덮고, 활동마다 라벨과 일상 동작 표가 있다.
assert.equal(Object.keys(R.plans).length, C.length);
const acts = new Set();
for (const c of C) {
  const p = R.plans[c.uuid]; assert.ok(p?.length, c.uuid);
  assert.equal(p[0][0], 0); assert.equal(p.at(-1)[1], 24);
  for (let i = 0; i < p.length; i++) {
    const [s, e, act, an] = p[i];
    assert.ok(e > s, `${c.uuid} row ${i}`); if (i) assert.equal(s, p[i - 1][1]);
    assert.ok(an === 'hike' ? act === 'hike' && R.hikes?.[c.uuid]?.lat : c.anchors[an], `${c.uuid} anchor ${an}`); acts.add(act); // 산행의 장소는 routines.json hikes (시민마다 고른 실제 산)
  }
}
for (const a of acts) { assert.ok(T.ui.ak[a], `ui.ak label for ${a}`); assert.ok(T.ib[a] || a === 'social_chat', `ib row for ${a}`); }
assert.ok(acts.size >= 8, 'routines should mix at least 8 activities');

// 2b. 쉬는 날 계획(plansRest): 0~24시를 덮고, 교대 근무가 아닌 사람은 출근하지 않으며, 교대 근무는 평일과 같은 시각에 일한다.
{
  const shift = o => /음식|서비스|바텐더|경비|청소|운전|판매원|조리|간병|배달/.test(o || '');
  assert.equal(Object.keys(R.plansRest || {}).length, C.length, 'rest-day plans for every citizen');
  let off = 0, kept = 0;
  for (const c of C) {
    const p = R.plansRest[c.uuid], w = R.plans[c.uuid], work = q => q.filter(r => r[2] === 'work_focus').map(r => r[0] + '-' + r[1]).join();
    assert.equal(p[0][0], 0); assert.equal(p.at(-1)[1], 24);
    for (let i = 0; i < p.length; i++) { assert.ok(p[i][1] > p[i][0]); if (i) assert.equal(p[i][0], p[i - 1][1]); assert.ok(p[i][3] === 'hike' ? R.hikes?.[c.uuid]?.lat : p[i][3] === 'hikeR' ? R.hikesRest?.[c.uuid]?.lat : c.anchors[p[i][3]], `${c.uuid} rest anchor ${p[i][3]}`); }
    if (!work(w)) continue;
    if (shift(c.occupation)) { assert.equal(work(p), work(w), `${c.uuid} shift worker keeps hours`); kept++; }
    else { assert.ok(!p.some(r => r[2] === 'work_focus' || r[2] === 'commute_transit'), `${c.uuid} office worker off on rest day`); off++; }
  }
  assert.ok(off >= 20 && kept >= 5, `off ${off} kept ${kept}`);
  const npcSrc = fs.readFileSync('public/npc/npc.js', 'utf8');
  assert.match(npcSrc, /attachRoutine\(c,\s*rt\)/);
  assert.match(fs.readFileSync('public/npc/work-day.js', 'utf8'), /c\.planR = modeCommute\(rt\.plansRest/);
  assert.match(npcSrc, /function restSync\(/); assert.match(npcSrc, /wd === 0 \|\| wd === 6/);
  for (const raw of C) {
    const c = structuredClone(raw);
    assert.equal(attachRoutine(c, R), c);
    const km = commuteKm(R.homes?.[raw.uuid] || raw.anchors?.home, raw.anchors?.work), mode = commuteMode('서울', ((hashString('cm' + raw.uuid) >>> 0) % 997) / 997, km), wc = p => (mode === 'walk' ? walkCommute(p, km) : mode === 'car' ? carEvening(p) : p);
    assert.equal(c.commute, mode);
    assert.equal(c.occupation, R.jobs?.[raw.uuid] ?? raw.occupation, 'senior job overrides the occupation');
    assert.deepEqual(c.planW, wc(modeCommute(varyDay(R.plans[c.uuid], { ...raw, occupation: c.occupation }), mode)));
    assert.equal(c.plan, c.planW);
    assert.deepEqual(c.planR, wc(modeCommute(R.plansRest[c.uuid], mode)));
    if (mode === 'transit') assert.equal(c.planR, R.plansRest[c.uuid]);
    assert.deepEqual(c.anchors.home, { ...raw.anchors.home, ...R.homes?.[c.uuid] });
    assert.deepEqual(c.anchors.hike, R.hikes?.[c.uuid] ?? raw.anchors.hike);
    assert.deepEqual(c.rel, R.rel?.[c.uuid]);
  }
}

// 3. 계획이 스폰 앵커와 활동을 정한다 (비 오면 계획 대신 대피).
const c0 = { ...C.find(c => R.plans[c.uuid].some(r => r[2] === 'work_focus')), plan: null };
c0.plan = R.plans[c0.uuid];
const wr = c0.plan.find(r => r[2] === 'work_focus'), h = (wr[0] + wr[1]) / 2;
assert.equal(planAt(c0, h)[2], 'work_focus');
const sw = computeSpawnWeight(c0, { todHour: h, weather: 'clear' });
assert.equal(sw.activity, 'work_focus'); assert.equal(sw.anchorKey, 'work');
assert.equal(computeSpawnWeight(c0, { todHour: h, weather: 'rain' }).activity, null);

// 4. 활동별 대사: 모든 줄이 말투 규칙을 지키고, 활동에 맞는 풀에서 나온다.
const fill = ['종로구', '사무 보조원', '광화문역', '한강 산책', '성수동 팝업', '저녁', '경복궁', '가회동', '길 좀 알려주세요'];
for (const [lv, cells] of Object.entries(T.t0)) {
  assert.ok(cells.length >= 18, `t0.${lv} situations`);
  cells.forEach((cell, i) => cell.forEach(l => assert.ok(evaluateHonorificCompliance(fmtTpl(l, fill), lv).compliant, `${lv}[${i}] ${l}`)));
}
const bridge = new NemotronBridge({ tier: 'tier0' });
const ir = { age: 35, relation: 'stranger', familiarity: .15 };
const dog = await bridge.generateDialogue({ npc: c0, interlocutor: ir, worldCtx: { activity: 'dog_walk', todHour: 19 }, memories: [], userUtterance: '안녕하세요', rng: () => .1 });
assert.ok(T.t0.L1[T.ab.dog_walk].some(l => dog.reply.startsWith(fmtTpl(l, []).slice(0, 6))), dog.reply);

const met = await bridge.generateDialogue({ npc: c0, interlocutor: ir, worldCtx: { met: true, lt: '길 좀 알려주세요' }, memories: [], userUtterance: '안녕하세요', rng: () => .1 });
assert.ok(met.reply.includes('길 좀 알려주세요'), met.reply);
// 4b. The shelter can be across town. A greeting must not present it as
// today's street, and a favourite walking area is not a turn instruction.
{
  const walker = C.find(c => c.uuid === '042ad273b6ee446287ad8ecc7cf8c267');
  const guest = C.find(c => c.uuid === '04808080b5b845d58b0fad229e24916c');
  assert.equal(walker.anchors.leisure.label, '홍대입구');
  assert.equal(guest.anchors.shelter.label, '구로디지털단지역');
  for (const [activity, npc, h] of [
    ['social_chat',guest,13.55], ['park_leisure',walker,17], ['commute_transit',guest,8],
    ['lunch_local',walker,18], ['rain_shelter',guest,16],
  ]) {
    const cell = T.t0.L1[activity === 'rain_shelter' ? 1 : T.ab[activity] ?? 3];
    for (let i = 0; i < cell.length; i++) {
      const { reply } = await bridge.generateDialogue({ npc, interlocutor:ir, userUtterance:T.ui.gr,
        worldCtx:{ activity, todHour:h, placeLabel:'서울대입구역', nearbyLandmark:npc.anchors.shelter.label,
          weather:activity === 'rain_shelter' ? 'rain' : 'clear' }, rng:() => (i + .5) / cell.length });
      assert.ok(!reply.includes(npc.anchors.shelter.label), reply);
      assert.doesNotMatch(reply,/시간\s*시간대|홍대입구이|이 길 따라가면/);
      if (activity === 'lunch_local') assert.doesNotMatch(reply,/점심/);
      if (activity === 'rain_shelter') assert.match(reply,/비|빗/);
    }
  }
  const tip = await bridge.generateDialogue({npc:walker,interlocutor:ir,userUtterance:'산책할 곳 추천해 주세요',
    worldCtx:{activity:'park_leisure',todHour:17},rng:()=>.2});
  assert.match(tip.reply,/홍대입구/);
  const en = J('public/i18n/en.json'), fields = t => (t.match(/\{\w+\}/g) || []).sort();
  const scripts = [...Object.values(T.t0).flat(2), ...['p','c'].flatMap(k => Object.values(T.ci[k]).flat())];
  for (const ko of scripts) {
    assert.ok(en[ko]?.trim(), ko);
    assert.deepEqual(fields(en[ko]),fields(ko),ko);
  }
}

// 5. tier3: 브라우저 모델(fetchFn)이 준비되면 그 답을 쓰고, 실패하면 미리 써둔 대사로 돌아간다.
const fake = async (_u, init) => {
  const b = JSON.parse(init.body); assert.equal(b.messages[0].role, 'system'); assert.ok(/오늘 일과: 08:30 일과/.test(b.messages[0].content) && /대화 상대: 종로구에 사는/.test(b.messages[0].content), 'plan-aware prompt'); assert.ok(b.messages[1].content.includes('길 좀'));
  return { ok: true, json: async () => ({ choices: [{ message: { content: '저쪽 골목으로 쭉 가시면 돼요.' } }] }) };
};
const ok = await new NemotronBridge({ tier: 'tier3', fetchFn: fake }).generateDialogue({ npc: c0, interlocutor: ir, worldCtx: { plan: '08:30 일과,업무 중(혜화동)', who: '종로구에 사는 51세 사무 보조원 고선미 씨' }, memories: [], userUtterance: '길 좀 알려주세요' });
assert.equal(ok.tierUsed, 'tier3'); assert.equal(ok.reply, '저쪽 골목으로 쭉 가시면 돼요.'); assert.equal(ok.model, T.cfg.tier3[1]);
const down = await new NemotronBridge({ tier: 'tier3', fetchFn: async () => { throw Error('gpu'); } }).generateDialogue({ npc: c0, interlocutor: ir, worldCtx: {}, memories: [], userUtterance: '안녕' });
assert.equal(down.tierUsed, 'tier0'); assert.equal(down.fallbackUsed, true);

// 6. 브라우저 AI 모듈은 번들 밖(public/llm)에 있고, 기본 모델은 작은 모델이며, 드로어에서 고를 수 있다.
const llm = fs.readFileSync('public/llm/npc-llm.js', 'utf8'), wk = fs.readFileSync('public/llm/npc-llm-worker.js', 'utf8');
assert.match(llm, /export function get\(/); assert.match(wk, /device: 'webgpu'/);
assert.equal(T.ui.dc.wm, 'onnx-community/Qwen3-0.6B-ONNX'); assert.equal(T.cfg.tier3[1], T.ui.dc.wm);
assert.ok(T.ui.dh.includes('value=\"tier3\"') && T.ui.dh.includes('id=\"ni-lm\"'));
assert.ok(!(fs.readFileSync('public/npc/npc.js', 'utf8') + fs.readFileSync('public/npc/npc-ui.js', 'utf8')).includes('@huggingface'), 'model runtime must not be bundled');
// 7. 시민으로 살아보기: 드로어 버튼, 문구, 시간대 표가 있다.
assert.ok(T.ui.dh.includes('id=\"ni-live\"'));
assert.ok(['b', 'go', 'end', 'now', 'done', 'tk', 'ok', 'late', 'ask', 'qtk', 'qdone', 'qmem', 'um', 'umem'].every(k => T.ui.lv[k]) && T.ui.lv.t.length === 4);
assert.match(fs.readFileSync('public/npc/npc-ui.js', 'utf8'), /function liveAs\(/);

// 8. 장소별 일상 (public/npc/npc-places.js, places.json): 역 출퇴근 배율, 학교 앞 아이, 공원 어르신, 노점 상인, 벤치 앞 모임
{
  const PL = JSON.parse(fs.readFileSync('public/data/npc/places.json', 'utf8'));
  assert.equal(PL.schemaVersion, 'seoulsim.npc-places.v1'); assert.ok(PL.estimated && PL.st.length >= 300 && PL.sc.length > 1000);
  const { create } = await import('../public/npc/npc-places.js');
  // 오늘이 방학이거나 졸업식 날이어도 평소 수업일로 잰다 (1월과 2월에 등하교와 운동장 시험이 깨졌다). 방학 시험은 저마다 켠다
  globalThis.__game = { ...(globalThis.__game || {}), schoolBreak: false, ceremony: null };
  const toX = lo => (lo - 126.978) * 88200, toZ = la => -(la - 37.5665) * 111000, AR = T.ar;
  const mk = (cnt, m) => { const a = new Float32Array(cnt * 16); m.forEach(([x, z], i) => { a.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, z, 1], i * 16); }); return { visible: true, count: cnt, instanceMatrix: { array: a } }; };
  let day = new Date(2026, 11, 10), wxv = '';
  const objs = { 'market-stall-awning': mk(1, [[10, 10]]), 'park-bench-lamp': mk(3, [[0, 0], [5, 0], [10, 0]]), 'bus-stops': mk(1, [[20, -20]]) }, added = [];
  const THREE = await import('three');
  const scn = { getObjectByName: n => objs[n], add: m => added.push(m), remove() {}, userData: {} };
  const pl = await create({ getJ: async p => JSON.parse(fs.readFileSync('public/' + p, 'utf8')), toX, toZ, scene: scn, ar: AR, THREE, ok: (x, z) => (x * 7 + z * 3) % 5 < 2.5, now: () => day, wx: () => wxv, pg: () => ({ '0,0': [[250, 250, .3, 40, -25], [251, 250, 1, 40, 25], [252, 250, 2, 30, 20], [253, 250, 0, 45, -30]] }) });
  const [sl, so] = PL.st[0], sx = toX(so), sz = toZ(sl);
  assert.ok(pl.mul(sx, sz, 8, false) > 1.5 && pl.mul(sx + 4000, sz + 4000, 8, false) >= 1 && pl.mul(sx, sz, 8, true) < 1.5, 'rush multiplier at stations on weekdays only');
  { const W0 = globalThis.__game, m = (g, h0) => { globalThis.__game = { ...(W0 || {}), ...g }; const v = pl.mul(sx, sz, h0, false); globalThis.__game = W0; return v; };
    assert.ok(m({ suneung: true }, 7.2) < m({ suneung: false }, 7.2) && m({ suneung: true }, 10) > m({ suneung: false }, 10), 'suneung day: station morning rush an hour later'); }
  const e = PL.sc.find(r => r[2] === 0), ex = toX(e[1]), ez = toZ(e[0]);
  const kidsAt = (g, X = ex, Z = ez, h0 = 8.2) => { const W0 = globalThis.__game; globalThis.__game = { ...(W0 || {}), ...g }; const n = Array.from({ length: 200 }, (_, i) => pl.ar(X, Z, h0, false, i * 97, 'residential')).filter(a => a === AR[5] || a === AR[6]).length; globalThis.__game = W0; return n; };
  const kids = kidsAt({ schoolBreak: false });
  assert.ok(kids > 60, 'kids near an elementary school at 8:12 on a weekday: ' + kids);
  // 방학에는 등교 인파 없음, 수능일엔 고등학교 앞만 없음(초등학교는 그대로)
  assert.ok(kidsAt({ schoolBreak: true }) < kids / 2, 'no school arrival crowd in vacation: ' + kidsAt({ schoolBreak: true }));
  assert.ok(kidsAt({ schoolBreak: false, suneung: true }) > 60, 'elementary schools open on suneung day');
  { const hs = PL.sc.find(r => r[2] === 2), hx = toX(hs[1]), hz = toZ(hs[0]), mul = g => { const W0 = globalThis.__game; globalThis.__game = { ...(W0 || {}), ...g }; const v = pl.mul(hx, hz, 7.7, false); globalThis.__game = W0; return v; };
    assert.ok(mul({ schoolBreak: false, suneung: false }) > mul({ schoolBreak: false, suneung: true }), 'high school arrival crowd gone on suneung day'); }
  // A permanent wave used to stand in for conversation. Check real partners
  // here. place-talk.mjs follows the wave and both replies through their clips.
  const pairedAt = (rows, kind, other, greeting = false) => rows.some(a =>
    a.circle?.kind === kind && (!greeting || a.circle.greet) && !a.wv &&
    rows.some(b => b.circle?.key === a.circle.key && b.circle.kind === other &&
      b.circle.slot !== a.circle.slot && !b.wv && Math.hypot(a.x-b.x,a.z-b.z) < 2.3));
  {
    const pk = h => PL.sc.filter(r => !r[2]).slice(0, 40).flatMap(r => pl.ex(toX(r[1]), toZ(r[0]), h, false, false)).filter(x => x.i.startsWith('pk:'));
    const p14 = pk(14), p15 = pk(15.3);
    assert.ok(p14.length > 6 && !pk(10).length && !PL.sc.filter(r => !r[2]).slice(0, 40).some(r => pl.ex(toX(r[1]), toZ(r[0]), 14, false, true).some(x => x.i.startsWith('pk:'))), 'school pickup parents on weekday afternoons only: ' + p14.length);
    { const pr = PL.sc.filter(r => !r[2]).slice(0, 40).flatMap(r => pl.ex(toX(r[1]), toZ(r[0]), 14, true, false)).filter(x => x.i.startsWith('pk:'));
      assert.ok(pr.length > 6, 'pickup in rain too: ' + pr.length);
      const W0 = globalThis.__game; globalThis.__game = { ...(W0 || {}), schoolBreak: true }; assert.ok(!pk(14).length, 'no pickup in school vacation'); globalThis.__game = W0; }
    { const W0 = globalThis.__game; globalThis.__game = { ...(W0 || {}), ceremony: 'grad' }; const c = pk(10.5); globalThis.__game = W0; assert.ok(c.length > p14.length, 'graduation families at school gates: ' + c.length + ' vs ' + p14.length); assert.ok(!pk(10.5).length, 'none without ceremony'); }
    assert.ok(p15.filter(x => x.a === AR[5] || x.a === AR[6]).length > p14.filter(x => x.a === AR[5] || x.a === AR[6]).length && pairedAt(p15, 'pupil', 'guardian', true), 'more kids join parents later, some wave');
  }
  {
    // 생활 장면: 점심 줄/식후 수다(평일), 심야 편의점, 시장 흥정, 주말 교회
    const P2 = (a, i, st = 2) => [toX((a[i * st + 1] + 12676000) / 1e5), toZ((a[i * st] + 3742000) / 1e5)];
    const sc = (arr, st, h, we, pre, rain = false) => Array.from({ length: 60 }, (_, i) => P2(arr, i * 7, st)).flatMap(([x, z]) => pl.ex(x, z, h, rain, we)).filter(x => x.i.startsWith(pre));
    const lq = sc(PL.lu, 2, 12, false, 'lu:'), lc = sc(PL.lu, 2, 12.9, false, 'lu:');
    assert.ok(lq.length > 10 && pairedAt(lc, 'meal', 'meal') && !sc(PL.lu, 2, 12, true, 'lu:').length && !sc(PL.lu, 2, 15, false, 'lu:').length, 'lunch queues on weekdays only: ' + lq.length);
    const cv = sc(PL.cv, 2, 23.5, false, 'cv:');
    assert.ok(cv.length > 5 && cv.some(x => x.ph) && !sc(PL.cv, 2, 16, false, 'cv:').length && sc(PL.cv, 2, 1, false, 'cv:').length, 'late-night convenience store: ' + cv.length);
    const mk = sc(PL.mk, 2, 11, false, 'mk:');
    assert.ok(mk.length > 10 && mk.filter(x => x.ac === 'work_focus').length && pairedAt(mk, 'vendor', 'customer') && !sc(PL.mk, 2, 22, false, 'mk:').length, 'market haggling pairs: ' + mk.length);
    { const d0 = day; day = new Date('2027-09-15T12:00:00+09:00'); assert.ok(!sc(PL.mk, 2, 11, false, 'mk:').length, 'no market haggling on Chuseok day'); day = d0; }
    const ch = sc(PL.ch, 3, 12, true, 'ch:');
    assert.ok(ch.length > 10 && !sc(PL.ch, 3, 12, false, 'ch:').length && !sc(PL.ch, 3, 12, true, 'ch:', true).length, 'weekend church/temple visitors: ' + ch.length);
    for (const x of [...lq, ...cv, ...mk, ...ch]) assert.ok(AR.includes(x.a) && Number.isFinite(x.x + x.z + x.y), x.i);
  }
  assert.ok(Array.from({ length: 200 }, (_, i) => pl.ar(ex + 9e5, ez, 8.2, false, i * 97, 'park')).some(a => a === AR[7] || a === AR[8]));
  const xs = pl.ex(0, 0, 12, false);
  { // 추운 날 벤치 앞 어르신 모임은 1/3로 (벤치 60개로 셈)
    const B = mk(60, Array.from({ length: 60 }, (_, k) => [(k % 8) * 6, Math.floor(k / 8) * 6]));
    const plB = await create({ getJ: async p => JSON.parse(fs.readFileSync('public/' + p, 'utf8')), toX, toZ, scene: { getObjectByName: n => n === 'park-bench-lamp' ? B : null, add() {}, remove() {} }, ar: AR, THREE, ok: () => true, now: () => day, wx: () => '' });
    const cc = () => plB.ex(20, 20, 12, false).filter(x => x.i.startsWith('cc:') && x.i.endsWith(':0')).length, warm = cc(); const W0 = globalThis.__game;
    globalThis.__game = { ...(W0 || {}), weather: { feelsC: -2 } }; const cold = cc(); globalThis.__game = W0;
    assert.ok(warm > 0 && cold < warm, 'fewer bench circles in the cold: ' + warm + ' -> ' + cold); }
  assert.ok(xs.some(x => x.i.startsWith('vd:') && x.ac === 'work_focus') && pl.ex(0, 0, 23, false).every(x => !x.i.startsWith('vd:')), 'vendors only in business hours');
  { const d0 = day; day = new Date('2027-09-15T12:00:00+09:00'); assert.ok(pl.ex(0, 0, 12, false).every(x => !x.i.startsWith('vd:')), 'no street vendors on Chuseok day');
    day = new Date('2027-09-14T12:00:00+09:00'); assert.ok(pl.ex(0, 0, 12, false).some(x => x.i.startsWith('vd:')), 'vendors on the eve'); day = d0; }
  { const [la, lo] = PL.bk[0], bk = we => pl.ex(toX(lo), toZ(la), 19, false, we).filter(x => x.i.startsWith('bk:')).length, W0 = globalThis.__game, warm = bk(true);
    globalThis.__game = { ...(W0 || {}), weather: { feelsC: -4 } }; const cWd = bk(false), cWe = bk(true); globalThis.__game = W0;
    assert.ok(warm > 2 && cWd === 0 && cWe > 0 && cWe < warm, 'below freezing: weekend buskers only, smaller crowd: ' + warm + ' ' + cWd + ' ' + cWe); }
  const [bl, bo] = PL.bk[0], bks = pl.ex(toX(bo), toZ(bl), 19, false, false).filter(x => x.i.startsWith('bk:'));
  const small = pl.ex(toX(bo), toZ(bl), 19, false, false, true).filter(x => x.stage);
  assert.deepEqual(small.map(x => [x.i, x.x, x.z]), [0, 1, 3, 6, 8].map(i => [bks[i].i, bks[i].x, bks[i].z]),
    'smaller audience retains original identities and both ends of the arc');
  assert.ok(small.every(x => x.stage === small[0].stage && x.stage.count === 4));
  assert.ok(bks.length === PL.k.buskN + 1 && bks[0].wv > 0 && bks.some(x => x.ph) && !pl.ex(toX(bo), toZ(bl), 11, false, false).some(x => x.i.startsWith('bk:')) && pl.ex(toX(bo), toZ(bl), 15, false, true).some(x => x.i.startsWith('bk:')), 'Hongdae busker evenings, weekend afternoons');
  const src9 = fs.readFileSync('public/npc/npc.js', 'utf8'); assert.match(src9, /street\.post\('hit', PC\.x, PC\.z/); assert.match(src9, /a\.wv > 0 \|\| a\.circle\?\.wave \? -3/);
  const [nl, no] = PL.nt[0], nx = toX(no), nz = toZ(nl);
  assert.ok(pl.mul(nx, nz, 22, false) >= 2 && pl.mul(nx, nz, 1, true) > pl.mul(nx, nz, 1, false) && pl.mul(nx, nz, 15, false) < 1.5, 'night spots busier 19-2h, weekends more');
  assert.ok(Array.from({ length: 200 }, (_, i) => pl.ar(nx, nz, 22, false, i * 131, 'commercial')).filter(a => a === AR[2] || a === AR[3]).length > 80, 'young crowd at night spots');
  const q8 = pl.ex(0, 0, 8, false, false).filter(x => x.i.startsWith('bq:')), q14 = pl.ex(0, 0, 14, false, false).filter(x => x.i.startsWith('bq:'));
  assert.ok(q8.length >= 3 && q8.length > q14.length && q14.length >= 1 && q8.every(x => Math.hypot(x.x - 20, x.z + 20) < 4), 'bus stop queues longer at rush hour');
  const HR = JSON.parse(fs.readFileSync('public/data/hanriver-parks.json', 'utf8')), hx = toX(HR[0].c[1]), hz = toZ(HR[0].c[0]);
  const runs = Array.from({ length: 300 }, (_, i) => pl.act(hx, hz, 6.5, i * 977)).filter(Boolean).length;
  assert.ok(runs > 60 && runs < 200 && !pl.act(hx, hz, 13, 977 * 3) && !pl.act(hx + 9e4, hz, 6.5, 0), 'Han river joggers mornings/evenings: ' + runs);
  { const w0 = wxv; wxv = 'snow'; assert.equal(Array.from({ length: 300 }, (_, i) => pl.act(hx, hz, 6.5, i * 977)).filter(Boolean).length, 0, 'no joggers in snowfall'); wxv = w0;
    globalThis.__game = { weather: { liveOn: true, liveData: { pm25: 50, pm10: 60, tempC: 10 }, feelsC: 10 } }; assert.equal(Array.from({ length: 300 }, (_, i) => pl.act(hx, hz, 6.5, i * 977)).filter(Boolean).length, 0, 'no joggers on a bad-air day');
    globalThis.__game.weather = { feelsC: 35 }; assert.ok(!Array.from({ length: 300 }, (_, i) => pl.act(hx, hz, 19, i * 977)).some(Boolean), 'no joggers in a heat wave'); delete globalThis.__game; }
  pl.props([{ x: 0, y: 0, z: 0, yaw: 0, hM: 1.7, activity: 'dog_walk', npc: { uuid: 'a' } }, { x: 3, y: 0, z: 0, yaw: 1, hM: 1.6, activity: 'cafe_break', npc: { uuid: 'b' } }], true);
  const [um, dg, ms, sm, , , kt] = added; assert.ok(added.length === 11 && added[10].name === 'npc-breath' && added[10].count === 0 && um.count === 2 && dg.count === 1 && um.visible && kt.count === 0 && !kt.visible, 'umbrellas in rain, dog beside walker');
  // 비 오는 날 정류장 지붕 아래 서 있는 사람은 우산을 접고, 지붕 밖이나 걸어 지나가는 사람은 쓴다
  { scn.userData.xsS = [{ x: 300, z: 300, tx: 1, tz: 0 }];
    const ppl = dx => Array.from({ length: 24 }, (_, i) => ({ x: 300 + (i % 8) - 3.5 + dx, y: 0, _gy: 0, z: 300 + (i >> 3) * .3 - .3, yaw: 0, hM: 1.7, gaitMode: 0, npc: { uuid: 'sh' + i } }));
    pl.props(ppl(0), true); const under = added[0].count; pl.props(ppl(9), true); const out = added[0].count;
    const walk = ppl(0).map(a => ({ ...a, gaitMode: 1 })); pl.props(walk, true); const pass = added[0].count;
    assert.ok(under === 0 && out > 5 && pass === out, 'umbrellas folded under a shelter roof ' + [under, out, pass]); scn.userData.xsS = null; }
  // 앉아 쉬는 부모의 유모차와 장 본 봉지는 사라지지 않고 옆에 놓인다
  pl.props([{ x: 0, y: 0, _gy: 0, z: 0, yaw: 0, hM: 1.7, sit: 1, strl: true, npc: { uuid: 'p' } }, { x: 4, y: 0, _gy: 0, z: 0, yaw: 0, hM: 1.6, sit: 1, sbg: 1, npc: { uuid: 'q' } }], false);
  assert.ok(added[7].count === 1 && added[9].count === 1 && added[7].visible && added[9].visible, 'parked stroller and bag beside a seated parent');
  {
    const walkers = Array.from({length:97}, (_,i)=>({x:i*2,y:0,z:0,yaw:.4,hM:1.7,p:.2,npc:{uuid:'u'+i}}));
    walkers[96].sharedCanopy = {x:192,y:2,z:.4,weight:1};
    pl.props(walkers,true);
    assert.equal(um.count,96);
    assert.ok(!walkers[95].soloCanopy && !walkers[96].soloCanopy, 'shared umbrella takes last slot');
    assert.ok(um.geometry.index.count <= 3*160);
    const matrix = new THREE.Matrix4();
    um.getMatrixAt(0,matrix);
    const held = walkers[0].soloCanopy;
    assert.ok(held && Math.hypot(held.x-matrix.elements[12],held.y-matrix.elements[13],held.z-matrix.elements[14]) < 1e-5);
    const first = walkers[0], top = held.y;
    Object.assign(first, { sit: true, st: { seatHeight:.462 }, fadeMode:1, fadeWeight:.5 });
    pl.props([first],true);
    const mid = first.soloCanopy.y;
    first.fadeMode = null;
    pl.props([first],true);
    const seated = first.soloCanopy.y;
    assert.ok(seated < mid && mid < top && Math.abs((seated+top)/2-mid)<1e-6, 'umbrella follows the descent');
    first.hM = 1.32;
    pl.props([first],true);
    assert.ok(first.soloCanopy.y-.77 > .462+.1, 'the short rig can reach the seated handle above its knees');
    const end=walkers[1].coverAt;
    pl.props(walkers,false,end+.1);
    assert.equal(um.count,94,'only standing solo owners fold, seats and the shared grip release');
    pl.props(walkers,false,end+.98);
    assert.ok(walkers[1].soloCanopy?.pitch > 0, 'a dry umbrella turns down in the same hand');
    pl.props(walkers,false,end+2);
    assert.equal(um.count,0,'all 96 slots available after folding');
    assert.ok(!walkers.some(a=>a.soloCanopy), 'release a dry crowd');
  }
  {
    // 운동장 축구: 평일 방과 후, 주말 낮, 비 오면 없음. 뛰는 사람은 2점 경로, 골키퍼 2명
    globalThis.__game = { ...(globalThis.__game || {}), schoolBreak: false };
    const fb = (h, we, rain = false) => pl.ex(250, 250, h, rain, we).filter(x => x.i.startsWith('fb:'));
    const f16 = fb(16, false), run = f16.filter(x => x.pts);
    assert.ok(run.length >= 6 && run.every(x => x.ac === 'exercise_run' && x.pts.length === 4 && x.pts.every(Number.isFinite) && Math.hypot(x.pts[0] - 250, x.pts[1] - 250) < 46) && f16.filter(x => !x.pts).length % 2 === 0 && f16.some(x => !x.pts), 'school field football after class: ' + f16.length);
    assert.ok(!fb(11, false).length && !fb(16, false, true).length, 'no football in class time or rain');
    { const W0 = globalThis.__game; globalThis.__game = { ...(W0 || {}), schoolBreak: true }; assert.ok(fb(11, false).length, 'vacation weekday football from morning'); globalThis.__game = W0; }
  }
  {
    // 마스크는 꺼 둠(얼굴에서 떠 보임), 눈 오면 일부 우산과 운동장 눈사람
    const crowd = Array.from({ length: 100 }, (_, i) => ({ x: i * 2, y: 0, z: 50, yaw: 0, hM: 1.6, activity: 'commute_transit', _cid: 'm' + i }));
    pl.props(crowd, false); const m0 = ms.count; wxv = 'haze'; pl.props(crowd, false); const m1 = ms.count;
    wxv = 'snow'; pl.props(crowd, false); const su = um.count;
    const snow = pl.ex(250, 250, 11, false, false).filter(x => x.i.startsWith('sn:'));
    pl.props(snow.map(x => ({ ...x, yaw: x.y, y: 0, _cid: x.i, activity: x.ac })), false);
    assert.ok(m0 === 0 && m1 === 0 && su > 10 && su < 50 && snow.length >= 2 && sm.count >= 1, `masks ${m0}/${m1}, snow umbrellas ${su}, snowman kids ${snow.length}`);
    wxv = ''; assert.ok(!pl.ex(250, 250, 11, false, false).some(x => x.i.startsWith('sn:')));
  }
  {
    // 밤에 집으로: 주거 건물(종류 1, 2) 14m 안이면 일부가 벽 앞 자리로 걸어가 들어간다
    const bl2 = [{ x0: 10, x1: 20, z0: 0, z1: 10, k: 1 }, { x0: -20, x1: -10, z0: 0, z1: 10, k: 3 }];
    const pl2 = await create({ getJ: async p => JSON.parse(fs.readFileSync('public/' + p, 'utf8')), toX, toZ, scene: { getObjectByName: () => null, add() {}, remove() {} }, ar: AR, THREE, bl: () => bl2 });
    const goers = Array.from({ length: 60 }, (_, i) => pl2.door({ x: 5, y: 0, z: 5, _cid: 'h' + i }, 22)).filter(Boolean);
    assert.ok(goers.length > 8 && goers.length < 35 && goers.every(d => d.h && Math.abs(d.x - 9.65) < 1e-9 && d.z === 5), 'night home-goers walk to the apartment wall: ' + goers.length);
    // 배달 기사: 저녁, 주거 건물 앞 보도에서 벽까지 뛰어 오감
    const bl3 = Array.from({ length: 60 }, (_, i) => ({ x0: i * 30, x1: i * 30 + 12, z0: 0, z1: 12, k: 1 }));
    const pl3 = await create({ getJ: async p => JSON.parse(fs.readFileSync('public/' + p, 'utf8')), toX, toZ, scene: { getObjectByName: () => null, add() {}, remove() {} }, ar: AR, THREE, bl: () => bl3, ok: (x, z) => z < -3 || z > 15 });
    const dl = h => pl3.ex(60, 0, h, false, false).filter(x => x.i.startsWith('dl:'));
    const d19 = dl(19); assert.ok(d19.length >= 1 && d19.length <= PL.k.dlMax && d19.every(x => x.pts?.length === 4 && x.ac === 'exercise_run' && (x.pts[3] < .1 || x.pts[3] > 11.9)) && !dl(15).length, 'delivery riders at dinner: ' + d19.length);
    // 비 오는 날도 기사가 있고, 눈 오는 날, 빙판에는 없다
    { const dr = pl3.ex(60, 0, 19, true, false).filter(x => x.i.startsWith('dl:')); assert.ok(dr.length >= 1 && dr.length <= PL.k.dlMax, 'riders in rain too: ' + dr.length);
      const W0 = globalThis.__game; globalThis.__game = { ...(W0 || {}), weather: { icy: true } }; assert.ok(!dl(19).length, 'no riders on ice'); globalThis.__game = W0; }
    // 커피 타임(평일 오전, 큰 상업 건물 앞)과 아파트 경비원
    const bl4 = Array.from({ length: 24 }, (_, i) => ({ x0: i * 40, x1: i * 40 + 34, z0: -40, z1: -6, top: 30, k: i & 1 ? 3 : 1 }));
    const pl4 = await create({ getJ: async p => JSON.parse(fs.readFileSync('public/' + p, 'utf8')), toX, toZ, scene: { getObjectByName: () => null, add() {}, remove() {} }, ar: AR, THREE, bl: () => bl4, ok: (x, z) => z > -3 });
    const sc = (h, we = false) => pl4.ex(460, 0, h, false, we);
    const cf = sc(10.5).filter(x => x.i.startsWith('cf:')), gd = sc(10.5).filter(x => x.i.startsWith('gd:'));
    assert.ok(cf.length >= 2 && cf.every(x => x.ac === 'cafe_break' && x.z > -3) && !sc(12.5).some(x => x.i.startsWith('cf:')) && !sc(10.5, true).some(x => x.i.startsWith('cf:')), 'weekday coffee break groups: ' + cf.length);
    assert.ok(gd.length >= 1 && gd.length <= PL.k.gdMax && gd.every(x => x.a === AR[4]) && !sc(3).some(x => x.i.startsWith('gd:')), 'apartment guards by day: ' + gd.length);
    assert.ok(!Array.from({ length: 60 }, (_, i) => pl2.door({ x: 5, y: 0, z: 5, _cid: 'h' + i }, 15)).some(Boolean) && !Array.from({ length: 60 }, (_, i) => pl2.door({ x: -5, y: 0, z: 5, _cid: 'h' + i }, 22)).some(Boolean), 'not by day, not into offices');
  }
  {
    // 서로 비켜 걷기: 겹친 두 사람은 벌어지고, 보호자와 아이 짝은 그대로
    const A = { x: 0, y: 0, z: 0, yaw: 0, npc: { uuid: 'p' } }, B = { x: .1, y: 0, z: 0, yaw: 0, npc: { uuid: 'q' } }, K1 = { x: 5, y: 0, z: 0, yaw: 0, npc: { uuid: 'g' } }, K2 = { x: 5.2, y: 0, z: 0, yaw: 0, npc: { uuid: 'k', guardianUuid: 'g' } };
    for (let i = 0; i < 20; i++) pl.props([A, B, K1, K2], false);
    assert.ok(Math.hypot(A.x - B.x, A.z - B.z) > .5 && Math.abs(K2.x - K1.x - .2) < 1e-9, 'pedestrians separate, guardian pair kept');
  }
  {
    // Opposite sides of zero touch across cells. A distant cell with the
    // same packed key must have no effect on either local pair.
    const walkers = [-.1, .1, 32767.9, 32768.1].map((x,i) => ({
      x, y:0, z:-32768, yaw:0, npc:{uuid:'neighbour'+i}
    }));
    const separate = structuredClone(walkers);
    for (let i=0;i<10;i++) {
      pl.props(walkers,false);
      pl.props(separate.slice(0,2),false);
      pl.props(separate.slice(2),false);
    }
    assert.deepEqual(walkers,separate);
    assert.ok(walkers[1].x-walkers[0].x > .59);
    assert.ok(walkers[3].x-walkers[2].x > .59);
  }
  {
    // 12월 자선냄비: 1~31일 낮, 봉사자(손짓)와 냄비, 멈춘 사람
    const [sl, so] = PL.sa[0], sx = toX(so), sz = toZ(sl), sa = (h = 15) => pl.ex(sx, sz, h, false, false).filter(x => x.i.startsWith('sa:'));
    const r = sa(), ring = r.find(x => x.i.endsWith(':0'));
    assert.ok(ring && ring.wv > 0 && r.length >= 1 && !sa(23).length, 'bell ringer in December daytime');
    pl.props(r.map(x => ({ ...x, yaw: x.y, y: 0, _cid: x.i, activity: x.ac })), false); assert.ok(kt.count === 1 && kt.visible, 'kettle prop');
    day = new Date(2026, 11, 30); assert.ok(sa().length, 'still on Dec 30'); day = new Date(2027, 0, 2); assert.ok(!sa().length, 'none in January'); day = new Date(2026, 11, 10);
  }
  pl.props([{ x: 0, y: 0, z: 0, yaw: 0, hM: 1.7, activity: 'park_leisure', npc: { uuid: 'a' } }], false); assert.ok(um.count === 0 && !dg.visible); pl.dispose();
  const bench = objs['park-bench-lamp'];
  bench.visible = false;
  bench.streetBatch = { visible: false };
  assert.equal(pl.seat({ x: 5.5, z: 0, activity: 'park_leisure' }), 0, 'hidden bench is not offered');
  bench.streetBatch.visible = true;
  bench.instanceMatrix.array[16 + 5] = 1.125;
  bench.instanceMatrix.array[16 + 13] = 37;
  const visitor = { x: 5.5, z: 0, activity: 'park_leisure' };
  const st = pl.seat(visitor); assert.ok(st && st.k === 'park-bench-lamp:472:0' && !pl.seat({ x: 0, z: 0, activity: 'exercise_run' }), 'nearest bench for resting citizens');
  assert.equal(st.seatHeight, .462 * 1.125, 'batched seat height respects instance scale');
  assert.equal(st.y, 37, 'bench base stays at the street elevation');
  const next = pl.seat(visitor);
  assert.ok(next && next.k !== st.k && next.x !== st.x, 'one citizen per bench'); pl.free(next.k);
  const instances = bench.instanceMatrix.array, first = instances.slice(0,16);
  instances.copyWithin(0,16,32); instances.set(first,16);
  const reloaded = pl.seat(visitor);
  assert.equal(reloaded.x, next.x, 'cannot double book a seat after reordering street instances');
  pl.free(reloaded.k); pl.free(st.k);
  assert.equal(pl.seat(visitor).k, st.k, 'same seat reopens after release'); pl.free(st.k);
  instances.copyWithin(16,0,16); instances.set(first,0);
  assert.ok(xs.every(x => AR.includes(x.a) && Number.isFinite(x.x + x.z + x.y)) && pl.ex(0, 0, 12, true).every(x => !x.i.startsWith('cc:')), 'no park circles in rain');
}

// 9. 살아보기: 실제 주거 건물에 배정한 집, 자동 생활과 생각 말풍선 문구
{
  const RT = JSON.parse(fs.readFileSync('public/data/npc/routines.json', 'utf8')), LF = JSON.parse(fs.readFileSync('public/data/npc/life.json', 'utf8'));
  const HM = JSON.parse(fs.readFileSync('data/places/npc-homes.json', 'utf8'));
  assert.ok(HM.estimated && Object.keys(RT.homes).length >= 120, 'homes assigned');
  for (const [u, h] of Object.entries(RT.homes)) { assert.ok(Number.isFinite(h.lat + h.lon) && /\d+층 /.test(h.label), h.label); assert.ok(HM.homes[u].moved < 1300); }
  assert.ok(LF.ap.btn.length === 2 && LF.ap.walkR > 100 && Object.keys(LF.th).length >= 10 && LF.c.fam.length > 4);
  for (const k of Object.keys(T.ib)) assert.ok(LF.th[k]?.length >= 3, 'thoughts for ' + k);
  const spawn = fs.readFileSync('public/npc/life-spawn.js', 'utf8');
  assert.match(spawn, /npc\/npc-life\.js/);
  assert.match(fs.readFileSync('public/npc/work-day.js', 'utf8'), /rt\.homes\?\.\[c\.uuid\]/);
}

// 10. 추적 NPC 1명: 계획 행이 바뀌면 목적지 앵커를 갱신하고, 실내 행 앵커에 닿으면 들어가 사라지며,
//    실내 행 동안 머물다가 다음 실외 행 시각에 그 앵커에서 나와 다음 앵커로 향한다. 비 오면 shelter.
{
  const hit = (r, i, p) => i && !p[i - 1][5] && r[5] && p[i + 1] && !p[i + 1][5] && p[i + 1][3] !== r[3];
  const n = { ...C.find(c => R.plans[c.uuid].some(hit)) }; n.plan = R.plans[n.uuid];
  const p = n.plan, i = p.findIndex(hit), [o, ind, nx] = [p[i - 1], p[i], p[i + 1]], A = n.anchors, mid = r => (r[0] + r[1]) / 2, t = { n }, at = A[ind[3]];
  assert.equal(stepTrack(t, mid(o), 'clear'), 1, 'first step sets a destination'); assert.equal(t.a, A[o[3]]);
  assert.equal(stepTrack(t, mid(o), 'clear'), 0, 'same plan row keeps the destination');
  assert.equal(stepTrack(t, ind[0] + .01, 'clear', at.lat + .01, at.lon), 1, 'row change updates the destination'); assert.equal(t.a, at);
  assert.equal(stepTrack(t, mid(ind), 'clear', at.lat + .002, at.lon), 0, '220 m from the indoor anchor: still walking');
  assert.equal(stepTrack(t, mid(ind), 'clear', at.lat + .0002, at.lon), 2, 'within 45 m of the indoor anchor: goes inside'); assert.equal(t.in, 1);
  assert.equal(stepTrack(t, ind[1] - .01, 'clear'), 0, 'stays inside until the row ends'); assert.equal(t.in, 1);
  assert.equal(stepTrack(t, nx[0] + .01, 'clear'), 3, 'next outdoor row: comes out');
  assert.equal(t.in, 0); assert.equal(t.ex, at, 'reappears at the anchor it entered'); assert.equal(t.a, A[nx[3]], 'then heads to the next anchor');
  const tr = { n }; assert.equal(stepTrack(tr, mid(o), 'rain'), 1); assert.equal(tr.a, A.shelter, 'rain sends the tracked NPC to shelter');
  const lunch = C.map(c => [c, R.plans[c.uuid].findIndex((r, j, q) => r[2] === 'lunch_local' && q[j + 1]?.[2] === 'work_focus')]).find(([, j]) => j >= 0);
  if (lunch) {
    const [c, j] = lunch, q = R.plans[c.uuid], tl = { n: { ...c, plan: q } };
    stepTrack(tl, mid(q[j]), 'clear'); assert.equal(stepTrack(tl, q[j + 1][0] + .01, 'clear'), 1, 'lunch over: back to work');
    assert.equal(tl.a, c.anchors[q[j + 1][3]]); assert.equal(tl.ind, true);
  }
}
{
  // 폰 메시지와 서랍의 대본 대화: 플레이어 말의 의도별 답 문장 (templates.json ci)
  const CI = JSON.parse(fs.readFileSync('public/data/npc/templates.json', 'utf8')).ci, rx = CI.order.map(k => [k, RegExp(CI.re[k], 'i')]);
  const intent = u => rx.find(([, r]) => r.test(u))?.[0];
  for (const [u, k] of [['안녕하세요', 'hi'], ['밥 먹었어?', 'eat'], ['지금 뭐해', 'doing'], ['어디야?', 'where'], ['오늘 날씨 춥다', 'wx'], ['고마워요', 'thx'], ['잘 자', 'bye'], ['내일 만날래?', 'meet'], ['ㅋㅋㅋ', 'laugh'], ['응', 'yes'], ['회사 다녀?', 'work'], ['이건 왜 그런 걸까?', 'q']]) assert.equal(intent(u), k, u);
  const keys = new Set(['o', 'd', 'p', 'h', 'l', 'k', 't', 'a', 'x', 'wx', 'q']);
  for (const r of ['p', 'c']) for (const k of [...CI.order, 'any']) {
    assert.ok(CI[r][k]?.length >= 3, `${r}.${k} needs 3+ lines`);
    for (const l of CI[r][k]) for (const [, v] of l.matchAll(/\{(\w+)\}/g)) assert.ok(keys.has(v), `${r}.${k}: {${v}}`);
  }
  const ui = fs.readFileSync('public/npc/npc-ui.js', 'utf8');
  assert.match(ui, /T\.ci/); assert.match(ui, /function vary\(/); assert.match(ui, /tierUsed === 'tier0'/, 'LLM replies are never replaced');
  assert.match(fs.readFileSync('public/phone/phone.js', 'utf8'), /n\.lm\(!lmOn\)/, 'phone chat can opt in to the browser AI');
}
{
  // 단시간 근로: 주 36시간 미만 취업자 23.9%(2023), 30.8%(2024). 굽기의 PART_TIME(추정)이 사라지면 모두 전일제가 된다
  const wh = p => (p || []).filter(r => r[2] === 'work_focus').reduce((a, r) => a + r[1] - r[0], 0);
  const wk = C.map(c => wh(R.plans[c.uuid]) * 5 + wh(R.plansRest[c.uuid]) * 2).filter(h => h > 0), sh = wk.filter(h => h < 36).length / wk.length;
  assert.ok(sh > .15 && sh < .4, `share of workers under 36 h a week ${sh.toFixed(2)}`);
  // 긴 근무: 주 53시간 이상 취업자 9.6%. 굽기의 LONG_TIME(추정)이 사라지면 하루 10시간 넘게 일하는 사람이 없어진다
  const day = C.map(c => wh(R.plans[c.uuid])).filter(h => h > 0), lg = day.filter(h => h >= 10).length / day.length;
  assert.ok(lg > .02 && lg < .2, `share of workers with a 10 h day ${lg.toFixed(2)}`);
  for (const c of C) for (const r of R.plans[c.uuid]) if (r[2] === 'work_focus') assert.ok(r[1] <= 23.75, 'work ends before midnight');
}
console.log('[PASS] npc routines, activity dialogue pools, browser AI tier3 wiring, CIT-4 tracked plan legs');
