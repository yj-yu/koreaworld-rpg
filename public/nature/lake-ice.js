// Ice on the inland waters in winter: from the bank outwards, by the day of the year, the place and the height (ice-plan.js). One can walk where it carries, and breaks in where
// it does not. The ground shader paints it (`ice` block in data/shaders/streamer-shaders/terrain.1.glsl) from a map that takes the place of the one of the sea: near the
// coast sea.js holds it, everywhere else it lies idle. No draw, no triangle, no texture unit more.
import { HOLDS, profile, winterDay } from './ice-plan.js';
import { CELL, MOST_CM, SIZE, iceMap } from './ice-map.js';
import { today } from './farmland.js';

const { hypot, round, floor, max } = Math;
const WATER = 3;
const AGAIN = 420; // metres until the map is drawn again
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
  const day = winterDay(today());
  const stats = { on: false, cm: 0, wet: 0, most: 0 };
  const told = {};
  let map = null;
  let tex = null;
  let busy = false;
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
    const q = (j * SIZE + i) * 4;
    const r = SIZE * 4;
    return ((d[q] * (1 - a) + d[q + 4] * a) * (1 - b) + (d[q + r] * (1 - a) + d[q + r + 4] * a) * b) / 255 * MOST_CM;
  }
  const carries = (x, z) => at(x, z) >= HOLDS;

  function show() {
    const u = U.uSea.value;
    if (U.tSea.value !== tex) U.tSea.value = tex;
    u.set([map.box[0], map.box[1], map.box[2] / SIZE, -1]);
    stats.on = true;
  }
  function off() {
    if (!stats.on) return;
    stats.on = false;
    if (U.uSea.value[3] < 0) U.uSea.value[3] = 0;
  }
  async function make(x, z) {
    const g = game();
    const o = g.manifest.origin;
    const line = profile(o.lat - z / o.kz, o.lon + x / o.kx, max(0, H(x, z) || 0), day);
    const place = { x, z };
    if (line[0] < .5) {
      map = { ...place, wet: 0, most: 0 };
      stats.wet = stats.most = 0;
      return;
    }
    const st = g.streamer;
    const steps = iceMap(x, z, (a, b) => (st.hasTerrainAt(a, b) ? g.coverAt(a, b) : -1), line);
    const r = await (globalThis.__koopWork ? globalThis.__koopWork.run(steps) : (() => { let s; do s = steps.next(); while (!s.done); return s.value; })());
    if (dead) return;
    map = r.wet ? { ...r, ...place } : { ...place, wet: 0, most: 0 };
    stats.wet = r.wet;
    stats.most = r.most;
    if (!r.wet) return;
    if (!tex) {
      tex = new THREE.DataTexture(r.data, SIZE, SIZE);
      tex.magFilter = tex.minFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
    } else {
      // A finished map is immutable. Share its pixels with collision reads
      // instead of keeping a second RGBA buffer after every move.
      tex.image.data = r.data;
    }
    tex.needsUpdate = true;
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
      // the sea comes first where there is one
      if (sea.stats.on) return void (stats.on = false);
      // and at a ski resort the map holds the prepared snow (visit/east/ski/slopes.js)
      if (U.slopes) return void (stats.on = false);
      if (map?.wet && map.most >= .5) show();
      else off();
      warn(x, z);
      if (busy || now < next || !game().streamer?.hasTerrainAt?.(x, z)) return;
      if (globalThis.__koopRush) return;
      if (map && hypot(x - map.x, z - map.z) < AGAIN && now - map.made < 2e4) return;
      busy = true;
      make(x, z).catch(e => console.warn('[ice]', e)).finally(() => {
        busy = false;
        if (map) map.made = performance.now();
        next = performance.now() + 2500;
      });
    },
    dispose() {
      dead = true;
      off();
      tex?.dispose();
      if (game()?.iceAt === at) game().iceAt = null;
    },
  };
}
