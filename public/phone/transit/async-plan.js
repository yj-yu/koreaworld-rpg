import { matchingRun } from '../../app-ext/regional-transit/planner-time.js';
import { stopUse, platformX, platformZ, projectedX, projectedZ } from '../../app-ext/regional-transit/planner-walk.js';

// Delay the worker and the second index until someone actually asks for
// directions. Only positions and fields affecting the algorithm cross over.
function initialize(worker, pack) {
  const positions = new Float64Array(pack.stops.length * 2);
  // Only send extra coordinates for exceptions to the standard projection.
  // Shelter coordinates are published in decimetres. Only use the
  // narrower wire format when every displaced point round-trips exactly.
  const exact = value => ((value * 10) | 0) / 10 === value;
  let compact = pack.stops.length <= 0x80000000;
  // One word holds a 14-bit platform index and two signed 9-bit
  // displacements from the projected point truncated to decimetres.
  let packed = pack.stops.length <= 16384;
  // Use the not-yet-filled survey buffer as temporary space. Copy just
  // the live words before the latitude and longitude columns overwrite it.
  const words = new Uint32Array(positions.buffer);
  let count = 0;
  for (let i = 0; i < pack.stops.length; i++) {
    const s = pack.stops[i];
    const x = platformX(s), z = platformZ(s);
    const px = projectedX(s), pz = projectedZ(s);
    if (x === px && z === pz) continue;
    if (compact && (!exact(x) || !exact(z))) compact = false;
    if (packed) {
      const dx = x * 10 - Math.trunc(px * 10);
      const dz = z * 10 - Math.trunc(pz * 10);
      if (compact && dx >= -256 && dx <= 255 && dz >= -256 && dz <= 255) {
        words[count] = (i << 18) | ((dx & 511) << 9) | (dz & 511);
      } else packed = false;
    }
    count++;
  }
  packed = packed && count > 0;
  const shifts = packed ? words.slice(0, count) : compact ? new Int32Array(count * 3) : new Float64Array(count * 3);
  const scale = compact ? 10 : 1;
  for (let i = 0, k = 0; i < pack.stops.length; i++) {
    const s = pack.stops[i];
    positions[i * 2] = s.lat;
    positions[i * 2 + 1] = s.lon;
    if (packed || k === shifts.length) continue;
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
  // Unjoined packs have no per-line operator. Keep the original two
  // ownership flags on joined packs, even when the first route is remote.
  const hasAreas = pack.routes.some(route => route.areaId != null);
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
    // A missing kind uses the same speed and frequency as a regular bus.
    const line = route.departures == null ? { stops } : { stops, departures: timetable(route.departures) };
    if (hasAreas) line.areaId = route.areaId !== pack.id;
    if (route.kind !== 'bus' && route.kind != null) line.kind = route.kind;
    if (route.orderEstimated) line.orderEstimated = true;
    if (route.departuresEstimated) line.departuresEstimated = true;
    if (route.offsets != null) line.offsets = route.offsets;
    if (route.offsetsEstimated) line.offsetsEstimated = true;
    if (route.previousDepartures != null && route.previousDepartures !== route.departures) {
      line.previousDepartures = timetable(route.previousDepartures);
    }
    // makeService defaults yesterday's provenance to today's, including
    // routes with no timetable. An explicit false can still be an override.
    const estimated = route.departures == null || route.departuresEstimated === true;
    if (route.previousEstimated != null && route.previousEstimated !== estimated) {
      line.previousEstimated = route.previousEstimated;
    }
    if (route.nextDepartures != null) line.nextDepartures = route.nextDepartures;
    if (route.nextEstimated != null) line.nextEstimated = route.nextEstimated;
    if (route.publishedOrigins) line.publishedOrigins = route.publishedOrigins;
    routes[i] = line;
  }
  // Keep packed shifts out of the legacy initialization path. A stale
  // worker must fall back to the board instead of reading words as triples.
  const data = packed ? { survey: positions, shifts, routes } : { positions, shifts, routes };
  const use = stopUse(pack.stops);
  if (use) data.use = use;
  worker.postMessage(data, transfer);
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
