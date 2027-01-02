import { asJourney, indexMarkets } from './market-records.js';

const source = new URL('../../data/regional-pass/market-circuits.json', import.meta.url);
// Keep saves when an older pack lacks the route.
const releasedRoutes = 133;

async function readCatalogue(url, signal) {
  if (url.protocol === 'file:' && globalThis.process?.getBuiltinModule) {
    const fs = globalThis.process.getBuiltinModule('node:fs/promises');
    return JSON.parse(await fs.readFile(url, { encoding: 'utf8', signal }));
  }
  const response = await fetch(url, { signal });
  if (!response.ok || response.status === 206) throw new Error('Market data HTTP ' + response.status);
  return response.json();
}

async function load(read, signal, id) {
  const data = await read(source, signal);
  if (signal?.aborted) return null;
  try {
    return indexMarkets(data, id);
  } catch (error) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw error;
  }
}

// Only unsignalled requests share a full catalogue.
export function createMarketLoader(read = readCatalogue) {
  let pending;
  return async function extraRoutes(category, context = {}) {
    if (category !== 'delivery' || context.signal?.aborted) return [];
    const { signal, id } = context;
    if (id != null && (typeof id !== 'string' || !id.startsWith('cargo-extra-'))) return [];
    if (context.limit === 0 && id == null) return [];
    let catalogue, rank, dates;
    try {
      const rows = signal ? load(read, signal, id) :
        (pending ??= load(read).finally(() => { pending = undefined; }));
      // Saved deliveries already chose their stops. For a new journey,
      // fetch the ranking and market dates alongside the catalogue.
      if (id != null) catalogue = await rows;
      else [catalogue, rank, dates] = await Promise.all([
        rows, import('./market-rank.js'), import('./market-calendar.js')
      ]);
    } catch (error) {
      if (signal?.aborted) return [];
      throw error;
    }
    if (!catalogue || signal?.aborted) return [];
    if (id != null) {
      const row = catalogue.byId.get(id);
      if (row) return [asJourney(row)];
      if (catalogue.byId.size < releasedRoutes) throw new Error('Incomplete market catalogue');
      return [];
    }
    const now = typeof context.now === 'function' ? context.now() : context.now;
    const options = { ...context, done: context.done ?? context.saved?.passStamps };
    return rank.selectRows(catalogue, options, dates.marketCalendar(now)).map(asJourney);
  };
}

export const extraRoutes = createMarketLoader();
