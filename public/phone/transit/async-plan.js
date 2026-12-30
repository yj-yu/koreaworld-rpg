import { matchingRun } from '../../app-ext/regional-transit/planner-time.js';
import { platformX, platformZ, projectedX, projectedZ } from '../../app-ext/regional-transit/planner-walk.js';

// Delay the worker and the second index until someone actually asks for
// directions. Only positions and fields affecting the algorithm cross over.
function initialize(worker, pack) {
  const positions = new Float64Array(pack.stops.length * 2);
  // Only send extra coordinates for exceptions to the standard projection.
  // Shelter coordinates are published in decimetres. Only use the
  // narrower wire format when every displaced point round-trips exactly.
  const exact = value => ((value * 10) | 0) / 10 === value;
  let compact = pack.stops.length <= 0x80000000;
  let count = 0;
  for (let i = 0; i < pack.stops.length; i++) {
    const s = pack.stops[i];
    positions[i * 2] = s.lat;
    positions[i * 2 + 1] = s.lon;
    const x = platformX(s), z = platformZ(s);
    if (x === projectedX(s) && z === projectedZ(s)) continue;
    count++;
    if (compact && (!exact(x) || !exact(z))) compact = false;
  }
  const shifts = compact ? new Int32Array(count * 3) : new Float64Array(count * 3);
  const scale = compact ? 10 : 1;
  for (let i = 0, k = 0; i < pack.stops.length && k < shifts.length; i++) {
    const s = pack.stops[i];
    const x = platformX(s), z = platformZ(s);
    if (x === projectedX(s) && z === projectedZ(s)) continue;
    shifts[k++] = i;
    shifts[k++] = x * scale;
    shifts[k++] = z * scale;
  }
  // The board planner already validated each stop index. Send views into
  // one owned buffer, never detach the pack used by the on-device fallback.
  // Keep ordinary arrays if a future network outgrows 16-bit stop IDs.
  const transfer = [positions.buffer, shifts.buffer];
  let calls, shared, repeats, cursor = 0;
  // Short rural lists cost less to clone than to describe with another view.
  const minimum = 16;
  let size = 0, offset = 0;
  if (pack.stops.length <= 65536) {
    // A short working can share its parent's calls. Only copy a common
    // column if its views cover a continuous range starting at zero.
    shared = pack.routes[0]?.stops.buffer;
    if (!(shared instanceof ArrayBuffer)) shared = null;
    let total = 0, bytes = 0;
    for (const { stops, departures, previousDepartures } of pack.routes) {
      if (departures?.length >= minimum) size += departures.length;
      if (previousDepartures !== departures && previousDepartures?.length >= minimum) size += previousDepartures.length;
      total += stops.length;
      if (!shared) continue;
      if (!(stops instanceof Uint16Array) || stops.buffer !== shared || stops.byteOffset > bytes) shared = null;
      else bytes = Math.max(bytes, stops.byteOffset + stops.byteLength);
    }
    if (!shared) {
      const recent = new Uint16Array(Math.min(pack.routes.length, 512));
      for (let i = 0; i < pack.routes.length; i++) {
        const j = matchingRun(pack.routes, recent, i);
        if (j < 0) continue;
        repeats ??= new Uint16Array(pack.routes.length);
        repeats[i] = j + 1;
        total -= pack.routes[i].stops.length;
      }
    }
    calls = shared ? new Uint16Array(shared.slice(0, bytes)) : new Uint16Array(total);
    transfer.push(calls.buffer);
  }
  // Long lists share one private buffer. A fallback can still read the
  // original arrays if a worker stops after taking ownership.
  const minutes = size ? new Uint16Array(size) : null;
  if (minutes) transfer.push(minutes.buffer);
  function timetable(values) {
    if (!minutes || values.length < minimum) return values;
    const start = offset;
    for (let i = 0; i < values.length; i++) {
      const t = values[i];
      if (!Number.isInteger(t) || t < 0 || t >= 2880) throw new RangeError('Invalid regional service departures');
      minutes[offset++] = t;
    }
    return minutes.subarray(start, offset);
  }
  const routes = new Array(pack.routes.length);
  for (let i = 0; i < pack.routes.length; i++) {
    const route = pack.routes[i];
    let stops = route.stops;
    if (shared) {
      stops = new Uint16Array(calls.buffer, stops.byteOffset, stops.length);
    } else if (repeats?.[i]) {
      // Share only the worker's private copy. The fallback owns its original.
      stops = routes[repeats[i] - 1].stops;
    } else if (calls) {
      calls.set(stops, cursor);
      const start = cursor;
      cursor += stops.length;
      stops = calls.subarray(start, cursor);
    }
    // A joined pack has two operators. Preserve ownership and the source
    // of timings without cloning absent schedules or repeating today's runs.
    const line = { areaId: route.areaId !== pack.id, stops, kind: route.kind };
    if (route.orderEstimated) line.orderEstimated = true;
    if (route.departures != null) line.departures = timetable(route.departures);
    if (route.departuresEstimated) line.departuresEstimated = true;
    if (route.offsets != null) line.offsets = route.offsets;
    if (route.offsetsEstimated) line.offsetsEstimated = true;
    if (route.previousDepartures != null && route.previousDepartures !== route.departures) {
      line.previousDepartures = timetable(route.previousDepartures);
    }
    if (route.previousEstimated != null) line.previousEstimated = route.previousEstimated;
    if (route.nextDepartures != null) line.nextDepartures = route.nextDepartures;
    if (route.nextEstimated != null) line.nextEstimated = route.nextEstimated;
    if (route.publishedOrigins) line.publishedOrigins = route.publishedOrigins;
    routes[i] = line;
  }
  worker.postMessage({ positions, shifts, routes }, transfer);
}

export function createSearch(pack, planner) {
  let worker, idle, serial = 0;
  let unavailable = typeof Worker !== 'function';
  const pending = new Map();

  function stop() {
    clearTimeout(idle);
    if (worker) {
      worker.onmessage = worker.onmessageerror = worker.onerror = null;
      worker.terminate();
      worker = null;
    }
  }

  function settle(id, result) {
    const job = pending.get(id);
    if (!job) return;
    clearTimeout(job.timer);
    pending.delete(id);
    job.resolve(result);
  }

  // Module workers are unavailable in some webviews. A load error or blocked
  // worker must also allow the journey to finish using the board's planner.
  function fallback() {
    stop();
    unavailable = true;
    for (const [id, job] of pending) {
      try {
        settle(id, planner.plan(job.from, job.to, job.minute, job.options));
      } catch (error) {
        clearTimeout(job.timer);
        pending.delete(id);
        job.reject(error);
      }
    }
  }

  function start() {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      settle(data.id, data.journey);
      if (!pending.size) idle = setTimeout(stop, 60000);
    };
    worker.onmessageerror = worker.onerror = fallback;
    initialize(worker, pack);
  }

  async function plan(from, to, minute, options) {
    if (!planner) return null;
    if (unavailable) return planner.plan(from, to, minute, options);
    clearTimeout(idle);
    return new Promise((resolve, reject) => {
      const id = ++serial;
      const timer = setTimeout(fallback, 10000);
      pending.set(id, { from, to, minute, options, resolve, reject, timer });
      try {
        if (!worker) start();
        worker.postMessage({ id, from, to, minute, options });
      } catch {
        fallback();
      }
    });
  }

  function dispose() {
    stop();
    for (const id of pending.keys()) settle(id, null);
    pack = planner = null;
  }
  return { plan, dispose };
}
