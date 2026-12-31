// The way along the streets to the place set on the map (phone.setNav): drawn on the small map (src/map.js) and the large one
// (app-ext/large-map.js). It is found again when the player leaves it, and forgotten with the place.
import { along } from './street-graph.js';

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
  let worker, last = null, timer = 0, off = 0, lost = false;
  let retryAt = 0, failures = 0, deadline = 0;
  function release() {
    worker?.terminate();
    worker = null;
  }
  const api = active = { goal, way: null, stop() { clearInterval(timer); release(); api.way = null; } };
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
  function stale(drive, net) {
    const target = !drive && goal.walkTo || goal;
    return last.drive !== drive || last.gx !== goal.x || last.gz !== goal.z ||
      last.tx !== target.x || last.tz !== target.z || last.key !== net.key;
  }
  function failed() {
    release();
    last = null;
    // A transient worker failure must not permanently disable the map.
    // Bound retries if modules are blocked or memory stays exhausted.
    retryAt = performance.now() + 4000 * 2 ** min(failures++, 4);
  }
  function plan(p, drive, net) {
    const now = performance.now();
    if (worker || now < retryAt) return;
    try {
      const task = worker = new Worker(new URL('./street-route-worker.js', import.meta.url), { type: 'module' });
      const current = () => active === api && worker === task;
      task.onerror = task.onmessageerror = () => { if (current()) failed(); };
      task.onmessage = ({ data }) => {
        if (!current()) return;
        release();
        if (map.phoneGoal !== goal) return step();
        const here = place();
        if (stale(drives(here), map.network())) return step();
        failures = off = 0;
        lost = !data.way;
        api.way = data.way ? { ...data.way, i: 1, left: data.way.len, rev: ++rev } : null;
        step(true);
        map.streetChanged?.();
      };
      send(p, drive, net);
      retryAt = now + 4000;
      deadline = now + 30000;
    } catch { failed(); }
  }
  function send(p, drive, net) {
    // Transfer only fresh copies. The map still owns every source polyline.
    const base = net.sets.map(({ roads, ow, reach }) => ({ ...flatten(roads), ow, reach, regional: roads === net.kr }));
    worker.postMessage({ base }, base.flatMap(s => [s.flat.buffer, s.ends.buffer]));
    const target = !drive && goal.walkTo || goal;
    const near = hypot(target.x - p.x, target.z - p.z) < 1400;
    const local = ways(p.x, p.z, 700).concat(near ? [] : ways(target.x, target.z, 500));
    const packs = tiles(p, target);
    last = { x: p.x, z: p.z, gx: goal.x, gz: goal.z, tx: target.x, tz: target.z, drive, near, key: net.key };
    const packed = { ...flatten(local), flags: Uint8Array.from(local, r => r.flags) };
    worker.postMessage({ id: rev, from: [p.x, p.z], to: [target.x, target.z],
      local: packed, tiles: packs,
      rounds: packs.length ? new URL(net.url('data/regional-roundabouts.bin'), document.baseURI).href : null,
      options: { mode: drive ? 'drive' : 'walk', yaw: st.mode === 'drive' ? (st.car?.yaw ?? st.yaw) : null } },
      [packed.flat.buffer, packed.ends.buffer, packed.flags.buffer]);
  }
  function step(quiet) {
    if (map.phoneGoal !== goal) return map.phoneGoal ? follow(G) : stop();
    if (document.hidden || st.mode === 'fly' || st.metro) return;
    const p = place(), drive = drives(p), net = map.network();
    if (last && stale(drive, net)) {
      release();
      last = null;
      off = 0;
      if (api.way) {
        api.way = null;
        map.streetChanged?.();
      }
    }
    if (worker && performance.now() >= deadline) failed();
    if (api.way) {
      const at = along(api.way, p.x, p.z, api.way.i);
      api.way.i = at.i; api.way.left = at.left + api.way.end;
      off = at.off > (drive ? 60 : 35) ? off + 1 : 0;
    }
    if (quiet || worker) return;
    // On an island without a road the line stays away until the player has moved on.
    if (!last ||
      off > 3 && hypot(p.x - last.x, p.z - last.z) > 30 || lost && hypot(p.x - last.x, p.z - last.z) > 300 ||
      !last.near && hypot(last.tx - p.x, last.tz - p.z) < 700) plan(p, drive, net);
  }
  timer = setInterval(step, 500);
  step();
}
function stop() {
  const old = active;
  active = null;
  old?.stop();
}
