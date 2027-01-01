// roadAt, sidewalkAt가 삼각형 범위(triBounds)로 건너뛰는 점은 triHitY가 반드시 NaN이어야 한다: 허용 오차(무게중심 -0.001 ~ 1.001) 가장자리와 가늘고 작은 삼각형까지 무작위로 확인
import { triHitY, triBounds } from '../src/streamer.js';
let q = 5; const r = () => ((q = (q * 1103515245 + 12345) >>> 0) / 4294967296);
let hits = 0, edge = 0, bad = 0, skipped = 0, n = 0;
for (let t = 0; t < 60000; t++) {
  const ox = (r() - .5) * 6e4, oz = (r() - .5) * 6e4, sc = 10 ** (r() * 4.5 - 2.5), thin = r() < .3 ? 10 ** (-r() * 4) : 1;
  const P = new Float32Array(9); for (let k = 0; k < 3; k++) { P[k * 3] = ox + (r() - .5) * sc; P[k * 3 + 1] = r() * 50; P[k * 3 + 2] = oz + (r() - .5) * sc * thin; }
  const B = triBounds(P, [0, 3, 6]);
  for (let k = 0; k < 24; k++) {
    let u = r() * 1.2 - .1, v = r() * 1.2 - .1; if (k % 3 === 0) { u = [-.001, 1.001, 0, .5][k % 4] + (r() - .5) * 2e-6; v = [-.001, 0, 1.001, .501][(k >> 1) % 4] + (r() - .5) * 2e-6; }
    const x = u * P[0] + v * P[3] + (1 - u - v) * P[6], z = u * P[2] + v * P[5] + (1 - u - v) * P[8];
    const y = triHitY(P, 0, 3, 6, x, z), out = x < B[0] || x > B[1] || z < B[2] || z > B[3]; n++;
    if (y === y) { hits++; if (out) bad++; if (u < 0 || v < 0 || u + v > 1) edge++; } else if (out) skipped++;
  }
}
console.log(JSON.stringify({ samples: n, hits, hitsOutsideTriangle: edge, skippedByBounds: skipped, wronglySkipped: bad })); process.exit(bad ? 1 : 0);
