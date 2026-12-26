// The villages near the player in the running game: reads buildings, roads and stops from the streamer, lays each village out once in slices of a
// millisecond (plan.js) and hands every thing to public/nature as a site of its own.
import { gameNow } from '../lib/game-day.js';
import { sunTimes } from '../lib/sun-times.js';
import { regionAt } from '../nature/farmland-plan.js';
import { hash } from '../nature/kit.js';
import * as shapes from './hamlet-shapes.js';
import { clear, planVillage, villagesOf } from './plan.js';
import { dried, fire, hanging } from './season.js';
import { createSmoke } from './smoke.js';

const { hypot, floor, max, min, round } = Math;
const SEEN = 420; // from here a village is laid out
const LOST = 1500; // and from here it is forgotten
const SLICE = 1; // ms

const game = () => globalThis.__game;
export const dayOfYear = t => {
  const d = new Date(t + 9 * 36e5);
  return floor((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5) + 1;
};

/** The streamer as the world of plan.js */
function liveWorld(env) {
  let shops = []; // round the village that is laid out now
  return {
    /** The shops of the map tiles round a place are read once, before it is laid out */
    async readShops(x, z) {
      const tiles = [];
      for (const a of [-200, 200]) for (const b of [-200, 200]) tiles.push(floor((x + a) / 500) + ',' + floor((z + b) / 500));
      const lists = await Promise.all([...new Set(tiles)].map(k => game().streamer.shopsAt(...k.split(',').map(Number))));
      shops = lists.flat().filter(Boolean);
    },
    free: env.free,
    cover: env.cover,
    H: env.H,
    road(x, z, r) {
      let best = null;
      for (const w of game().streamer.roadWaysAround(x, z, r + 20)) {
        for (let i = 0; i + 1 < w.pts.length; i++) {
          const [ax, az] = w.pts[i];
          const dx = w.pts[i + 1][0] - ax;
          const dz = w.pts[i + 1][1] - az;
          const t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
          const d = hypot(ax + dx * t - x, az + dz * t - z) - w.w / 2;
          if (d < (best?.d ?? r)) best = { x: ax + dx * t, z: az + dz * t, d };
        }
      }
      return best;
    },
    shops: (x, z, r) => shops.filter(s => hypot(s[0] - x, s[1] - z) < r).length,
    houses(x, z, r) {
      const { byChunk } = game().streamer.collider;
      const out = [];
      for (let i = floor((x - r) / 500); i <= floor((x + r) / 500); i++) {
        for (let j = floor((z - r) / 500); j <= floor((z + r) / 500); j++) {
          for (const b of byChunk.get(i + ',' + j) || []) {
            if (!b.pts || b.bx !== undefined || b.in) continue;
            const cx = (b.x0 + b.x1) / 2;
            const cz = (b.z0 + b.z1) / 2;
            if (hypot(cx - x, cz - z) >= r) continue;
            let area = 0;
            for (let k = 0, q = b.pts.length - 2; k < b.pts.length; q = k, k += 2) area += b.pts[q] * b.pts[k + 1] - b.pts[k] * b.pts[q + 1];
            out.push({ pts: b.pts, x: cx, z: cz, area: Math.abs(area) / 2, tall: b.top - env.H(cx, cz) });
          }
        }
      }
      return out;
    },
  };
}

export function createHamlets(env, counties) {
  const world = liveWorld(env);
  const scene = game().scene;
  const smoke = createSmoke(env.THREE, scene);
  const done = new Map(); // key -> { x, z, items }
  const shades = new Map(); // key of a site -> gives the tree back
  const list = [];
  let job = null;
  let raf = 0;

  function pump() {
    raf = 0;
    const t0 = performance.now();
    let r;
    do r = job.steps.next(); while (!r.done && performance.now() - t0 < SLICE);
    if (r.done) {
      done.get(job.key).items = r.value.map((o, i) => ({ o, x: o.x, z: o.z, r: o.r, k: `now:${job.key}:${i}` }));
      job = null;
    } else {
      raf = requestAnimationFrame(pump);
    }
  }

  function loaded(x, z) {
    const st = game().streamer;
    for (const [a, b] of [[0, 0], [250, 0], [-250, 0], [0, 250], [0, -250]]) if (st.roadsOfChunk(floor((x + a) / 500), floor((z + b) / 500), true) === null) return false;
    return st.collider.warmAt?.(x, z, 2) !== false;
  }

  function smokeNow(x, z, day) {
    const g = game();
    const hour = g.clockH?.() ?? 12;
    const o = g.manifest.origin;
    const lat = o.lat - z / o.kz;
    const { rise, set } = sunTimes(lat, o.lon + x / o.kx, gameNow());
    const light = max(0, min(1, (hour - rise + .5) * 1.5, (set + .5 - hour) * 1.5));
    const w = g.weather?.liveData;
    const speed = min(3, w?.windSpeedMs ?? 1);
    const from = (w?.windDirDeg ?? 290) * Math.PI / 180;
    const flues = [];
    for (const v of done.values()) for (const s of v.items) if (s.flue) flues.push(s.flue);
    smoke.show(flues, x, z, fire(hour, w?.tempC ?? null, day), light, [-Math.sin(from) * speed, Math.cos(from) * speed]);
  }

  return {
    done,
    smoke,
    sites(x, z, reach) {
      list.length = 0;
      const day = dayOfYear(gameNow());
      for (const [key, v] of done) {
        if (hypot(v.x - x, v.z - z) > LOST && job?.key !== key) {
          done.delete(key);
          for (const s of v.items) {
            shades.get(s.k)?.();
            shades.delete(s.k);
          }
          continue;
        }
        for (const s of v.items) if (hypot(s.x - x, s.z - z) - s.r < min(reach, 260)) list.push(s);
      }
      if (!job) {
        for (const v of villagesOf(scene.userData.xs || [])) {
          const key = round(v.x) + ',' + round(v.z);
          if (done.has(key) || hypot(v.x - x, v.z - z) > SEEN || !loaded(v.x, v.z)) continue;
          const o = game().manifest.origin;
          const county = regionAt(counties, v.x, v.z)?.name;
          if (!county) continue;
          done.set(key, { x: v.x, z: v.z, items: [] });
          job = { key, steps: planVillage(world, v, { county, shares: hanging(day, county, o.lat - v.z / o.kz) }) };
          const mine = job;
          world.readShops(v.x, v.z).then(() => {
            if (job === mine) raf ||= requestAnimationFrame(pump);
          }, () => {
            if (job !== mine) return;
            job = null; // the shops could not be read: later again
            done.delete(key);
          });
          break;
        }
      }
      smokeNow(x, z, day);
      return list;
    },
    *build(site, env_, out) {
      const { o } = site;
      // a solid thing may have come since the village was laid out
      if (!clear(world, o.x, o.z, o.kind === 'platform' || o.r < 1.7 ? .35 : 1.6)) return;
      const y = env.H(o.x, o.z);
      const seed = round(hash(round(o.x), round(o.z), 9) * 1e6);
      const day = dayOfYear(gameNow());
      yield;
      if (o.kind === 'stone') shapes.stone(o, out, y, seed);
      else if (o.kind === 'hexagon' || o.kind === 'square') shapes.pavilion(o, out, y, o.kind === 'square' ? 4 : 6);
      else if (o.kind === 'platform') shapes.platform(o, out, y, day > 140 && day < 275);
      else if (o.kind === 'stove') {
        shapes.stove(o, out, y, seed);
        // the flue stands .85 m to the left of the middle
        site.flue = [o.x - Math.cos(o.yaw) * .85 - Math.sin(o.yaw) * .25, y + shapes.flueTop(o) + .2, o.z + Math.sin(o.yaw) * .85 - Math.cos(o.yaw) * .25];
      } else if (o.kind === 'shade') {
        const st = game().streamer;
        const h = 11 + 5 * hash(seed, 1);
        const t = hash(seed, 2) * 6;
        const [c, n] = [Math.cos(t) * h * 1.15, Math.sin(t) * h * 1.15];
        if (st.addTrees && !shades.has(site.k)) shades.set(site.k, st.addTrees('zelk', new Float32Array([c, 0, -n, 0, 0, h, 0, 0, n, 0, c, 0, o.x, y, o.z, 1]), [o.x, y + h / 2, o.z, h]));
        out.solid(o.x, o.z, .5, y + 5);
      } else {
        shapes.rack(o, out, y, seed, dried(day));
      }
    },
    leave() {
      cancelAnimationFrame(raf);
      raf = 0;
      job = null;
      for (const free of shades.values()) free();
      shades.clear();
      done.clear();
      smoke.dispose();
    },
  };
}
