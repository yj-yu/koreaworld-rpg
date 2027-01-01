// Central Busan landmarks (Seomyeon, Munhyeon, Yeonsan, Sajik, UN park, Oryukdo).
// Usage: node scripts/gen-seomyeon-details.mjs [id ...]   No ids builds all of them.
// Footprints and axes: OpenStreetMap (ODbL) through the game map tiles.
// Each file in scripts/lib/seomyeon/ lists its own facts, sources and estimates.
import { exportLeveled } from './lib/leveled-kit.mjs';

const FILES = {
  'busan-bifc': 'bifc', 'busan-asiad-stadium': 'asiad', 'busan-sajik-baseball': 'sajik',
  'civic-busan-city-hall': 'city-hall', 'memorial-busan-un-cemetery': 'un-park',
  'sky-busan-oryukdo': 'oryukdo', 'civic-busan-district-court': 'court',
  'arts-busan-cultural': 'culture-center', 'busan-bujeon-market': 'bujeon-market', 'busan-pnu-main-gate': 'pnu-gate',
  'lib-busan-library': 'busan-library', 'hyanggyo-busan-dongnae': 'dongnae-hyanggyo', 'terminal-busan-nopo': 'nopo-terminal',
};
// Double sided materials light a face by its winding, so turn every triangle toward its normal.
function faceNormals({ buckets }) {
  for (const { pos, norm, idx } of buckets) for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]].map(k => k * 3), u = [0, 1, 2].map(k => pos[b + k] - pos[a + k]), v = [0, 1, 2].map(k => pos[c + k] - pos[a + k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if ([0, 1, 2].reduce((t, k) => t + n[k] * (norm[a + k] + norm[b + k] + norm[c + k]), 0) < 0) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  }
}
const ids = process.argv.slice(2);
for (const id of ids.length ? ids : Object.keys(FILES)) {
  const { build } = await import(`./lib/seomyeon/${FILES[id]}.mjs`);
  const L = build(); faceNormals(L.b); faceNormals(L.d);
  const r = await exportLeveled(L, id, { finish:L.finish });
  console.log(JSON.stringify(r));
  if (r.standard > 10000 || r.full > 16000 || r.bytes > 640 * 1024) throw Error(`${id}: over budget`);
  L.afterExport?.();
}
