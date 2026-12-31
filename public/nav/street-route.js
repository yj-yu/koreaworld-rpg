// The way along the streets to the place set on the map (phone.setNav): drawn on the small map (src/map.js) and the large one
// (app-ext/large-map.js). It is found again when the player leaves it, and forgotten with the place.
import { along, progressIndex } from './street-graph.js';

const TILE = 16000, ON_FOOT = 3000; // farther than this the line shows the way of a car, for the taxi
const { hypot, floor, min, max } = Math;
let active = null;

const flatten = list => {
  let n = 0;
  for (const r of list) n += r.length;
  const flat = new Float32Array(n), ends = new Uint32Array(list.length);
  n = 0;
  // Most map rows are only a few points. Avoid a typed-array bulk copy per tiny row.
  for (let i = 0; i < list.length; i++) {
    const r = list[i];
    for (let j = 0; j < r.length; j++) flat[n++] = r[j];
    ends[i] = n;
  }
  return { flat, ends };
};

export function follow(G) {
  const { map, st } = G, goal = map.phoneGoal;
  if (!goal || !map.network) return stop();
  if (active?.goal === goal) return;
  stop();
  let worker, bounds, retryAt = 0, failures = 0, sent = -Infinity, last = null, timer = 0, off = 0, lost = false;
  const api = active = { goal, way: null, stop() { clearInterval(timer); release(); api.way = bounds = null; } };
  // map.street(goal): the line for the maps, `rev` changes with every new line.
  let rev = 0;
  map.street = g => g && g === goal && api.way && st.mode !== 'fly' ? api.way : null;

  const drives = p => st.mode === 'drive' || hypot(goal.x - p.x, goal.z - p.z) > ON_FOOT;
  const place = () => st.mode === 'drive' && st.car?.pos || st.pos;
  function ways(x, z, r) {
    const list = [];
    for (const s of G.streamer?.roadWaysAround?.(x, z, r) || []) {
      const row = [s.c, s.w];
      row.flags = (s.f || 0) | +!!s.bridge;
      for (const p of s.pts) row.push(p[0], p[1]);
      list.push(row);
    }
    return list;
  }
  // The packs under the two ends, and all of those between when the trip is short. The atlas joins longer ones.
  function tiles(a, b) {
    const korea = map.network().atlas, have = new Set(), list = [];
    for (let i = 0; i + 1 < (korea?.rTiles?.length || 0); i += 2) have.add(korea.rTiles[i] + '_' + korea.rTiles[i + 1]);
    const add = (x, z) => { const k = x + '_' + z; if (have.delete(k)) list.push([x, z, new URL(map.network().url('korea/r_' + k + '.bin'), document.baseURI).href]); };
    const box = r => [floor((min(a.x, b.x) - r) / TILE), floor((max(a.x, b.x) + r) / TILE), floor((min(a.z, b.z) - r) / TILE), floor((max(a.z, b.z) + r) / TILE)];
    const [x0, x1, z0, z1] = box(1500);
    if ((x1 - x0 + 1) * (z1 - z0 + 1) <= 6) { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) add(x, z); }
    else for (const p of [a, b]) add(floor(p.x / TILE), floor(p.z / TILE));
    return list;
  }
  function release() {
    worker?.terminate();
    worker = null;
  }
  function failed() {
    release();
    last = null; // retry even if the player is still standing at the same pin
    retryAt = performance.now() + 4000 * 2 ** min(failures++, 4);
    if (api.way) {
      api.way = bounds = null;
      map.streetChanged?.();
    }
  }
  function changed(drive, target, key) {
    return last.drive !== drive || last.gx !== target.x || last.gz !== target.z || last.key !== key;
  }
  function plan() {
    const p = place(), drive = drives(p), now = performance.now();
    const target = !drive && goal.walkTo || goal;
    if (worker || now < retryAt || now - sent < 4000) return;
    try { worker = new Worker(new URL('./street-route-worker.js', import.meta.url), { type: 'module' }); }
    catch { return failed(); }
    const current = worker;
    worker.onmessage = ({ data }) => {
      if (active !== api || current !== worker) return;
      release();
      const driving = drives(place());
      if (goal !== map.phoneGoal || changed(driving, !driving && goal.walkTo || goal, map.network().key)) {
        last = null;
        sent = -Infinity;
        return step();
      }
      failures = 0;
      lost = !data.way;
      off = 0;
      if (data.way) {
        bounds = progressIndex(data.way.pts);
        api.way = { ...data.way, i: 1, left: data.way.len, rev: ++rev };
        step(true);
      } else api.way = bounds = null;
      map.streetChanged?.();
    };
    worker.onerror = worker.onmessageerror = () => {
      if (active === api && current === worker) failed();
    };
    // The lists of the map grow while the game loads (traffic, the country).
    const net = map.network();
    // Each plan owns a fresh worker, including networks without a cache key.
    const base = net.sets.map(({ roads, ow, reach }) => ({ ...flatten(roads), ow, reach, regional: roads === net.kr }));
    worker.postMessage({ base }, base.flatMap(s => [s.flat.buffer, s.ends.buffer]));
    const near = hypot(target.x - p.x, target.z - p.z) < 1400;
    const local = ways(p.x, p.z, 700).concat(near ? [] : ways(target.x, target.z, 500));
    const packs = tiles(p, target);
    sent = now;
    last = { x: p.x, z: p.z, gx: target.x, gz: target.z, drive, near, key: net.key };
    const packed = { ...flatten(local), flags: Uint8Array.from(local, r => r.flags) };
    worker.postMessage({ id: rev, from: [p.x, p.z], to: [target.x, target.z],
      local: packed, tiles: packs,
      rounds: packs.length ? new URL(net.url('data/regional-roundabouts.bin'), document.baseURI).href : null,
      options: { mode: drive ? 'drive' : 'walk', yaw: st.mode === 'drive' ? (st.car.yaw ?? st.yaw) : null } },
      [packed.flat.buffer, packed.ends.buffer, packed.flags.buffer]);
  }
  function step(quiet) {
    if (map.phoneGoal !== goal) return map.phoneGoal ? follow(G) : stop();
    if (document.hidden || st.mode === 'fly' || st.metro) return;
    const p = place(), drive = drives(p);
    if (api.way) {
      const at = along(api.way, p.x, p.z, api.way.i, bounds);
      api.way.i = at.i; api.way.left = at.left + api.way.end;
      off = at.off > (drive ? 60 : 35) ? off + 1 : 0;
    }
    if (quiet) return;
    // On an island without a road the line stays away until the player has moved on.
    const target = !drive && goal.walkTo || goal;
    if (worker && performance.now() - sent > 30000) return failed();
    if (!last || changed(drive, target, map.network().key) ||
      off > 3 && hypot(p.x - last.x, p.z - last.z) > 30 || lost && hypot(p.x - last.x, p.z - last.z) > 300 ||
      !last.near && hypot(target.x - p.x, target.z - p.z) < 700) plan();
  }
  timer = setInterval(step, 500);
  step();
}
function stop() {
  const old = active;
  active = null;
  old?.stop();
}
