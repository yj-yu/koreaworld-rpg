// Keeps the wild trees of Hyochang Park off its graves, shrine yard, gate, and court (public/places/hyochang-park-build.js).
//   Circles in public/data/landmark-tree-clear.json, metres of the game; run again after moving a place.
//   node scripts/hyochang-trees.mjs     then scripts/nature/park-woods.mjs
import { clearLandmarkTrees } from './lib/landmark-tree-clear.mjs';
process.chdir(new URL('..', import.meta.url).pathname);
const at = (x, z, r, name) => clearLandmarkTrees({ name: '효창공원', x, z, ry: 0 }, [[0, 0, r, name]]);
at(-1537, 2350, 18, '의열사'); at(-1529, 2372, 15, '의열사 마당'); at(-1551, 2366, 15, '의열사 서쪽 마당'); at(-1521, 2391, 9, '의열문 앞'); at(-1505, 2400, 7, '의열문 동쪽 마당');
at(-1629, 2358, 17, '백범 묘'); at(-1608, 2374, 8, '백범 묘 계단'); at(-1453, 2342, 16, '삼의사 묘'); at(-1448, 2361, 10, '삼의사 묘 아래');
at(-1342, 2458, 13, '임정요인 묘'); at(-1402, 2455, 10, '창열문'); at(-1533, 2418, 6.5, '이봉창 의사 상');
at(-1594, 2459, 15, '기념관 앞마당'); at(-1514, 2369, 7, '의열사 동쪽 마당'); at(-1529, 2338, 9, '의열사 뒤');
