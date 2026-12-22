// 시장 소품 25종의 세 버전(-hi, 일반, -far) 검사: 삼각형 예산, 같은 크기와 원점, 색이 닮았는지, 원하지 않는 야간 발광이 없는지
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseGlbGeometries } from '../src/glb-lite.js';
import { BUDGET, MARKET_PROPS, build, propClass } from '../scripts/gen-market-prop-glbs.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/rooftop-props-meta.json'), 'utf8'));
const step = (e, x) => (x >= e ? 1 : 0);
// rooftop-props-meta.json frag 의 발광 조건(4 m 아래에서 쓰는 것)
function glow(r, g, b, y) {
  const out = [], hit = (k, v) => v && out.push(k), m = Math.min(r, g, b);
  hit('red', step(.8, y) * step(.6, r - Math.max(g, b))); hit('grn', step(.5, g - Math.max(r, b))); hit('yel', step(.9, Math.min(r, g)) * step(b, .7));
  hit('kM', step(.74, y) * step(y, 1.8) * step(.78, g) * step(.6, b) * step(r, .48)); hit('cM', step(.8, y) * step(y, 2.2) * step(.75, r) * step(.38, g) * step(b, .025));
  hit('dM', step(.7, y) * step(y, 1.6) * step(.75, r) * step(.06, g) * step(g, .22) * step(b, .02)); hit('rM', step(.45, y) * step(y, .95) * step(.88, m));
  hit('hM', step(1.64, y) * step(y, 2.02) * (step(.3, g) * step(.08, b) * step(r, .05) + step(.85, m))); hit('wG', step(2.2, y) * step(y, 5.25) * step(.86, r) * step(.68, g) * step(.26, b) * step(b, .48));
  hit('uL', step(1.55, y) * step(y, 5.65) * (step(.48, b) * step(.48, g) * step(r, .15) + step(.7, r) * step(.22, b) * step(g, .25) + step(.88, r) * step(.44, g) * step(g, .65) * step(.1, b) * step(b, .24) + step(.94, b) * step(.8, r)));
  hit('uI', step(.45, y) * step(y, 2.55) * step(.86, r) * step(.74, g) * step(g, .86) * step(.52, b) * step(b, .68)); hit('pB', step(1.98, y) * step(y, 2.18) * step(.5, r) * step(r, .56) * step(.6, g) * step(g, .66) * step(.58, b) * step(b, .64));
  return out;
}
const GLOW = { 'market-stall-awning': 'uI,wG', 'market-standing-sign': 'uI' };

assert.equal(MARKET_PROPS.length, 25);
for (const name of MARKET_PROPS) {
  assert.ok(meta.files.includes(name), `${name} must stay in the catalog`);
  const L = ['-far', '', '-hi'].map((tail, i) => {
    const b = fs.readFileSync(path.join(ROOT, `public/models/${name}${tail}.glb`)), geos = Object.values(parseGlbGeometries(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)));
    assert.equal(geos.length, 1); const g = geos[0], P = g.getAttribute('position'), C = g.getAttribute('color'), N = g.getAttribute('normal'), I = g.index.array, tris = I.length / 3, at = name + tail;
    assert.ok(P.array instanceof Float32Array && N.array instanceof Float32Array && C.array instanceof Float32Array && C.count === P.count, `${at} attributes`);
    assert.ok(tris <= BUDGET[propClass(name)][i], `${at} has ${tris} triangles`);
    assert.equal(tris, build(name, i).tris, `${at} is not what the generator makes`);
    const tags = new Set(); for (let k = 0; k < P.count; k++) for (const t of glow(C.getX(k), C.getY(k), C.getZ(k), P.getY(k))) tags.add(t);
    assert.equal([...tags].sort().join(), GLOW[name] || '', `${at} night glow`);
    // 넓이로 가중한 평균색
    const c = [0, 0, 0]; let A = 0;
    for (let k = 0; k < I.length; k += 3) {
      const [a, d, e] = I.subarray(k, k + 3), u = [0, 1, 2].map(q => P.array[d * 3 + q] - P.array[a * 3 + q]), v = [0, 1, 2].map(q => P.array[e * 3 + q] - P.array[a * 3 + q]);
      const s = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); A += s; for (let q = 0; q < 3; q++) c[q] += s * (C.array[a * 3 + q] + C.array[d * 3 + q] + C.array[e * 3 + q]) / 3;
    }
    g.computeBoundingBox(); return { tris, box: g.boundingBox, col: c.map(q => (q / A) ** (1 / 2.2)), at };
  });
  assert.ok(L[0].tris < L[1].tris && L[1].tris < L[2].tris, `${name} versions must get lighter with distance`);
  for (const q of [L[0], L[2]]) for (const m of ['min', 'max']) for (const a of ['x', 'y', 'z']) {
    const d = Math.abs(q.box[m][a] - L[1].box[m][a]), size = L[1].box.max[a] - L[1].box.min[a];
    assert.ok(d <= Math.max(.008, size * .06), `${q.at} ${m}.${a} is ${d.toFixed(3)} m off the standard version`);
  }
  for (const q of [L[0], L[2]]) { const d = Math.max(...q.col.map((v, i) => Math.abs(v - L[1].col[i]))); assert.ok(d < .1, `${q.at} average colour differs by ${d.toFixed(2)}`); }
}
console.log(`[PASS] ${MARKET_PROPS.length} market props x 3 versions: budgets, size, colour, night glow`);
