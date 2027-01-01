// Ice on the inland waters in winter: from the bank outwards, by the day of the year, the place and the height (ice-plan.js). One can walk where it carries, and breaks in where
// it does not. The ground shader paints it (`ice` block in data/shaders/streamer-shaders/terrain.1.glsl) from a map that takes the place of the one of the sea: near the
// coast sea.js holds it, everywhere else it lies idle. No draw, no triangle, no texture unit more.
import { HOLDS, profile, winterDay } from './ice-plan.js';
import { CELL, MOST_CM, SIZE, iceMap } from './ice-map.js';
import { today } from './farmland.js';

const { hypot, round, floor, max } = Math;
const WATER = 3;
const AGAIN = 420; // metres until the map is drawn again
const FRESH = 20000; // ms before sampling the banks again
const REACH = (SIZE / 2 - 1) * CELL;
const outside = (area, x, z) => area && max(Math.abs(x - area.x), Math.abs(z - area.z)) >= REACH;
const REMIND = 12e4; // ms between two warnings

/** What to say to a walker: 'broke' when it gives way, 'thin' where it barely carries, or '' */
export function notice(cm, before, told, now) {
  if (cm < .5) return '';
  if (cm < HOLDS) return before >= HOLDS && now - (told.broke ?? -1e9) > 1e4 ? 'broke' : '';
  return cm < HOLDS + 5 && now - (told.thin ?? -1e9) > REMIND ? 'thin' : '';
}

export function createLakeIce({ THREE, H }, sea) {
  const game = () => globalThis.__game;
  const U = globalThis.__koopSea;
  const placeholder = U?.tSea?.value;
  const day = winterDay(today());
  const stats = { on: false, cm: 0, wet: 0, most: 0 };
  const told = {};
  let map = null;
  let tex = null;
  let pending = null;
  let paused = false;
  let dead = false;
  let next = 0;
  let last = 0;

  /** Cm of ice at a point, 0 on land and open water, as the shader reads it */
  function at(x, z) {
    if (!stats.on || !map?.wet || game().coverAt?.(x, z) !== WATER) return 0;
    const u = (x - map.box[0]) / CELL;
    const v = (z - map.box[1]) / CELL;
    if (u < 0 || v < 0 || u >= SIZE - 1 || v >= SIZE - 1) return 0;
    const [i, j] = [floor(u), floor(v)];
    const [a, b] = [u - i, v - j];
    const d = map.data;
    const q = j * SIZE + i;
    return ((d[q] * (1 - a) + d[q + 1] * a) * (1 - b) + (d[q + SIZE] * (1 - a) + d[q + SIZE + 1] * a) * b) / 255 * MOST_CM;
  }
  const carries = (x, z) => at(x, z) >= HOLDS;

  function show() {
    if (!tex) {
      tex = new THREE.DataTexture(map.data, SIZE, SIZE, THREE.RedFormat);
      tex.magFilter = tex.minFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
    } else if (tex.image.data !== map.data) {
      // Change the pixels and their world bounds in the same tick.
      tex.image.data = map.data;
      tex.needsUpdate = true;
    }
    const u = U.uSea.value;
    if (U.tSea.value !== tex) U.tSea.value = tex;
    u.set([map.box[0], map.box[1], map.box[2] / SIZE, -1]);
    stats.wet = map.wet;
    stats.most = map.most;
    stats.on = true;
  }
  function unbind() {
    stats.on = false;
    if (!tex) return;
    if (U.tSea.value === tex) {
      U.uSea.value[3] = 0;
      U.tSea.value = placeholder;
    }
    U.slopes?.replaceHeld?.(tex, placeholder);
  }
  function off() {
    unbind();
    tex?.dispose();
    tex = null;
  }
  function cancel() {
    pending?.steps?.return();
    pending = null;
    next = 0;
  }
  async function make(job) {
    const { x, z } = job;
    const g = game();
    const o = g.manifest.origin;
    const line = profile(o.lat - z / o.kz, o.lon + x / o.kx, max(0, H(x, z) || 0), day);
    const place = { x, z };
    if (line[0] < .5) {
      map = { ...place, wet: 0, most: 0, made: performance.now() };
      stats.wet = stats.most = 0;
      off();
      return;
    }
    const st = g.streamer;
    const steps = job.steps = iceMap(x, z, (a, b) => (st.hasTerrainAt(a, b) ? g.coverAt(a, b) : -1), line, undefined, true);
    const r = await (globalThis.__koopWork ? globalThis.__koopWork.run(steps) : (() => { let s; do s = steps.next(); while (!s.done); return s.value; })());
    if (job !== pending || sea.stats.on || U.slopes) return;
    const visible = r.wet && r.most >= .5;
    map = visible ? { ...r, ...place } : { ...place, wet: 0, most: 0 };
    map.made = performance.now();
    stats.wet = r.wet;
    stats.most = r.most;
    if (visible) show();
    else off();
  }

  function warn(x, z) {
    const st = game().st;
    const cm = st.mode === 'walk' ? at(x, z) : 0;
    stats.cm = cm;
    const now = performance.now();
    const what = notice(cm, last, told, now);
    last = cm;
    if (!what) return;
    told[what] = now;
    if (what === 'broke') game().toast?.('🧊 얼음이 깨졌습니다. 온 길로 돌아 나가세요');
    else game().toast?.(`🧊 얼음이 얇습니다. 약 ${round(cm)}cm (추정)`);
  }

  if (game()) game().iceAt = at;
  return {
    stats,
    at,
    carries,
    tick(x, z) {
      const now = performance.now();
      if (dead || !U || day > 150) return;
      // Let the sea or ski slopes use the sampler. Release the GPU texture
      // now, keeping just the fresh thickness bytes for a quick return.
      if (sea.stats.on || U.slopes) {
        if (pending) cancel();
        paused = true;
        if (map && now - map.made >= FRESH) map = null;
        stats.cm = stats.wet = stats.most = 0;
        return off();
      }
      const fresh = map && now - map.made < FRESH && hypot(x - map.x, z - map.z) < AGAIN;
      if (paused) {
        paused = false;
        next = 0;
        if (!fresh) map = null;
      }
      // After a warp the old sampler cannot cover this lake. Stop its
      // queued rows and let the destination reuse the texture immediately.
      if (outside(pending, x, z)) cancel();
      const distant = outside(map, x, z);
      if (distant) {
        unbind();
        stats.wet = stats.most = 0;
        next = 0;
      } else if (map?.wet && map.most >= .5) show();
      else off();
      warn(x, z);
      if (pending || now < next || fresh) return;
      if (globalThis.__koopRush || !game().streamer?.hasTerrainAt?.(x, z)) {
        if (distant) { map = null; off(); }
        return;
      }
      const job = pending = { x, z };
      make(job).catch(e => {
        if (pending !== job) return;
        if (distant) { map = null; off(); }
        console.warn('[ice]', e);
      }).finally(() => {
        if (pending !== job) return;
        pending = null;
        next = performance.now() + 2500;
      });
    },
    dispose() {
      dead = true;
      cancel();
      off();
      map = null;
      if (game()?.iceAt === at) game().iceAt = null;
    },
  };
}
