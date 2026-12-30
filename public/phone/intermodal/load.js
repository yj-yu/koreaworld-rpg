const asset = name => new URL(name, import.meta.url);
async function read(name, signal) {
  const response = await fetch(asset('../../data/intermodal/' + name), { signal });
  if (!response.ok) throw Error('Unavailable timetable: ' + response.status);
  return response;
}

export async function directory(signal) {
  const response = await fetch(new URL('../../data/intermodal/directory.json', import.meta.url), { signal });
  if (!response.ok) throw Error('Unavailable station index: ' + response.status);
  const data = await response.json();
  const [coach, rail] = data.modes;
  if (data.version !== 1 || coach.base !== 0 || rail.base !== coach.size ||
      rail.base + rail.size !== data.stops.length || !data.stops.every(([name, x, z]) =>
        typeof name === 'string' && Number.isFinite(x) && Number.isFinite(z))) throw Error('Bad station index');
  return data;
}

export async function calculate(data, query, signal) {
  const [{ decode }, engine] = await Promise.all([
    import('./service.js'), query.board ? import('./board.js') :
      query.arriveBy ? import('./arrive.js') : import('./route.js')
  ]);
  signal?.throwIfAborted();
  const tables = await Promise.all(['coach', 'rail'].map(async (mode, i) => {
    if (query.mode !== 'any' && mode !== query.mode) return [];
    const buffer = await (await read(mode + '.bin', signal)).arrayBuffer();
    signal?.throwIfAborted();
    return decode(buffer, data.modes[i], query.board ? query : undefined, !query.board);
  }));
  signal?.throwIfAborted();
  if (query.goal) {
    const { nearGoal } = await import('./goal-search.js');
    signal?.throwIfAborted();
    return nearGoal(data, tables, query);
  }
  if (query.board) {
    return engine.departures(tables[query.mode === 'coach' ? 0 : 1], query);
  }
  const graph = engine.prepare(data, tables, query.arriveBy);
  const journeys = query.arriveBy ? engine.latest(graph, query) : engine.search(graph, query);
  if (journeys.length) return { journeys, options: [] };
  const { alternatives, otherNetwork } = await import('./alternatives.js');
  signal?.throwIfAborted();
  const options = query.arriveBy ? engine.nearbyDeadlines(data, graph, query) : alternatives(data, graph, query);
  const retryMode = !options.length && otherNetwork(data, query);
  return retryMode ? { journeys, options, retryMode } : { journeys, options };
}

// Keep the station picker responsive. A query owns its worker, including
// the timetable buffers, until the response, timeout or navigation away.
export function plan(data, query, signal) {
  signal.throwIfAborted();
  let worker;
  try {
    worker = new Worker(asset('worker.js'), { type: 'module' });
  } catch {
    return calculate(data, query, signal);
  }
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      worker.terminate();
      signal.removeEventListener('abort', abort);
    };
    const abort = () => { cleanup(); reject(signal.reason); };
    signal.addEventListener('abort', abort, { once: true });
    worker.onmessage = ({ data: result }) => {
      cleanup();
      if (result.error) reject(Error(result.error));
      else resolve(result.journeys);
    };
    worker.onerror = event => {
      event.preventDefault();
      cleanup();
      resolve(calculate(data, query, signal));
    };
    try { worker.postMessage({ data, query }); }
    catch (error) { cleanup(); reject(error); }
  });
}
