#!/usr/bin/env node
/**
 * gen-parked-scooter.mjs, 가게 앞에 세운 배달 오토바이 GLB 세 버전: parked-scooter.glb 일반, -hi 디테일, -far 멀리.
 *   거리를 달리는 배달 스쿠터와 같은 그림(scripts/lib/fleet-bake/scooter.js의 dlv)을 옮겨 담는다. 디테일 = 달리는 차의 일반(dlv~std), 일반 = 먼 버전(dlv~far),
 *   멀리 = 그 먼 버전을 다시 성기게 한 것. 도색 면은 색을 정확히 1로 남겨 인스턴스 색이 물들인다(public/props/parked-scooter.js).
 * 사용: node scripts/gen-parked-scooter.mjs [--out 폴더]   (스쿠터 그림을 고치면 다시 돌린다)
 */
import fs from 'node:fs';
import path from 'node:path';
import { MeshoptSimplifier } from 'meshoptimizer';
import { setFleetSpecs } from '../src/fleet/specs.js';
import { setFleetDetails } from './lib/fleet-bake/details.js';
import { glb } from './gen-shop-alley-props.mjs';

const ROOT = path.join(import.meta.dirname, '..'), J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const at = process.argv.indexOf('--out'), out = at > 0 ? process.argv[at + 1] : path.join(ROOT, 'public/models');
setFleetSpecs(J('public/data/world-static.json').fleetSpecs); setFleetDetails(J('scripts/lib/fleet-bake/fleet-details.json'));
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({}) }) }) };           // 번호판 글자 캔버스는 쓰지 않는다
const FM = await import('./lib/fleet-bake/models.js');

/** 차체 도색(0xf2f4f7, 틈새 쪽은 어둡게 구워져 있어 밝기가 아니라 빛깔로 가린다). 뒤 배달통은 흰색으로 남긴다 */
const painted = ([r, g, b], y, z) => b > .5 && Math.abs(r / b - .937) < .006 && Math.abs(g / b - .955) < .006 && !(y > .85 && z < -.25);
/** 펼친 삼각형 → 같은 정점을 합친 { P, N, C, X, I } */
function pack(look) {
  const { position: p, normal: n, color: c } = FM.parkedGeometry('scooter_125', look).attributes, map = new Map(), g = { P: [], N: [], C: [], X: [], I: [] };
  const at = (a, i) => [a.getX(i), a.getY(i), a.getZ(i)], cross = i => { const [a, b, d] = [0, 1, 2].map(k => at(p, i - i % 3 + k)), u = b.map((v, k) => v - a[k]), w = d.map((v, k) => v - a[k]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
  for (let i = 0; i < p.count; i++) {
    const f = cross(i), fl = Math.hypot(...f); if (fl < 1e-9) continue;                                                     // 넓이 없는 면은 버린다
    let col = [c.getX(i), c.getY(i), c.getZ(i)]; const paint = painted(col, p.getY(i), p.getZ(i)); col = paint ? [1, 1, 1] : col.map(v => Math.min(.95, v));
    const m = at(n, i), l = Math.hypot(...m), nn = l > .5 ? m.map(v => v / l) : f.map(v => v / fl), q = [p.getX(i), Math.max(0, p.getY(i)), p.getZ(i)];
    const k = [...q.map(v => Math.round(v * 2e4)), ...nn.map(v => Math.round(v * 200)), ...col.map(v => Math.round(v * 2e3))].join();
    if (!map.has(k)) { map.set(k, g.P.length / 3); g.P.push(...q); g.N.push(...nn); g.C.push(...col); g.X.push(0); }
    g.I.push(map.get(k));
  }
  return g;
}
/** 색이 같은 자리끼리 묶어 성기게 하고, 면마다 법선을 다시 낸다 */
async function thin(g, target) {
  await MeshoptSimplifier.ready;
  const idx = new Uint32Array(g.I), P = new Float32Array(g.P), A = new Float32Array(g.C.map(Math.sqrt)); let err = .01, r;
  for (; ; err *= 1.25) { [r] = MeshoptSimplifier.simplifyWithAttributes(idx, P, 3, A, 3, [.6, .6, .6], null, target * 3, err, ['Permissive', 'Prune']); if (r.length <= target * 3 || err > 1) break; }
  const o = { P: [], N: [], C: [], X: [], I: [] };
  for (let t = 0; t < r.length; t += 3) {
    const v = [0, 1, 2].map(k => [0, 1, 2].map(a => P[r[t + k] * 3 + a])), a = v[1].map((q, k) => q - v[0][k]), b = v[2].map((q, k) => q - v[0][k]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n); if (l < 1e-9) continue;
    // 한 면은 한 색: 세 정점 가운데 가운데 밝기
    const c = [0, 1, 2].map(k => g.C.slice(r[t + k] * 3, r[t + k] * 3 + 3)).sort((x, y) => x[1] - y[1])[1];
    for (const q of v) { o.I.push(o.P.length / 3); o.P.push(...q); o.N.push(...n.map(x => x / l)); o.C.push(...c); o.X.push(0); }
  }
  return o;
}
const std = pack('dlv~far'), V = { '': std, '-hi': pack('dlv~std'), '-far': await thin(std, 850) };
for (const s in V) { const b = glb('parked-scooter', V[s]); fs.writeFileSync(path.join(out, 'parked-scooter' + s + '.glb'), b); console.log('parked-scooter' + s, V[s].I.length / 3, 'triangles', (b.length / 1024).toFixed(0), 'KB'); }
