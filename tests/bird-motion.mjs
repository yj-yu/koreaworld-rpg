// Birds at the water and on the lawn (public/nature/bird-motion.js, water-birds.js): the three postures of every kind share their triangles, and a flock
// that is disturbed leaves at the flight distance of its kind, stays above ground and water, clear of a bridge, and settles again. Run: node tests/bird-motion.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
globalThis.location ??= { search: '?season=bare' };
const W = await import('../public/nature/water-birds.js'), { createBirdMesh, createBirds, WAYS, UNIT, CAPT, MAXB, ROWS, write } = await import('../public/nature/bird-motion.js'), { sculpt } = await import('../public/nature/kit.js');
const J = f => JSON.parse(fs.readFileSync(new URL('../public/data/' + f, import.meta.url)));
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

// A new flock can replace a pending upload before the next render.
for (const webgl of [true, false]) {
  const pool = createBirdMesh(THREE, { isWebGLRenderer: webgl }), { tex } = pool;
  assert.deepEqual([tex.image.width, tex.image.height], webgl ? [ROWS * MAXB, 1] : [ROWS, MAXB]);
  assert.equal(pool.D.length, MAXB * ROWS * 4);
  for (const n of [1, 17, 3, MAXB, 4]) {
    pool.upload(n);
    assert.deepEqual(tex.updateRanges, webgl && n < MAXB ? [{ start: 0, count: n * ROWS * 4 }] : []);
  }
  const version = tex.version;
  pool.upload(0);
  assert.equal(tex.version, version);
  pool.dispose();
}

{ // models: equal corners in every posture, wings that open upwards and lie inside the body at rest, feet on the ground
  const kinds = ['mallard', 'hen', 'spot', 'pintail', 'teal', 'mandarin', 'mandhen', 'pochard', 'pochhen', 'tufted', 'tufthen', 'coot'].flatMap(k => [[k, { nap: 1 }], [k, { stand: 1, nap: 0 }], [k, { stand: 1, nap: 2 }]])
    .concat(['heron', 'great', 'little'].flatMap(k => [[k, { rest: 0, one: true }], [k, { rest: 2 }], [k, { rest: 1 }]]), [['corm', { dry: true }], ['corm', { breed: true }]], ['blackhead', 'gull', 'magpie', 'pigeon', 'sparrow'].flatMap(k => [[k, {}], [k, { nap: true, one: true }]]));
  let top = 0; const wide = {};
  for (const [k, o] of kinds) {
    const m = W.model(k, o), n = m.n; top = Math.max(top, n / 3); assert.ok(n && m.a.length === n * 4 && m.c.length === n * 4, k); assert.ok([m.pivot, m.wing, [m.hip, m.up, m.w]].flat().every(Number.isFinite), k);
    let x = 0, up = 0, down = 0, foot = 1e9; for (let i = 0; i < n; i++) { const p = m.nb[i * 4 + 3]; if (p === 2) { x = Math.max(x, Math.abs(m.c[i * 4])); m.nc[i * 4 + 1] > 0 ? up++ : down++; if (k !== 'corm') assert.ok(Math.abs(m.b[i * 4]) / UNIT < m.at[0] + .001, k + ' folded wing'); } if (p === 3) foot = Math.min(foot, m.b[i * 4 + 1] / UNIT); }
    assert.ok(up > 0 && up === down, `${k}: wing faces ${up} up, ${down} down`); wide[k] = +(x * 2 / UNIT).toFixed(2); if (o.stand || /pig|spar|mag|gull|bl/.test(k)) assert.ok(foot > -.004 && foot < .012, `${k} foot at ${foot}`);
  }
  const [lo, hi] = [{ heron: 1.6, corm: 1.3, mallard: .8, pigeon: .6, sparrow: .2, magpie: .5, gull: 1.3 }, { heron: 2, corm: 1.6, mallard: 1, pigeon: .75, sparrow: .27, magpie: .65, gull: 1.6 }]; for (const k in lo) assert.ok(wide[k] >= lo[k] && wide[k] <= hi[k], `${k} spans ${wide[k]} m`);
  assert.ok(top < 260, `${top} triangles in one bird`); console.log(`[PASS] ${kinds.length} models in three postures, at most ${top} triangles`);
}

// a bank along z = 0: ground north of it, water south of it, a bridge across the water at x 60 to 72
const bridge = x => x > 60 && x < 72, ground = (x, z) => z < 0 ? 5 : 2, LEVEL = 3.55;
globalThis.__game = undefined; const env = { json: async p => J(p), H: ground, cover: (x, z) => z > 0 ? 3 : 1, free: (x, z, r) => z < -r, low: false }, D = await W.load(env);
async function scene(t, name) {
  const s = D.find(s => s.t === t && (!name || W.flockOf(s.k)?.birds[0]?.way === name) && !s.used) || D.find(s => s.t === t); const q = { ...s, k: 'test-' + t + name, x: 0, z: t === 'g' ? -40 : t === 'w' ? 6 : 30, b: [0, 1] };
  // the game's collider and ground, as far as the flocks ask for them; no water mesh is there, so the surface comes from H
  globalThis.__game = { streamer: { collider: { roadAt: x => bridge(x) ? 12 : -Infinity, hits: () => false } } }; const e = { ...env, H: (x, z) => z > 0 && t !== 'g' ? LEVEL : ground(x, z) };
  const out = { far: sculpt(), near: sculpt() }; for (const _ of W.build(q, e, out)); globalThis.__game = undefined; return [W.flockOf(q.k), e];
}
for (const t of ['r', 'd', 'w', 'c']) {
  const [g, e] = await scene(t, ''); assert.ok(g.birds.length > 0 && g.zones.length > 1 && g.paths.size > 0, `${t}: ${g.zones.length} places, ${g.paths.size} ways`); let who = [500, LEVEL, 0, 1, 1];
  const mind = createBirds({ ok: (b, x, z) => b.perch ? b.by : z > 1 ? LEVEL - b.dip : null, threats: () => [who] }, rnd); mind.init(g); const at = g.birds.map(b => [b.x, b.y, b.z]), low = g.birds.map(b => Math.min(b.y, LEVEL)), fid = g.birds[0].W.fid, R = new Float32Array(ROWS * MAXB * 4);
  const run = (s, f) => { for (let i = 0; i < s * 60; i++) { mind.step([g], 1 / 60); f?.(i / 60); g.birds.forEach((b, i) => { write(R, i, b, 0, 0, 0); assert.ok(b.y > low[i] - .5 && b.y < 16 && Number.isFinite(b.yaw + b.pitch + b.flap + b.hy), `${t} ${b.way} at ${b.y}`); }); assert.ok(R.every(Number.isFinite)); } };
  run(30); g.birds.forEach((b, i) => assert.ok(Math.hypot(b.x - at[i][0], b.z - at[i][2]) < 7 && b.st === 'calm', `${t}: ${b.way} strayed or fled without reason`));
  const b0 = g.birds[0]; for (let d = 60; d > fid + 3; d--) { who = [b0.x, LEVEL, b0.z - d, 1, 1]; run(.1); if (g.birds.some(b => b.st !== 'calm')) break; } // comes closer, on foot
  who = [b0.x, LEVEL, b0.z - fid * .6, 1, 1]; let most = 0, through = 0; run(3, () => { most = Math.max(most, g.birds.filter(b => b.st === 'fly').length); });
  who = [500, 0, 0, 0, 1]; run(14, () => { for (const b of g.birds) if (bridge(b.x)) through++; }); assert.ok(most > 0, `${t}: nobody took off`); assert.ok(g.birds.every(b => b.st !== 'fly'), t + ': still in the air'); assert.equal(through, 0, t + ': through the bridge');
  const gone = g.birds.filter((b, i) => b.zone && Math.hypot(b.x - at[i][0], b.z - at[i][2]) > 15); assert.ok(gone.length > 0, t + ' stayed'); for (const b of gone) assert.ok(b.z > 0 && b.f < .1, `${t}: ${b.way} landed at ${b.z}`);
  run(240); assert.ok(g.birds.every((b, i) => b.zone === 0 && Math.hypot(b.x - at[i][0], b.y - at[i][1], b.z - at[i][2]) < 12), t + ': not home again');
  console.log(`[PASS] ${t} ${b0.way}: ${g.birds.length} birds, ${g.zones.length} places, ${most} in the air at once, ${gone.length} settled elsewhere and came home`);
}
{ // gulls on the rail of a terminal, which is solid itself: they can leave over open water, never back over the terminal
  const s = D.find(s => s.t === 'p' && s.pier.shore), P = s.pier, inside = (x, z, r) => Math.abs((x - P.c[0]) * P.u[0] + (z - P.c[1]) * P.u[1]) < P.hl + 2.5 + r && Math.abs((z - P.c[1]) * P.u[0] - (x - P.c[0]) * P.u[1]) < P.hw + 2.5 + r;
  globalThis.__game = { streamer: { collider: { roadAt: () => -Infinity, hits: (p, r) => inside(p.x, p.z, r) } } }; for (const _ of W.build(s, { ...env, H: () => LEVEL, cover: () => 3 }, { far: sculpt(), near: sculpt() })); globalThis.__game = undefined;
  const g = W.flockOf(s.k), from = [...g.paths].filter(([k]) => k.startsWith('0>')); assert.equal(g.birds[0].way, 'gull'); assert.ok(from.length > 1, `${from.length} ways off the rail`);
  let who = [1e4, 0, 0, 0, 1]; const mind = createBirds({ ok: b => b.by, threats: () => [who] }, rnd); mind.init(g); const c = g.birds[g.birds.length >> 1]; let over = 0, up = 0;
  who = [c.x - (g.x0 - P.c[0]) / 34 * 3, c.y - 1.8, c.z - (g.z0 - P.c[1]) / 34 * 3, 1, 1]; for (let i = 0; i < 900; i++) { mind.step([g], 1 / 60); for (const b of g.birds) if (b.st === 'fly') { up++; if (inside(b.x, b.z, -1.5)) over++; } } assert.ok(up > 0 && !over, `gulls: ${up} up, ${over} over the terminal`); assert.ok(g.birds.every(b => b.zone && Math.abs(b.y - LEVEL) < .2));
  console.log(`[PASS] ${g.birds.length} gulls leave the rail by ${from.length} ways and settle on the water`);
}
{ // lawn: every kind flies up within its distance and lands on the grass
  const ways = new Set(); for (const s of D.filter(s => s.t === 'g')) { globalThis.__game = { streamer: { collider: { roadAt: () => -Infinity, hits: () => false } } }; const e = { ...env, H: () => 5, cover: () => 1, free: () => true }; for (const _ of W.build(s, e, { far: sculpt(), near: sculpt() })); globalThis.__game = undefined; const g = W.flockOf(s.k), w = g?.birds[0]?.way; if (!w || ways.has(w)) continue; ways.add(w);
    let who = [1e4, 5, 0, 0, 1]; const mind = createBirds({ ok: () => 5, threats: () => [who] }, rnd); mind.init(g); const go = s => { for (let i = 0; i < s * 60; i++) { mind.step([g], 1 / 60); for (const b of g.birds) assert.ok(b.y - b.sink > 4.98, `${w} in the ground`); } };
    go(20); assert.ok(g.birds.every(b => b.st === 'calm')); const b = g.birds[0]; who = [b.x + WAYS[w].fid * .7, 5, b.z, 1, 1]; go(1.5); const n = g.birds.filter(b => b.st === 'fly').length; assert.ok(n > (WAYS[w].bunch ? g.birds.length * .8 : 0), `${w}: ${n} of ${g.birds.length} flew`); who = [1e4, 5, 0, 0, 1]; go(12); assert.ok(g.birds.every(b => b.st !== 'fly' && Math.abs(b.y - 5) < .05), w + ' not down');
    console.log(`[PASS] ${w}: ${n} of ${g.birds.length} up and down again`); }
  assert.equal(ways.size, 3);
}
{ // time: 96 birds, calm and in the air
  const L = [...D.filter(s => s.t === 'r')].map(s => { for (const _ of W.build(s, { ...env, H: () => 3.55, cover: () => 3 }, { far: sculpt(), near: sculpt() })); return W.flockOf(s.k); }).filter(Boolean).slice(0, 5), n = L.reduce((a, g) => a + g.birds.length, 0), mind = createBirds({ ok: () => 3.55, threats: () => [] }, rnd), R = new Float32Array(ROWS * MAXB * 4); L.forEach(g => mind.init(g));
  const time = () => { const t = performance.now(); for (let i = 0; i < 3000; i++) { mind.step(L, 1 / 60, { x: L[0].x, z: L[0].z }); let id = 0; for (const g of L) for (const b of g.birds) if (id < MAXB) write(R, id++, b, 0, 0, 0); } return (performance.now() - t) / 3000; }; time(); const ms = time(); assert.ok(ms < .3, ms + ' ms'); console.log(`[PASS] ${n} birds take ${ms.toFixed(3)} ms a frame; at most ${CAPT} triangles`);
}

// Simulate moving inland and replacing a world while its old visit closes.
{
  const game = () => ({
    scene: new THREE.Scene(),
    streamer: { collider: { roadAt: () => -Infinity, hits: () => false } }
  });
  function visit() {
    const owner = game(), ctrl = new AbortController();
    globalThis.__game = owner;
    const e = { ...env, THREE, signal: ctrl.signal };
    const lawn = { ...D.find(s => s.t === 'g'), x: 0, z: -40, k: 'lawn', b: [0, 1] };
    const look = x => W.sites([lawn], x, -40, W.R, e);
    const draw = () => {
      look(0);
      for (const _ of W.build(lawn, e, { far: sculpt(), near: sculpt() }));
      look(0);
      return owner.scene.userData.birds.pool;
    };
    return { owner, ctrl, look, draw };
  }
  const first = visit(), assets = first.draw();
  const bytes = Object.values(assets.geo.attributes).reduce((n,a) => n+a.array.byteLength, assets.D.byteLength);
  let freed = 0;
  for (const part of [assets.geo, assets.tex, assets.mesh.material]) part.addEventListener('dispose', () => freed++);
  first.look(600);
  assert.equal(assets.mesh.parent, null);
  assert.equal(first.draw(), assets, 'local reentry keeps its buffers');
  const next = visit(), replacement = next.draw();
  assert.equal(freed, 3);
  assert.notEqual(assets, replacement);
  assert.equal(first.owner.scene.userData.birds, undefined);
  first.ctrl.abort();
  assert.equal(next.owner.scene.userData.birds.pool, replacement);
  assert.deepEqual(first.look(0), []);
  next.ctrl.abort();
  assert.equal(next.owner.scene.userData.birds, undefined);
  assert.equal(replacement.mesh.parent, null);
  assert.equal(W.flockOf('lawn'), undefined);
  globalThis.__game = undefined;
  console.log('[PASS] Replacement world releases the old water flock and buffers', bytes);
}
