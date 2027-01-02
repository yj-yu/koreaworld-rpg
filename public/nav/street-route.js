// The way along the streets to the place set on the map (phone.setNav): drawn on the small map (src/map.js) and the large one
// (app-ext/large-map.js). It is found again when the player leaves it, and forgotten with the place.
import { along } from './street-graph.js';
import { createRegionalGuidance } from '../traffic-ext/regional-guidance-control.js';
import { vehicleGuidance } from '../traffic-ext/regional-guidance-runtime.js';
import { createRegionalControlFeedSync } from '../traffic-ext/regional-guidance-feed.js';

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
  let api;
  const guidance = createRegionalGuidance({
    graph: { tb: new Set() },
    storage: typeof localStorage !== 'undefined' ? localStorage : null,
    onStatus: snapshot => {
      // The map shell consumes this snapshot to repaint the phone and large-map
      // status surfaces in the same tick as a route transition.
      map.regionalGuidanceStatus = snapshot;
      map.vehicleGuidance = vehicleGuidance(snapshot, api?.notice);
      map.streetChanged?.();
    },
    reroute: async context => {
      discard();
      // A reroute is an explicit user-visible transition. Clear the throttle
      // so the new legal route is requested in this same interaction tick.
      sent = -Infinity;
      api.notice = context.reason === 'route-deviation' ? '경로 이탈: 합법 경로를 다시 찾는 중' : '통제 구간: 합법 우회 경로를 찾는 중';
      plan();
      return { routeId: `${goal.x}:${goal.z}:${guidance.state.revision}` };
    },
  });
  guidance.restore();
  const syncControlFeed = createRegionalControlFeedSync(guidance);
  function release() {
    worker?.terminate();
    worker = roads = null;
    busy = false;
  }
  api = active = { goal, map, way: null, notice: null, guidance,
    publishControl(control) {
      const snapshot = guidance.publish(control);
      guidance.persist();
      discard();
      api.notice = `통제 적용: ${control.label || control.name || control.id}`;
      map.streetChanged?.();
      plan();
      return snapshot;
    },
    applyRegionalControlFeed(feed) {
      syncControlFeed.remember(feed);
      const result = guidance.applyControlFeed(feed);
      guidance.persist();
      discard();
      const first = result.accepted.find(control => control.active) || result.accepted[0];
      api.notice = first?.messageKo || (result.rejected.length ? '일부 지역 통제 데이터를 적용하지 못함' : null);
      map.streetChanged?.();
      plan();
      return result;
    },
    regionalDecision(context, exits) {
      return guidance.decisionFor(context, exits);
    },
    // All navigation surfaces use the same junction verdict. A phone card must
    // not offer a surveyed or construction-blocked turn that the route worker
    // has already excluded.
    async inspectJunction(context, exits) {
      const result = await guidance.decisionFor(context, exits);
      api.notice = result.messageKo || null;
      map.streetChanged?.();
      return result;
    },
    removeControl(id) {
      const changed = guidance.remove(id);
      if (changed) {
        guidance.persist();
        guidance.restoreNormal();
        discard();
        api.notice = '통제 해제: 기존 안내를 복구하는 중';
        map.streetChanged?.();
        plan();
      }
      return changed;
    },
    clearRegionalControls() {
      const changed = guidance.clear();
      guidance.persist();
      if (!changed) return false;
      discard();
      api.notice = '통제 해제: 기존 안내를 복구하는 중';
      map.streetChanged?.();
      plan();
      return true;
    },
    status() {
      const snapshot = guidance.sync();
      return { ...snapshot.state,
        // One payload feeds the phone card and the large-map overlay. Keep the
        // future schedule visible without sending it to the worker as active.
        activeControls: snapshot.activeControls,
        scheduledControls: snapshot.scheduledControls,
        controlTimeline: snapshot.controlTimeline,
        temporaryPairs: snapshot.temporaryPairs,
        routeId: snapshot.state.routeId,
        controlIds: snapshot.controlIds,
        activeControlLabels: snapshot.activeControlLabels, // activeControlLabels: snapshot.activeControls.map(control => control.label || control.name || control.id)
        instruction: snapshot.instruction,
        nextTransition: snapshot.nextTransition,
        messageKo: snapshot.messageKo,
        messageEn: snapshot.messageEn,
        notice: api.notice,
        vehicleGuidance: vehicleGuidance(snapshot, api.notice) };
    },
    stop() {
    clearInterval(timer);
    release();
    api.way = null;
    api.notice = null;
    if (map.street === street) map.street = () => null;
  } };
  // map.street(goal): the line for the maps, `rev` changes with every new line.
  let rev = 0;
  const street = map.street = g => g && g === goal && api.way && st.mode !== 'fly' ? api.way : null;
  map.streetStatus = () => api?.status?.();
  map.regionalGuidanceStatus = guidance.snapshot();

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
      last.tx !== target.x || last.tz !== target.z;
  }
  function discard() {
    release();
    last = null;
    off = 0;
    lost = false;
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
        if (data.way) {
          const routeId = `${goal.x}:${goal.z}:${guidance.state.revision}`;
          const beforePhase = guidance.state.phase;
          guidance.acceptRoute(routeId);
          api.way = { ...data.way, routeId, i: 1, left: data.way.len, rev: ++rev,
            guidanceRevision: guidance.state.revision, guidancePhase: beforePhase };
          api.notice = beforePhase === 'rerouted' || beforePhase === 'deviated'
            ? '합법 우회 경로로 재탐색됨'
            : beforePhase === 'restored' ? '통제 해제: 기존 안내 복구됨' : null;
          // Complete only after the worker delivered a drawable route.
          guidance.completeRoute(routeId, { from: beforePhase });
          guidance.persist();
          step(true);
        } else {
          api.way = null;
          api.notice = guidance.state.phase === 'closed' ? '진입 가능한 합법 경로가 없습니다' : '경로를 다시 찾는 중';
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
    last = { x: p.x, z: p.z, gx: goal.x, gz: goal.z, tx: target.x, tz: target.z, drive, near, key: roads };
    const packed = { ...flatten(local), flags: Uint8Array.from(local, r => r.flags) };
    worker.postMessage({ id: rev, from: [p.x, p.z], to: [target.x, target.z],
      local: packed, tiles: packs,
      rounds: packs.length ? new URL(net.url('data/regional-roundabouts.bin'), document.baseURI).href : null,
      options: { mode: drive ? 'drive' : 'walk', yaw: st.mode === 'drive' ? (st.car?.yaw ?? st.yaw) : null,
        regionalControls: guidance.snapshot().activeControls } },
      [packed.flat.buffer, packed.ends.buffer, packed.flags.buffer]);
  }
  function step(quiet) {
    if (map.phoneGoal !== goal) return map.phoneGoal ? follow(G) : stop();
    if (document.hidden || st.mode === 'fly' || st.metro) return;
    const feedUpdate = syncControlFeed({ map, game: G });
    if (feedUpdate.changed) {
      api.notice = feedUpdate.removed.length ? '통제 해제: 기존 안내 복구됨' : '지방 통제 정보 갱신: 합법 우회 재탐색';
      discard();
      map.streetChanged?.();
    }
    const before = guidance.state;
    const controlSnapshot = guidance.sync();
    map.vehicleGuidance = vehicleGuidance(controlSnapshot, api.notice);
    if (!quiet && before.phase !== controlSnapshot.state.phase && controlSnapshot.state.phase === 'restored') {
      api.notice = '통제 해제: 기존 안내 복구됨';
      discard();
      map.streetChanged?.();
    }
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
    const deviated = off > 3 && hypot(p.x - last.x, p.z - last.z) > 30;
    if (deviated) {
      const deviationRouteId = `${rev}:${goal.x}:${goal.z}`;
      // Go through the same recovery state machine used by a blocked
      // junction. This invokes the reroute adapter, retires the stale
      // worker, and restores the normal instruction after a legal route
      // is returned. Calling only observeDeviation left the map showing a
      // notice without actually requesting a new route.
      void guidance.recover({ routeId: deviationRouteId, deviationKey: deviationRouteId }, []);
      api.notice = '경로 이탈: 재탐색 중';
    }
    if (!last || last.key !== map.network().key || deviated || lost && hypot(p.x - last.x, p.z - last.z) > 300 ||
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
