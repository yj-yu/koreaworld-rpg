// The countryside outside Seoul: what stands at the entrance of a village, in farmyards, along canals and fields, on the hills, at small harbours and by the
// national roads. Every theme is a site module of public/nature/index.js, so all of them are drawn by the one shared mesh of kit.js, which is nearly empty
// outside Seoul: however many themes there are, one draw call, one shadow draw and at most 10,000 triangles.
// Loaded when the player first leaves the area of Seoul. A theme exports what a module of public/nature does (see there), and its env has in addition:
//   env.villages.near(x, z, r)  villages of public/data/country, see village-format.js; env.villages.town(v) -> { sido, county, town }
//   env.county(x, z)            the farm region of public/data/nature/farmland.json, or null in the north and far out at sea
//   env.day, env.hour           game day of the year (0 to 365) and local hour in Korea
// away(), if a theme has it, is called while the player is in Seoul.
import { gameDay } from '../lib/game-day.js';
import { fieldHour } from '../nature/tidal-flats.js';
import { createVillages } from './villages.js';
import { regionAt } from '../nature/farmland-plan.js';

/** Metres round Seoul City Hall that stay with the modules of the city */
export const HOME = 13000;
export const outside = (x, z) => Math.hypot(x, z) > HOME;

export const THEMES = [
  () => import('./village/index.js'),
  () => import('./yard/index.js'),
  () => import('./field/index.js'),
  () => import('./hill/index.js'),
  () => import('./harbour/index.js'),
  () => import('./roadside/index.js'),
  () => import('./stream/index.js'),
  () => import('./workshops/index.js'),
  () => import('./town/index.js'),
  () => import('./cemetery/index.js'),
  () => import('./springs/index.js'), // one more draw call near a hot spring: its steam
  () => import('./works/index.js'),
  () => import('./irrigation/index.js'),
  () => import('./ponds/index.js'),
  () => import('./houses/index.js'),
  () => import('./termini/index.js'),
  () => import('./relics/index.js'),
  () => import('./freight/index.js'), // halls, stores, auctions, cattle markets, scrap yards
  () => import('./substation/index.js'),
  () => import('./paddy/theme.js'), // the ground of the paddies, and one more draw call among standing crops
  () => import('./animals/theme.js'), // one more draw call near farm animals
  () => import('./birds/theme.js'), // one more draw call near a wintering place, in season
  () => import('../beaches/theme.js'), // one more draw call near a beach: who moves there (beaches/visit.js)
  () => import('../beaches/shades.js'), // and one more in the open season, for the rows of parasols
  () => import('./people/theme.js'), // one more draw call near people at work
  () => import('./sound/theme.js'), // no draw call: what is to be heard
  () => import('../fivedays/theme.js'), // five-day markets, one more draw call near a cauldron or pan
  () => import('../gardens/theme.js'), // arboretums, garden parks and public zoos: no draw call, the zoo animals join the mesh of ./animals
  () => import('../gardens/zoo/theme.js'), // one more draw call near a zoo: its enclosures
  () => import('../retreats/theme.js'), // recreational forests, camp sites, hot springs: one more draw call where smoke or steam rises
  () => import('../temples/theme.js'), // the day of the mountain temples: two more draw calls near one, its monks and its incense
  () => import('../workshops-kr/theme.js'), // kilns, paper, indigo, looms, jars and stills: two more draw calls near one, its people and its smoke
  () => import('../zoos/theme.js'), // zoos outside Seoul; their animals are drawn by animals/theme.js
  () => import('../grounds/golf/theme.js'), // golf courses: greens, tees, bunkers, ranges
  () => import('../grounds/pitches/theme.js'), // sports pitches and running tracks
  () => import('../grounds/playgrounds/theme.js'), // playgrounds of estates, parks and villages
  () => import('../grounds/barriers/theme.js'), // walls, fences, hedges and retaining walls of the map
  () => import('../grounds/plots/theme.js'), // allotments, gardens, flowerbeds, vineyards, nurseries
  () => import('../grounds/pits/theme.js'), // quarries, landfills, brownfields
  () => import('../grounds/training/theme.js'), // courses of driving schools, dog parks
  () => import('../grounds/construction/skyline.js'), // building sites: cranes and buildings, seen from far
  () => import('../grounds/construction/theme.js'), // and what lies between them
  () => import('../grounds/masts/theme.js'), // masts, small tanks, water and lookout towers
  () => import('../grounds/standing/theme.js'), // gates, car park arms, public toilets, recycling, viewpoints, fountains
  () => import('../grounds/shore/skyline.js'), // breakwaters, piers and quays with their lights, seen from far
  () => import('../grounds/shore/theme.js'), // and their fittings, gangways and moored boats
  () => import('../grounds/dams/skyline.js'), // dams, weirs and sluices, seen from far
  () => import('../grounds/dams/theme.js'), // and their rails, intakes, gauges and boards
  () => import('../grounds/rides/skyline.js'), // coasters, wheels and slides, seen from far
  () => import('../grounds/rides/theme.js'), // rides, pools, luge tracks, sledge slopes
  () => import('../grounds/farms/skyline.js'), // greenhouse parks, sheds and ponds of mapped farms, seen from far
  () => import('../grounds/farms/theme.js'), // tanks, bales, machines and stores round them
  () => import('../grounds/farms/bays.js'), // and what grows in a greenhouse, from beside it
  () => import('../grounds/points/theme.js'), // benches, guideposts, boards, artworks, bins, racks, charging bays
  () => import('../grounds/points/lamps.js'), // lamps of parks, squares, paths and lanes
  () => import('../grounds/orchards/theme.js'), // orchards and meadows
  () => import('../grounds/factories/skyline.js'), // factory yards: gantry cranes, silos, columns, filters, seen from far
  () => import('../grounds/factories/theme.js'), // and gates, docks, lorries, goods, steel, containers
  () => import('../grounds/campuses/skyline.js'), // trees of schools, hospitals and temples, bell towers of churches
  () => import('../grounds/campuses/theme.js'), // and their gates, flags, yards, gardens and things of the season
  () => import('../grounds/motion/theme.js'), // what moves on the grounds: one more draw call near it
  () => import('../uses/theme.js'), // what one can do at all of these: one more draw call while something is done
];

const KST = 324e5;
const DAY = 864e5;

/** Day of the year and hour in Korea */
export function koreanTime(now = Date.now()) {
  const t = now + KST;
  const year = new Date(t).getUTCFullYear();
  return { day: Math.floor((t - Date.UTC(year, 0, 1)) / DAY), hour: (t % DAY) / 36e5 };
}

/** The env of public/nature/index.js with the things above. get(name): a file of public/data/country */
export function countryEnv(env, get, farm, fields) {
  const villages = createVillages(get);
  let regions = null;
  farm.then(d => { regions = d; }, () => {});
  // Use the same date as the farms and the same clock as livestock and tides.
  // Cache only the current date. A time jump, changing citizen or going online
  // must take effect on the next lookup, even if wall time has not advanced.
  let key, day, year, dayMs, winter;
  function calendar() {
    const today = gameDay();
    if (today === key) return;
    key = today;
    year = Number(key.slice(0, 4));
    const month = Number(key.slice(5, 7));
    winter = month === 12 || month < 3;
    dayMs = Date.parse(key); // 09:00 KST on this date, for weekday and holiday rules
    day = (dayMs - Date.UTC(year, 0, 1)) / DAY;
  }
  const more = {
    villages,
    // A later field retry may have recovered from an offline first visit.
    // Use only the lookup validated against this scene's registry.
    get countyReady() { return regions != null || fields?.regions != null; },
    county(x, z) {
      const data = regions ?? fields?.regions;
      return data ? regionAt(data, x, z, fields?.district) : null;
    },
    get day() { calendar(); return day; },
    get year() { calendar(); return year; },
    get winter() { calendar(); return winter; },
    get dayMs() { calendar(); return dayMs; },
    get hour() { return fieldHour(globalThis.__game) ?? ((Date.now() + KST) % DAY) / 36e5; },
  };
  return Object.create(env, Object.getOwnPropertyDescriptors(more));
}

async function getFile(name, signal) {
  const r = await fetch(new URL('data/country/' + name, document.baseURI), { signal });
  if (!r.ok) throw new Error(name + ' ' + r.status);
  return name.endsWith('.json') ? r.json() : new Uint8Array(await r.arrayBuffer());
}

// Imports and shared data can outlive a visit. Bound only our wait for them.
// A country file owned by this visit can also stop its fetch and body read.
const LIMIT = 30000;
async function bounded(task, signal, label, controller) {
  let timer, cancel;
  const expired = new Promise((_, reject) => {
    cancel = () => {
      reject(signal.reason);
      controller?.abort(signal.reason);
    };
    if (signal?.aborted) return cancel();
    signal?.addEventListener('abort', cancel, { once: true });
    timer = setTimeout(() => {
      const error = new Error('Timed out loading ' + label);
      reject(error);
      controller?.abort(error);
    }, LIMIT);
  });
  try { return await Promise.race([task, expired]); }
  finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

// Handle errors immediately even if the preceding theme is still loading.
// A failed lookup is reported in order, or discarded if this visit ends.
async function prepare(theme, signal) {
  try { return { module: await bounded(theme(), signal, 'country module') }; }
  catch (error) { return { error }; }
}

/** Register one theme at a time, importing at most one extra module ahead. */
export async function loadCountry(env, add, failed, signal, fields) {
  if (signal?.aborted) return;
  const farm = fields ? fields.registry() : env.json('nature/farmland.json', signal);
  const own = countryEnv(env, getFile, farm, fields);
  // Keep scene-owned requests cancellable. Shared tide tables belong to
  // other scenes too, so leave their lifetime with the original provider.
  own.json = (name, request) => {
    if (request || !name.startsWith('country/')) return env.json(name, request);
    if (signal?.aborted) return Promise.reject(signal.reason);
    const controller = new AbortController();
    return bounded(env.json(name, controller.signal), signal, name, controller);
  };
  let outsideHome = false;
  function leaveVillages() {
    own.villages.away();
    own.exerciseStations?.leave();
  }
  signal?.addEventListener('abort', leaveVillages, { once: true });
  async function register(m) {
    const loading = m.load?.(own);
    const data = loading?.then ? await bounded(loading, signal, m.id) : loading;
    if (signal?.aborted) return;
    if (m.away) signal?.addEventListener('abort', () => m.away(data), { once: true });
    function sites(d, x, z, r) {
      if (signal?.aborted) return [];
      if (outside(x, z)) {
        outsideHome = true;
        const local = m.sites(d, x, z, r, own);
        if (m.id === 'village') own.exerciseStations?.look(local, x, z);
        return local;
      }
      if (outsideHome) {
        outsideHome = false;
        leaveVillages();
      }
      return m.away?.(d) || [];
    }
    add({ m: { ...m, sites, build: (s, _, out) => m.build(s, own, out) }, data });
  }

  const missed = [];
  const initialDelay = 5000;
  let pending;
  for (let i = 0; i < THEMES.length; i++) {
    if (signal?.aborted) return;
    const importer = THEMES[i];
    let m;
    try {
      if (i < 3) {
        // Leave the network to the village, yards and fields on arrival.
        m = await bounded(importer(), signal, 'country module');
      } else {
        // Import one dependency tree at a time. Overlap the next import
        // with this theme's data, not its burst of JavaScript requests.
        const result = await (pending || prepare(THEMES[i], signal));
        if (signal?.aborted) return;
        pending = i + 1 < THEMES.length ? prepare(THEMES[i + 1], signal) : null;
        if ('error' in result) throw result.error;
        m = result.module;
      }
      if (signal?.aborted) return;
      await register(m);
    } catch (e) {
      if (signal?.aborted) return;
      failed(e);
      missed.push({ importer, m, delay: initialDelay, after: performance.now() + initialDelay });
    }
  }

  // Reuse the existing scene tick. No retry timers, extra initial downloads or
  // repeated error reports. One slow district file must not start a burst
  // of requests or keep an already registered theme from running.
  if (!missed.length) return;
  let busy = false;
  return function retry(x, z, now = performance.now()) {
    if (busy || !missed.length || signal?.aborted || !outside(x, z)) return;
    const i = missed.findIndex(item => item.after <= now);
    if (i < 0) return;
    const [item] = missed.splice(i, 1);
    busy = true;
    return recover(item, now);
  };

  async function recover(item, now) {
    try {
      item.m ??= await bounded(item.importer(), signal, 'country module');
      if (!signal?.aborted) await register(item.m);
    } catch {
      if (signal?.aborted) return;
      item.delay = Math.min(120000, item.delay * 2);
      item.after = Math.max(performance.now(), now) + item.delay;
      missed.push(item);
    } finally {
      busy = false;
    }
  }
}
