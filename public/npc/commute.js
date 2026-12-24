// Keep a fallen citizen in the street until help arrives and they get up.
// Entering a building or boarding also removes a guardian's children.
export const travelBlocked = a => a.kdT > 0 || !!a.fell;
export function scheduledActors(active) {
  let held;
  for (const a of active) {
    if (!travelBlocked(a)) continue;
    held ||= new Set();
    held.add(a.npc.uuid);
    if (a.npc.guardianUuid) held.add(a.npc.guardianUuid);
  }
  // The schedule may splice the live roster during this pass.
  return held ? active.filter(a => !held.has(a.npc.uuid) && !held.has(a.npc.guardianUuid)) : active.slice();
}

// Only named commutes in the Seoul area need a timetable. Population tiles
// and actors without both endpoints keep their existing inexpensive routines.
const seoul = p => p && p.lat >= 37.35 && p.lat <= 37.75 && p.lon >= 126.72 && p.lon <= 127.23;
// Regional schedules keep the same activity code for walking and driving.
// Respect their mode even inside the Seoul timetable area and on cache hits.
const canRoute = (n, b) => b?.[2] === 'commute_transit' && (n?.commute == null || n.commute === 'transit');
export function commuteEnds(n, b) {
  const { home, work } = n?.anchors || {};
  if (!canRoute(n, b) || !seoul(home) || !seoul(work)) return null;
  // An explicit home/work destination also handles shifts spanning midnight.
  const outward = b[3] === 'work' || b[3] !== 'home' && !(n.plan || []).some(r => r[2] === 'work_focus' && r[1] <= b[0] + 1e-6);
  return outward ? { from: home, to: work } : { from: work, to: home };
}

// For an off-screen passenger, resolve a stop along the actual ordered route.
// A person taking over midway starts on the pavement there, never on a track.
export function commutePosition(trip, minute) {
  if (!trip?.legs?.length) return null;
  let elapsed = Math.max(0, minute - trip.minute);
  for (let i = 0; i < trip.legs.length; i++) {
    const { mode, points, wait, minutes, offsets } = trip.legs[i];
    const first = points[0], last = points.at(-1);
    if (elapsed < wait) return { at: first, target: first, phase: 'wait', i };
    elapsed -= wait;
    if (elapsed < minutes) {
      const f = elapsed / minutes;
      if (mode === 'walk') {
        const at = { lat: first.lat + (last.lat - first.lat) * f, lon: first.lon + (last.lon - first.lon) * f, label: last.label };
        return { at, target: last, phase: 'walk', i };
      }
      // Use the same per-stop running times as the boarded service. Only
      // older route objects without offsets need equal segment estimates.
      let stop = Math.round(f * (points.length - 1));
      if (offsets?.length === points.length) {
        stop = 0;
        while (stop < points.length - 1 && 2 * elapsed >= offsets[stop] + offsets[stop + 1]) stop++;
      }
      return { at: points[stop], target: last, phase: 'ride', i };
    }
    elapsed -= minutes;
  }
  const at = trip.legs.at(-1).points.at(-1);
  return { at, target: at, phase: 'arrived', i: trip.legs.length };
}

// Both a fresh spawn record and a walker kept in view use the same stop.
// When the journey ends, a retained walker resumes the scheduled activity.
export function updateCommuter(actor, trip, block) {
  const target = trip ? trip.at : actor.npc.anchors[block[3]] || actor.npc.anchors.home;
  actor.target = target;
  actor.placeLabel = target?.label;
  actor.activity = trip ? 'commute_transit' : block[2];
  actor.commute = trip?.phase;
  return actor;
}

const location = p => ({lat: p.lat, lon: p.lon, label: p.label, id: p.id, stop: p.stop});
const createWorker = () => new Worker(new URL('./commute-worker.js', import.meta.url), { type: 'module' });

// One in-flight lookup, with the player's trip ahead of speculative background
// work. Keep one slot per citizen. An old reply cannot replace a newer slot.
export function createCommutes(make = typeof Worker === 'undefined' ? null : createWorker) {
  const memo = new WeakMap(), queue = [];
  let worker, busy, timer, disabled = !make;
  // A burst of departures shares one timetable index. Once it goes quiet,
  // keep only the per-citizen trips. The next miss starts a fresh worker.
  function release() {
    clearTimeout(timer);
    timer = null;
    if (!worker) return;
    worker.onmessage = worker.onerror = worker.onmessageerror = null;
    worker.terminate();
    worker = null;
  }
  function dispose() {
    disabled = true;
    release();
    busy?.resolve(null);
    for (const job of queue) job.resolve(null);
    queue.length = 0;
    busy = null;
  }
  function pump() {
    if (busy || disabled || !queue.length) return;
    clearTimeout(timer);
    try {
      if (!worker) {
        worker = make();
        worker.onmessage = ({data}) => {
          clearTimeout(timer);
          busy?.resolve(data);
          busy = null;
          if (queue.length) pump();
          else timer = setTimeout(release, 30000);
        };
        worker.onerror = worker.onmessageerror = dispose;
      }
      busy = queue.shift();
      timer = setTimeout(dispose, 15000);
      worker.postMessage(busy.payload);
    } catch { dispose(); }
  }
  function request(from, to, minute, rain, urgent = true, owner) {
    if (disabled) return Promise.resolve(null);
    const payload = {from: location(from), to: location(to), minute, rain, date: Date.now()};
    return new Promise(resolve => {
      if (urgent) queue.unshift({payload, resolve, owner});
      else queue.push({payload, resolve, owner});
      pump();
    });
  }
  const today = () => Math.floor((Date.now() + 9 * 36e5) / 864e5);
  function slot(n, b, rain, urgent = false) {
    if (disabled || !canRoute(n, b)) return null;
    const cached = memo.get(n), date = today();
    if (cached && cached.b === b && cached.rain === rain && cached.date === date &&
        cached.home === n.anchors?.home && cached.work === n.anchors?.work) {
      if (urgent && !cached.ready) {
        const index = queue.findIndex(job => job.owner === cached);
        if (index > 0) queue.unshift(...queue.splice(index, 1));
      }
      return cached;
    }
    const ends = commuteEnds(n, b);
    if (!ends) return null;
    if (cached && !cached.ready) {
      const index = queue.findIndex(job => job.owner === cached);
      if (index >= 0) queue.splice(index, 1)[0].resolve(null);
    }
    const job = { ...ends, b, rain, date, home: n.anchors.home, work: n.anchors.work };
    memo.set(n, job);
    job.promise = request(ends.from, ends.to, b[0] * 60, rain, urgent, job).then(trip => {
      job.ready = true; job.trip = trip;
      return trip;
    });
    return job;
  }
  // The public timetable can put the arrival after the start of work or a
  // meal. Keep following an existing passenger until arrival. Never launch
  // a retrospective trip or change the citizen's activities and pay.
  function position(n, b, h, rain) {
    if (!b || disabled) return null;
    if (b[2] === 'commute_transit') return commutePosition(slot(n, b, rain)?.trip, h * 60);
    const prev = memo.get(n);
    if (!prev?.trip || !canRoute(n, prev.b) || h < prev.b[1] ||
        h * 60 >= prev.trip.minute + prev.trip.minutes || prev.date !== today() ||
        prev.home !== n.anchors?.home || prev.work !== n.anchors?.work) return null;
    const last = n.plan?.findLast(r => r[2] === 'commute_transit' && r[0] < b[0]);
    return last === prev.b ? commutePosition(prev.trip, h * 60) : null;
  }
  return { request, slot, position, dispose };
}
