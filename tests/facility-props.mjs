// 시설 소품 17종의 세 버전: 예산, 같은 크기와 바닥 자리, 뒤집힌 바닥 없음, 충돌 상자 안의 몸통
// Budgets: design-principle/static-assets/README.md. The clock tower is an ordinary prop, the rest are large ones.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseGlbGeometries } from '../src/glb-lite.js';

const read = f => readFileSync(new URL('../public/' + f, import.meta.url));
const load = name => { const b = read(`models/${name}.glb`); return Object.values(parseGlbGeometries(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)))[0]; };
// 배치 자료(축척, 충돌)가 기대는 바닥 크기 x, z와 꼭대기
const SIZE = {
  'apt-playground': [12, 9, 2.95], 'school-yard': [84, 48, .21], 'school-yard-turf': [84, 48, .21], 'school-clock-tower': [3.58, 3.53, 5.93], 'parking-lot': [20, 16, .16],
  'public-toilet': [6.6, 4.6, 3.07], 'pitch-tennis': [36, 18, 1.95], 'pitch-basketball': [32, 19, 3.95], 'pitch-badminton': [16, 9, 1.59], 'pitch-soccer': [100, 64, 2.09],
  'plaza-fountain-round': [6, 6, 2.6], 'plaza-fountain-rect': [6, 4, 2.2], ...Object.fromEntries(['sk', 'gs', 'soil', 'hd', 'etc'].map(k => ['gas-canopy-' + k, [16, 10, 5.93]])),
};
const files = JSON.parse(read('data/rooftop-props-meta.json')).files;
let total = 0;
for (const [name, [w, d, top]] of Object.entries(SIZE)) {
  assert.ok(files.includes(name), name);
  const cap = name === 'school-clock-tower' ? [300, 1000, 2000] : [900, 3000, 6000];
  const tris = ['-far', '', '-hi'].map((suffix, i) => {
    const g = load(name + suffix), n = g.index.count / 3, id = name + suffix; g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    assert.ok(n <= cap[i], `${id}: ${n} triangles`);
    assert.ok(Math.abs(max.x - min.x - w) < .06 && Math.abs(max.z - min.z - d) < .06, `${id}: footprint ${max.x - min.x} x ${max.z - min.z}`);
    assert.ok(Math.abs(max.x + min.x) < .06 && Math.abs(max.z + min.z) < .06, `${id}: off centre`);
    assert.ok(Math.abs(max.y - top) < .08, `${id}: top ${max.y}`);
    for (const k of ['position', 'normal', 'color']) assert.equal(g.attributes[k].itemSize, 3, `${id}: ${k}`);
    // 저장된 법선과 삼각형이 감긴 방향이 같아야 게임(앞면만 그림)에서 구멍이 나지 않는다
    const P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array; let wrong = 0;
    for (let t = 0; t < I.length; t += 3) {
      const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], u = [0, 1, 2].map(k => P[b + k] - P[a + k]), v = [0, 1, 2].map(k => P[c + k] - P[a + k]);
      const x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(...x); // 급히 꺾인 관은 부드러운 법선이 조금 어긋난다
      if (l > 2e-4 && x[0] * (N[a] + N[b] + N[c]) + x[1] * (N[a + 1] + N[b + 1] + N[c + 1]) + x[2] * (N[a + 2] + N[b + 2] + N[c + 2]) < -.3 * l) wrong++;
    }
    assert.equal(wrong, 0, `${id}: ${wrong} triangles face inwards`);
    return n;
  });
  assert.ok(tris[0] < tris[1] && tris[1] < tris[2], `${name}: ${tris}`);
  total += tris[1];
}
console.log(`[PASS] facility-props: ${Object.keys(SIZE).length} props in three versions, ${total} standard triangles in all`);
