// 시민 하루 일과(routines.json), 활동별 대사 풀, 브라우저 내장 AI(tier3) 연결 회귀 검사.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import {
  setNpcTemplates, planAt, computeSpawnWeight, NemotronBridge, evaluateHonorificCompliance, fmtTpl, stepTrack,
} from '../src/npc/core.js';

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
    assert.ok(c.anchors[an], `${c.uuid} anchor ${an}`); acts.add(act);
  }
}
for (const a of acts) { assert.ok(T.ui.ak[a], `ui.ak label for ${a}`); assert.ok(T.ib[a] || a === 'social_chat', `ib row for ${a}`); }
assert.ok(acts.size >= 8, 'routines should mix at least 8 activities');

// 3. 계획이 스폰 앵커와 활동을 정한다 (비 오면 계획 대신 대피).
const c0 = { ...C.find(c => R.plans[c.uuid].some(r => r[2] === 'work_focus')), plan: null };
c0.plan = R.plans[c0.uuid];
const wr = c0.plan.find(r => r[2] === 'work_focus'), h = (wr[0] + wr[1]) / 2;
assert.equal(planAt(c0, h)[2], 'work_focus');
const sw = computeSpawnWeight(c0, { todHour: h, weather: 'clear' });
assert.equal(sw.activity, 'work_focus'); assert.equal(sw.anchorKey, 'work');
assert.equal(computeSpawnWeight(c0, { todHour: h, weather: 'rain' }).activity, null);

// 4. 활동별 대사: 모든 줄이 말투 규칙을 지키고, 활동에 맞는 풀에서 나온다.
const fill = ['종로구', '사무 보조원', '광화문역', '한강 산책', '성수동 팝업', '저녁', '경복궁', '가회동'];
for (const [lv, cells] of Object.entries(T.t0)) {
  assert.ok(cells.length >= 18, `t0.${lv} situations`);
  cells.forEach((cell, i) => cell.forEach(l => assert.ok(evaluateHonorificCompliance(fmtTpl(l, fill), lv).compliant, `${lv}[${i}] ${l}`)));
}
const bridge = new NemotronBridge({ tier: 'tier0' });
const ir = { age: 35, relation: 'stranger', familiarity: .15 };
const dog = await bridge.generateDialogue({ npc: c0, interlocutor: ir, worldCtx: { activity: 'dog_walk', todHour: 19 }, memories: [], userUtterance: '안녕하세요', rng: () => .1 });
assert.ok(T.t0.L1[T.ab.dog_walk].some(l => dog.reply.startsWith(fmtTpl(l, []).slice(0, 6))), dog.reply);

// 5. tier3: 브라우저 모델(fetchFn)이 준비되면 그 답을 쓰고, 실패하면 미리 써둔 대사로 돌아간다.
const fake = async (_u, init) => {
  const b = JSON.parse(init.body); assert.equal(b.messages[0].role, 'system'); assert.ok(b.messages[1].content.includes('길 좀'));
  return { ok: true, json: async () => ({ choices: [{ message: { content: '저쪽 골목으로 쭉 가시면 돼요.' } }] }) };
};
const ok = await new NemotronBridge({ tier: 'tier3', fetchFn: fake }).generateDialogue({ npc: c0, interlocutor: ir, worldCtx: {}, memories: [], userUtterance: '길 좀 알려주세요' });
assert.equal(ok.tierUsed, 'tier3'); assert.equal(ok.reply, '저쪽 골목으로 쭉 가시면 돼요.'); assert.equal(ok.model, T.cfg.tier3[1]);
const down = await new NemotronBridge({ tier: 'tier3', fetchFn: async () => { throw Error('gpu'); } }).generateDialogue({ npc: c0, interlocutor: ir, worldCtx: {}, memories: [], userUtterance: '안녕' });
assert.equal(down.tierUsed, 'tier0'); assert.equal(down.fallbackUsed, true);

// 6. 브라우저 AI 모듈은 번들 밖(public/llm)에 있고, 기본 모델은 작은 모델이며, 드로어에서 고를 수 있다.
const llm = fs.readFileSync('public/llm/npc-llm.js', 'utf8'), wk = fs.readFileSync('public/llm/npc-llm-worker.js', 'utf8');
assert.match(llm, /export function get\(/); assert.match(wk, /device: 'webgpu'/);
assert.equal(T.ui.dc.wm, 'onnx-community/Qwen3-0.6B-ONNX'); assert.equal(T.cfg.tier3[1], T.ui.dc.wm);
assert.ok(T.ui.dh.includes('value=\"tier3\"') && T.ui.dh.includes('id=\"ni-lm\"'));
assert.ok(!fs.readFileSync('src/npc/index.js', 'utf8').includes('@huggingface'), 'model runtime must not be bundled');
// 7. [CIT-4] 추적 NPC 1명: 계획 행이 바뀌면 목적지 앵커를 갱신하고, 실내 행 앵커에 닿으면 들어가 사라지며,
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
console.log('[PASS] npc routines, activity dialogue pools, browser AI tier3 wiring, CIT-4 tracked plan legs');
