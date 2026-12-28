// How much of each province the posted limits reach, for the bake's report (data/roads/regional-speed-coverage.json).
// The province of a 500 m slot is that of its middle, by the lookups the game uses (scripts/lib/power-plants-province.mjs):
// an estimate, as the repository has no boundary polygons. A slot near a border can count for the neighbour.
import { readFileSync } from 'node:fs';
import { SIDO, createAssigner } from '../power-plants-province.mjs';
import { O } from '../korea-cells.mjs';

export { SIDO };
const round = km => Math.round(km * 10) / 10;

export function createCoverage(root) {
  const json = f => JSON.parse(readFileSync(new URL(f, root), 'utf8'));
  const assign = createAssigner(json('public/data/kr-dong-points.json'), json('public/data/gov/korea-gov.json').units), slots = new Map();
  const sidoAt = (x, z) => {
    const tx = Math.floor(x / 500), tz = Math.floor(z / 500), k = tx * 100003 + tz;
    if (!slots.has(k)) slots.set(k, assign({ lat: O.lat - (tz * 500 + 250) / O.kz, lon: O.lon + (tx * 500 + 250) / O.kx }).sido);
    return slots.get(k);
  };
  // main: classes 0 to 2 (expressways, national and provincial roads, city arterials). back: 3 and 4.
  const rows = SIDO.map(() => ({ mainM: 0, mainPostedM: 0, backM: 0, backPostedM: 0, osmM: 0, osmUsedM: 0 }));
  return {
    sidoAt,
    road(x, z, c, metres, posted) { const r = rows[sidoAt(x, z)], k = c <= 2 ? 'main' : 'back'; r[k + 'M'] += metres; if (posted) r[k + 'PostedM'] += metres; },
    osm(x, z, metres, used) { const r = rows[sidoAt(x, z)]; r.osmM += metres; if (used) r.osmUsedM += metres; },
    // km and shares per province, and for the country outside Seoul
    report() {
      const row = r => ({
        mainKm: round(r.mainM / 1000), mainPostedKm: round(r.mainPostedM / 1000), mainShare: r.mainM ? Math.round(1000 * r.mainPostedM / r.mainM) / 1000 : 0,
        backKm: round(r.backM / 1000), backPostedKm: round(r.backPostedM / 1000),
        osmKm: round(r.osmM / 1000), osmUsedKm: round(r.osmUsedM / 1000), matchRate: r.osmM ? Math.round(1000 * r.osmUsedM / r.osmM) / 1000 : 0,
      });
      const all = { mainM: 0, mainPostedM: 0, backM: 0, backPostedM: 0, osmM: 0, osmUsedM: 0 };
      for (const r of rows) for (const k in all) all[k] += r[k];
      return { provinces: Object.fromEntries(SIDO.map((s, i) => [s, row(rows[i])])), total: row(all) };
    },
  };
}
