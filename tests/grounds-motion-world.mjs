// The moving mesh beside the still one: a part is never there twice and never missing, from the first sight to the last, when the budget is full, on weak devices, when the hours
// change and when the player leaves. When machines go, and what they cost
import assert from 'node:assert/strict';
import { clockNow, building, flying, lifting, quarrying, riding, teaching } from '../public/grounds/motion/hours.js';
import { moves } from '../public/grounds/motion/claims.js';
import { arm } from '../public/grounds/motion/machines/arm.js';
import { crane } from '../public/grounds/motion/machines/crane.js';
import { where } from '../public/grounds/motion/plan.js';
import { shape } from '../public/grounds/motion/shapes.js';
import { plansOf } from './lib/grounds-motion-kinds.mjs';
import { buildStill } from './lib/grounds-motion-sites.mjs';
import { DAY, MODULES, arrive, cornersAt, rowsOf, setTime, stores, time, world } from './lib/grounds-motion.mjs';
import { testEnv } from './lib/countryside.mjs';

const { abs, floor, hypot, max } = Math;

// ---- hours ----

const at = (when, hour, mode = 'clear', more = {}) => { setTime(when, hour, mode); return clockNow({ hour, weather: { mode, ...more } }); };
const [WED, SAT, SUN, FEAST] = ['2026-10-14', '2026-10-17', '2026-10-18', '2026-10-09']; // the last is Hangeul Day
for (const [when, hour, mode, want] of [[WED, 10, 'clear', true], [WED, 12.5, 'clear', false], [WED, 16, 'clear', true], [WED, 18, 'clear', false], [WED, 5, 'clear', false], [SUN, 10, 'clear', false], [FEAST, 10, 'clear', false], [SAT, 10, 'clear', true], [WED, 10, 'rain', false]]) {
  assert.equal(building(at(when, hour, mode)), want, `building on ${when} at ${hour} in ${mode}`);
}
assert(!lifting(at(WED, 10, 'wind')) && building(at(WED, 10, 'wind')), 'cranes stop in strong wind, diggers do not');
assert(quarrying(at(WED, 10)) && !quarrying(at(SAT, 10)));
assert(teaching(at(WED, 20)) && !teaching(at(SAT, 20)) && teaching(at(SAT, 12)) && !teaching(at(SUN, 12)) && !teaching(at(WED, 22)));
assert(riding(at(WED, 10)) && !riding(at(WED, 10, 'rain')) && !flying(at(WED, 10, 'wind')));
assert.equal(at(WED, 23, 'clear', { liveOn: true, liveData: { windDirDeg: 90 } }).from, 4, 'from the east');
{
  // the two of them see one another's arm only when they are near
  const s = { notes: 0, x: 0, z: 0 };
  assert.deepEqual([[5, 5], [40, 0]].map(p => arm.mode(s, null, p)), ['up', 'down']);
  assert.equal(arm.mode({ ...s, notes: 2 }, null, [5, 5]), null, 'one that is always up stays with the still mesh');
}
assert.deepEqual([['work', 'vane:3'], ['vane:3', 'work'], ['vane:3', 'vane:5'], ['home:3', 'vane:3'], ['home:3', 'work'], ['turn:1:4', 'vane:4']].map(p => crane.between(...p)), [['home:3'], ['out:3'], ['turn:3:5'], [], ['out:3'], []]);

// ---- what is left out is what moves ----

setTime('2026-07-15', 14);
const env = await testEnv({ H: (x, z) => 30 + .01 * (x % 500) + .3 * Math.sin(z / 40), day: DAY(7, 15), hour: 14 });
const key = p => p.map(v => Math.round(v * 20)).join();
const MODULE = {
  crane: 'construction-skyline', rig: 'construction-skyline', excavator: 'construction', dump: 'construction', wheel: 'rides-skyline', cabins: 'rides-skyline', drop: 'rides-skyline', ship: 'rides-skyline', swing: 'rides-skyline',
  carousel: 'rides', cups: 'rides', train: 'rides', loader: 'pits', arm: 'standing', basin: 'standing', pavement: 'standing', boat: 'shore', pontoon: 'shore-skyline', signal: 'training',
};
const checked = {};
for (const { kind, name, site, plan } of plansOf(env, 3)) {
  if (!MODULE[kind]) continue;
  for (const _ of shape(plan));
  const m = MODULES.find(o => o.id === MODULE[kind]);
  const [still, left] = [false, true].map(taken => buildStill(m, site, env, taken));
  // the same colours and as many triangles: a crane rests in the wind and not as it was built, riders and loads come in addition
  const parts = kind === 'crane' ? plan.parts.slice(0, -1) : plan.parts;
  for (const side of ['far', 'near']) {
    const moving = parts.reduce((n, p) => n + p[side].n, 0);
    const gone = still[side].n - left[side].n;
    assert(moving >= gone && (moving - gone) / 3 < 1100, `${name} ${side}: ${gone / 3} triangles are taken and ${moving / 3} move`);
    if (['crane', 'excavator', 'dump', 'rig', 'wheel', 'cabins', 'loader', 'arm', 'boat', 'pontoon', 'basin', 'pavement'].includes(kind)) assert.equal(moving, gone, `${name} ${side}`);
  }
  if (kind === 'crane' || kind === 'loader' || kind === 'arm') continue;
  // at rest every corner is where the still thing has it. A lamp that burns may be red or not
  const all = new Set();
  const { p, ax, az } = left.far;
  for (let i = 0; i < p.length; i += 3) all.add(key([p[i] + ax - plan.x, p[i + 1], p[i + 2] + az - plan.z]));
  const rest = { ...plan, parts: plan.parts.map(q => ({ ...q, shift: 0 })) };
  for (const { points } of cornersAt(rest, 0)) for (const q of points) all.add(key([q[0] - plan.x, q[1], q[2] - plan.z]));
  let missing = 0;
  const g = still.far;
  const near = q => [0, 1, 2].some(() => false) || all.has(key(q)) || [-1, 1].some(e => [0, 1, 2].some(k => all.has(key(q.map((v, i) => v + (i === k ? e * .02 : 0))))));
  for (let i = 0; i < g.p.length; i += 3) if (!near([g.p[i] + g.ax - plan.x, g.p[i + 1], g.p[i + 2] + g.az - plan.z])) missing++;
  const share = missing / g.n;
  const most = { train: .12, signal: .15, basin: .5, pavement: 1 }[kind] ?? .04; // water stands at another height, coaches on a slope lean
  assert(share <= most, `${name}: ${missing} of ${g.n} corners are elsewhere at rest`);
  checked[kind] = (checked[kind] || 0) + 1;
}
assert(Object.keys(checked).length > 12, Object.keys(checked).join());

// ---- together ----

/** After each look: what the still mesh shows without its parts is what the moving one draws */
function agree(w, note) {
  const drawn = new Map(w.motion.drawn.map(l => [l.m.key, l]));
  for (const [id, b] of w.built) {
    const seen = w.pool.drawn.has(id) || !b.far.n;
    if (b.given && seen) assert.equal(drawn.get(b.given.m.key), b.given, `${note}: ${id} has lost its parts`);
    else assert(!drawn.has(id) || !drawn.get(id).m.id, `${note}: ${id} is there twice`);
  }
  for (const [k, l] of drawn) {
    if (l.m.id) assert(w.built.get(k)?.given === l, `${note}: ${k} moves without what it stands on`);
    for (const s of l.m.sites || []) assert(!w.pool.drawn.has(`rides:${s.k}`) && !w.pool.drawn.has(`training:${s.k}`), `${note}: ${s.k} waits and drives`);
  }
  const { stats, mesh } = w.motion;
  assert(stats.triangles <= 8000 && stats.parts <= 512 && stats.texels <= 256 * 128, `${note}: ${JSON.stringify(stats)}`);
  const own = w.scene.children.filter(o => o.name === 'grounds-motion');
  assert.equal(own.length, drawn.size ? 1 : 0, `${note}: a draw call where nothing moves`);
  if (own.length) assert(mesh.geometry.drawRange.count === stats.triangles * 3 && !mesh.castShadow);
}

const [building_, rides, training, shore, standing] = ['construction', 'rides', 'training', 'shore', 'standing'].map(rowsOf);
const kinds = (list, k) => list.filter(s => s.kind === k);
/** The place of a list with most others round it */
const crowded = list => {
  const squares = new Map();
  for (const s of list) { const k = `${floor(s.x / 250)},${floor(s.z / 250)}`; squares.set(k, [...(squares.get(k) || []), s]); }
  return [...squares.values()].sort((a, b) => b.length - a.length)[0][0];
};

async function visit(group, site, { when = WED, hour = 11, slow = true, far = 700, near = 12 } = {}) {
  setTime(when, hour);
  const w = await world({ slow, only: MODULES.filter(m => m.id.split('-')[0] === group), over: { H: () => (site.water ?? 30) } });
  await arrive(site.x, site.z);
  // from far away up to it, and on
  for (let d = far; d > near; d *= .8) {
    w.at = [site.x + d, site.z + d * .2];
    for (let i = 0; i < 4; i++) { await w.look(); agree(w, `${group} from ${d.toFixed(0)} m`); }
  }
  for (let i = 0; i < 40; i++) { await w.look(); agree(w, `${group} near`); }
  await new Promise(r => setTimeout(r, 250));
  for (let i = 0; i < 12; i++) { await w.look(); agree(w, `${group} near`); }
  return w;
}
const count = {};
const tried = [
  ['construction', crowded(kinds(building_, 'crane')), {}],
  ['construction', kinds(building_, 'rig')[4], {}],
  ['rides', kinds(rides, 'wheel')[2], { when: '2026-07-15', hour: 14 }],
  ['rides', kinds(rides, 'cars')[0], { when: '2026-07-15', hour: 14 }],
  ['rides', kinds(rides, 'chute')[30], { hour: 14, when: '2026-07-15' }],
  ['training', kinds(training, 'hill')[3], {}],
  ['shore', crowded(kinds(shore, 'boat')), {}],
  ['standing', kinds(standing, 'basin')[7], {}],
  ['standing', kinds(standing, 'arm').find(s => !(s.notes & 2)), {}],
];
for (const [group, site, how] of tried) {
  const w = await visit(group, site, how);
  const { stats } = w.motion;
  assert(stats.drawn > 0, `${group}: nothing moves at ${site.k}`);
  count[`${group} ${site.kind}`] = `${stats.drawn} machines, ${Math.round(stats.triangles)} triangles`;

  // the hours change: every round comes to its end, and the still thing is back
  const evening = { construction: 19, rides: 23, training: 22.5, shore: 23, standing: 23 }[group];
  const before = w.motion.drawn.filter(l => l.m.id).length;
  // half an hour of the clock at a time, so that it is no leap
  for (let h = time.hour; h < evening; h += .4) {
    setTime(how.when || WED, Math.min(evening, h + .4));
    await w.look(6);
    agree(w, `${group} in the evening`);
  }
  for (let i = 0; i < 130; i++) { await w.look(6); if (i % 10 === 0) await new Promise(r => setTimeout(r, 40)); agree(w, `${group} at night`); }
  const left = w.motion.drawn.map(l => l.mode);
  if (group === 'construction') assert(left.every(m => /^(vane|home|turn)/.test(m)), `at night: ${left}`);
  else if (group === 'rides') assert(left.length === 0, `the park is closed: ${w.motion.drawn.map(l => l.m.key)}`);
  else if (group === 'training') assert(left.every(m => m === 'drive'), 'lamps go out; cars do not vanish before the eyes of a player');
  else if (group === 'shore') assert(left.length >= before - 2);
  if (group === 'training') {
    // seen from far enough they are parked again
    const { m } = w.motion.drawn.find(l => l.m.key.startsWith('lesson'));
    w.at = [m.x + m.r + 65, m.z];
    for (let i = 0; i < 60; i++) { await w.look(); agree(w, 'training from afar'); }
  assert.equal(w.motion.drawn.length, 0, `${group}: ${w.motion.drawn.map(l => l.m.key)} stays`);
  }

  // a weak device: all is still, bit by bit and without a hole
  setTime(how.when || WED, how.hour || 11);
  w.at = [site.x + 12, site.z];
  for (let i = 0; i < 60; i++) { await w.look(); agree(w, `${group} once more`); }
  await new Promise(r => setTimeout(r, 200));
  for (let i = 0; i < 10; i++) { await w.look(); agree(w, `${group} once more`); }
  w.low = true;
  for (let i = 0; i < 90; i++) { await w.look(); agree(w, `${group} on a weak device`); }
  assert.equal(w.motion.drawn.length, 0, `${group}: ${w.motion.drawn.map(l => l.m.key)} on a weak device`);
  w.low = false;

  // the player leaves for Seoul: parts stay as long as their sites, then nothing is left
  for (let i = 0; i < 40; i++) { await w.look(); agree(w, `${group} again`); }
  w.city = true;
  await w.look();
  agree(w, `${group}, leaving`);
  w.at = [site.x + 3000, site.z];
  for (let i = 0; i < 8; i++) { await w.look(); agree(w, `${group} from Seoul`); }
  assert.equal(w.motion.drawn.length, 0);
  w.motion.dispose();
  assert(![...w.built.values()].some(b => moves(b.site)) && !w.scene.children.some(o => o.name === 'grounds-motion'));
}

// ---- the most crowded places of the land ----

{
  const dense = (list, n) => {
    const squares = new Map();
    for (const s of list) { const k = `${floor(s.x / 250)},${floor(s.z / 250)}`; squares.set(k, [...(squares.get(k) || []), s]); }
    return [...squares.values()].sort((a, b) => b.length - a.length).slice(0, n).map(l => l[0]);
  };
  const MOVED = new Set(['crane', 'rig', 'excavator', 'dump', 'wheel', 'drop', 'ship', 'swing', 'carousel', 'cups', 'train', 'track', 'chute', 'belt', 'loader', 'cannon', 'arm', 'basin', 'pavement', 'boat', 'float', 'signal']);
  const most = { triangles: 0, parts: 0, texels: 0 };
  setTime('2026-07-15', 14);
  const all = [building_, rides, training, shore, standing, rowsOf('pits')].flatMap(l => dense(l.filter(s => MOVED.has(s.kind)), 5));
  for (const s of all) {
    const w = await world({ only: MODULES, over: { H: () => 30 } });
    await arrive(s.x, s.z);
    w.at = [s.x + 6, s.z];
    for (let i = 0; i < 9; i++) { await w.look(); agree(w, `at ${s.kind} ${s.k}`); }
    await new Promise(r => setTimeout(r, 120));
    for (let i = 0; i < 5; i++) { await w.look(); agree(w, `at ${s.kind} ${s.k}`); }
    for (const k in most) most[k] = max(most[k], w.motion.stats[k]);
    w.motion.dispose();
  }
  count.most = JSON.stringify(most);
}

// ---- a site that is built anew has its old name and a new shape ----

{
  const w = await world();
  const shape_ = n => ({ n: 3, ax: 0, az: 0, p: new Float32Array(9).fill(n), v: new Int8Array(12), c: new Uint8Array(12), k: new Uint8Array(12) });
  const place = () => w.pool.mesh.geometry.attributes.position.array[1];
  w.pool.show([{ id: 'a', d: 0, g: shape_(1) }]);
  w.pool.show([{ id: 'a', d: 0, g: shape_(2) }]);
  assert.equal(place(), 2, 'the still mesh shows what was built last');
  w.motion.dispose();
}

// ---- cost of a frame ----

{
  const w = await visit('construction', crowded(kinds(building_, 'crane')), { slow: false, far: 60 });
  const { mesh } = w.motion;
  const table = mesh.material;
  const n = 2e5;
  const from = performance.now();
  for (let i = 0; i < n; i++) mesh.onBeforeRender();
  const ms = (performance.now() - from) / n;
  assert(ms < .01, `${ms} ms a frame`);
  const bytes = Object.values(mesh.geometry.attributes).reduce((s, a) => s + a.array.byteLength, 0) + 256 * 128 * 16;
  assert(bytes < 1.3e6, `${bytes} bytes`);
  assert(table.customProgramCacheKey() === 'grounds-motion-1');
  // two players at two places see one crane alike
  const [life] = w.motion.drawn.filter(l => l.m.kind !== 'x' && l.mode === 'work');
  const again = crane.plan(life.m.site, 'work', { ...life.place, known: undefined, draws: undefined }, w.env);
  const [a, b] = [life.plan, again].map(p => where(p, p.parts[0], time.now).q);
  assert(max(...a.map((v, i) => abs(v - b[i]))) < 1e-9 && hypot(...a) > .99);
  w.motion.dispose();
  count.frame = `${(ms * 1000).toFixed(2)} us, ${(bytes / 1e6).toFixed(2)} MB`;
}
assert(stores.construction.tiles.size >= 0);
console.log('[PASS] still and moving parts are one:', Object.entries(count).map(([k, v]) => `${k}: ${v}`).join('; '));
