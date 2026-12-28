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
  () => import('./substation/index.js'),
  () => import('./paddy/theme.js'), // the ground of the paddies, and one more draw call among standing crops
  () => import('./animals/theme.js'), // one more draw call near farm animals
  () => import('./birds/theme.js'), // one more draw call near a wintering place, in season
  () => import('../beaches/theme.js'), // one more draw call near a beach: who moves there (beaches/visit.js)
  () => import('../beaches/shades.js'), // and one more in the open season, for the rows of parasols
  () => import('./people/theme.js'), // one more draw call near people at work
  () => import('./sound/theme.js'), // no draw call: what is to be heard
  () => import('../fivedays/theme.js'), // five-day markets, one more draw call near a cauldron or pan
  () => import('../retreats/theme.js'), // recreational forests, camp sites, hot springs: one more draw call where smoke or steam rises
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

// Handle errors immediately even if the preceding theme is still loading.
// A failed lookup is reported in order, or discarded if this visit ends.
async function prepare(theme) {
  try { return { module: await theme() }; }
  catch (error) { return { error }; }
}

/** Register one theme at a time, importing at most one extra module ahead. */
export async function loadCountry(env, add, failed, signal, fields) {
  if (signal?.aborted) return;
  const farm = fields ? fields.registry() : env.json('nature/farmland.json', signal);
  const own = countryEnv(env, getFile, farm, fields);
  // Keep scene-owned requests cancellable. Shared tide tables belong to
  // other scenes too, so leave their lifetime with the original provider.
  own.json = (name, request) => env.json(name, request ?? (name.startsWith('country/') ? signal : undefined));
  let outsideHome = false;
  signal?.addEventListener('abort', () => own.villages.away(), { once: true });
  let pending;
  for (let i = 0; i < THEMES.length; i++) {
    if (signal?.aborted) return;
    try {
      let m;
      if (i < 3) {
        // Leave the network to the village, yards and fields on arrival.
        m = await THEMES[i]();
      } else {
        // Import one dependency tree at a time. Overlap the next import
        // with this theme's data, not its burst of JavaScript requests.
        const result = await (pending || prepare(THEMES[i]));
        if (signal?.aborted) return;
        pending = i + 1 < THEMES.length ? prepare(THEMES[i + 1]) : null;
        if ('error' in result) throw result.error;
        m = result.module;
      }
      if (signal?.aborted) return;
      const data = await m.load?.(own);
      if (signal?.aborted) return;
      if (m.away) signal?.addEventListener('abort', () => m.away(data), { once: true });
      function sites(d, x, z, r) {
        if (signal?.aborted) return [];
        if (outside(x, z)) {
          outsideHome = true;
          return m.sites(d, x, z, r, own);
        }
        if (outsideHome) {
          outsideHome = false;
          own.villages.away();
        }
        return m.away?.(d) || [];
      }
      add({ m: { ...m, sites, build: (s, _, out) => m.build(s, own, out) }, data });
    } catch (e) {
      if (signal?.aborted) return;
      failed(e);
    }
  }
}
