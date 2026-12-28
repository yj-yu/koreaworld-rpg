import { platformX, platformZ, projectedX, projectedZ } from '../../app-ext/regional-transit/planner-walk.js';

// Delay the worker and the second index until someone actually asks for
// directions. Only positions and fields affecting the algorithm cross over.
function initialize(worker, pack) {
  const positions = new Float64Array(pack.stops.length * 2);
  // Only send extra coordinates for exceptions to the standard projection.
  const moved = s => platformX(s) !== projectedX(s) || platformZ(s) !== projectedZ(s);
  let count = 0;
  for (let i = 0; i < pack.stops.length; i++) {
    const s = pack.stops[i];
    positions[i * 2] = s.lat;
    positions[i * 2 + 1] = s.lon;
    if (moved(s)) count++;
  }
  const shifts = new Float64Array(count * 3);
  for (let i = 0, k = 0; i < pack.stops.length && k < shifts.length; i++) {
    const s = pack.stops[i];
    if (!moved(s)) continue;
    shifts[k++] = i;
    shifts[k++] = platformX(s);
    shifts[k++] = platformZ(s);
  }
  // A joined pack has exactly two operators. A flag keeps them separate
  // at shared platforms without sending a city ID on every route.
  const routes = pack.routes.map(({ areaId, orderEstimated, stops, kind, departures, offsets, departuresEstimated, offsetsEstimated, previousDepartures, previousEstimated, nextDepartures, nextEstimated, publishedOrigins }) =>
    ({ areaId: areaId !== pack.id, orderEstimated: !!orderEstimated, stops, kind, departures, offsets, departuresEstimated, offsetsEstimated, previousDepartures, previousEstimated, nextDepartures, nextEstimated, publishedOrigins }));
  worker.postMessage({ positions, shifts, routes }, [positions.buffer, shifts.buffer]);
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
