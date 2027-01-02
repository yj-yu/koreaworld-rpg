// The heritage register turned into rows for the game: what stands where, once each.
import { classify } from './classify.mjs';
import { pointGrid, toWorld } from './ground.mjs';

export const CLASSES = ['국보', '보물', '사적', '명승', '천연기념물', '국가민속문화유산', '국가등록문화유산', '시도유형문화유산', '시도기념물', '시도민속문화유산', '문화유산자료'];
// Museums and temple stores hold many works at one address: a few of them stand outside.
const CROWD = 30, MOST = 4;

export function monuments(register, models) {
  const grid = pointGrid(), rows = [], left = { indoors: 0, modelled: 0, crowded: 0, nowhere: 0 };
  // The highest class first, so that a crowded address keeps its best known works.
  const ranked = register.map(r => ({ ...r, rank: CLASSES.indexOf(r.class.replace(/^시도등록문화유산$/, '국가등록문화유산').replace(/^사적 및 명승$/, '사적')) }))
    .sort((a, b) => (a.rank < 0) - (b.rank < 0) || a.rank - b.rank || (a.number < b.number ? -1 : 1));
  for (const r of ranked) {
    const lat = +r.lat, lon = +r.lon, form = classify(r.name, r.class);
    if (!form) { left.indoors++; continue; }
    if (!(lat > 33 && lat < 38.7 && lon > 124 && lon < 132)) { left.nowhere++; continue; }
    const [x, z] = toWorld(lat, lon);
    if (models.covers(x, z, form.name, r.province === '서울')) { left.modelled++; continue; }
    const beside = grid.near(x, z, CROWD);
    if (beside.length >= MOST || beside.some(([d, o]) => o.kind === form.kind && d < 12)) { left.crowded++; continue; }
    const row = { x, z, ...form, rank: Math.max(0, r.rank), county: r.county };
    grid.add(x, z, row); rows.push(row);
  }
  return { rows, left };
}
