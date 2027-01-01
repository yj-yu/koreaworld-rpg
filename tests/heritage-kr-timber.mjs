// Pavilions, shrine gates, steles and school gates of the heritage layer: every real name on flat and sloping ground.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sculpt } from '../public/nature/kit.js';
import { KINDS } from '../public/heritage-kr/kinds.js';
import { frame, lowest } from '../public/heritage-kr/place.js';
import { crest, tentRoof, thatchRoof, tiledRoof } from '../public/heritage-kr/parts/roof.js';
import * as pavilion from '../public/heritage-kr/kinds/pavilion.js';
import * as stele from '../public/heritage-kr/kinds/stele.js';
import * as school from '../public/heritage-kr/kinds/school.js';
import * as gate from '../public/heritage-kr/kinds/gate.js';
import { honourForm, honourOf, honours } from '../public/heritage-kr/parts/shrine.js';

const MAKERS = { pavilion, gate, stele, school }, ROOT = new URL('../public/data/heritage-kr/', import.meta.url);
const read = file => JSON.parse(fs.readFileSync(new URL(file, ROOT)));
const index = read('index.json'), rows = { pavilion: [], gate: [], stele: [], school: [] };
for (const key of index.s) for (const row of read(`s_${key}.json`)) rows[index.kinds[row[0]]]?.push({ name: row[3], n: row[5] || 0 });

const world = (slope, open = true) => ({ H: (x, z) => 20 - z * slope + x * slope * .4, free: () => open, road: () => null });

function build(kind, name, seed, slope = 0, { n = 0, open = true, yaw = .7 } = {}) {
  const M = MAKERS[kind], env = world(slope, open), size = M.foot({ n, seed, name }), x = 40, z = -25;
  const at = frame(env, x, z, yaw, lowest(env, x, z, ...size, yaw)), out = { far: sculpt(), near: sculpt(), solids: [], words: [] };
  out.solid = (...a) => out.solids.push(a); out.text = (...a) => out.words.push(a);
  let steps = 0;
  for (const _ of M.make({ far: out.far, near: out.near, out, at, env, seed, name, n, rank: '' })) steps++;
  const tris = [out.far.tris, out.near.tris];
  return { env, at, size, steps, tris, solids: out.solids, words: out.words, far: out.far.done(), near: out.near.done() };
}

const finite = list => list.flat().every(v => typeof v !== 'number' || Number.isFinite(v));
const empty = (kind, name, seed) => MAKERS[kind].formOf?.(name, seed) === 'none' || kind === 'school' && school.formOf(name) === 'wood';

// 1. budget, numbers and ground contact for every registered name
const most = {}, SLOPE = { pavilion: .22, gate: .18, stele: .3, school: .22 };
for (const kind in rows) {
  assert.ok(rows[kind].length > 20, `${kind}: names in the data`);
  most[kind] = [0, 0];
  rows[kind].forEach(({ name, n }, i) => {
    const seed = Math.imul(i + 3, 7919) ^ 0x51a7, o = build(kind, name, seed, i % 3 ? SLOPE[kind] : 0, { n, yaw: i }), label = `${kind} ${name}`;
    if (empty(kind, name, seed)) return assert.equal(o.far.n + o.near.n, 0, `${label}: the board alone`);
    assert.ok(o.far.n > 0 && o.solids.length > 0, `${label}: drawn and solid`);
    assert.ok(o.tris[0] <= 1800 && o.tris[1] <= 1200, `${label}: ${o.tris}`);
    o.tris.forEach((t, k) => { most[kind][k] = Math.max(most[kind][k], t); });
    assert.ok(o.far.p.every(Number.isFinite) && o.near.p.every(Number.isFinite) && finite(o.solids) && finite(o.words), `${label}: finite`);
    if (i % 7 < 2) grounded(o, label); // two in seven, on flat and on sloping ground
  });
}

// Triangles that share corners make a piece; a piece whose box touches no other and does not reach the ground would hang in the air.
function pieces(p) {
  const root = [], find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; }, seen = new Map(), boxes = new Map();
  for (let t = 0; t < p.length / 9; t++) {
    root[t] = t;
    for (let c = 0; c < 3; c++) {
      const o = t * 9 + c * 3, key = `${Math.round(p[o] * 500)},${Math.round(p[o + 1] * 500)},${Math.round(p[o + 2] * 500)}`;
      if (seen.has(key)) root[find(t)] = find(seen.get(key)); else seen.set(key, t);
    }
  }
  for (let t = 0; t < p.length / 9; t++) {
    const r = find(t), b = boxes.get(r) || [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (let k = 0; k < 9; k++) { const v = p[t * 9 + k], a = k % 3; b[a] = Math.min(b[a], v); b[a + 3] = Math.max(b[a + 3], v); }
    boxes.set(r, b);
  }
  return [...boxes.values()];
}
function grounded({ env, far, near }, label) {
  const all = [...pieces(far.p), ...pieces(near.p)], gap = .06;
  const low = b => Math.min(env.H(b[0], b[2]), env.H(b[3], b[2]), env.H(b[0], b[5]), env.H(b[3], b[5]));
  const held = all.map(b => b[1] <= low(b) + .02), queue = all.filter((_, i) => held[i]);
  assert.ok(queue.length, `${label}: reaches into the ground`);
  while (queue.length) {
    const a = queue.pop();
    all.forEach((b, i) => { if (!held[i] && [0, 1, 2].every(k => a[k] <= b[k + 3] + gap && b[k] <= a[k + 3] + gap)) { held[i] = true; queue.push(b); } });
  }
  assert.ok(held.every(Boolean), `${label}: a piece floats at ${all[held.indexOf(false)]?.map(v => v.toFixed(2))}`);
}

// 2. the ground under each corner of a closed body is below its foot: terraces and plinths on a steep place
for (const [kind, name] of [['pavilion', '서산관아문및외동헌'], ['stele', '구미 척화비'], ['stele', '김육비'], ['gate', '박구효자정려비']]) {
  const o = build(kind, name, 5, .25, { yaw: 0 }), [w, d] = o.size;
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const [x, z] = o.at.at(i * w * .3, j * d * .3);
    let low = 1e9;
    for (let k = 0; k < o.far.p.length; k += 3) if ((o.far.p[k] - o.at.x) * i > 0 && (o.far.p[k + 2] - o.at.z) * j > 0) low = Math.min(low, o.far.p[k + 1]);
    assert.ok(low < o.env.H(x, z) - .1, `${name}: foot under ground at corner ${i},${j}`);
  }
}

// 3. the same place gives the same shape, other seeds other forms
for (const kind in MAKERS) {
  const name = { pavilion: '시험정', gate: '시험 정려', stele: '시험유허비', school: '시험향교' }[kind], a = build(kind, name, 77, .1), b = build(kind, name, 77, .1);
  assert.deepEqual(a.far.p, b.far.p); assert.deepEqual(a.near.c, b.near.c);
  const shapes = new Set(Array.from({ length: 16 }, (_, s) => build(kind, name, s * 31 + 1).far.p.join()));
  assert.ok(shapes.size > (kind === 'school' ? 8 : 12), `${kind}: ${shapes.size} shapes`);
}
assert.ok(new Set(Array.from({ length: 200 }, (_, s) => pavilion.formOf('시험정', s * 17))).size === 7, 'seven plans for a plain pavilion');

// 4. what the names say
const says = (f, list) => { for (const [name, form] of list) assert.equal(f(name, 1), form, name); };
says(pavilion.formOf, [['진주 비봉루', 'tower'], ['화엄사보제루', 'tower'], ['팔각정', 'eight'], ['시험 육각정', 'six'], ['부여동헌', 'hall'], ['치헌', 'hall'], ['봉화창랑정사', 'study'], ['파계사산령각', 'shrine'],
  ['강화 분오리돈대', 'fort'], ['군산 어청도 등대', 'light'], ['태백경찰서 망루', 'watch'], ['분황사석정', 'well'], ['통영 측우대', 'gauge'], ['해운대석각', 'rock'], ['보은 윤여익 충신각', 'honour'], ['함안 악양루', 'tower'], ['남해용문사소장문헌', 'none']]);
says(stele.formOf, [['충주 정토사지 법경대사탑비', 'turtle'], ['칠곡 선봉사 대각국사비', 'turtle'], ['구미 척화비', 'plain'], ['화북비석거리', 'row'], ['밀양 변계량 비각', 'shelter'], ['충주 고구려비', 'pillar'], ['홍천철비', 'iron'],
  ['포항 냉수리 신라비', 'rough'], ['영암채지리매향비', 'rough'], ['분황사화쟁국사비부', 'seat'], ['금산위성통신 제1지구국 안테나설비', 'none']]);
says(school.formOf, [['강진향교', 'arrow'], ['화암서원', 'arrow'], ['합천 구산서당', 'village'], ['청주 대성여자중학교 강당', 'modern'], ['행주서원지', 'site'], ['보은 서원리 소나무', 'wood']]);
for (let s = 0; s < 40; s++) assert.ok(['turtle', 'roofed', 'dragon'].includes(stele.formOf('김육신도비', s)));
assert.equal(stele.rowOf('합천 외토리쌍비', 1, 0), 2); assert.equal(stele.rowOf('함안 오비각', 1, 0), 5);
assert.equal(honourOf('김천 열녀각'), '열녀'); assert.equal(honourOf('고씨삼강문'), '삼강'); assert.equal(honours('현풍곽씨십이정려각'), 3);
assert.equal(honourForm('고씨삼강문'), 'gate'); assert.equal(honourForm('배순정려비'), 'stone');
assert.equal(pavilion.boardWord('안동 하회마을 옥연정사'), '옥연정사'); assert.equal(pavilion.boardWord('강릉호해정'), '호해정'); assert.equal(pavilion.boardWord('거창양지리인풍정'), '');
assert.equal(build('stele', '구미 척화비', 4).words.map(w => w[0]).join(''), '척화비');

// 5. the three door gate of a school only on open ground
const shut = build('school', '강진향교', 9, 0, { open: false }), wide = build('school', '강진향교', 9);
assert.ok(wide.tris[0] > shut.tris[0] * 2 && shut.words.map(w => w[0]).join('') === '하마비');

// 6. roofs: slopes look up, undersides down, eaves rise to the corners, and nothing passes the eaves
const roofs = [S => tiledRoof(S, null, { w: 5, d: 3, y: 3, form: 'half' }), S => tiledRoof(S, null, { w: 5, d: 3, y: 3, form: 'gable' }), S => tiledRoof(S, null, { w: 5, d: 3, y: 3, form: 'hip' }),
  S => tentRoof(S, null, { r: 2, sides: 6, y: 3 }), S => tentRoof(S, null, { r: 2, sides: 4, y: 3 }), S => thatchRoof(S, { w: 4, d: 3, y: 3 })];
roofs.forEach((draw, i) => {
  const S = sculpt(), top = draw(S), g = S.done();
  let up = 0, high = 0, volume = 0;
  for (let t = 0; t < g.p.length; t += 9) {
    const [a, b, c] = [0, 3, 6].map(k => g.p.slice(t + k, t + k + 3)), n = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    up += n / 2;
    volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    high = Math.max(high, a[1], b[1], c[1]);
  }
  assert.ok(volume > 4, `roof ${i}: faces look outwards (${volume.toFixed(1)} m3)`);
  const plan = (Math.max(...g.p.filter((_, k) => k % 3 === 0)) * Math.max(...g.p.filter((_, k) => k % 3 === 2))) * 4;
  assert.ok(Math.abs(up) < .12 * plan, // the ridges are open below
     `roof ${i}: the underside closes the slopes (${up.toFixed(2)} m2)`);
  assert.ok(high <= top + .05 && top < 7, `roof ${i}: top`);
});
const ridge = sculpt(); crest(ridge, [[0, 1, 0], [2, 1, 0]], .2, .2); assert.equal(ridge.tris, 10);

console.log('heritage-kr timber: ok', Object.entries(most).map(([k, m]) => `${k} ${m.join('+')}`).join(', '));
