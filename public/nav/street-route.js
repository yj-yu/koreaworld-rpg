// The way along the streets to the place set on the map (phone.setNav): drawn on the small map (src/map.js) and the large one
// (app-ext/large-map.js). It is found again when the player leaves it, and forgotten with the place.
import { along } from './street-graph.js';
import { createRegionalRoadControls } from './road-controls.js';
import { createRegionalDrivingSession } from '../traffic-ext/regional-driving-session.js';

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
  if (active?.goal === goal && active.map === map) return;
  stop();
  let worker, roads, sent = -Infinity, busy = false, last = null, timer = 0, off = 0, lost = false;
  const inherited = G.routeControls || G.traffic?.regionalControls || G.traffic?.roadControls || map.routeControls;
  const controls = inherited?.snapshot && inherited?.blocked ? inherited :
    createRegionalRoadControls({ storage: typeof localStorage === 'undefined' ? null : localStorage });
  if (!map.routeControls) map.routeControls = controls;
  // The session is the single input/state boundary for phone, map and HUD.
  // It survives reloads independently from the streamed worker graph.
  let api;
  const drivingSession = createRegionalDrivingSession({
    controls,
    storage: typeof localStorage === 'undefined' ? null : localStorage,
    // Scope re-entry to the selected destination; another trip must not inherit
    // a cancelled or rerouted state from a different map goal.
    key: `koreaworld:regional-driving-session:${goal.x}:${goal.z}`,
    onStatus: journey => {
      if (!api) return;
      api.status = { ...api.status, journey };
      map.vehicleGuidance = journey;
      map.streetChanged?.();
    },
  });
  const controlSnapshot = () => {
    const external = G.traffic?.regionalControls || G.traffic?.roadControls;
    if (external?.snapshot && external !== controls) return external.snapshot();
    const incoming = Array.isArray(map.roadControls) ? map.roadControls : Array.isArray(external?.roadControls) ? external.roadControls : null;
    if (incoming) controls.replace(incoming);
    return controls.snapshot();
  };
  function release() {
    worker?.terminate();
    worker = roads = null;
    busy = false;
  }
  api = active = { goal, map, way: null, status: { phase: 'idle', revision: 0, controls: [], rerouted: false }, controls,
    drivingSession,
    startDrivingJourney(options) {
      const result = drivingSession.start(options);
      discard();
      plan();
      return result;
    },
    async previewDrivingTurn(options) {
      const result = await drivingSession.previewTurn(options);
      if (result.state.phase === 'safe-turnaround') G.toast?.(result.messageKo, 'tip');
      map.streetChanged?.();
      return result;
    },
    chooseDrivingExit(exitId) {
      const result = drivingSession.chooseExit(exitId);
      if (result.state.phase === 'guiding') { discard(); plan(); }
      else G.toast?.('합법 출구만 선택할 수 있습니다.', 'tip');
      return result;
    },
    async recoverDrivingRoute(options) {
      const result = await drivingSession.recover(options);
      discard();
      if (result.state.phase === 'detour' || result.state.phase === 'guiding') plan();
      else G.toast?.(result.messageKo, 'tip');
      return result;
    },
    cancelDrivingJourney(reason) {
      const result = drivingSession.cancel(reason);
      discard();
      return result;
    },
    resumeDrivingJourney() {
      const restored = drivingSession.resume();
      if (restored) { discard(); plan(); }
      return restored;
    },
    completeDrivingJourney(options) {
      const result = drivingSession.complete(options);
      if (result.completed !== false) map.streetChanged?.();
      return result;
    },
    stop() {
    clearInterval(timer);
    release();
    api.way = null;
    if (map.street === street) map.street = () => null;
  } };
  // map.street(goal): the line for the maps, `rev` changes with every new line.
  let rev = 0;
  const street = map.street = g => g && g === goal && api.way && st.mode !== 'fly' ? api.way : null;
  map.vehicleGuidance = drivingSession.snapshot();
  drivingSession.resume();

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
  function changed(drive) {
    const target = !drive && goal.walkTo || goal;
    return last.drive !== drive || last.gx !== goal.x || last.gz !== goal.z ||
      last.tx !== target.x || last.tz !== target.z || last.controlRevision !== controlSnapshot().revision;
  }
  function discard() {
    release();
    last = null;
    off = 0;
    lost = false;
    api.status = { phase: 'idle', revision: controlSnapshot().revision, controls: [], rerouted: false };
    if (api.way) {
      api.way = null;
      map.streetChanged?.();
    }
  }
  function plan() {
    const p = place(), drive = drives(p), now = performance.now();
    if (busy || now - sent < 4000) return;
    if (!worker) {
      try { worker = new Worker(new URL('./street-route-worker.js', import.meta.url), { type: 'module' }); }
      catch { return stop(); }
      const request = worker;
      worker.onmessage = ({ data }) => {
        if (active !== api || request !== worker) return;
        if (map.phoneGoal !== goal) return step();
        if (changed(drives(place()))) {
          discard();
          return step();
        }
        // The network takes about 57 MB: let it go until the next time a way is needed.
        release();
        off = 0; lost = !data.way;
        const snapshot = controlSnapshot();
        const wasRevision = last?.controlRevision ?? snapshot.revision;
        const rerouted = wasRevision !== snapshot.revision;
        api.status = { phase: data.way ? rerouted ? 'rerouted' : 'ready' : 'closed',
          revision: snapshot.revision, controls: snapshot.controls.filter(c => c.kind === 'turn'), rerouted };
        if (data.way) {
          api.way = { ...data.way, i: 1, left: data.way.len, rev: ++rev };
          if (rerouted) G.toast?.('통제 구간을 피해 합법적인 우회 경로를 안내합니다.', 'tip');
          step(true);
        } else {
          api.way = null;
          G.toast?.('현재 통제로 목적지까지의 차량 경로를 찾지 못했습니다.', true);
        }
        map.streetChanged?.();
      };
      worker.onerror = () => { if (active === api && worker === request) stop(); };
    }
    // The lists of the map grow while the game loads (traffic, the country).
    const net = map.network();
    if (roads !== net.key) {
      roads = net.key;
      // Transfer only our fresh copies. The map still owns every source polyline.
      const base = net.sets.map(({ roads, ow, reach }) => ({ ...flatten(roads), ow, reach, regional: roads === net.kr }));
      worker.postMessage({ base }, base.flatMap(s => [s.flat.buffer, s.ends.buffer]));
    }
    const target = !drive && goal.walkTo || goal;
    const near = hypot(target.x - p.x, target.z - p.z) < 1400;
    const local = ways(p.x, p.z, 700).concat(near ? [] : ways(target.x, target.z, 500));
    const packs = tiles(p, target);
    busy = true; sent = now;
    last = { x: p.x, z: p.z, gx: goal.x, gz: goal.z, tx: target.x, tz: target.z, drive, near, key: roads, controlRevision: controlSnapshot().revision };
    const packed = { ...flatten(local), flags: Uint8Array.from(local, r => r.flags) };
    worker.postMessage({ id: rev, from: [p.x, p.z], to: [target.x, target.z],
      local: packed, tiles: packs,
      rounds: packs.length ? new URL(net.url('data/regional-roundabouts.bin'), document.baseURI).href : null,
      options: { mode: drive ? 'drive' : 'walk', yaw: st.mode === 'drive' ? (st.car?.yaw ?? st.yaw) : null },
      controls: controlSnapshot() },
      [packed.flat.buffer, packed.ends.buffer, packed.flags.buffer]);
  }
  function step(quiet) {
    if (map.phoneGoal !== goal) return map.phoneGoal ? follow(G) : stop();
    if (document.hidden || st.mode === 'fly' || st.metro) return;
    const p = place(), drive = drives(p);
    // An entrance can change without replacing the phone goal. Retire
    // its worker before a late reply can overwrite the new route.
    if (last && changed(drive)) discard();
    if (api.way) {
      const at = along(api.way, p.x, p.z, api.way.i);
      api.way.i = at.i; api.way.left = at.left + api.way.end;
      off = at.off > (drive ? 60 : 35) ? off + 1 : 0;
    }
    if (quiet) return;
    // On an island without a road the line stays away until the player has moved on.
    if (!last || last.key !== map.network().key || last.controlRevision !== controlSnapshot().revision ||
      off > 3 && hypot(p.x - last.x, p.z - last.z) > 30 || lost && hypot(p.x - last.x, p.z - last.z) > 300 ||
      !last.near && hypot(goal.x - p.x, goal.z - p.z) < 700) plan();
  }
  timer = setInterval(step, 500);
  step();
}
function stop() {
  const old = active;
  active = null;
  old?.stop();
}
