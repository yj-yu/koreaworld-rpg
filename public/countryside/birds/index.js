// Migratory birds outside Seoul: teal that rise from Yeongam lake after sunset, geese in skeins between roost and rice fields, cranes in families at
// Yeoncheon, whooper swans in Gangjin Bay, spoonbills in Incheon and waders on the flats of Seocheon and Aphae with the tide. Nine other wintering places, Suncheon
// Bay and Cheorwon among them, belong to public/nature/winter-birds.js and are left out here.
// Places, real counts and seasons: public/data/country/birds.json (scripts/bake-country-birds.mjs from data/country-birds/sites.json). Far fewer birds are drawn
// than were counted, see drawnOf() in species.js.
//   species.js  the kinds           calendar.js  season and hours      layout.js  places in a flock        flock.js  what a flock does next
//   motion.js   the way of a flock  shader.js    the birds on the GPU  shapes.js  the bird of 12 triangles  surface.js  ground, lake and sea
// One draw call and at most 9,000 triangles near a site, half on weak devices; elsewhere one look at eight distances and nothing in the scene.
// A frame writes one number for each flock. Twice a second the clock is read; the buffers of the birds are only written when a flock comes into or out of
// close view or its ground is known better.
import { FIELD, ROOST, monthOf, present, awake } from './calendar.js';
import { KINDS, ROUTINE } from './species.js';
import { createFlock, elapsed, middle, relevel, think } from './flock.js';
import { settle } from './surface.js';
import { steps } from './layout.js';
import { corners } from './shapes.js';
import { COLUMNS, ROWS, birdMaterial, writeRow } from './shader.js';
import { sunTimes } from '../../lib/sun-times.js';
import { moment } from '../../nature/tidal-flats.js';
import { tideAt, tidePorts } from '../../nature/tides.js';

const { hypot, min, max, floor, ceil, abs, round } = Math;
export const SEEN = 4000; // metres from the outer flocks of a site
export const MOST = 750; // instances of 12 triangles: one near bird or two far ones
const CLOSE = 320; // metres within which a flock has birds of 12 triangles
const JUMP = 6e5; // ms: a clock that moves more than this between two looks was set
const FLOAT = 1015; // THREE.FloatType, which the game does not ship by name
const SLICE = 2; // ms for putting birds on the ground in one look
const RANGES = [250, 700, 1600]; // the ground is looked at again when a flock comes within these,
const AGAIN = 20; // and every so many seconds within the second, because lakes and fine ground are read bit by bit

/** The birds of a site in a month: one entry for createFlock() per flock. half: weak device */
export function flocksOf(site, month, half) {
  const out = [];
  for (const b of site.birds) {
    const here = present(b.season, month) * (half ? .5 : 1);
    b.flocks.forEach(([n, ax, az, bx, bz], i) => {
      const birds = round(n * here);
      if (birds) out.push({ kind: b.kind, birds, places: [[ax, az], [bx, bz]], wet: b.wet, index: out.length, share: (i + .5) / b.flocks.length });
    });
  }
  return out;
}

/** Shares the instances out: [{ near, count }] for each flock. far: metres to each flock, was: whether it was near before */
export function detail(flocks, far, was, most) {
  const near = flocks.map((_, i) => far[i] < (was[i] ? CLOSE * 1.2 : CLOSE));
  const cost = flocks.reduce((n, f, i) => n + (near[i] ? f.birds : ceil(f.birds / 2)), 0);
  const share = min(1, (most - flocks.length) / cost);
  return flocks.map((f, i) => ({ near: near[i], count: max(1, floor(f.birds * share)) }));
}

export function createCountryBirds(env, scene) {
  const { THREE } = env;
  const stats = { site: '', flocks: 0, birds: 0, triangles: 0 };
  const uniforms = {
    uFlock: { value: null }, uTau: { value: new Float32Array(ROWS) }, uClock: { value: 0 }, uPixel: { value: .0016 }, uFill: { value: new THREE.Color(0) },
  };
  let sites = null;
  let ports = null;
  let asked = false;
  let mesh = null;
  let site = null;
  let flocks = [];
  let shares = [];
  let work = null; // puts birds on the ground, bit by bit
  let clockWas = 0;
  let half = false;

  const seconds = () => performance.now() / 1000;

  function load() {
    asked = true;
    env.json('country/birds.json').then(d => { sites = d.sites; }, () => {});
    tidePorts(env.json)?.then(p => { ports = p; });
  }

  // ---- mesh ----

  function build() {
    const c = corners();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(c.position, 3));
    g.setAttribute('aFar', new THREE.BufferAttribute(c.aFar, 3));
    g.setAttribute('aPart', new THREE.BufferAttribute(c.aPart, 3));
    for (const [name, size] of [['aAir0', 4], ['aAir1', 4], ['aGround0', 4], ['aGround1', 4], ['aFlock', 2]]) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * size), size);
      a.usage = THREE.DynamicDrawUsage;
      g.setAttribute(name, a);
    }
    const t = new THREE.DataTexture(new Float32Array(COLUMNS * ROWS * 4), COLUMNS, ROWS, THREE.RGBAFormat, FLOAT);
    t.minFilter = t.magFilter = THREE.NearestFilter;
    uniforms.uFlock.value = t;
    mesh = new THREE.InstancedMesh(g, birdMaterial(THREE, uniforms), MOST);
    // the places are in the attributes above, every instance itself stands at the middle of the site
    for (let i = 0; i < MOST; i++) mesh.instanceMatrix.array.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], i * 16);
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    mesh.name = 'country-birds';
    mesh.castShadow = mesh.receiveShadow = false;
    mesh.onBeforeRender = (renderer, _, camera) => {
      const now = seconds();
      flocks.forEach((f, i) => { uniforms.uTau.value[i] = elapsed(f, now); });
      uniforms.uClock.value = now % 3600;
      uniforms.uPixel.value = 2 / (camera.projectionMatrix.elements[5] * (renderer.domElement?.height || 800));
    };
  }

  /** Writes the numbers of the flocks. Heights and places are measured from the middle of the site */
  function writeFlocks(resting) {
    flocks.forEach((f, i) => {
      const swims = f.wet.map(w => w && !!f.K.swims);
      const way = { ...f.way, x: f.way.x - site.x, z: f.way.z - site.z };
      writeRow(uniforms.uFlock.value.image.data, i, f.K, way, { back: f.back, swims: f.back ? [swims[1], swims[0]] : swims, step: resting[i] ? 0 : steps(f.K) });
      f.resting = resting[i];
    });
    uniforms.uFlock.value.needsUpdate = true;
  }

  /** Writes the places of the birds: near flocks one bird to an instance, far ones two */
  function writeBirds() {
    const at = mesh.geometry.attributes;
    let k = 0;
    stats.birds = 0;
    flocks.forEach((f, row) => {
      const [a, b] = f.spots;
      if (!a || !b) return;
      const { near, count } = shares[row];
      const put = (twin, i) => {
        at['aAir' + twin].array.set(i < count ? f.air[i] : [0, 0, 0, -1], k * 4);
        if (i < count) at['aGround' + twin].array.set([a[i][0], a[i][1], a[i][2], b[i][2]], k * 4);
      };
      for (let i = 0; i < count; i += near ? 1 : 2, k++) {
        put(0, i);
        put(1, near ? count : i + 1);
        at.aFlock.array.set([row, near ? 1 : 0], k * 2);
      }
      stats.birds += count;
    });
    mesh.count = k;
    for (const name of ['aAir0', 'aAir1', 'aGround0', 'aGround1', 'aFlock']) {
      at[name].clearUpdateRanges();
      at[name].addUpdateRange(0, k * at[name].itemSize);
      at[name].needsUpdate = true;
    }
    stats.triangles = k * mesh.geometry.attributes.position.count / 3;
  }

  // ---- site ----

  function hide() {
    mesh?.removeFromParent();
    site = null;
    work = null;
    flocks = [];
    shares = [];
    stats.site = '';
    stats.flocks = stats.birds = stats.triangles = 0;
  }

  function show(s, groups) {
    hide();
    site = s;
    flocks = groups.map(createFlock);
    stats.site = s.name;
    stats.flocks = flocks.length;
    if (!flocks.length) return;
    if (!mesh) build();
    // round everything that flies here: the loops of a cloud reach 500 m past the lake
    mesh.boundingSphere.radius = s.r + 700;
    mesh.position.set(s.x, 0, s.z);
    mesh.updateMatrixWorld();
  }

  /** Which range a place is in, 0 nearest */
  const range = d => RANGES.reduce((n, r) => n + (d > r), 0);

  /** Puts the birds of both places of a flock on the ground, the next flock that needs it */
  function* ground(px, pz) {
    for (const f of [...flocks]) {
      const d = min(...f.places.map(([x, z]) => hypot(x - px, z - pz) - f.radius));
      const now = range(d);
      if (f.spots[0] && now === f.seen && (now > 1 || seconds() - f.looked < AGAIN)) continue;
      const ends = yield* settle(env, scene, f.places, f.slots, f.wet);
      for (const side of [ROOST, FIELD]) {
        const done = ends[side];
        f.spots[side] = done.spots;
        relevel(f, side, done.level);
      }
      f.seen = now;
      f.looked = seconds();
      return true;
    }
    return false;
  }

  function clock(ms) {
    const [lat, lon] = [site.lat, site.lon];
    return {
      hour: (ms / 36e5 + 9) % 24, sun: sunTimes(lat, lon, ms),
      tide: ports && flocks.some(f => ROUTINE[f.kind] === 'tide') ? tideAt(ports, lat, lon, ms).share : 0,
    };
  }

  /** Every 500 ms. px, pz: the player; glow: 0 by day to 1 at night, light of the sky and the towns on the birds */
  function tick(px, pz, glow = 0) {
    if (!asked) load();
    if (!sites) return;
    let next = null;
    let best = SEEN;
    for (const s of sites) {
      const d = hypot(s.x - px, s.z - pz) - s.r;
      if (d < best) [best, next] = [d, s];
    }
    if (!next) {
      if (site) hide();
      return;
    }
    const ms = moment(globalThis.__game);
    let jump = site !== next || half !== !!env.low || abs(ms - clockWas) > JUMP;
    // monthOf changes on the hour, even if the clock advances in small
    // steps. Keep flights and terrain work intact on a stable population.
    if (jump || floor(ms / 36e5) !== floor(clockWas / 36e5)) {
      half = !!env.low;
      const groups = flocksOf(next, monthOf(ms), half);
      jump ||= groups.length !== flocks.length || groups.some((g, i) => {
        const f = flocks[i];
        return g.kind !== f.kind || g.birds !== f.birds || g.share !== f.share;
      });
      if (jump) show(next, groups);
    }
    clockWas = ms;
    if (!flocks.length) return;

    const now = seconds();
    let grounded = false;
    work ||= ground(px, pz);
    for (const stop = performance.now() + SLICE; performance.now() < stop;) {
      const step = work.next();
      if (!step.done) continue;
      work = null;
      if (!step.value) break;
      grounded = true;
      work = ground(px, pz);
    }

    const time = clock(ms);
    let changed = grounded || jump;
    for (const f of flocks) if (think(f, time, [px, pz], now, jump)) changed = true;
    const resting = flocks.map(f => !awake(ROUTINE[f.kind], time.hour, time.sun));
    if (changed || flocks.some((f, i) => f.resting !== resting[i])) writeFlocks(resting);

    const far = flocks.map(f => { const [x, y, z] = middle(f, now); return max(0, hypot(x - px, y - f.levels[0], z - pz) - f.radius); });
    const was = shares;
    shares = detail(flocks, far, flocks.map((_, i) => was[i]?.near), half ? MOST / 2 : MOST);
    if (grounded || shares.some((s, i) => s.near !== was[i]?.near || s.count !== was[i]?.count)) writeBirds();

    const fill = globalThis.__game?.streamer?.mats?.road?.emissive;
    if (fill) uniforms.uFill.value.copy(fill);
    else uniforms.uFill.value.setScalar(.05 * glow);
    if (!mesh.parent && stats.birds) scene.add(mesh);
  }

  return {
    stats,
    tick,
    dispose() {
      hide();
      mesh?.dispose();
      mesh?.geometry.dispose();
      mesh?.material.dispose();
      uniforms.uFlock.value?.dispose();
      mesh = null;
    },
  };
}
