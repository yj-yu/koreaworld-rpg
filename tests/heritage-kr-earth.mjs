// The earth group of the heritage layer: walls, beacons, tombs, tumuli, placenta chambers, ruins and kilns stand on level and sloping ground,
// keep to their triangle budget, repeat for the same seed and take the form their official name tells.
//   node tests/heritage-kr-earth.mjs
import assert from 'node:assert/strict';
import { sculpt } from '../public/nature/kit.js';
import { frame, lowest, downhill } from '../public/heritage-kr/place.js';
import { mound } from '../public/heritage-kr/parts/mound.js';
import { drum, face, run } from '../public/heritage-kr/parts/masonry.js';
import * as wall from '../public/heritage-kr/kinds/wall.js';
import * as beacon from '../public/heritage-kr/kinds/beacon.js';
import * as tomb from '../public/heritage-kr/kinds/tomb.js';
import * as tumulus from '../public/heritage-kr/kinds/tumulus.js';
import * as placenta from '../public/heritage-kr/kinds/placenta.js';
import * as ruin from '../public/heritage-kr/kinds/ruin.js';
import * as kiln from '../public/heritage-kr/kinds/kiln.js';
import { KINDS } from '../public/heritage-kr/kinds.js';

const FAR = 1800, NEAR = 1200;
const world = (slope, o = {}) => ({ H: (x, z) => 20 - z * slope + Math.sin(x / 9) * slope * 3, cover: () => 1, free: () => true, road: () => null, bare: false, winter: false, low: false, ...o });
// The steepest ground a kind can meet: the fall `flat` across its circle of radius r (walls take any ground).
const steep = k => KINDS[k].flat ? KINDS[k].flat / (2 * KINDS[k].r) * .9 : .4;

function site(kind, m, env, seed, name, x = 40, z = 12) {
  const out = { far: sculpt(), near: sculpt(), solids: [], text() {}, solid(...a) { this.solids.push(a); } }, yaw = downhill(env, x, z), size = m.foot({ n: 0, seed, name });
  const at = frame(env, x, z, yaw, lowest(env, x, z, ...size, yaw));
  for (const _ of m.make({ far: out.far, near: out.near, out, at, env, seed, name, n: 0, rank: '' }));
  const tris = [out.far.tris, out.near.tris];
  return { tris, far: out.far.done(), near: out.near.done(), solids: out.solids, size };
}

const spots = g => Array.from({ length: g.n }, (_, i) => [g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]]);

/** Every connected piece reaches into the ground or touches one that does. */
function floating(env, ...meshes) {
  const owner = new Map(), up = [], find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, points = meshes.flatMap(spots);
  points.forEach((p, i) => { up[i] = i - i % 3; });
  points.forEach((p, i) => { const k = p.map(v => Math.round(v * 200)).join(); if (owner.has(k)) up[find(i)] = find(owner.get(k)); else owner.set(k, i); });
  const parts = new Map();
  points.forEach((p, i) => {
    const r = find(i), b = parts.get(r) || { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], held: false };
    for (let j = 0; j < 3; j++) { b.lo[j] = Math.min(b.lo[j], p[j]); b.hi[j] = Math.max(b.hi[j], p[j]); }
    if (p[1] < env.H(p[0], p[2]) + .02) b.held = true;
    parts.set(r, b);
  });
  const all = [...parts.values()], todo = all.filter(b => b.held), touch = (a, b) => [0, 1, 2].every(j => a.lo[j] <= b.hi[j] + .09 && b.lo[j] <= a.hi[j] + .09);
  let loose = all.filter(b => !b.held);
  while (todo.length && loose.length) { const b = todo.pop(); loose = loose.filter(q => { if (!touch(b, q)) return true; todo.push(q); return false; }); }
  return loose;
}

/** Share of triangles whose stored normals look away from the side they are drawn from. */
function flipped(g) {
  let bad = 0;
  for (let i = 0; i < g.n; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => [g.p[(i + k) * 3], g.p[(i + k) * 3 + 1], g.p[(i + k) * 3 + 2]]), u = b.map((v, j) => v - a[j]), w = c.map((v, j) => v - a[j]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n);
    if (l < 1e-5) continue;
    const m = [0, 1, 2].map(j => (g.v[i * 4 + j] + g.v[(i + 1) * 4 + j] + g.v[(i + 2) * 4 + j]) / 381);
    if ((n[0] * m[0] + n[1] * m[1] + n[2] * m[2]) / l < 0) bad++;
  }
  return bad;
}

const formName = (m, name, seed) => m.formOf ? m.formOf(name, seed) : m.read(name, seed).form;
const CASES = {
  wall: [wall, ['해미 산성', '우금산성', '당진성상리산성', '서산 해미읍성', '행원환해장성', '울산왜성', '청주 정북동 토성', '청주 석화리 목책성', '거제 옥포진성지']],
  beacon: [beacon, ['좌가연대', '고양독산봉수대지', '남해 금산 봉수대', '청주 것대산 봉수', '충주 주정산 봉수']],
  tomb: [tomb, ['최영장군묘', '허준묘', '평산신씨 종중 묘역', '진주 정설 부부 묘', '거로 능동산방묘', '남양주 광해군묘', '구리 한용운 묘소', '연천삼곶리돌무지무덤', '용담동선사무덤유적', '구례 석주관 칠의사묘', '김인문묘', '진주 수곡 팔각형 분묘군']],
  tumulus: [tumulus, ['김포 장릉', '파주 삼릉', '강화 석릉', '경주 성덕왕릉', '경주 오릉', '고령 지산동 고분군', '거창개봉고분', '해남방산리장고봉고분', '함평금산리방대형고분', '거창 둔마리 벽화 고분', '익산 쌍릉', '산청 전 구형왕릉', '연천학곡리적석총', '금산 칠백의총', '의우총', '부산 동삼동 패총']],
  placenta: [placenta, ['태조대왕 태실', '선조대왕태실비', '성주 세종대왕자 태실', '청주 산덕리 태실', '사천 단종 태실지', '진천 김유신 탄생지와 태실']],
  ruin: [ruin, ['경주 황룡사지', '고부관아터', '하남 미사리 유적', '연천 전곡리 유적', '고성 덕명리 공룡발자국과 새발자국 화석산지', '제주 셋알오름 일제 동굴진지']],
  kiln: [kiln, ['강진 삼흥리 도요지', '부안 유천리 요지', '김제 부거리 옹기가마', '부여 정암리 와요지', '제주 가마오름 일제 동굴진지']],
};
const most = {};

for (const [kind, [m, names]] of Object.entries(CASES)) {
  const seen = most[kind] = [0, 0];
  for (const name of [...names, '']) for (const slope of [0, steep(kind) / 2, steep(kind)]) for (const seed of [1, 333, 4444, -678]) {
    const env = world(slope), s = site(kind, m, env, seed, name), what = `${kind} ${name} (${formName(m, name, seed)}) seed ${seed} slope ${slope.toFixed(2)}`;
    assert.ok(s.tris[0] + s.tris[1] > 60, `${what}: nothing there`);
    assert.ok(s.tris[0] <= FAR && s.tris[1] <= NEAR, `${what}: ${s.tris} triangles`);
    assert.ok([...s.far.p, ...s.near.p, ...s.solids.flat()].every(Number.isFinite), `${what}: not finite`);
    assert.equal(flipped(s.far) + flipped(s.near), 0, `${what}: faces turned inside`);
    if (seed === 1 || seed === 4444) assert.equal(floating(env, s.far, s.near).length, 0, `${what}: floats ${JSON.stringify(floating(env, s.far, s.near).slice(0, 2))}`);
    const over = Math.max(...[...spots(s.far), ...spots(s.near)].map(p => p[1] - env.H(p[0], p[2])));
    assert.ok(over > .28 && over < 9, `${what}: stands ${over} m over the ground`);
    assert.ok(s.solids.length || over < 1.1, `${what}: nothing blocks a walker`);
    seen[0] = Math.max(seen[0], s.tris[0]); seen[1] = Math.max(seen[1], s.tris[1]);
  }
  // the same seed repeats, another differs
  const env = world(.1), a = site(kind, m, env, 91, names[1]), b = site(kind, m, env, 91, names[1]), c = site(kind, m, env, 92, names[1]);
  assert.deepEqual(a.far.p, b.far.p); assert.deepEqual(a.near.c, b.near.c);
  assert.ok(a.far.n !== c.far.n || a.far.p.some((v, i) => Math.abs(v - c.far.p[i]) > 1e-4), `${kind}: seeds look alike`);
  // different forms give different outlines
  const sizes = new Set(names.map(n => { const s = site(kind, m, env, 5, n); return s.tris.join() + '|' + Math.max(...spots(s.far).map(p => p[1])).toFixed(2); }));
  assert.ok(sizes.size >= Math.min(4, names.length), `${kind}: only ${sizes.size} outlines`);
}

// What a name says decides the form.
const says = (m, list) => { for (const [name, form] of Object.entries(list)) assert.equal(formName(m, name, 3), form, name); };
says(wall, { '서산 해미읍성': 'town', '동래읍성지': 'garrison', '서생포왜성': 'japanese', '수석리토성': 'earth', '애월환해장성': 'sea', '문수산성지': 'mountain', '곡성당동리산성': 'mountain', '예산성당': 'none', '순천 낙안읍성 이방댁': 'none' });
says(beacon, { '별도연대': 'platform', '왜포 연대': 'platform', '고양독산봉수대지': 'fallen' });
says(tomb, { '남원 관왕묘': 'none', '허준묘': 'grave', '연천삼곶리돌무지무덤': 'cairn' });
says(tumulus, { '경주 문무대왕릉': 'none', '경주 진평왕릉': 'silla', '영월 장릉': 'joseon', '명화동장고분': 'keyhole', '곽지패총': 'midden', '홍성 홍주의사총': 'common', '구미 황상동 고분군': 'group' });
says(placenta, { '공주숙종대왕태실비': 'stele', '청주 영조 태실': 'king', '사천 세종대왕태실지': 'remains' });
says(ruin, { '충주 숭선사지': 'temple', '제주 삼양동 유적': 'early', '경주 서출지': 'none', '여주 신접리 백로와 왜가리 번식지': 'none', '단재신채호선생생가지': 'house', '함양백룡성선사화과원유허지': 'house' });
says(kiln, { '영주용혈리와요지': 'tile', '여주이포리옹기가마': 'vault' });
assert.equal(tumulus.read('경주 오릉').n, 5);
assert.equal(tomb.read('구례 석주관 칠의사묘').mounds, 7);
assert.equal(tomb.read('진주 정설 부부 묘').mounds, 2);
for (const [kind, m, name] of [['wall', wall, '예산성당'], ['ruin', ruin, '경주 서출지'], ['tomb', tomb, '안동 관왕묘'], ['tumulus', tumulus, '경주 문무대왕릉']]) assert.equal(site(kind, m, world(.1), 7, name).far.n, 0, `${name}: only the board`);

// Battlements belong to restored town walls: they stand higher than the walk, and a breach is only found in walls that are ruined.
const heights = name => { const env = world(0), s = site('wall', wall, env, 8, name); return Math.max(...spots(s.far).map(p => p[1] - 20)); };
assert.ok(heights('서산 해미읍성') > heights('우금산성') + .8);

// A wall stops where the ground is taken, and keeps to the contour.
const held = world(.2, { free: (x, z) => x < 46 }), short = site('wall', wall, held, 3, '서산 해미읍성');
assert.ok(Math.max(...spots(short.far).map(p => p[0])) < 48.5);
const along = site('wall', wall, { ...world(0), H: (x, z) => 20 + Math.hypot(x - 40, z + 28) * -.2 }, 3, '우금산성').solids.map(([x, z]) => Math.hypot(x - 40, z + 28));
assert.ok(Math.max(...along) - Math.min(...along) < 2.5, 'the wall leaves its contour');

// Grass turns to straw in winter; stone does not change.
const paint = o => site('tumulus', tumulus, world(.05, o), 5, '거창개봉고분').far.c.slice(-4, -1);
const [summer, winter] = [paint({}), paint({ winter: true, bare: true })];
assert.ok(summer[1] > summer[0] && winter[0] > winter[1]);

// Shared parts: outward and smooth.
const level = { ground: () => 0, at: (u, v) => [u, v], x: 0, y: 0, z: 0, yaw: 0 };
const dome = sculpt(); mound(dome, level, { rx: 4, h: 2.4, col: [.5, .5, .5] });
const tris = dome.tris, D = dome.done();
assert.ok(tris <= 180, `${tris} triangles for a mound`);
for (let i = 0; i < D.n; i++) assert.ok(D.v[i * 4 + 1] >= -1 && D.v[i * 4] * D.p[i * 3] + D.v[i * 4 + 2] * D.p[i * 3 + 2] >= -30, 'mound normals look out');
const tower = sculpt(); drum(tower, { y0: 0, y1: 3, r0: 2, r1: 1.5, col: [.5, .5, .5], seed: 1 });
const T = tower.done(); for (let i = 0; i < T.n; i++) assert.ok(T.v[i * 4] * T.p[i * 3] + T.v[i * 4 + 2] * T.p[i * 3 + 2] > 0, 'drum faces look out');
const front = sculpt(); face(front, run(level, [[-4, 0], [0, 0], [4, 0]]), { top: () => 2, rise: .4, size: .8, col: [.5, .5, .5], seed: 2, deep: 0 });
const W = front.done(); let ahead = 0; for (let i = 0; i < W.n; i++) ahead += W.v[i * 4 + 2] > 60; assert.ok(ahead / W.n > .5, 'a stone face looks to the front');

// Skins look up and out: the vault of a kiln is seen from above, footprints lie face up on their rock.
const upward = (g, share, what) => { let n = 0; for (let i = 0; i < g.n; i++) n += g.v[i * 4 + 1] > 0; assert.ok(n / g.n > share, `${what}: ${n / g.n} looks up`); };
const roof = site('kiln', kiln, world(0), 4, '여주이포리옹기가마').far, high = spots(roof).map((p, i) => [p[1] - 20, roof.v[i * 4 + 1]]).filter(([y]) => y > 1.4 && y < 1.8);
assert.ok(high.length > 50 && high.every(([, up]) => up > 0), 'the vault is inside out');
upward(site('ruin', ruin, world(0), 4, '여수 낭도리 공룡발자국 화석산지').near, .99, 'footprints');

console.log('heritage-kr earth: ok, most triangles (far, near):', Object.entries(most).map(([k, v]) => `${k} ${v}`).join('; '));
