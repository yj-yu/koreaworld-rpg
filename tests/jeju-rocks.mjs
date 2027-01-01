// Jeju's famous rocks: ground, rock mesh and visitor ways fit each other (Seongsan Ilchulbong, Yongduam)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { IL, YD, DECK, rim, top, foot, wall, bowl, ilchul, paint, near } from '../public/nature/jeju-ground.js';
import * as sites from '../public/nature/jeju-sites.js';
import { sculpt } from '../public/nature/kit.js';

const src = readFileSync(new URL('../public/nature/jeju-rocks.js', import.meta.url), 'utf8').replace("'./jeju-ground.js'", `'${new URL('../public/nature/jeju-ground.js', import.meta.url)}'`).replace("'./kit.js'", `'${new URL('../public/nature/kit.js', import.meta.url)}'`);
const { SITES } = await import('data:text/javascript,' + encodeURIComponent(src + '\nexport { SITES };'));
const run = g => { let r; do r = g.next(); while (!r.done); return r.value; };
const at = (b, r) => [IL.x + Math.sin(b * Math.PI / 180) * r, IL.z - Math.cos(b * Math.PI / 180) * r];

// a tuff ring: a bowl far below the crown, cliffs to the sea, a grass slope to the town
for (let b = 0; b < 360; b += 10) {
  assert(top(b) > 100 && top(b) < 185, `crown height at ${b}`); assert(bowl(rim(b) * .3, b) < top(b) - 20, `bowl at ${b}`);
  if (wall(b) > .99) { const [x, z] = at(b, foot(b) - 3); assert(ilchul(x, z, 60) < 25, `cliff foot at ${b}`); }
}
assert.equal(ilchul(DECK.x, DECK.z, 0), DECK.y);
assert.equal(ilchul(IL.x + IL.r + 5, IL.z, 12.5), 12.5, 'ground outside stays');

// only the tiles of the two places change
let tiles = 0; for (let x = -60; x < 20; x++) for (let z = 440; z < 480; z++) tiles += near(x, z); assert(tiles >= 2 && tiles <= 10);
for (const p of [IL, YD]) for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) assert(near(Math.floor((p.x + a * p.r * .7) / 1000), Math.floor((p.z + b * p.r * .7) / 1000)), 'tile of a place is painted');
const n = 105, h = new Float32Array(n * n).fill(9), c = new Uint8Array(n * n).fill(1); paint(-42020, 448980, n, 10, h, c);
const Y = Math.round((YD.z - 448980) / 10) * n + Math.round((YD.x + 42020) / 10); assert(h[Y] < 2.6 && c[Y] === 12); assert(h[0] === 9 && c[0] === 1);

// canola: yellow around the new year, gone in summer, a wide card in every fourth cell stays inside the pool
const { canolaSeason, cells } = await import('../public/nature/canola-field.js'), K = cells();
assert(canolaSeason(357).bloom === 1 && canolaSeason(20).bloom === 1 && canolaSeason(200).h === 0 && canolaSeason(300).bloom === 0); assert(K.length > 2500 && K.filter(k => k[2]).length < 3000, `${K.length} cells`);

// meshes: closed enough, finite, inside the budget of one place
for (const q of SITES) {
  const H = q.k === 'ilchul' ? (x, z) => ilchul(x, z, 5) : () => 1.5; assert(q.ready(H));
  for (const [k, d] of [['far', run(q.far())], ['near', run(q.near(H))]]) {
    assert(d.i.length / 3 < (k === 'far' ? 9000 : 18000), `${q.k} ${k} ${d.i.length / 3} triangles`); assert(d.p.every(Number.isFinite));
    assert(d.i.every(i => i < d.p.length / 3));
  }
}
const dragon = run(SITES.find(q => q.k === 'yongduam').far()); let hi = 0; for (let i = 1; i < dragon.p.length; i += 3) hi = Math.max(hi, dragon.p[i]); assert(hi > 10 && hi < 15, `dragon ${hi} m`);

// falls: small, in front of the model's own water, down to the pool
const { FALLS, shape } = await import('../public/nature/jeju-falls.js'); for (const f of FALLS) { const s = shape(f); assert(s.I.length / 3 < 700 && s.P.every(Number.isFinite)); assert(s.I.every(i => i < s.P.length / 3) && f.at(0, 0)[1] > f.at(0, 1)[1] + 17); }

// Each Seogwipo stream follows its landmark and releases its geometry on departure.
{
  const THREE = await import('three');
  const { createJejuFalls, seasonalFlow } = await import('../public/nature/jeju-falls.js');
  const levels = Array.from({ length: 366 }, (_, i) => seasonalFlow(i));
  assert(levels.every(x => x > .7 && x <= 1));
  assert(Math.abs(levels[365] - levels[0]) < .002);
  assert(levels[228] > levels[15] + .15);
  const jungmun = FALLS.find(f => f.id === 'waterfall-seogwipo-cheonjeyeon');
  assert(jungmun);
  assert.equal(jungmun.at(0, 0)[1], 18.25);
  assert(Math.abs(jungmun.at(0, 1)[1] - .15) < 1e-6);
  for (const side of [-1, 0, 1]) {
    const [x, , z] = jungmun.at(side, 1);
    const [cx, , cz, rx, rz] = jungmun.foot;
    assert(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1, 'water reaches foam');
  }
  const old = globalThis.__game;
  const scene = new THREE.Scene();
  const falls = createJejuFalls({ THREE }, scene);
  const entries = FALLS.map(({ id, x, z }) => {
    const nearObj = new THREE.Group();
    nearObj.position.set(x, 20, z);
    nearObj.add(new THREE.Group());
    return { id, x, z, nearObj };
  });
  try {
    globalThis.__game = { landmarks: { entries }, weather: { rain: 0 } };
    for (const { id, x, z, nearObj } of entries) {
      falls.tick(x, z);
      const mesh = falls.live.get(id);
      assert.equal(scene.children.length, 1);
      assert(mesh.visible && mesh.matrix.equals(nearObj.matrixWorld));
      const shader = { vertexShader: '', fragmentShader: '', uniforms: {} };
      mesh.material.onBeforeCompile(shader);
      const dry = shader.uniforms.uFalFlow.value;
      globalThis.__game.weather.rain = 1;
      falls.tick(x, z);
      assert(Math.abs(shader.uniforms.uFalFlow.value - dry - .2) < 1e-8);
      globalThis.__game.weather.rain = 0;
      globalThis.__game.landmarks.entries = entries.filter(entry => entry.id !== id);
      falls.tick(x, z);
      assert(!mesh.visible);
      globalThis.__game.landmarks.entries = entries;
      nearObj.visible = false;
      falls.tick(x, z);
      assert(!mesh.visible);
      nearObj.visible = true;
      falls.tick(x + 440, z);
      assert(!mesh.visible);
      falls.tick(x, z);
      assert.equal(falls.live.get(id), mesh);
      assert(mesh.visible);
      let freed = 0;
      mesh.geometry.addEventListener('dispose', () => freed++);
      falls.tick(0, 0);
      assert.equal(freed, 1);
      assert.equal(scene.children.length, 0);
      assert.equal(falls.live.size, 0);
    }
  } finally {
    falls.dispose();
    if (old === undefined) delete globalThis.__game;
    else globalThis.__game = old;
  }
}

// palms: two rows along a wide road, only at the named places
const { palmy, PALMS } = await import('../public/nature/jeju-places.js'), { along, shape: palm } = await import('../public/nature/jeju-palms.js'), A = along({ w: 14, pts: [[0, 0], [0, 50], [0, 140]] });
assert.equal(A.length, 20); assert(A.every(p => Math.abs(Math.abs(p[0]) - 8.35) < 1e-6)); assert(palmy(...PALMS[0]) && !palmy(IL.x, IL.z) && !palmy(0, 0)); assert(palm().I.length / 3 * 80 <= 20000);

// Palms use a crown of fixed size on an 8 to 13 metre trunk.
{
  const T = await import('three'), { createPalms } = await import('../public/nature/jeju-palms.js');
  const scene = new T.Scene(), [x, z] = PALMS[0], saved = globalThis.__game;
  const cam = new T.PerspectiveCamera(60, 1.6, .1, 1200), before = scene.onBeforeRender;
  const gl = { isWebGLRenderer: true }, road = { c: 1, w: 14, pts: [[x, z - 295], [x, z + 295]] };
  globalThis.__game = { camera: cam, streamer: { roadWaysAround: () => [road], collider: { kindAt: () => 0, hits: () => false } } };
  const layer = createPalms({ THREE: T, cover: () => 0, H: () => 0, road: () => false }, scene);
  try {
    layer.tick(x, z, () => true);
    const m = layer.mesh, full = m.instanceMatrix, n = m.count;
    assert.equal(n, 80);
    cam.position.set(x, 6, z);
    let least = n;
    for (let i = 0; i < 24; i++) {
      cam.rotation.y = i * Math.PI / 12; cam.updateMatrixWorld();
      scene.onBeforeRender(gl, scene, cam);
      m.geometry.attributes._cull0?.onUploadCallback();
      m.onBeforeRender(gl, scene, cam);
      least = Math.min(least, m.count);
      m.onAfterRender();
      assert.equal(m.instanceMatrix, full);
      assert.equal(m.count, n);
    }
    assert.ok(least < n);
    layer.tick(0, 0, () => true);
    assert.equal(m.parent, null);
  } finally {
    layer.dispose();
    if (saved === undefined) delete globalThis.__game;
    else globalThis.__game = saved;
  }
  assert.equal(scene.onBeforeRender, before);
}

// fields: the same wall is found from any side, pieces stay short, groves mostly in the south
const F = await import('../public/nature/jeju-fields.js'), key = l => l.map(v => v.toFixed(2)).join(), near1 = new Set([...F.lines(100, 100, 200)].map(key)), near2 = [...F.lines(160, 60, 60)].map(key);
assert(near2.every(k => near1.has(k))); assert([...F.lines(0, 0, 300)].every(l => Math.hypot(l[2] - l[0], l[3] - l[1]) < 110)); assert(F.ripe(357) === 1 && F.ripe(150) === 0);

// the game hands out a short three.js: a class that is not on its list only fails in the browser
const NS = await import('../src/three-ns.js'); for (const f of ['jeju-rocks', 'jeju-falls', 'jeju-palms', 'jeju-fields', 'canola-field']) for (const [, n] of readFileSync(new URL(`../public/nature/${f}.js`, import.meta.url), 'utf8').matchAll(/THREE\.([A-Z]\w+)/g)) assert(n in (NS.default || NS) || n in (NS.THREE || {}), `${f}: THREE.${n}`);
const { p: P20, i: I20 } = F.ico(); for (let i = 0; i < 60; i += 3) { const [a, b, c] = [0, 1, 2].map(j => P20.slice(I20[i + j] * 3, I20[i + j] * 3 + 3)), e = b.map((v, k) => v - a[k]), g = c.map((v, k) => v - a[k]), n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]; assert(n[0] * a[0] + n[1] * a[1] + n[2] * a[2] > 0, 'faces look outward'); }

// stairs, deck, gate and terrace: walkable, small
const env = { H: (x, z) => ilchul(x, z, 5), free: () => true, cover: () => 0 };
assert.equal(sites.sites(null, IL.x, 0, 1e5).length, 0); const S = sites.sites(null, IL.x, IL.z, 1e5);
for (const s of S) {
  const o = { far: sculpt(), near: sculpt(), solid() {}, text() {}, paths: 0, path() { o.paths++; } }; run(sites.build(s, env, o)); if (!['umutgae', 'gate', 'canola'].includes(s.t)) assert(o.paths, `${s.k} can be walked`);
}
assert(S.length > 15); console.log('jeju-rocks ok');
