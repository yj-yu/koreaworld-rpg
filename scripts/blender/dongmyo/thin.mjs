// Afterwards single things can be made lighter still: thin.mjs public/markets/dongmyo sneakers=130 loafers=130
// Takes triangles out of the goods that nobody would miss: node scripts/blender/dongmyo/thin.mjs [public/markets/dongmyo]. Run once after pack.py.
// Shoes, telephones and lanterns lie there by the dozen, so each may lose the edges that move its outline by less than a hundredth of its size.
import fs from 'node:fs';
import { MeshoptSimplifier as S } from 'meshoptimizer';
const DIR = process.argv[2] || 'public/markets/dongmyo', js = DIR + '/goods.js', bin = DIR + '/goods.bin'; await S.ready;
let text = fs.readFileSync(js, 'utf8'); const pick = n => JSON.parse(text.match(new RegExp(n + ' = (\\{.*?\\});'))[1]), num = n => +text.match(new RegExp(n + ' = (\\d+)'))[1], SHAPE = pick('SHAPE'), V = num('POINTS'), M = num('INDICES');
const MORE = Object.fromEntries(process.argv.slice(3).map(q => q.split('=')).map(([k, v]) => [k, +v])), again = Object.keys(MORE).length > 0;
if (again !== text.includes('thin.mjs')) throw new Error(again ? 'run it without names first' : 'already thinned: run pack.py first');
const b = fs.readFileSync(bin), a = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), uv = new Uint16Array(a, 0, V * 2), pos = new Int16Array(a, V * 4, V * 3), idx = new Uint16Array(a, V * 10, M), nor = new Int8Array(a, V * 10 + M * 2, V * 3);
const KEEP = { A: .72, B: .72, shelfA: .5, shelfB: .5, shelfC: .5, bookstacks: .5, bookpile: .6 }, out = { uv: [], pos: [], idx: [], nor: [] }; let before = 0, after = 0;
for (const [name, q] of Object.entries(SHAPE)) {
  const [v0, n, i0, m] = q, I = Uint32Array.from(idx.subarray(i0, i0 + m)), P = Float32Array.from(pos.subarray(v0 * 3, (v0 + n) * 3), v => v / 8000), A = new Float32Array(n * 5); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) A[i * 5 + k] = nor[(v0 + i) * 3 + k] / 127; for (let k = 0; k < 2; k++) A[i * 5 + 3 + k] = uv[(v0 + i) * 2 + k] / 65535; }
  const small = m > 260 * 3 / 3, goal = again ? (MORE[name] * 3 || m) : small ? Math.max(120, Math.round(m / 3 * (KEEP[name] ?? .4)) * 3) : m, L = goal < m ? S.simplifyWithAttributes(I, P, 3, A, 5, [.12, .12, .12, 6, 6], null, goal, again ? .09 : KEEP[name] ? .02 : .035, ['Permissive'])[0] : I;
  const at = new Map(), base = out.pos.length / 3, i1 = out.idx.length; for (const v of L) { let k = at.get(v); if (k == null) { at.set(v, k = at.size); for (let e = 0; e < 3; e++) { out.pos.push(pos[(v0 + v) * 3 + e]); out.nor.push(nor[(v0 + v) * 3 + e]); } out.uv.push(uv[(v0 + v) * 2], uv[(v0 + v) * 2 + 1]); } out.idx.push(k); }
  before += m / 3; after += L.length / 3; if (process.env.SHOW) console.log(name, m / 3, L.length / 3); q.splice(0, 4, base, at.size, i1, L.length);
}
if (out.pos.length / 3 & 1) { out.pos.push(0, 0, 0); out.nor.push(0, 0, 0); out.uv.push(0, 0); }
const buf = x => Buffer.from(x.buffer); fs.writeFileSync(bin, Buffer.concat([buf(Uint16Array.from(out.uv)), buf(Int16Array.from(out.pos)), buf(Uint16Array.from(out.idx)), buf(Int8Array.from(out.nor))]));
text = (again ? text : text.replace('pack.py:', 'pack.py and thin.mjs:')).replace(/POINTS = \d+/, 'POINTS = ' + out.pos.length / 3).replace(/INDICES = \d+/, 'INDICES = ' + out.idx.length).replace(/SHAPE = \{.*?\};/, 'SHAPE = ' + JSON.stringify(SHAPE) + ';'); fs.writeFileSync(js, text); console.log(before, 'triangles, now', after, fs.statSync(bin).size);
