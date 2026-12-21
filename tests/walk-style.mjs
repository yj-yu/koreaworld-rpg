// 걸음걸이 개성(public/npc/walk-style.js): 스타일 번호 인코딩, 사람마다 고르는 비율, 군중 셰이더 팔 행렬의 수학을 브라우저 없이 확인한다.
// 셰이더 팔 계산은 같은 식을 JS로 따라 해서 walk-bones.bin 위에서 관절이 붙어 있는지, 팔 흔들기 폭이 스타일 순서대로인지 본다.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three';
import { STYLES, STY, styPose, styOf, pickStyle, phoneShare, crowdPerson, walkStyleShader, nearPose, bakeArmStyles, BAKED, BAKE_WIDTH, strideOf, paceOf, neutralPhases, switchOk, ROWS, styBlend, pushesStroller, seatPhoneOn, pullsTrolley, seatCross, shopBag, smokes, smokeRate, smokeBeat, sleeveShare, longSleeve, SLEEVE, coupleHold, PAD, padOf, MASK, maskShare, masked, grpPace, crossOk, takeoutCup, crossLook, HOME_CARE, careK } from '../public/npc/walk-style.js';

// 1. 인코딩: 자세 경계(0.5)와 번호가 그대로 남는다
for (let s = 0; s < 16; s++) for (const q of [0, .2, .49, .4999, .5, .51, .8, .99]) for (const mode of [-1, 0, 1, 2]) {
  const y = mode + .38 * styPose(q, s), f = y - Math.floor(y + .5), back = f / .38;
  assert.equal(styOf(y), s, `style ${s} q ${q} mode ${mode}`);
  assert.equal(back >= .5, q >= .5, `posture side q ${q}`);
  assert.ok(Math.abs(back - q) < 1 / 32, `posture q ${q}`);
  assert.equal(Math.floor(y + .5), mode, 'gait mode intact');
}

// 1b. 직전 스타일과 섞는 무게도 같은 자리에 담긴다 (float32로 저장해도)
for (const mode of [-2, -1, 0, 1, 2]) for (const q of [0, .3, .5, .97]) for (const [s2, p2, w] of [[3, 9, 1], [15, 0, .5], [5, 14, .14], [7, 7, .8], [2, 6, 0]]) {
  const y = Math.fround(mode + .38 * styPose(q, s2, p2, w)), [bp, bw] = styBlend(y);
  assert.equal(styOf(y), s2, 'style with blend');
  assert.equal(Math.floor(y + .5), mode);
  if (w > 0 && p2 !== s2) { assert.equal(bp, p2, `prev ${p2} got ${bp}`); assert.ok(Math.abs(bw - w) < .08, `blend ${w} got ${bw}`); } else assert.equal(bw, 0);
  assert.equal((y - Math.floor(y + .5)) / .38 >= .5, q >= .5);
}

// 2. 고르기: 서울 시민 표본에서 휴대폰 비율이 관찰값(건너는 중 16.4%, 기다리는 중 20.5%) 근처, 나이 기울기, 추위에 주머니
const citizens = JSON.parse(fs.readFileSync('public/data/npc/seoul-citizens.json')).citizens;
const count = (ctx, pick = () => true) => {
  const n = new Map(); let total = 0;
  for (const [i, c] of citizens.entries()) {
    if (!pick(c)) continue;
    for (let t = 0; t < 400; t += 40) {
      const s = pickStyle({ seed: i * 2654435761, age: c.age, male: c.sex === '남자', b5: [0, 0, 0, 0, 0], activity: 'commute_transit' }, { tempC: 12, hour: 15, t, ...ctx });
      n.set(s, (n.get(s) || 0) + 1); total++;
    }
  }
  return k => (n.get(k) || 0) / total;
};
const adults = count({}, c => c.age >= 13), phone = adults(STY.call) + adults(STY.screen);
assert.ok(phone > .13 && phone < .24, 'phone share ' + phone);
const young = count({}, c => c.age >= 20 && c.age < 30), old = count({}, c => c.age >= 60);
assert.ok(young(STY.screen) + young(STY.call) > 2 * (old(STY.screen) + old(STY.call)), 'young use phones more');
assert.ok(old(STY.call) > old(STY.screen), 'older people mostly call');
assert.ok(young(STY.screen) > young(STY.call), 'younger people mostly read');
const cold = count({ tempC: -6 }, c => c.age >= 13), warm = count({ tempC: 24 }, c => c.age >= 13);
assert.ok(cold(STY.pocket) > .15 && warm(STY.pocket) === 0, 'pockets in the cold ' + cold(STY.pocket));
assert.ok(count({ rain: true }, c => c.age >= 13)(STY.screen) < adults(STY.screen), 'fewer phones in the rain');
assert.ok(phoneShare(25) > phoneShare(65));
assert.ok(count({ rain: true }, c => c.age >= 13 && c.age < 75)(STY.brisk) > .7 && count({ rain: true, umbrella: true }, c => c.age >= 13 && c.age < 75)(STY.brisk) < .4, 'caught in the rain without an umbrella, people hurry');
// 같은 사람, 같은 시각이면 같은 선택
const p = { seed: 77, age: 41, male: true, b5: [.2, .1, .5, 0, 0], activity: 'park_leisure' };
assert.equal(pickStyle(p, { t: 90, hour: 7 }), pickStyle(p, { t: 90, hour: 7 }));
assert.equal(pickStyle({ seed: 5, age: 8 }), STY.kid);
assert.notEqual(pickStyle({ seed: 5, age: 70, cane: true }, { tempC: -10 }), STY.pocket, 'cane hand stays on the cane');
// 원거리 군중 사람
const cp = crowdPerson('kr-senior-m', 123);
assert.ok(cp.age > 60 && cp.male && cp.cane);
assert.ok(nearPose(STY.power, .25).a && nearPose(STY.plain, .25) === null);

// 3. 팔 행렬 굽기(walk-bones.bin)와 셰이더 패치: 관절이 붙어 있는지, 팔 흔들기 폭이 스타일 순서대로인지
const tpl = JSON.parse(fs.readFileSync('public/data/npc/templates.json'));
const man = JSON.parse(fs.readFileSync('public/models/citizens/manifest.json')), ba = man.boneAnimation, ids = man.archetypes.map(a => a.id);
const raw = new Int16Array(Uint8Array.from(fs.readFileSync('public/' + ba.file)).buffer);
const f32 = new Float32Array(raw.length + 720);
for (let i = 0; i < raw.length; i++) f32[i] = raw[i] / ba.quantScale;
for (let i = 0; i < tpl.grip.length; i++) f32[raw.length + i] = tpl.grip[i] / ba.quantScale;
const t0 = performance.now(), baked = bakeArmStyles(f32, ba.texWidth, ids, f32.subarray(raw.length)), bakeMs = performance.now() - t0;
assert.equal(baked.length, BAKE_WIDTH * 4 * ROWS * ids.length * 16);
assert.ok(bakeMs < 400, 'bake time ' + bakeMs);
// A streamed crowd receives styles in batches. Scratch matrices must never
// alias a cached pose or change rows already emitted for another archetype.
{
  const grip = f32.subarray(raw.length), cache = {};
  const out = bakeArmStyles(f32, ba.texWidth, ids, grip, { raw: true });
  for (const s of STYLES.keys()) for (let a = 0; a < ids.length; a += 3) {
    const arches = [a, a + 1, a + 2].filter(i => i < ids.length);
    bakeArmStyles(f32, ba.texWidth, ids, grip, { styles: [s], arches, out, cache });
  }
  assert.deepEqual(new Uint8Array(out.buffer), new Uint8Array(baked.buffer));
}
const M4 = (row, b) => { const o = (row * ba.texWidth + b * 3) * 4; return new T.Matrix4().set(...f32.subarray(o, o + 12), 0, 0, 0, 1); };
const W4 = (s, ar, c, b) => { const o = (((s * ids.length + ar) * ROWS + c) * BAKE_WIDTH + BAKED.indexOf(b) * 3) * 4; return new T.Matrix4().set(...baked.subarray(o, o + 12), 0, 0, 0, 1); };
// plain에 가방도 지팡이도 없으면 원래 걷기 행과 같다
for (let c = 0; c < ROWS; c++) for (const b of BAKED) assert.ok(W4(0, ids.indexOf('kr-youth-m'), c, b).equals(M4(ids.indexOf('kr-youth-m') * 48 + c, b)), 'plain is the raw walk');
for (let c = 0; c < 16; c++) for (const b of [11, 12, 13]) assert.ok(W4(STY.lively, ids.indexOf('kr-senior-m'), c, b).equals(M4(ids.indexOf('kr-senior-m') * 48 + c, b)), 'cane arm untouched');
// 관절 위치(바인드 공간)는 grip 행의 어깨, 팔꿈치, 손목
const jointAt = (ar, L, k) => { const n2 = 2 * ar + (L ? 0 : 1), o = raw.length + (Math.floor(n2 / 8) * ba.texWidth + n2 % 8 * 7 + k) * 4; return new T.Vector3(f32[o], f32[o + 1], f32[o + 2]); };
let worstGap = 0;
const swingOf = {};
for (const [ar, id] of ids.entries()) for (let s = 0; s < 16; s++) {
  let lo = Infinity, hi = -Infinity;
  for (let c = 0; c < 16; c++) {
    for (const L of [true, false]) {
      const sb = L ? 6 : 10, chain = [M4(ar * 48 + c, sb), ...[1, 2, 3].map(k => W4(s, ar, c, sb + k))];
      for (let k = 0; k < 3; k++) { const j = jointAt(ar, L, k); worstGap = Math.max(worstGap, j.clone().applyMatrix4(chain[k]).distanceTo(j.clone().applyMatrix4(chain[k + 1]))); }
    }
    const z = jointAt(ar, true, 2).applyMatrix4(W4(s, ar, c, 9)).z;
    lo = Math.min(lo, z); hi = Math.max(hi, z);
  }
  (swingOf[id] ||= {})[STYLES[s][0]] = +(hi - lo).toFixed(3);
}
assert.ok(worstGap < .006, 'arm joints stay attached, worst gap ' + worstGap);
// 다리와 머리: 관절(원래 장면들에서 최소제곱으로 구한 점)이 붙어 있고, 보폭 배 순서대로 발목이 앞뒤로 움직이며, 발이 바닥에 크게 묻히지 않는다
const jLS = (ar, p, c) => {
  const A = new T.Matrix3().set(0, 0, 0, 0, 0, 0, 0, 0, 0), v = new T.Vector3(), m = new Array(9).fill(0);
  for (let f = 0; f < 20; f++) { const P = M4(ar * 48 + f, p).elements, C = M4(ar * 48 + f, c).elements; for (let r = 0; r < 3; r++) { const a = [P[r] - C[r], P[4 + r] - C[4 + r], P[8 + r] - C[8 + r]], b = C[12 + r] - P[12 + r]; for (let i = 0; i < 3; i++) { v.setComponent(i, v.getComponent(i) + a[i] * b); for (let k = 0; k < 3; k++) m[i * 3 + k] += a[i] * a[k]; } } }
  return v.applyMatrix3(A.set(...m).invert());
};
let legGap = 0, sink = 0;
const ankle = {};
for (const [ar, id] of ids.entries()) {
  const J = { 5: jLS(ar, 4, 5), 15: jLS(ar, 14, 15), 16: jLS(ar, 15, 16), 18: jLS(ar, 17, 18), 19: jLS(ar, 18, 19) };
  let raw0 = Infinity;
  for (let c = 0; c < 16; c++) raw0 = Math.min(raw0, J[16].clone().applyMatrix4(M4(ar * 48 + c, 16)).y, J[19].clone().applyMatrix4(M4(ar * 48 + c, 19)).y);
  for (let s = 0; s < 16; s++) {
    let lo = Infinity, hi = -Infinity, low = Infinity;
    for (let c = 0; c < 16; c++) {
      for (const [p, b] of [[4, 5], [15, 16], [18, 19]]) { const P = b === 5 ? M4(ar * 48 + c, 4) : W4(s, ar, c, p); legGap = Math.max(legGap, J[b].clone().applyMatrix4(P).distanceTo(J[b].clone().applyMatrix4(W4(s, ar, c, b)))); }
      const a = J[16].clone().applyMatrix4(W4(s, ar, c, 16)), b2 = J[19].clone().applyMatrix4(W4(s, ar, c, 19));
      lo = Math.min(lo, a.z); hi = Math.max(hi, a.z); low = Math.min(low, a.y, b2.y);
    }
    sink = Math.max(sink, raw0 - low);
    (ankle[id] ||= {})[STYLES[s][0]] = +(hi - lo).toFixed(3);
  }
}
assert.ok(legGap < .01, 'leg and head joints stay attached, worst gap ' + legGap);
assert.ok(sink < .03, 'feet sink below the raw walk by at most 3 cm, got ' + sink);
for (const [id, w] of Object.entries(ankle)) assert.ok(w.power > w.plain && w.plain > w.screen && w.screen > w.shuffle, id + ' stride order ' + JSON.stringify(w));
for (let s = 0; s < 16; s++) assert.ok(Math.abs(strideOf(s) * 1 - STYLES[s][6]) < 1e-9 && paceOf(s) <= 1 && paceOf(s) > .8);
// 자세 행: 주머니 손은 엉덩이 옆, 뒷짐 손은 등 뒤, 화면 손은 가슴 앞, 화면 볼 때 고개를 숙인다
const om = ids.indexOf('kr-youth-m');
const wristAt = (s, L, c = 4) => jointAt(om, L, 2).applyMatrix4(W4(s, om, c, L ? 9 : 13));
const shoulderAt = L => jointAt(om, L, 0).applyMatrix4(M4(om * 48 + 16, L ? 7 : 11));
for (const L of [true, false]) {
  const sh0 = shoulderAt(L), pk = wristAt(STY.pocket, L), bh = wristAt(STY.behind, L);
  assert.ok(pk.y < sh0.y - .3 && pk.y > wristAt(0, L).y - .05 && pk.z > sh0.z - .05 && Math.abs(pk.x) < Math.abs(sh0.x) + .06, 'pocket hand at the hip ' + pk.toArray());
  assert.ok(bh.z < sh0.z - .08 && bh.y < sh0.y - .25 && Math.abs(bh.x) < Math.abs(sh0.x), 'hands behind the back ' + bh.toArray());
}
const sc = wristAt(STY.screen, true), sh0 = shoulderAt(true);
assert.ok(sc.z > sh0.z + .15 && sc.y > wristAt(0, true).y + .15 && sc.y < sh0.y, 'screen hand in front of the chest ' + sc.toArray());
// 팔짱: 서 있는 조용한 걸음(reserved)은 두 손목이 몸 가운데를 건너 반대쪽 가슴 아래 앞에 온다. 걷는 동안과 가방 든 원형은 그대로
for (const L of [true, false]) {
  const cr = wristAt(STY.reserved, L, 17), shq = shoulderAt(L), wk = wristAt(STY.reserved, L, 4);
  assert.ok(Math.sign(cr.x) === -Math.sign(shq.x) && cr.z > shq.z + .05 && cr.y < shq.y - .1 && cr.y > wristAt(0, L, 17).y + .2, 'standing reserved arms crossed ' + cr.toArray());
  assert.ok(Math.sign(wk.x) === Math.sign(shq.x), 'walking reserved arms swing at the sides');
}
{ const of = ids.indexOf('kr-office-m'); assert.ok(W4(STY.reserved, of, 17, 9).equals(M4(of * 48 + 17, 9)) || !crossOk('kr-office-m'), 'bag archetype keeps its arms'); assert.ok(!crossOk('kr-office-m') && crossOk('kr-youth-m') && !crossOk('kr-senior-m')); }
const nose = (s, c = 4) => new T.Vector3(0, 0, 1).transformDirection(W4(s, om, c, 5));
if (process.env.WS_DBG) console.log('nose', nose(STY.screen).toArray(), nose(0).toArray(), nose(STY.low).toArray());
assert.ok(nose(STY.screen).y < nose(STY.plain).y - .25, 'head down over the screen');
for (const [id, w] of Object.entries(swingOf)) {
  assert.ok(w.lively > w.plain && w.plain > w.reserved && w.reserved > w.shuffle && w.shuffle > w.pocket, id + ' swing order ' + JSON.stringify(w));
  assert.ok(w.pocket < .3 * w.plain && w.behind < .3 * w.plain, id + ' still hands');
}
const sh = { vertexShader: T.ShaderLib.standard.vertexShader, uniforms: {} };
for (const q of tpl.ui.gl.slice(0, 4)) sh.vertexShader = sh.vertexShader.replace(...q);
const { blendPoses } = await import('../public/npc/gait.js');
const geo = (await import('../public/npc/npc-geo.js')).create(T);
blendPoses(sh, true); geo.blink(sh); geo.look(sh); walkStyleShader(sh, { value: null }, ids.length);
assert.match(sh.vertexShader, /void bM0\(int b,int y0,int y1,float f,out vec4 r0,out vec4 r1,out vec4 r2\)\{\nint x=b\*3;\nint upper=/, 'grip code stays in the raw fetch');
assert.match(sh.vertexShader, /_bw\(x,\(_sty\(\)\*9\+ar\)\*20,c,c1,f,r0,r1,r2\)/);
assert.match(sh.vertexShader, /if\(_pw\.y>0\.\)/, 'blends with the previous style');
assert.match(sh.vertexShader, /b==5\|\|b>=7&&b!=10/, 'head, arms and legs read the baked rows');
assert.ok(sh.uniforms.uSw.value.length === 16 && sh.uniforms.uW);
assert.ok((sh.vertexShader.match(/_h3\.z/g) || []).length >= 2, 'sway pivots at the waist');
// 3a. 서 있을 때(Idle 16~19행): plain은 원래 Idle, 뒷짐과 주머니는 자세를 유지하고 다리는 그대로다
for (let c = 16; c < 20; c++) {
  const ar = ids.indexOf('kr-youth-m');
  for (const b of [7, 8, 9, 14, 15, 16]) assert.ok(W4(STY.lively, ar, c, b).equals(M4(ar * 48 + c, b)), 'idle rows ignore swing and stride');
  for (const b of [14, 15, 16, 17, 18, 19]) assert.ok(W4(STY.behind, ar, c, b).equals(M4(ar * 48 + c, b)), 'idle legs untouched');
  const wr = jointAt(ar, true, 2).applyMatrix4(W4(STY.behind, ar, c, 9)), sh1 = jointAt(ar, true, 0).applyMatrix4(M4(ar * 48 + 16, 7));
  assert.ok(wr.z < sh1.z - .08, 'standing with hands behind the back');
}

// 3b. 스타일을 바꾸는 순간 튀는 폭: 팔다리가 몸 옆을 지나는 위상(switchOk)에서 바꾸면 아무 때나 바꿀 때보다 손목이 덜 튄다(흔들기 폭만 다른 스타일끼리).
// 달리기 팔(brisk, power)로 바뀔 때 팔꿈치 굽힘은 위상과 무관하게 7~11 cm 튄다(남은 약점).
neutralPhases(f32, ba.texWidth, ids);
const swingSt = (process.env.WS_SET || 'plain,reserved,lively,shuffle,stroll,low,tired,heavy,swagger').split(',').map(n => STY[n]);
let popAny = 0, popOk = 0;
const Wi = (s, ar, q, b) => { const c = q >> 2, f = (q & 3) / 4, A = W4(s, ar, c, b).elements, B = W4(s, ar, (c + 1) % 16, b).elements; return new T.Matrix4().fromArray(A.map((v, i) => v + (B[i] - v) * f)); };
for (const [ar] of ids.entries()) for (let q = 0; q < 64; q++) {
  let worst = 0;
  for (const a of swingSt) for (const b of swingSt) for (const [b2, L, k] of [[9, true, 2], [13, false, 2]]) worst = Math.max(worst, jointAt(ar, L, k).applyMatrix4(Wi(a, ar, q, b2)).distanceTo(jointAt(ar, L, k).applyMatrix4(Wi(b, ar, q, b2))));
  popAny = Math.max(popAny, worst);
  if (switchOk(ids[ar], q / 64)) popOk = Math.max(popOk, worst);
}
assert.ok(popOk < .45 * popAny, `switch pop at the neutral phase ${popOk} vs any phase ${popAny}`);
let okShare = 0; for (let i = 0; i < 1000; i++) okShare += switchOk('kr-office-m', i / 1000);
assert.ok(okShare > 90 && okShare < 160, 'two windows per cycle ' + okShare);
assert.ok(switchOk('kr-office-m', .37, false), 'standing switches at once');

// 4. 걸음 밖 개성: 서 있을 때 버릇이 성격을 따른다 (불안 높으면 자기 접촉, 외향이면 두리번, 성실하면 시계)
const { idleCue } = await import('../public/npc/gait.js');
const cues = (b5, { occ, md, tempC, hour = 15 } = {}) => {
  const n = {}; let t = 0, waits = 0;
  for (let p = 0; p < 300; p++) {
    const a = { hs0: p * 7919 + 1, wt: 30, b5, md, activity: 'shopping', npc: { age: 35, occupation: occ } };
    for (let i = 0; i < 40; i++) { a.restIn = 0; const k = idleCue(a, .1, false, false, hour, tempC); if (k !== 'none') { n[k] = (n[k] || 0) + 1; t++; waits += a.restIn; } }
  }
  const f = k => (n[k] || 0) / t;
  return { self: f('neck') + f('scratch') + f('sleeve'), look: f('look') + f('hips'), watch: f('watch'), gap: waits / t, f };
};
const calm = cues([0, 0, 0, 0, -1.5]), anx = cues([0, 0, 0, 0, 1.5]), intro = cues([0, 0, -1.5, 0, 0]), extra = cues([0, 0, 1.5, 0, 0]), cons = cues([0, 1.5, 0, 0, 0]);
assert.ok(anx.self > calm.self + .12 && anx.gap < calm.gap, 'anxious people touch themselves more and fidget sooner ' + JSON.stringify([anx, calm]));
assert.ok(extra.look > intro.look + .1 && extra.gap < intro.gap, 'extraverts look around more');
assert.ok(cons.watch > cues([0, -1.5, 0, 0, 0]).watch + .05, 'conscientious people check the time');
const z5 = [0, 0, 0, 0, 0], desk = cues(z5, { occ: '총무 사무원' }), manual = cues(z5, { occ: '건설 단순 종사원' }), sad = cues(z5, { md: 0 }), happy = cues(z5, { md: 3 });
assert.ok(desk.f('neck') + desk.f('watch') > manual.f('neck') + manual.f('watch') + .08, 'desk workers roll the neck and check the time');
assert.ok(manual.f('stretch') + manual.f('hips') > desk.f('stretch') + desk.f('hips') + .05, 'manual workers stretch their back');
assert.ok(sad.f('breathe') > happy.f('breathe') + .06 && sad.look < happy.look, 'low mood sighs and looks around less');
const freezing = cues(z5, { tempC: -8 }), mild = cues(z5, { tempC: 15 });
{ const morn = cues(z5, { hour: 7 }), late = cues(z5, { hour: 23.5 }), mid = cues(z5, { hour: 11 }); assert.ok(morn.f('yawn') > 3 * mid.f('yawn') && late.f('yawn') > 3 * mid.f('yawn') && morn.f('yawn') > .05, 'sleepy hours yawn more ' + [morn.f('yawn'), late.f('yawn'), mid.f('yawn')]); }
assert.ok(freezing.f('rub') + freezing.f('warm') > .3 && mild.f('rub') + mild.f('warm') === 0, 'cold hands get rubbed and warmed ' + (freezing.f('rub') + freezing.f('warm')));
// 유모차: 28~42세 낮 산책 인구의 4% 안팎, 출퇴근, 비, 밤, 다른 나이는 0
{
  let n = 0, k = 0;
  for (let i = 0; i < 20000; i++) { const sd = (Math.imul(i + 1, 2654435761) >>> 0); n++; k += pushesStroller(sd, 33, 14, false, 'park_leisure') ? 1 : 0; }
  assert.ok(k / n > .025 && k / n < .055, 'stroller share ' + k / n);
  // 시도 아이 비(region-ages.js ageK): 세종은 서울의 2배쯤, 모르는 시도는 서울과 같음
  let sj = 0, se = 0, un = 0; for (let i = 0; i < 20000; i++) { const sd = (Math.imul(i + 1, 2654435761) >>> 0); sj += pushesStroller(sd, 33, 14, false, 'park_leisure', '세종') ? 1 : 0; se += pushesStroller(sd, 33, 14, false, 'park_leisure', '서울') ? 1 : 0; un += pushesStroller(sd, 33, 14, false, 'park_leisure', null) ? 1 : 0; }
  assert.equal(Object.keys(HOME_CARE).length, 17); assert.equal(careK('서울'), 1); assert.equal(careK(null), 1); assert.ok(careK('제주') < .8 && careK('인천') > 1, 'home care');
  { let jj = 0, ss = 0; for (let i = 0; i < 40000; i++) { const sd = (Math.imul(i + 7, 2654435761) >>> 0); jj += pushesStroller(sd, 33, 14, false, 'park_leisure', '강원') ? 1 : 0; ss += pushesStroller(sd, 33, 14, false, 'park_leisure', '부산') ? 1 : 0; }
    assert.ok(Math.abs(jj / ss - (9.1 * 42.9) / (9.2 * 49.8)) < .12, 'stroller care ' + [jj, ss]); }
  assert.ok(se === k && un === k && sj / k > 1.6 && sj / k < 2.1, 'stroller sido ' + [sj, se, k]);
  for (let i = 0; i < 4000; i++) { const sd = (Math.imul(i + 1, 2654435761) >>> 0);
    assert.ok(!pushesStroller(sd, 33, 8, false, 'commute_transit') && !pushesStroller(sd, 33, 14, true, 'park_leisure') && !pushesStroller(sd, 33, 21, false, 'park_leisure') && !pushesStroller(sd, 60, 14, false, 'park_leisure') && !pushesStroller(sd, 15, 14, false, 'park_leisure'), 'no stroller off hours, rain, commute, other ages'); }
}
// 앉아서 휴대폰: 젊은 층이 노인보다 오래 본다, 시간 몫이 표와 맞는다
{
  const share = age => { let k = 0, n = 0; for (let i = 0; i < 400; i++) for (let t = 0; t < 300; t += 7) { n++; k += seatPhoneOn(Math.imul(i + 1, 2654435761) >>> 0, age, t) ? 1 : 0; } return k / n; };
  const y = share(24), o = share(75);
  assert.ok(Math.abs(y - .65) < .05 && Math.abs(o - .12) < .04 && y > o, 'seat phone shares ' + y + ' ' + o);
}
// 장바구니 끌개: 60세 이상 장보는 여자 30% 안팎, 남자는 적게, 시장 골목은 더 많이, 다른 활동, 비, 밤, 젊은 층은 0
{
  const share = (female, market) => { let k = 0; for (let i = 0; i < 20000; i++) k += pullsTrolley(Math.imul(i + 1, 2654435761) >>> 0, 72, female, 11, false, 'errand_shop', market) ? 1 : 0; return k / 20000; };
  const f = share(true, false), m = share(false, false), fm = share(true, true);
  assert.ok(Math.abs(f - .3) < .03 && m < .12 && fm > f, 'trolley shares ' + f + ' ' + m + ' ' + fm);
  for (let i = 0; i < 2000; i++) { const sd = Math.imul(i + 1, 2654435761) >>> 0; assert.ok(!pullsTrolley(sd, 72, true, 11, true, 'errand_shop', true) && !pullsTrolley(sd, 72, true, 21, false, 'errand_shop', true) && !pullsTrolley(sd, 40, true, 11, false, 'errand_shop', true) && !pullsTrolley(sd, 72, true, 11, false, 'commute_transit', false)); }
}
// 다리 꼬기: 여자가 남자보다 많이, 노인과 아이는 적게, 위 다리는 오른쪽이 조금 많다
{
  const share = (age, f) => { let k = 0, r = 0, n = 0; for (let i = 0; i < 400; i++) for (let t = 0; t < 270; t += 7) { n++; const x = seatCross(Math.imul(i + 1, 2654435761) >>> 0, age, f, t); k += x ? 1 : 0; r += x === 2 ? 1 : 0; } return [k / n, r / Math.max(1, k)]; };
  const [w, wr] = share(35, true), [m] = share(35, false), [o] = share(78, true), [c] = share(8, false);
  assert.ok(Math.abs(w - .45) < .05 && Math.abs(m - .3) < .05 && o < .2 && c < .1 && wr > .5 && wr < .7, 'leg crossing shares ' + [w, m, o, c, wr]);
}
// 장 본 봉지: 시장은 55% 안팎이 비닐봉지(검정이 많음), 시장 밖 장보기는 30% 안팎이 장바구니, 비, 밤, 다른 활동은 0
{
  const kinds = (act, market) => { const n = [0, 0, 0, 0]; for (let i = 0; i < 20000; i++) n[shopBag(Math.imul(i + 1, 2654435761) >>> 0, act, market, 11, false)]++; return n.map(x => x / 20000); };
  const m = kinds('errand_shop', true), e = kinds('errand_shop', false), w = kinds('commute_transit', false);
  assert.ok(Math.abs(1 - m[0] - .55) < .03 && m[1] > m[2] && m[3] === 0 && Math.abs(e[3] - .3) < .03 && e[1] + e[2] === 0 && w[0] === 1, 'shop bag shares ' + m + ' ' + e);
  for (let i = 0; i < 2000; i++) { const sd = Math.imul(i + 1, 2654435761) >>> 0; assert.ok(!shopBag(sd, 'errand_shop', true, 11, true) && !shopBag(sd, 'errand_shop', true, 22, false)); }
}
// 흡연: 40대 남자 31.4 %, 여자 5.0 %(국민건강영양조사 2025 잠정 궐련), 미성년 0. 11초 주기로 손이 입에 갔다가 내려오고, 연기는 그 뒤 2초
{
  let m = 0, f = 0, y = 0; for (let i = 0; i < 20000; i++) { const sd = Math.imul(i + 1, 2654435761) >>> 0; m += smokes(sd, 40, true) ? 1 : 0; f += smokes(sd, 40, false) ? 1 : 0; y += smokes(sd, 17, true) ? 1 : 0; }
  assert.ok(Math.abs(m / 2e4 - .314) < .02 && Math.abs(f / 2e4 - .05) < .01 && y === 0, 'smoking shares ' + [m, f, y]);
  // 나이(국민건강영양조사 2025): 50대 남자가 가장 높고 70세 이상은 절반쯤. 시도(지역사회건강조사 2025): 충남 > 서울 > 세종, 모르면 전국
  assert.ok(smokeRate(55, true) > smokeRate(25, true) && smokeRate(75, true) < smokeRate(55, true) * .5 && smokeRate(17, true) === 0);
  assert.ok(smokeRate(40, true, '충남') > smokeRate(40, true, '서울') && smokeRate(40, true, '서울') > smokeRate(40, true, '세종') && smokeRate(40, true, null) === smokeRate(40, true));
  let cn = 0, se = 0; for (let i = 0; i < 2e4; i++) { const sd = Math.imul(i + 1, 2654435761) >>> 0; cn += smokes(sd, 55, true, '충남') ? 1 : 0; se += smokes(sd, 55, true, '세종') ? 1 : 0; }
  assert.ok(Math.abs(cn / 2e4 - .344 * 19.8 / 16.7) < .02 && Math.abs(se / 2e4 - .344 * 12.4 / 16.7) < .02, 'sido smoking ' + [cn, se]);
  const up = smokeBeat(1)[0], down = smokeBeat(5)[0], puff = smokeBeat(3)[1];
  assert.ok(up === 1 && down === 0 && puff > .4 && puff < .6 && smokeBeat(1)[1] < 0 && smokeBeat(-10)[0] >= 0, 'smoke beat ' + [up, down, puff]);
}
// 긴소매: 체감 8도 아래 모두, 간절기 85%, 여름 12%. 군중 셰이더와 근거리 아바타가 같은 해시로 같은 사람을 고른다
{
  assert.ok(sleeveShare(-3) === 1 && sleeveShare(15) === .85 && sleeveShare(28) === .12 && sleeveShare(NaN, 12) === 1 && sleeveShare(NaN, 7) === .12, 'sleeve share');
  const share = v => { SLEEVE.value = v; let k = 0; for (let i = 0; i < 20000; i++) { const h = Math.imul(i + 1, 2654435761) >>> 0; k += longSleeve([(h & 0xffffff) * (i & 1 ? -1 : 1), 0, (Math.imul(h, 0x9e3779b1) >>> 8) * (i & 2 ? -1 : 1)]) ? 1 : 0; } return k / 20000; };
  const m = share(.85), s = share(.12), w = share(1); SLEEVE.value = 1;
  assert.ok(Math.abs(m - .85) < .03 && Math.abs(s - .12) < .03 && w === 1 && !longSleeve(null), 'long sleeve hash ' + [m, s, w]);
  const sh = { uniforms: {}, vertexShader: '#include <common>\nvoid bM(int b,int y0){}\nint _k=int(aCls+.5);bc=_k==1?_lk(aLk.x):x;\n#include <begin_vertex>\ntransformed=vec3(dot(_r0,_p4),dot(_r1,_p4),dot(_r2,_p4));', fragmentShader: '' };
  walkStyleShader(sh, { value: null, image: {} }, 9);
  assert.ok(sh.uniforms.uSlv === SLEEVE && sh.vertexShader.includes('mod(abs(aLk.z),997.)') && sh.vertexShader.includes('uniform float uSlv;uniform float uPad;') && sh.uniforms.uPad === PAD && sh.vertexShader.includes('transformed+=normal*uPad'), 'sleeve shader patch');
  // 손목 고리(손 본이 주인, 둘째가 아래팔)까지 소매: 반팔 원형 3, 4, 6, 7, 8번만. 정장과 후드(0, 1, 2, 5번)는 손이 옷 색으로 물들면 안 된다
  assert.ok(sh.vertexShader.includes('(_b0==9||_b0==13)&&_b1==_b0-1&&(_ar==3||_ar==4||_ar>5)') && sh.vertexShader.includes('int _ar=int(aAnim.z+.25);'), 'sleeve reaches the wrist ring');
  assert.ok(sh.uniforms.uMsk === MASK && sh.vertexShader.includes('if(_k==8&&!_msk||'), 'mask shader patch');
  assert.ok(sh.vertexShader.includes(`_k==9&&_sty()!=${STY.call}&&_sty()!=${STY.screen})transformed=vec3(0.,1.2,0.)`), 'phone shown only for call and screen walkers');
  assert.ok(maskShare(-2, 12) === .1 && maskShare(25, 7) === .05 && Math.abs(maskShare(-2, 12, 2) - .3) < 1e-9 && Math.abs(maskShare(-2, 12, 3) - .45) < 1e-9, "mask share");
  { MASK.value = .1; let k = 0; for (let i = 0; i < 20000; i++) { const h = Math.imul(i + 1, 2654435761) >>> 0; k += masked([h & 0xffffff, Math.imul(h, 0x85ebca6b) >>> 8, 0]) ? 1 : 0; } assert.ok(Math.abs(k / 2e4 - .1) < .02, 'mask hash share ' + k / 2e4); }
  assert.ok(padOf(-2) === .022 && padOf(15) === .006 && padOf(28) === 0 && padOf(NaN, 1) === .022, 'winter padding');
}
// 연인 손잡기: 젊은 남녀 쌍의 45%가 연인, 그중 시간의 65% 동안 손을 잡는다. 같은 성, 나이 차 큰 쌍, 출퇴근은 0
{
  let k = 0, n = 0; for (let i = 0; i < 4000; i++) for (let t = 0; t < 160; t += 9) { n++; k += coupleHold(Math.imul(i + 1, 2654435761) >>> 0, Math.imul(i + 7, 40503) >>> 0, 27, 29, true, false, 'social_chat', t) ? 1 : 0; }
  assert.ok(Math.abs(k / n - .45 * .65) < .03, 'couple hold share ' + k / n);
  for (let i = 0; i < 500; i++) { const a = Math.imul(i + 1, 2654435761) >>> 0, b = Math.imul(i + 3, 97) >>> 0; assert.ok(!coupleHold(a, b, 27, 29, true, true, 'social_chat', 5) && !coupleHold(a, b, 22, 38, true, false, 'social_chat', 5) && !coupleHold(a, b, 27, 29, true, false, 'commute_transit', 5) && !coupleHold(a, b, 52, 50, true, false, 'park_leisure', 5)); }
}
console.log('[PASS] walk styles: encoding, phone share', phone.toFixed(3), 'cold pockets', cold(STY.pocket).toFixed(3), 'joint gap', worstGap.toFixed(4), 'leg gap', legGap.toFixed(4), 'sink', sink.toFixed(3), 'm, bake', bakeMs.toFixed(0), 'ms');
console.log('  switch pop wrist (m) any phase', popAny.toFixed(3), 'neutral', popOk.toFixed(3));
console.log('  idle habits self-touch anxious/calm', anx.self.toFixed(2), calm.self.toFixed(2), 'look extra/intro', extra.look.toFixed(2), intro.look.toFixed(2));
console.log('  ankle stride (m):', JSON.stringify(ankle['kr-office-m']));
console.log('  left wrist swing (m):', JSON.stringify(swingOf['kr-office-m']));

// 일행 걸음: 혼자 1, 둘 3% 남짓, 셋 7% 남짓 느리게 (Moussaid 2010 맞춤식)
assert.ok(grpPace(0) === 1 && Math.abs(grpPace(1) - 1.18 / 1.22) < 1e-9 && grpPace(2) < grpPace(1) && grpPace(2) > .92 && grpPace(9) === grpPace(5), 'group pace');

// 테이크아웃 컵: 점심 뒤 직장인이 가장 많고, 비, 아이, 노인, 밤에는 없다. 추운 철에도 아이스가 꽤 된다
{
  const share = (act, h, cold = false, age = 35) => { let k = 0, ice = 0; for (let i = 0; i < 20000; i++) { const c = takeoutCup(Math.imul(i + 1, 2654435761) >>> 0, act, h, false, age, cold); if (c) k++; if (c === 4) ice++; } return [k / 2e4, ice / Math.max(1, k)]; };
  const [lunch] = share('work_focus', 13), [morn] = share('commute_transit', 8.5), [cafe] = share('cafe_break', 16), [other] = share('errand_shop', 16), [, iceW] = share('cafe_break', 16, true), [, iceS] = share('cafe_break', 16, false);
  assert.ok(Math.abs(lunch - .3) < .02 && Math.abs(morn - .15) < .02 && Math.abs(cafe - .45) < .02 && other < .06, 'takeout cup shares ' + [lunch, morn, cafe, other]);
  assert.ok(iceW > .33 && iceW < .47 && iceS > .7, 'iced share ' + [iceW, iceS]);
  assert.ok(!takeoutCup(5, 'cafe_break', 13, true, 35) && !takeoutCup(5, 'cafe_break', 13, false, 12) && !takeoutCup(5, 'cafe_break', 23, false, 35), 'no cups in rain, for kids, at night');
}
// 쉬어 가는 어르신: 멈춘 뒤 첫 버릇은 숨 고르기나 허리에 손, 한 번만
{ const a = { hs0: 7, wt: 8, restCue: 1, restIn: 0, npc: { age: 80 } }; const k = idleCue(a, .1, false, false, 14); assert.ok((k === 'breathe' || k === 'hips') && !a.restCue, 'senior rest cue ' + k); }
// 건너기 전 좌우 살피기: 아이 > 어르신 > 어른 > 화면 보며 걷는 사람, 사람마다 같은 버릇
{ const sh = (age, sc) => { let n = 0; for (let i = 0; i < 4000; i++) n += crossLook(i * 7919, age, sc); return n / 4000; };
  const k = sh(9), o = sh(70), a = sh(35), s = sh(35, true);
  assert.ok(k > .8 && o > .55 && o < .65 && a > .35 && a < .45 && s < .17 && crossLook(42, 35) === crossLook(42, 35), 'cross look shares ' + [k, o, a, s]);
  const src = fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8');
  assert.ok(src.includes('a.lrT = crossLook(') && src.includes('if (a._red) { a._red = 0; a.wt = .4 + ((((g && !g.ab ? g : a).hs0)') && /lr < 1\.35 && !a\.sit\) ht = lr < \.7 \? \.95 : -\.85/.test(src), 'npc.js looks left then right on stepping off'); }
// 신호 기다리는 동안 휴대폰 몫 1.25배 (16.4% 건너는 중 대 20.5% 기다리는 중)
{ let w = 0, m = 0; for (let i = 0; i < 6000; i++) { const p = { seed: i * 2654435761 >>> 0, age: 30, male: i & 1, b5: [0, 0, 0, 0, 0], mood: 2, activity: 'errand_shop' }, ph = s => s === STY.call || s === STY.screen;
    m += ph(pickStyle(p, { t: 100 })); w += ph(pickStyle(p, { t: 100, wait: true })); }
  assert.ok(w / m > 1.15 && w / m < 1.35, 'waiting phone ratio ' + w / m);
  assert.ok(fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8').includes('wait: !!(a.xg && a.wt > 0)'), 'npc.js passes wait'); }
// 낮은 해 손 차양: 맑은 날 해 높이 3~18도, 해 쪽으로 걸을 때만. 근거리는 이마 앞(shV), 군중은 비 가림과 같은 빈손 칸을 조금 낮게
{ const src = fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8'), mo = fs.readFileSync(new URL('../public/avatar/avatar-motion.js', import.meta.url), 'utf8');
  assert.ok(src.includes('el > .05 && el < .31') && src.includes('sin(a.yaw) * sunLow[0] + cos(a.yaw) * sunLow[1] > .82') && src.includes('if ((a.wet || a.vis) && mv'), 'npc.js sun visor gate');
  assert.ok(mo.includes('ins.shV = (ins.shV || 0) + ((a.vis && !a.wet') && mo.includes('rotW(wL, _Fw, S[i] * 1.3'), 'near visor pose'); }
