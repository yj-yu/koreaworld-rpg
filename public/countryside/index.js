// The countryside outside Seoul: what stands at the entrance of a village, in farmyards, along canals and fields, on the hills, at small harbours and by the
// national roads. Every theme is a site module of public/nature/index.js, so all of them are drawn by the one shared mesh of kit.js, which is nearly empty
// outside Seoul: however many themes there are, one draw call, one shadow draw and at most 10,000 triangles.
// Loaded when the player first leaves the area of Seoul. A theme exports what a module of public/nature does (see there), and its env has in addition:
//   env.villages.near(x, z, r)  villages of public/data/country, see village-format.js; env.villages.town(v) -> { sido, county, town }
//   env.county(x, z)            the farm region of public/data/nature/farmland.json, or null in the north and far out at sea
//   env.day, env.hour           day of the year (0 to 365) and hour (with fraction) in Korea
// away(), if a theme has it, is called while the player is in Seoul.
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
export function countryEnv(env, get, farm) {
  const villages = createVillages(get);
  let regions = null;
  farm.then(d => { regions = d; }, () => {});
  const more = {
    villages,
    county: (x, z) => regions && regionAt(regions, x, z),
    get day() { return koreanTime().day; },
    get hour() { return koreanTime().hour; },
  };
  return Object.create(env, Object.getOwnPropertyDescriptors(more));
}

async function getFile(name, signal) {
  const r = await fetch(new URL('data/country/' + name, document.baseURI), { signal });
  if (!r.ok) throw new Error(name + ' ' + r.status);
  return name.endsWith('.json') ? r.json() : new Uint8Array(await r.arrayBuffer());
}

/** Loads the themes one by one and hands each to add({ m, data, env }) */
export async function loadCountry(env, add, failed, signal) {
  if (signal?.aborted) return;
  const own = countryEnv(env, getFile, env.json('nature/farmland.json'));
  let outsideHome = false;
  signal?.addEventListener('abort', () => own.villages.away(), { once: true });
  for (const theme of THEMES) {
    try {
      const m = await theme();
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
