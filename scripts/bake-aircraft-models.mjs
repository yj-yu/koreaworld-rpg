// 비행기, 헬리콥터, 여객기, 낙하산, 발사체 형상을 게임이 받는 파일로 굽는다: public/craft/*.bin (푸는 쪽은 public/app-ext/craft-pack.js).
// 원본은 scripts/lib/craft/aircraft-models.mjs, rocket.mjs. 촘촘히 만든 면을 이은 뒤(stitch) 눈에 띄지 않는 만큼만 성기게 줄인다(reduce).
// 삼각형은 둥근 면을 매끈하게 하는 데보다 문, 창, 도색, 부품에 쓴다. 겉면 오차는 경비행기, 헬기 12 mm(보통 13 ~ 16 m 밖에서 봄), 여객기 35 mm(약 58 m), 발사체 15 mm(발사대 곁에서 봄)로, 평소 거리에서 한 화소 안팎이다.
// Run: node scripts/bake-aircraft-models.mjs
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { craft } from './lib/craft/aircraft-models.mjs';
import { stage1, stage2 } from './lib/craft/rocket.mjs';
import { weld } from './lib/craft/smooth-mesh.mjs';
import { stitch, reduce, simplify } from './lib/craft/mesh-reduce.mjs';

const ROOT = new URL('../public/', import.meta.url), DIR = new URL('craft/', ROOT), one = body => ({ body, glass: null, parts: [] });
const para = () => JSON.parse(fs.readFileSync(new URL('data/fleet-meta.json', ROOT))).para;
// 멀리서는 같은 꼭짓점 묶음에서 삼각형만 훨씬 적은 모습을 쓴다. [바꾸는 거리 m, 뺄 부품 크기, 묻을 칠 폭, 겉면 오차]. 세로 1080 화소, 시야각 60도에서 겉면 오차가 한 화소에 못 미치는 거리다.
// 낙하산은 펼친 사람 곁에서만 보여 한 가지뿐이다
const SMALL = [60, .3, .015, .035], ROCKET = [140, .4, .03, .08];
/** 이름 -> [형상, 겉면 오차 m, 이음선 오차 m, 법선 오차 라디안, 먼 모습] */
export const CRAFT = {
  plane: [() => craft('plane'), .012, .008, .4, SMALL], heli: [() => craft('heli'), .012, .008, .4, SMALL], 'heli-police': [() => craft('heli', 'police'), .012, .008, .4, SMALL],
  airliner: [() => craft('airliner'), .035, .025, .4, [160, .8, .045, .09]], para: [() => craft('para', para()), .012, .008, .35], stage1: [() => one(stage1()), .015, .01, .3, ROCKET], stage2: [() => one(stage2()), .015, .01, .3, ROCKET],
};
const meshes = d => [['body', d.body], ...(d.glass ? [['glass', d.glass]] : []), ...d.parts.map(p => [p.name, p.mesh, p.at])];
export function build(name) {
  const [make, eps, line, bend, away] = CRAFT[name];
  return meshes(make()).map(([id, M, at]) => {
    const mesh = reduce(stitch(M), { eps, line, bend }), out = { id, at, before: M.p.length / 9, mesh };
    if (away) { const [swap, part, paint, e] = away; out.swap = swap; out.far = reduce(simplify(mesh, { part, paint }), { eps: e, line: e * .8, bend: .5, passes: 40 }); }
    return out;
  });
}
export function encode(list) {
  const head = [], blocks = [];
  const put = (a, bytes) => { const n = a.length, b = Buffer.alloc(n * bytes); let p = 0; for (let i = 0; i < n; i++) { const d = a[i] - p, z = d < 0 ? -2 * d - 1 : 2 * d; p = a[i]; for (let k = 0; k < bytes; k++) b[k * n + i] = z >>> 8 * k & 255; } blocks.push(b); };
  for (const { id, at, mesh, far, swap } of list) {
    const all = k => far ? [...mesh[k], ...far[k]] : mesh[k], w = weld({ p: all('p'), n: all('n'), c: all('c') }), cut = mesh.p.length / 3;
    let near = 0;
    const lo = [0, 1, 2].map(k => w.pos.reduce((a, q, i) => i % 3 === k ? Math.min(a, q) : a, Infinity)), size = [0, 1, 2].map(k => w.pos.reduce((a, q, i) => i % 3 === k ? Math.max(a, q) : a, -Infinity) - lo[k] || 1);
    // 16 비트로 맞춘 자리에서 넓이가 없어진 면은 버리고, 뒤집힌 가는 면은 법선 쪽으로 되감는다
    const at3 = i => [0, 1, 2].map(k => Math.round((w.pos[i * 3 + k] - lo[k]) / size[k] * 65535) * size[k] / 65535), faces = [];
    for (let i = 0; i < w.idx.length; i += 3) {
      const [a, b, c] = w.idx.subarray(i, i + 3), [p, q, r] = [a, b, c].map(at3), x = q.map((e, k) => e - p[k]), y = r.map((e, k) => e - p[k]), g = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
      const d = [a, b, c].reduce((t, j) => t + g[0] * w.norm[j * 3] + g[1] * w.norm[j * 3 + 1] + g[2] * w.norm[j * 3 + 2], 0);
      if (Math.hypot(...g) > 1e-9) { faces.push(a, ...(d < 0 ? [c, b] : [b, c])); if (i < cut) near++; }
    }
    // 색인은 처음 쓰이는 차례로 번호를 다시 매겨 차이가 작다
    const map = new Map(), idx = faces.map(i => { if (!map.has(i)) map.set(i, map.size); return map.get(i); }), order = [...map.keys()], pal = [], key = new Map();
    for (let k = 0; k < 3; k++) put(order.map(i => Math.round((w.pos[i * 3 + k] - lo[k]) / size[k] * 65535)), 3);
    const oct = order.map(i => { let [x, y, z] = w.norm.subarray(i * 3, i * 3 + 3); const l = Math.abs(x) + Math.abs(y) + Math.abs(z); x /= l; y /= l; if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)]; return [Math.round(x * 1023), Math.round(y * 1023)]; });
    put(oct.map(q => q[0]), 2); put(oct.map(q => q[1]), 2);
    put(order.map(i => { const c = [...w.col.subarray(i * 3, i * 3 + 3)].map(q => +q.toFixed(5)), s = c.join(); if (!key.has(s)) { key.set(s, pal.length); pal.push(c); } return key.get(s); }), 2);
    put(idx, 3);
    head.push({ name: id, ...(at && { at }), ...(far && { near, swap }), v: order.length, t: idx.length / 3, lo: lo.map(q => +q.toFixed(5)), size: size.map(q => +q.toFixed(5)), pal });
  }
  const j = Buffer.from(JSON.stringify(head)), n = Buffer.alloc(4); n.writeUInt32LE(j.length);
  return Buffer.concat([n, j, ...blocks]);
}
/** 원본과 구운 파일의 지문. 원본만 고치고 다시 굽지 않으면 tests/aircraft-models.mjs 가 막는다 */
export function stamp() {
  const sha = list => { const h = createHash('sha256'); for (const f of list) h.update(fs.readFileSync(f)); return h.digest('hex').slice(0, 16); }, lib = f => new URL('./lib/craft/' + f, import.meta.url);
  return { source: sha([import.meta.filename, ...['aircraft-models.mjs', 'rocket.mjs', 'smooth-mesh.mjs', 'mesh-reduce.mjs'].map(lib)]), files: sha(Object.keys(CRAFT).map(n => new URL(n + '.bin', DIR))) };
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  fs.mkdirSync(DIR, { recursive: true });
  for (const name of Object.keys(CRAFT)) {
    const list = build(name), gz = gzipSync(encode(list), { level: 9 }), sum = k => list.reduce((a, m) => a + k(m), 0);
    fs.writeFileSync(new URL(name + '.bin', DIR), gz);
    console.log(`${name}: ${sum(m => m.before)} -> ${sum(m => m.mesh.p.length / 9)} triangles, far ${sum(m => (m.far?.p.length || 0) / 9)}, ${(gz.length / 1024).toFixed(0)} KB`);
  }
  fs.writeFileSync(new URL('./lib/craft/baked.json', import.meta.url), JSON.stringify(stamp()) + '\n');
}
