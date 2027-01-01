// What became of the rules in each province, for the report of the bake (data/roads/regional-turns-coverage.json).
// The province of a junction comes from the lookups the game uses (power-plants-province.mjs), an estimate near a border.
import { readFileSync } from 'node:fs';
import { SIDO, createAssigner } from '../power-plants-province.mjs';
import { O } from '../korea-cells.mjs';

export { SIDO };
const TURNS = ['left', 'right', 'straight', 'uturn'];
// The movement a rule forbids, from its two headings (steps of 256, right positive)
export function movement(r) {
  const deg = ((r.out - r.in + 384) % 256 - 128) * 360 / 256;
  return Math.abs(deg) >= 150 ? 'uturn' : Math.abs(deg) <= 30 ? 'straight' : deg < 0 ? 'left' : 'right';
}

export function createCoverage(root) {
  const json = f => JSON.parse(readFileSync(new URL(f, root), 'utf8'));
  const assign = createAssigner(json('public/data/kr-dong-points.json'), json('public/data/gov/korea-gov.json').units);
  const row = () => ({ movements: 0, matched: 0, closed: 0, kept: 0, left: 0, right: 0, straight: 0, uturn: 0 });
  const rows = SIDO.map(row), total = row();
  return {
    // fate: 'unmatched', 'closed' (matched, but it would close a road) or 'kept'
    add(rule, fate) {
      const { sido } = assign({ lat: O.lat - rule.z / O.kz, lon: O.lon + rule.x / O.kx });
      for (const r of [rows[sido], total]) {
        r.movements++;
        if (fate !== 'unmatched') r.matched++;
        if (fate === 'closed') r.closed++;
        if (fate === 'kept') { r.kept++; r[movement(rule)]++; }
      }
    },
    report() {
      const rate = r => ({ ...r, matchRate: r.movements ? Math.round(1000 * r.matched / r.movements) / 1000 : 0 });
      return { provinces: Object.fromEntries(SIDO.map((s, i) => [s, rate(rows[i])])), total: rate(total) };
    },
  };
}
export { TURNS };
