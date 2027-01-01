// The mesh of the people of one temple and its visitors: figures.js on the bones of public/visit/rig.js, moved by gait.js. One draw call, none while nobody is
// to be seen, and only the figures between the first and the last who is there are drawn.
// People are moved and posed at BEAT, farther than CLOSE metres at SLOW, all in the same frame: one upload of the bones serves all of them. Who stands still keeps
// the matrices of the last look. The figures are made one in a frame, for a whole crew at once would hold the picture.
import { puppet, shapes } from '../../visit/rig.js';
import { BONES, monk } from './figures.js';
import { calm, handwork, knock, sweep, visit } from './gait.js';

const REACH = 220;
const CLOSE = 40;
export const BEAT = .04; // seconds: every third frame at 60, every second at 30
export const SLOW = .14;
const LOOK = .25; // seconds between two looks at the ground under somebody who walks
const STILL = .004; // metres and radians that no longer count
// those who are about at the same time stand next to each other in the mesh
const ORDER = ['kitchen', 'sweep', 'visitor', 'guest', 'file', 'bell', 'round'];

/** Corners that are alike are kept once, which leaves about a third of them. bone: added to the bones of the figure */
function weld(geo, bone) {
  const count = geo.attributes.position.count;
  const parts = Object.entries(geo.attributes).map(([name, a]) => ({ name, a, size: a.itemSize, from: a.array }));
  const ids = new Map();
  const [index, kept] = [new Uint32Array(count), []];
  for (let i = 0; i < count; i++) {
    let key = '';
    for (const { name, size, from } of parts) if (name !== 'skinWeight') for (let k = 0; k < (name === 'skinIndex' ? 1 : size); k++) key += from[i * size + k] + ',';
    let id = ids.get(key);
    if (id === undefined) { ids.set(key, id = kept.length); kept.push(i); }
    index[i] = id;
  }
  const arrays = {};
  for (const { name, size, from } of parts) {
    const to = arrays[name] = new from.constructor(kept.length * size);
    kept.forEach((i, j) => { for (let k = 0; k < size; k++) to[j * size + k] = from[i * size + k]; });
    if (name === 'skinIndex') for (let j = 0; j < to.length; j += 4) to[j] += bone;
  }
  return { arrays, index, count: kept.length };
}

/** The figures as one geometry. first: where each begins in the index */
function join(THREE, made, like, first) {
  const geo = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(like.attributes)) {
    const all = new a.array.constructor(made.reduce((n, m) => n + m.arrays[name].length, 0));
    let at = 0;
    for (const m of made) { all.set(m.arrays[name], at); at += m.arrays[name].length; }
    geo.setAttribute(name, new THREE.BufferAttribute(all, a.itemSize, a.normalized));
  }
  const corners = made.reduce((n, m) => n + m.count, 0);
  const index = new (corners < 65536 ? Uint16Array : Uint32Array)(made.reduce((n, m) => n + m.index.length, 0));
  let [at, base] = [0, 0];
  for (const m of made) {
    first.push(at);
    for (const i of m.index) index[at++] = base + i;
    base += m.count;
  }
  first.push(at);
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  return geo;
}

/** folk: the visitors of folk.js */
export function createMonks(THREE, scene, place, groups, { winter, low, ground, folk = [] }) {
  const all = [];
  for (const g of groups) for (const w of g.walkers) all.push({ what: g.what, robe: g.dress === 'robe', look: g, w });
  for (const w of folk) all.push({ what: w.guest ? 'guest' : 'visitor', look: { dress: w.guest ? 'guest' : 'visitor', tool: 'phone' }, w });
  all.sort((a, b) => ORDER.indexOf(a.what) - ORDER.indexOf(b.what));
  all.forEach((m, i) => Object.assign(m, { i, y: 0, goal: 0, high: 0, x: 0, z: 0, face: 0, wait: 0, since: 0, on: false, rest: false }));
  const base = ground(place.x, place.z);
  const first = [];
  const at = { x: 0, z: 0, face: 0, going: false, there: false, step: 0, gest: '', rest: 0, long: 1, sits: false }; // one of them in the frame of the mesh
  let made = [];
  let like = null;
  let rig = null;
  let [close, far] = [0, 0]; // seconds since the last look at those
  let [low0, high0] = [-1, -1];
  let seen = 0;

  function make() {
    const m = all[made.length];
    const T = shapes(THREE);
    monk(T, 0, m.i * 7 + place.x, { dress: m.look.dress, tool: m.look.tool, winter, low, sect: place.sect || 'jogye', seated: m.w.sits });
    const geo = T.finish(false);
    made.push(weld(geo, m.i * BONES));
    like ||= geo;
    if (made.length < all.length) return;
    const geometry = join(THREE, made, like, first);
    rig = puppet(THREE, { finish: () => geometry }, all.length * BONES, { name: 'temple-monks', x: place.x, y: base, z: place.z, reach: REACH });
    made = like = null;
    rig.mesh.visible = false;
    scene.add(rig.mesh);
  }
  function pose(m, dt, t, since, snow) {
    const { w, what } = m;
    w.turn(dt);
    if (!m.on || (w.going && (m.wait -= dt) < 0)) {
      m.wait = LOOK;
      m.high = w.sits ? w.level : ground(w.x, w.z, m.on ? m.high : undefined);
      m.goal = m.high - base;
      if (!m.on) m.y = m.goal;
    }
    const before = m.y;
    const moved = Math.abs(m.x - w.x) + Math.abs(m.z - w.z) + Math.abs(m.face - w.face);
    m.y += (m.goal - m.y) * Math.min(1, dt * 9);
    m.x = w.x;
    m.z = w.z;
    m.face = w.face;
    const busy = w.going || w.rest > 0 || what === 'round' || (w.there && (what === 'sweep' || what === 'kitchen'));
    const still = m.on && !busy && moved + Math.abs(m.y - before) < STILL;
    m.on = true;
    if (still && m.rest) return false;
    m.rest = still;
    at.x = w.x - place.x;
    at.z = w.z - place.z;
    at.face = w.face;
    at.going = w.going;
    at.there = w.there;
    at.step = w.step;
    const b = m.i * BONES;
    if (what === 'visitor' || what === 'guest') {
      at.gest = w.gest;
      at.rest = w.rest;
      at.long = w.long;
      at.sits = w.sits;
      visit(rig, b, m.i, at, m.y);
    } else if (what === 'round') knock(rig, b, m.i, at, m.y, since);
    else if (what === 'sweep') sweep(rig, b, m.i, at, m.y, t, snow);
    else if (what === 'kitchen' && w.there) handwork(rig, b, m.i, at, m.y, t);
    else calm(rig, b, m.i, at, m.y, m.robe);
    return true;
  }

  return {
    all,
    get rig() { return rig; },
    get seen() { return seen; },
    /** dt: seconds, t: seconds of the pose, since: seconds since the last stroke of the wooden bell, P: the player. Answers whether anything was uploaded */
    step(dt, t, since, snow, P) {
      if (!all.length) return false;
      if (!rig) make();
      close += dt;
      far += dt;
      if (close < BEAT) return false;
      const everybody = far >= SLOW;
      const now = close;
      close = 0;
      if (everybody) far = 0;
      let changed = false;
      let a = -1;
      let b = -1;
      seen = 0;
      for (const m of all) {
        const { w } = m;
        m.since += now;
        if (everybody || (m.on && (w.x - P.x) ** 2 + (w.z - P.z) ** 2 < CLOSE * CLOSE)) {
          const gone = m.since;
          m.since = 0;
          w.move(gone);
          if (rig) {
            if (w.seen) changed = pose(m, gone, t, since, snow) || changed;
            else if (m.on) { rig.hide(m.i * BONES, BONES); m.on = m.rest = false; changed = true; }
          }
        }
        if (m.on) { seen++; if (a < 0) a = m.i; b = m.i; }
      }
      if (a !== low0 || b !== high0) {
        low0 = a;
        high0 = b;
        rig.mesh.visible = a >= 0;
        if (a >= 0) rig.mesh.geometry.setDrawRange(first[a], first[b + 1] - first[a]);
      }
      if (changed) rig.flush();
      return changed;
    },
    dispose() {
      if (!rig) return;
      rig.mesh.removeFromParent();
      rig.mesh.geometry.dispose();
      rig.mat.dispose();
      rig.free();
    },
  };
}
