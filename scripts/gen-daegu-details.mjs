// Daegu landmarks as KO-OP's own procedural models (CC BY-SA 4.0).
// Plans: OpenStreetMap building outlines (ODbL) read from the national map tiles, true world axes (x east, z south).
// 83 Tower: 202 m = 153 m body + 49 m mast, octagonal, 3-storey base (https://namu.moe/w/83%ED%83%80%EC%9B%8C). Tier sizes and levels estimated.
// Baseball park: octagonal bowl opened in 2016, 99.5 m foul lines and 122.5 m centre; stand levels, roofs and bearing estimated.
// Stadium: two inclined arches of 273 m span, 28.3 m rise, 24 membrane panels per roof
//   (https://www.newsteelconstruction.com/wp/taegu-stadium-south-korea/). Bowl section and colours estimated.
// Gyesan Cathedral: Latin cross, nave and two aisles, red and black brick, granite footing, two octagonal spires
//   (https://encykorea.aks.ac.kr/Article/E0014060). Heights and bays estimated.
// Dongdaegu Station, Seomun Market, EXCO: map outlines; heights, bays and materials estimated from general knowledge.
// Usage: node scripts/gen-daegu-details.mjs [id ...]
import { exportLeveled } from './lib/leveled-kit.mjs';

const MODELS = {
  'daegu-83-tower': ['tower83', 'tower83'],
  'daegu-stadium': ['stadium', 'stadium'],
  'daegu-gyesan-cathedral': ['gyesan', 'gyesan'],
  'dongdaegu-station-ktx': ['dongdaegu', 'dongdaegu'],
  'daegu-seomun-market': ['seomun', 'seomun'],
  'civic-daegu-exco': ['exco', 'exco'],
};
// The viewer flips normals on back faces, so make each winding agree with its normals.
function settle(k) {
  for (const { pos, norm, idx } of k.buckets) for (let t = 0; t < idx.length; t += 3) {
    const [i, j, q] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], a = [0, 1, 2].map(m => pos[j + m] - pos[i + m]), c = [0, 1, 2].map(m => pos[q + m] - pos[i + m]);
    const n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
    if (n.reduce((s, v, m) => s + v * (norm[i + m] + norm[j + m] + norm[q + m]), 0) < 0) [idx[t + 1], idx[t + 2]] = [idx[t + 2], idx[t + 1]];
  }
}
const only = process.argv.slice(2);
for (const [id, [file, fn]] of Object.entries(MODELS)) {
  if (only.length && !only.includes(id)) continue;
  const m = await import(`./lib/daegu/${file}.mjs`);
  const L = m[fn](); settle(L.b); settle(L.d);
  console.log(JSON.stringify(await exportLeveled(L, id)));
}
