// The bathing beaches of Korea: the tone of the sand, what is hired out on it and the people, by season, hour and weather.
//   Out of the main bundle. Everything loads when the player comes near a coast and goes again when they leave it.
//
// A beach is one row in sites/<region>.js:
//   id, name     name as on signs
//   at, r        [lon, lat] of the middle, metres from it within which the beach is live
//   line         [[lon, lat], ...] the water's edge, walked with the sea on the right hand
//   sand         'white' | 'pale' | 'tan' | 'grey' | 'black' | 'pebble', or the measured colour of the dry sand as linear [r, g, b]
//   bed          slope of the bottom off this beach, if it differs from its sea (public/nature/sea.js): .01 stays shallow and bright, .035 falls off fast
//   open, hours  ['07-01', '08-31'] the bathing season with both days, [9, 18] the hours of the lifeguards and the hire; late: ['07-15', '08-15', 21] weeks that close later
//   rows         [{ a, b, back, ranks, gap, kind: 'bed' | 'mat' | 'platform' | 'tent', colors: [0x..] }] parasols and shelters for hire
//   swim         [{ a, b, out }] bathing water inside a rope of floats
//   towers       [m, ...] lookouts of the lifeguards
//   people       1 for a busy city beach, .3 for a quiet one
//   surf         [{ a, b, months: [6, 7], kind: 'surf' | 'sup' }]
//   keep         [[lon, lat, r]] circles left free
//   extra        () => import('../local/xx.js') with `site` or `sites` of props-ext/site-kit.js, what only this beach has
// a, b and the towers are metres along the line, back is metres inland from the drawn water, out metres out to sea.
// Tell in a comment which of it has a source. All other numbers are estimates.
import { createSite } from '../props-ext/site-kit.js';
import { shoreOf, X, Z } from './line.js';
import { isOpen, onDuty, monthNow, mode } from './season.js';
import { createFurniture } from './furniture.js';

// [file, west, south, east, north] with a margin of some 10 km out to sea. They overlap where two coasts meet.
export const REGIONS = [
  ['busan', 128.75, 34.95, 129.40, 35.45, () => import('./sites/busan.js')],
  ['east', 128.20, 35.40, 129.75, 38.75, () => import('./sites/east.js')],
  ['west', 125.90, 34.90, 127.10, 38.00, () => import('./sites/west.js')],
  ['south', 125.80, 33.95, 129.75, 36.40, () => import('./sites/south.js')],
  ['jeju', 126.00, 33.05, 127.10, 33.80, () => import('./sites/jeju.js')],
];
// Dry sand in sunlight, linear. Read by eye from photographs taken at noon (estimates).
export const TONES = { white: [.42, .385, .31], pale: [.31, .262, .192], tan: [.27, .212, .138], grey: [.19, .165, .13], black: [.062, .058, .055], pebble: [.13, .13, .125] };
const MARGIN = 125;

/** Metres out to sea on the map that the ground shader draws from, below 0 inland (it knows 24 m), or null without a map */
export function drawnShore(x, z) {
  const S = globalThis.__koopSea, u = S?.uSea.value, d = S?.tSea.value?.image?.data; if (!d || !(u[3] > 0)) return null;
  const a = (x - u[0]) * u[2], b = (z - u[1]) * u[2], i = Math.floor(a), j = Math.floor(b); if (i < 1 || j < 1 || i > 509 || j > 509) return null;
  const s = a - i, t = b - j, at = (p, q) => d[(q * 512 + p) * 4]; return ((at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t) / 2 - 24;
}
const wild = g => { const w = g.weather; return /rain|snow/.test(w?.mode || '') || w?.liveData?.windSpeedMs >= 12; };

export function createBeaches(scene) {
  const G = () => globalThis.__game, sites = new Map(), sea = { own: 0, mine: 0 }, loading = new Set(), live = new Map(); let dead = false, people = null, asked = false;
  const leave = id => { const b = live.get(id); live.delete(id); b.gone = true; b.goods?.dispose(); b.extra.forEach(s => s.dispose()); people?.leave(id); };
  function enter(site) { const b = { site, shore: null, goods: null, extra: [], gone: false, beat: 0, moved: false }; live.set(site.id, b); site.extra?.().then(m => { if (!b.gone && !dead) b.extra = (m.sites || [m.site]).filter(Boolean).map(s => createSite(scene, s)); }, e => console.warn('[beach]', site.id, e)); }
  function tick() {
    const g = G(), p = g?.st?.pos, c = g?.camera?.position, o = g?.manifest?.origin; if (dead || !p || !o) return;
    const lon = 126.978 + p.x / 88237.38, lat = 37.5665 - p.z / 110950, now = Date.now(), hour = g.hour ?? g.clockH?.() ?? 12;
    for (const [file, w, s, e, n, load] of REGIONS) if (!loading.has(file) && lon > w && lon < e && lat > s && lat < n) { loading.add(file); load().then(m => m.SITES.forEach(b => sites.set(b.id, b)), () => setTimeout(() => loading.delete(file), 8000)); }
    let best = null, bd = 1e9;
    for (const site of sites.values()) {
      const x = X(site.at[0]), z = Z(site.at[1]), d = Math.min(Math.hypot(p.x - x, p.z - z), c ? Math.hypot(c.x - x, c.z - z) : 1e9), r = site.r || 900;
      if (!live.has(site.id)) { if (d < r) enter(site); else continue; } else if (d > r + MARGIN) { leave(site.id); continue; }
      const b = live.get(site.id); b.extra.forEach(s => s.update());
      if (d - r < bd) { bd = d - r; best = site; }
      if (!b.shore) { const mid = shoreOf(site), [mx, mz] = mid.at(mid.length / 2); if (!g.streamer?.hasTerrainAt?.(mx, mz) || drawnShore(mx, mz) === null && (b.wait = (b.wait || 0) + 1) < 40) continue; b.shore = shoreOf(site, drawnShore); }
      // the map of the sea is drawn again as finer ground arrives, and the edge of the water moves with it
      if (!(++b.beat % 6)) { const L = b.shore.length, off = [.2, .5, .8].map(k => drawnShore(...b.shore.at(L * k))), moved = off.filter(d => d !== null && Math.abs(d) > 2).length > 1; if (moved && b.moved) { b.shore = shoreOf(site, drawnShore); b.goods?.dispose(); b.goods = null; people?.leave(site.id); } b.moved = moved; }
      b.goods ||= createFurniture(scene, site, b.shore);
      b.goods.update(onDuty(site, hour, now) && !wild(g), isOpen(site, now));
      if (!people && !asked) { asked = true; import('./people.js').then(m => { if (!dead) people = m.createBeachPeople(scene); }, () => { asked = false; }); }
      people?.update(b, { hour, now, open: isOpen(site, now), duty: onDuty(site, hour, now), wild: wild(g), month: monthNow(now) });
    }
    const u = globalThis.__koopSea?.uSea.value; if (u) { const k = best?.sand || 'pale', t = best && (Array.isArray(k) ? k.map(v => v * .95) : TONES[k]); if (t) u.set([...t, best.sand === 'pebble' ? 2 : 1], 20); else u[23] = 0; }
    const w = globalThis.__koopSea?.uSea.value; if (w) { if (w[11] !== sea.mine) sea.own = w[11]; w[11] = sea.mine = best?.bed ?? sea.own; }
  }
  const timer = setInterval(tick, 500);
  return mode.world = { live, sites, tick, get people() { return people; }, dispose() { dead = true; clearInterval(timer); for (const id of [...live.keys()]) leave(id); people?.dispose(); const u = globalThis.__koopSea?.uSea.value; if (u) u[23] = 0; } };
}
