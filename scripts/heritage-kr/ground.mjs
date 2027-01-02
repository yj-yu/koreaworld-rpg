// World positions, and which places the game already models by hand.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const json = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
export const ORIGIN = json('public/chunks/manifest.json').origin;
export const toWorld = (lat, lon) => [(lon - ORIGIN.lon) * ORIGIN.kx, (ORIGIN.lat - lat) * ORIGIN.kz];

// A grid of points that answers "what is within r metres?".
export function pointGrid(cell = 250) {
  const cells = new Map(), key = (x, z) => Math.floor(x / cell) + '_' + Math.floor(z / cell);
  return {
    add(x, z, item) { const k = key(x, z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push([x, z, item]); },
    near(x, z, r) {
      const out = [], n = Math.ceil(r / cell);
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const p of cells.get(key(x + i * cell, z + j * cell)) || []) { const d = Math.hypot(p[0] - x, p[1] - z); if (d <= r) out.push([d, p[2]]); }
      return out.sort((a, b) => a[0] - b[0]);
    },
  };
}

// The city wall of Seoul is modelled in sections along its whole length: the one point of the register stands for all of them.
const WHOLE = [/한양도성/];
const words = s => s.replace(/[^가-힣0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 1);

// A field of graves is modelled as one park, under a name of its own: any such park close by stands for the registered field.
const FIELDS = [/지석묘|고인돌/, /고분군|왕릉원|고분공원/];

// In Seoul a model often carries a shorter name than the register ("Taereung" for "Taereung and Gangneung of Seoul"): there one shared
// word of the place is enough, within a palace, tomb park or temple ground.
const PLAIN = new Set(['서울', '전각', '한옥', '일원', '유적']);
const sameGround = (own, h) => { const theirs = words(h.name || '').filter(w => !PLAIN.has(w)), mine = own.filter(w => !PLAIN.has(w)), joined = mine.join(''); return theirs.length && (joined.includes(theirs[0]) || mine.some(w => theirs.some(t => t.startsWith(w.replace(/[과와]$/, ''))))); };

/** Places with a model of their own. covers(x, z, name, city): the site lies on such a model, or is the same thing standing close by. */
export function modelled() {
  const grid = pointGrid();
  for (const h of json('public/data/world-static.json').heroLandmarks) grid.add(...toWorld(h.lat, h.lon), h);
  const whole = WHOLE.filter(f => json('public/data/world-static.json').heroLandmarks.some(h => f.test(h.name || '')));
  return {
    covers(x, z, name, city = false) {
      if (whole.some(f => f.test(name))) return true;
      const own = words(name);
      return grid.near(x, z, 400).some(([d, h]) => d < (h.exclusionRadius || 20) + 6 || d < 160 && own.length > 1 && own.every(w => (h.name || '').includes(w)) || FIELDS.some(f => f.test(name) && f.test(h.name || '')) || city && d < 500 && sameGround(own, h));
    },
  };
}
