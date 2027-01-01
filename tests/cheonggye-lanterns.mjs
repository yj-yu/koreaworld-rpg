// 청계천 등불 축제: 올겨울 공식 일정(12월 11일부터 1월 31일, 18시부터 23시), 물 위 등 배치(물 안, 다리 밑과 징검다리 아님, 청계광장부터 삼일교), 거리별 정밀도, 산책로 등, 연결과 영어
import assert from 'node:assert/strict';
import fs from 'node:fs';
const { layout, frame, litAt, join, cost, detail, CAP, S0, S1, SEASON, HOURS, KINDS, PAINT_F, POOL_F } = await import('../public/props-ext/cheonggye-lanterns.js');
const { inWindow } = await import('../public/props-ext/winter-festa.js');
const D = JSON.parse(fs.readFileSync('public/data/cheonggyecheon.json', 'utf8'));
const ev = JSON.parse(fs.readFileSync('public/data/news/events.json', 'utf8')).fest.find(f => f.id === 'lantern');

// 1. 일정: 소식과 같은 창, 11월에는 없고 12월 11일부터 1월 31일까지 있다
assert.deepEqual(ev.d, SEASON); assert.deepEqual(ev.h, HOURS);
assert.ok(!inWindow('1105', ev.d) && !inWindow('1210', ev.d) && inWindow('1211', ev.d) && inWindow('0131', ev.d) && !inWindow('0201', ev.d));
assert.ok(!litAt(17.9) && litAt(18) && litAt(22.9) && !litAt(23) && !litAt(3));

// 2. 구간: 삼일교(삼일대로 다리)가 끝. S1 바로 뒤에 넓은 다리 구간이 있다
assert.ok(D.cross.some(([a, b]) => a > S1 && a < S1 + 15 && b - a > 10), 'S1 ends just before the Samilgyo crossing');

// 3. 배치: 조각은 물 안, 다리 밑이 아니고, 종류가 고루 나온다
const L = layout(D);
assert.ok(L.pieces.length >= 20 && L.pieces.length <= 32, `pieces ${L.pieces.length}`);
for (const [s, kind, x, z] of L.pieces) {
  assert.ok(s > S0 && s < S1 && KINDS.includes(kind));
  assert.ok(!D.cross.some(([a, b]) => s > a - 4 && s < b + 4), `piece under a bridge at ${s}`);
  assert.ok(!D.rows.some(r => Math.abs(r - s) < 2.6), `piece on the stepping stones at ${s}`);
  const F = frame(D, s), o = (x - F.x) * F.nx + (z - F.z) * F.nz;
  assert.ok(o - 1.5 >= -F.hr - 1e-6 && o + 1.5 <= F.hl + 1e-6 || F.half < 2, `piece float inside the water at ${s}`);
}
assert.equal(new Set(L.pieces.map(p => p[1])).size, KINDS.length);
// 모든 점: 값이 유한하고, 법선 길이가 1이고, 조각은 바닥에 선 틀부터 4.6 m 높이까지, 제 물길 폭 안이다
const { pile } = L, at = i => pile.pos.slice(i * 3, i * 3 + 3);
assert.ok(pile.pos.every(Number.isFinite), 'finite points');
for (let i = 0; i < pile.n; i++) { const l = Math.hypot(...pile.nor.slice(i * 4, i * 4 + 3)) / 127; assert.ok(l > .97 && l < 1.03, `normal ${l}`); }
for (const o of pile.items.filter(o => KINDS.includes(o.kind))) {
  const s = L.pieces.find(p => p[2] === o.x && p[3] === o.z)[0], F = frame(D, s); let lo = 9, hi = -9, wide = 0;
  for (const [b, u, v] of o.grids) for (let i = b; i < b + (u + 1) * (v + 1); i++) { const [x, y, z] = at(i); lo = Math.min(lo, y - F.water); hi = Math.max(hi, y - F.water); wide = Math.max(wide, Math.abs((x - F.x) * F.nx + (z - F.z) * F.nz - F.mid)); }
  assert.ok(lo < -.25 && lo > -.5, `${o.kind} stands on the bed ${lo}`); assert.ok(hi > 1.4 && hi < 4.6, `${o.kind} height ${hi}`); assert.ok(wide < 2.05, `${o.kind} width ${wide}`);
}
// 거리별 정밀도: 어느 자리에서도 삼각형 상한 안이고, 가까운 조각은 온전하고(옛 공 모양은 조각마다 1,000개 남짓), 이은 점은 모두 있는 점이다
const idx = new Uint32Array(CAP * 3); let tris = 0;
for (const [, kind, x, z] of L.pieces) {
  const n = join(pile.items, idx, x, z); assert.ok(n <= idx.length && n % 3 === 0, `cap at ${kind} ${n / 3}`); tris = Math.max(tris, n / 3);
  for (let i = 0; i < n; i++) if (idx[i] >= pile.n) assert.fail('index past the points');
  assert.ok(join(pile.items, idx, x, z, true) < n, 'the low tier joins fewer');
}
assert.deepEqual([detail(5), detail(30), detail(90), detail(5, true)], [1, 2, 4, 2]);
for (const k of KINDS) { const o = pile.items.find(o => o.kind === k); assert.ok(cost(o, 1) > 1900 && cost(o, 4) < 900, `${k} ${cost(o, 1)} ${cost(o, 4)}`); }
assert.ok(PAINT_F.length === 3 && POOL_F.length === 2);
// 산책로 등: 물가 턱(산책로 안쪽 12 cm), 양쪽 번갈아, 다리 밑 없음
assert.ok(L.rows.length > 80, `rows ${L.rows.length}`);
assert.ok(L.rows.some(r => r[2] > 0) && L.rows.some(r => r[2] < 0));

// 4. 연결과 영어, 옛 문구 없음
const se = fs.readFileSync('public/props-ext/sign-extras.js', 'utf8');
assert.ok(/import\('\.\/cheonggye-lanterns\.js'\)/.test(se) && /cgl\?\.dispose\(\)/.test(se));
const en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
assert.ok(en[ev.b] && en[ev.n]);
assert.equal(L.pools.length, L.pieces.length + L.rows.length);
// 번들의 three 이름 공간에 없는 도형은 쓰지 않는다 (ConeGeometry가 없어 처음에 아무것도 안 그려졌다)
for (const f of ['public/props-ext/cheonggye-lanterns.js', 'public/props-ext/cheonggye-lantern-shapes.js']) assert.ok(!/(Cone|Sphere|Cylinder|Box|Lathe)Geometry|BufferGeometryUtils/.test(fs.readFileSync(f, 'utf8')));

// Use the scene's own channel. No timer until the player reaches the
// stream. Ignore imports from a previous visit, including after disposal.
{
  const { watchLanterns } = await import('../public/props-ext/sign-extras.js');
  const { tickCount } = await import('../public/props-ext/season-tick.js');
  const actual = await import('../public/props-ext/cheonggye-lanterns.js');
  const start = tickCount(), jobs = [], opened = [];
  let ready = false, lookups = 0;
  const scene = { userData: {}, getObjectByName(name) {
    assert.equal(name, 'cheonggyecheon'); lookups++;
    return ready ? { userData: { cgc: { D } } } : null;
  } };
  const gate = watchLanterns({}, scene, () => new Promise(resolve => jobs.push(resolve)));
  const spot = frame(D, (S0 + S1) / 2);
  const step = (r = 0) => scene.userData.nearby.step(1, { x: spot.x + r, z: spot.z });
  const open = async k => {
    jobs[k]({ createCheonggyeLanterns(deps, owner, data) {
      opened.push(data);
      return actual.createCheonggyeLanterns(deps, owner, data);
    } });
    await Promise.resolve();
  };
  step(3000);
  assert.equal(lookups, 0);
  step();
  assert.equal(jobs.length, 0, 'the channel is still loading');
  ready = true;
  step(actual.NEAR + (S1 - S0) / 2);
  step(3000);
  step();
  assert.equal(jobs.length, 2);
  await open(0);
  assert.equal(opened.length, 0);
  await open(1);
  assert.equal(opened[0], D);
  assert.equal(tickCount(), start + 1);
  step(1300); step();
  assert.equal(jobs.length, 2, 'do not reload at the inner edge');
  scene.userData.nearby.below(spot);
  assert.equal(tickCount(), start);
  step();
  await open(2);
  assert.equal(tickCount(), start + 1);
  step(3000);
  assert.equal(tickCount(), start);
  step();
  gate.dispose();
  await open(3);
  assert.equal(opened.length, 2);
  assert.equal(tickCount(), start);
  assert.equal(scene.userData.nearby, undefined);
}

console.log(`PASS cheonggye-lanterns ${JSON.stringify({ pieces: L.pieces.length, rows: L.rows.length, points: pile.n, tris })}`);
