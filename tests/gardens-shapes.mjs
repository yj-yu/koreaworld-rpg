// Every bed, glasshouse, enclosure and board in every season: built twice alike, small enough for a phone, on the ground, inside its circle, winter bare outdoors
// and green under glass.
import assert from 'node:assert/strict';
import { momentOf } from '../public/retreats/calendar.js';
import { PEN, HOUSE } from '../public/gardens/places.js';
import { PLANTS } from '../public/gardens/plants/species.js';
import { HOUSES, THEMES } from '../public/gardens/plants/themes.js';
import * as beds from '../public/gardens/theme.js';
import * as pens from '../public/gardens/zoo/theme.js';
import { ANIMALS } from '../public/gardens/zoo/species.js';
import { FALL, level, obstacles } from '../public/gardens/zoo/plan.js';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

const env = await testEnv({ day: 200, hour: 11 });
/** Both modules as one: the enclosures have their own */
const moduleOf = piece => (piece.role === 'pen' ? pens : beds);
const garden = { id: 'garden', build: (site, ...a) => moduleOf(site.piece).build(site, ...a), stateOf: (piece, ...a) => moduleOf(piece).stateOf(piece, ...a) };
const data = await beds.load(env);
const all = data.places.all.flatMap(p => (data.places.near(p.x, p.z, 1), p.pieces));
const at = (text, hour) => momentOf(Date.parse(text + 'T09:00+09:00'), { hour });

// far parts are seen from 190 m, near ones from 40 m
const LIMIT = { bed: [1200, 1560], glass: [1150, 360], pen: [920, 400], board: [200, 60], booth: [200, 210] };
const seen = new Map();
const worst = {};
const near0 = piece => ({ ...piece, x: 40, z: 30 }); // near the origin: 32 bit numbers are too coarse for thin things 200 km away
for (const [date, hour, celsius] of [['2026-12-28', 12, -4], ['2027-04-18', 12, 14], ['2027-05-25', 12, 21], ['2027-07-10', 12, 27], ['2027-10-28', 19, 10], ['2027-01-20', 12, 3]]) {
  const t = at(date, hour);
  for (const piece of all) {
    const state = garden.stateOf(piece, t, celsius);
    const what = piece.role === 'bed' ? piece.place.themes[piece.n] : piece.role === 'glass' ? piece.place.houses[piece.n] : piece.role === 'pen' ? piece.place.animals[piece.n] : piece.role;
    const key = `${what}:${state}`;
    if (seen.has(key)) continue;
    const site = { k: key, x: 40, z: 30, r: piece.r, piece: near0(piece), state, line: state };
    const [far, near] = LIMIT[piece.role];
    const built = checkSite(garden, site, env, { far, near, high: 17, deep: 1.7 });
    for (const g of built.shapes) assert(outward(g) > .97, `${key}: normals`);
    for (const [str] of built.texts) assert(str && !/undefined|null|NaN/.test(str), `${key}: ${str}`);
    seen.set(key, built);
    worst[piece.role] = (worst[piece.role] || [0, 0]).map((v, i) => Math.max(v, built.tris[i]));
  }
}
const names = [...seen.keys()].map(k => k.split(':')[0]);
for (const place of data.places.all) for (const name of [...(place.themes || []), ...(place.houses || []), ...(place.animals || [])]) assert(names.includes(name), name);

/** Share of the triangles of a site that are greener than anything else */
function green(built) {
  const { c } = built.shapes[0];
  let n = 0;
  for (let i = 0; i < c.length; i += 12) if (c[i + 1] > c[i] * 1.12 && c[i + 1] > c[i + 2] * 1.12) n++;
  return n / (c.length / 12);
}
const winter = (role, name) => {
  const piece = all.find(p => p.role === role && (p.place.themes?.[p.n] === name || p.place.houses?.[p.n] === name));
  const state = garden.stateOf(piece, at('2026-12-28', 12), -4);
  return buildSite(garden, { piece: near0(piece), state }, env);
};
for (const name of ['장미원', '무궁화원', '단풍나무원', '작약원', '목련원', '수국원', '철쭉원']) assert(green(winter('bed', name)) < .02, `${name} is green at the end of December`);
for (const name of ['동백원', '죽림원', '만병초원']) assert(green(winter('bed', name)) > .15, `${name} keeps its leaves`);
for (const name of Object.keys(HOUSES)) if (all.some(p => p.place.houses?.[p.n] === name)) assert(green(winter('glass', name)) > .12, `${name} is green in winter`);

// a slope: beds follow it, ponds are left out, and the animals' plan and the walls agree about which enclosure can stand
const slope = k => ({ H: x => x * k });
const first = (role, name) => near0(all.find(p => p.role === role && (!name || p.place.themes?.[p.n] === name)));
const tris = (piece, on) => buildSite(garden, { piece, state: garden.stateOf(piece, at('2027-05-25', 12), 20) }, on).tris[0];
const leaning = await testEnv(slope(.15));
assert(tris(first('bed', '장미원'), leaning) > 300);
assert.equal(tris(first('bed', '수생식물원'), leaning), 0, 'no pond on a slope');
for (const k of [.05, .15, .2, .3]) {
  const on = await testEnv(slope(k));
  const pen = first('pen');
  assert.equal(tris(pen, on) > 0, level(on, pen), `an enclosure on a slope of ${k}`);
}
assert(FALL <= 3);

// tables: every plant and theme is used and complete, pieces fit into the circle that the bake keeps free
const used = new Set([...Object.values(THEMES), ...Object.values(HOUSES)].flatMap(t => t.plants));
for (const id of Object.keys(PLANTS)) assert(used.has(id), `${id} grows nowhere`);
for (const id of used) assert(PLANTS[id], id);
assert(Math.hypot(...PEN) < 13 && Math.hypot(...HOUSE) < 8.5);
for (const a of Object.values(ANIMALS)) for (const o of obstacles(a)) assert(Math.abs(o.u) + o.r <= PEN[0] && Math.abs(o.v) + o.r <= PEN[1] + .4);
// all enclosures of a zoo fit into their mesh together: it holds 10,000 triangles on every setting, and what is far is chosen before what is fine
for (const p of data.places.all.filter(q => q.animals)) assert(p.animals.reduce((sum, a) => sum + Math.max(...[...seen].filter(([k]) => k.startsWith(a + ':')).map(([, b]) => b.tris[0])), 0) < 8600, p.name);
assert(pens.OWN && pens.R > 230, 'a fence is seen as far as its animals');
console.log(`gardens shapes: ${seen.size} pieces and states, at most`, JSON.stringify(worst), '[OK]');

// surfaces of the shader: what is packed into a corner comes out again, flowers keep their real size, every hunter is behind wire with a top bent inwards
{
  const { PETALS, RADII, SKIN, flowerBins, packed, unpacked } = await import('../public/nature/surfaces.js');
  for (const bin of [0, 7, 15]) for (const m of [-3.9, 0, 2.5]) { const [b, back] = unpacked(packed(m, bin)); assert(b === bin && Math.abs(back - m) < .002, `${bin} ${m}: ${b} ${back}`); }
  for (const [id, p] of Object.entries(PLANTS)) {
    assert(!p.tint.length || p.form === 'water' || p.form === 'cactus' || p.size >= .03 && p.size <= .16, `${id}: flowers of ${p.size} m`);
    for (const colour of p.tint) { const [petal, more] = flowerBins({ colour, radius: p.size / 2, open: 3 }); assert(PETALS[petal] && RADII[more % 4] < .09 && more < 16); }
  }
  const marks = g => new Set(Array.from({ length: g.n }, (_, i) => g.k[i * 4 + 2]));
  const built = (role, name) => [...seen].find(([k]) => k === name || k.startsWith(name + ':'))[1];
  for (const [name, a] of Object.entries(ANIMALS)) {
    if (a.wall !== 'mesh' || ![...seen.keys()].some(k => k.startsWith(name + ':'))) continue;
    const [far] = built('pen', name).shapes;
    assert(marks(far).has(SKIN.net) && a.high >= 3, name);
    const top = Math.max(...Array.from({ length: far.n }, (_, i) => (far.k[i * 4 + 2] === SKIN.net ? far.p[i * 3 + 1] - env.H(far.p[i * 3], far.p[i * 3 + 2]) : 0)));
    assert(top > a.high + .5, `${name}: wire up to ${top}`);
  }
  assert(marks(built('bed', '장미원:g3').shapes[1]).has(SKIN.shell), 'a loose shell of leaves close by');
  const summer = buildSite(garden, { piece: near0(all.find(p => p.role === 'pen' && p.place.animals[p.n] === 'tiger')), state: '|' }, env);
  assert(marks(summer.shapes[0]).has(SKIN.water), 'the pool is water when it does not freeze');

  const { geometryOf } = await import('../public/gardens/live/panes.js');
  const piece = near0(all.find(p => p.role === 'glass'));
  buildSite(garden, { piece, state: garden.stateOf(piece, at('2026-12-28', 12), 0) }, env);
  const { position, normal } = geometryOf([piece.spot]);
  assert(position.length === normal.length && position.length / 9 < 30 && position.every(Number.isFinite) && normal.every(Number.isFinite));
  console.log('gardens surfaces: flowers, wire, water and panes [OK]');
}

// A direct journey to Seoul or a scene abort calls away(), not an empty sites() tick.
// All of the real glasshouse gardens release their panes and their interaction provider.
{
  const THREE = await import('three');
  const { interruptVisitors } = await import('../public/lib/visitor.js');
  const { pointOf } = await import('../public/gardens/zoo/plan.js');
  const own = await testEnv({ THREE, dayMs: Date.parse('2027-05-26T09:00+09:00'), hour: 12, H: () => 5 });
  const liveData = await beds.load(own);
  const withGlass = liveData.places.all.filter(p => p.houses?.length);
  const scene = new THREE.Scene(), st = { mode: 'walk', pos: new THREE.Vector3() };
  const providers = [], messages = [];
  const previousGame = globalThis.__game;
  globalThis.__game = { scene, st, interact: { register: p => providers.push(p) }, toast: t => messages.push(t), weather: { liveData: { tempC: 16 } } };
  const piecesOf = place => (liveData.places.near(place.x, place.z, 1), place.pieces);
  const scan = (data, piece) => beds.sites(data, piece.x, piece.z, beds.R + 40, own);
  const first = piecesOf(withGlass[0]).find(p => p.role === 'glass');

  try {
    scan(liveData, first);
    const pending = liveData.pending;
    assert.ok(pending);
    beds.away(liveData);
    await pending;
    assert.equal(liveData.live, null, 'an import finished after direct departure');
    scan(liveData, first);
    globalThis.__game.scene = new THREE.Scene();
    await liveData.pending;
    assert.equal(liveData.live, null, 'an import finished in another scene');
    globalThis.__game.scene = scene;

    let stale = null;
    for (const place of withGlass) {
      const pieces = piecesOf(place);
      const glass = pieces.filter(p => p.role === 'glass');
      for (const p of glass) {
        const site = scan(liveData, p).find(s => s.piece === p);
        assert.ok(site, place.name);
        buildSite(garden, site, own);
      }
      await liveData.pending;
      scan(liveData, glass[0]);
      const mesh = scene.getObjectByName('garden-panes');
      assert.ok(mesh, place.name);
      assert.equal(providers.length, 1, 'only one provider when revisiting');
      let disposed = 0;
      mesh.geometry.addEventListener('dispose', () => disposed++);
      mesh.material.addEventListener('dispose', () => disposed++);
      const board = pieces.find(p => p.role === 'board');
      const [x, z] = pointOf(board)(0, 1.2);
      st.pos.set(x, 5, z);
      const offers = () => { const out = []; providers[0].near(x, z, out); return out; };
      const count = messages.length;
      stale?.run();
      assert.equal(messages.length, count, 'no reading from a previous visit');
      const moved = offers()[0];
      st.pos.x += 5;
      moved.run();
      st.pos.x = x;
      const interrupted = offers()[0];
      assert.equal(interrupted.run, moved.run, "reuse the still-current sign action");
      interruptVisitors(st);
      interrupted.run();
      assert.equal(messages.length, count);
      const fresh = offers()[0];
      assert.notEqual(fresh.run, interrupted.run, "a new trip needs its own action");
      fresh.run();
      assert.match(messages.at(-1), new RegExp(place.name));
      assert.equal(messages.length, count + 1);
      stale = offers()[0];
      beds.away(liveData);
      assert.equal(scene.getObjectByName('garden-panes'), undefined, place.name);
      assert.equal(disposed, 2, place.name);
      assert.equal(providers[0].active, null);
      assert.equal(liveData.live.pieces.length, 0);
      assert.equal(offers().length, 0);
      stale.run();
      assert.equal(messages.length, count + 1);
    }

    // Scene/theme reload also uses the original append-only registry, not another closure.
    const reloaded = await beds.load(own);
    scan(reloaded, first);
    await reloaded.pending;
    scan(reloaded, first);
    assert.equal(providers.length, 1);
    beds.sites(reloaded, 0, 0, beds.R, own); // ordinary departure
    assert.equal(providers[0].active, null);
    beds.away(reloaded);
    console.log('gardens lifetime:', withGlass.length, 'actual glasshouse gardens, cancellation and repeat visits [OK]');
  } finally {
    beds.away(liveData);
    if (previousGame === undefined) delete globalThis.__game;
    else globalThis.__game = previousGame;
  }
}
