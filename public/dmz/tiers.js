// DMZ 동물의 세 버전. 일반은 각 파일이 빚은 몸 그대로이고, 디테일은 그 몸에 털이나 깃을 한 겹 심고, 멀리는 한 픽셀이 안 되는
// 조각을 뺀다. 심은 털은 삼각형에 붙은 좌표로 적어 두어, 고개를 숙이거나 날아오르는 자세(모프)와 걸음(뼈)을 그대로 따라간다.
import { plainView } from '../lib/plain-view.js';
import { show } from '../lib/tier-set.js';
import { random } from './paint.js';

const { hypot, max, min } = Math;
export const NEAR = 7, FAR = 28;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = hypot(...a) || 1; return a.map(v => v / l); };
const read = (a, i) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]];

// 새는 깃 조각이 낱낱이 떨어져 있어 작은 조각만 빼고, 짐승(cell)은 이어진 가죽이라 한 칸 안의 정점을 하나로 모아 구멍을 막는다
function thin(T, g, cell) {
  const p = g.attributes.position.array, ix = g.index.array, keep = [], bone = g.attributes.skinIndex, seen = new Map();
  // 다리, 귀, 뿔처럼 위아래로 긴 곳은 칸을 세로로 세워 굵기를 지킨다
  const to = i => { const y = p[i * 3 + 1], slim = y < cell[1] || y > cell[2], k = [0, 1, 2].map(c => Math.round(p[i * 3 + c] / (slim ? c === 1 ? cell[0] * 1.9 : cell[0] * .42 : cell[0] * 1.5))).join() + (bone ? '/' + bone.getX(i) : ''); if (!seen.has(k)) seen.set(k, i); return seen.get(k); };
  if (cell) for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => to(ix[i + k])); if (a !== b && b !== c && a !== c) keep.push(a, b, c); }
  else for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => read(p, ix[i + k]));
    if (max(hypot(...sub(a, b)), hypot(...sub(b, c)), hypot(...sub(c, a))) > .024) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  }
  const f = new T.BufferGeometry();
  for (const k in g.attributes) f.setAttribute(k, g.attributes[k]);
  for (const k in g.morphAttributes) f.morphAttributes[k] = g.morphAttributes[k];
  f.setIndex(keep); f.boundingSphere = g.boundingSphere; return f;
}

// where(자리, 색) 가 참인 겉면에 n 가닥. 길이 len, 너비 wide 미터, lift 는 끝이 들리는 정도, flow 는 눕는 방향
function coat(T, g, { n, len, wide, lift, flow, where, blunt }) {
  const P = g.attributes.position.array, ix = g.index.array, C = g.attributes.color.array, morph = g.morphAttributes.position || [], rng = random(4127);
  const area = [], pick = []; let sum = 0, high = 0;
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => read(P, ix[i + k])), mid = a.map((v, k) => (v + b[k] + c[k]) / 3), s = hypot(...cross(sub(b, a), sub(c, a)));
    if (s < 1e-5 || !where(mid, read(C, ix[i]))) continue;
    sum += s; high += s * mid[1]; area.push(sum); pick.push(i);
  }
  high /= sum || 1;
  const nv = P.length / 3, per = blunt ? 5 : 3, extra = n * per, out = {}, index = [...ix];
  for (const k in g.attributes) { const a = g.attributes[k], b = new a.array.constructor((nv + extra) * a.itemSize); b.set(a.array); out[k] = b; }
  const poses = [P, ...morph.map(m => m.array)], sheets = [out.position, ...morph.map(m => { const b = new Float32Array((nv + extra) * 3); b.set(m.array); return b; })];
  const normals = (g.morphAttributes.normal || []).map(m => { const b = new Float32Array((nv + extra) * 3); b.set(m.array); return b; });
  for (let s = 0; s < n; s++) {
    // 넓이에 고르게 뿌린다
    const r = (s + rng()) / n * sum; let lo = 0, hi = area.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (area[m] < r) lo = m + 1; else hi = m; }
    const t = pick[lo], ids = [0, 1, 2].map(k => ix[t + k]); let u = rng(), v = rng(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const [a, b, c] = ids.map(i => read(P, i)), e = sub(b, a), f = sub(c, a), nn = unit(cross(e, f));
    const lean = flow([a[0] + u * e[0] + v * f[0], a[1] + u * e[1] + v * f[1], a[2] + u * e[2] + v * f[2]]), along = unit(sub(lean, nn.map(q => q * dot(lean, nn)))), side = cross(along, nn);
    // 바깥은 감긴 방향과 상관없이 등뼈에서 먼 쪽
    const dir = nn[2] * a[2] + nn[1] * (a[1] - high) >= 0 ? 1 : -1;
    // 겉면 벡터를 삼각형의 두 변으로 풀어 둔다
    const ee = dot(e, e), ff = dot(f, f), ef = dot(e, f), D = ee * ff - ef * ef || 1, solve = w => { const p = dot(w, e), q = dot(w, f); return [(p * ff - q * ef) / D, (q * ee - p * ef) / D]; };
    const L = len * (.75 + rng() * .5), W = wide * (.8 + rng() * .4), A = solve(along), S = solve(side), shade = .86 + rng() * .24;
    const pts = blunt ? [[0, W, .1], [0, -W, .1], [L * .72, -W * .95, .8], [L, 0, 1], [L * .72, W * .95, .8]] : [[0, W, .05], [0, -W, .05], [L, 0, 1]];
    poses.forEach((Q, k) => {
      const [a2, b2, c2] = ids.map(i => read(Q, i)), e2 = sub(b2, a2), f2 = sub(c2, a2), n2 = unit(cross(e2, f2));
      pts.forEach(([l, w, h], j) => {
        const x = u + A[0] * l + S[0] * w, y = v + A[1] * l + S[1] * w, z = dir * (.0012 + lift * h);
        // 날개를 펴며 삼각형이 늘어나도 깃 길이는 그대로 둔다
        const w3 = [0, 1, 2].map(q => e2[q] * (x - u) + f2[q] * (y - v)), k3 = min(1, 1.15 * hypot(l, w) / (hypot(...w3) || 1));
        for (let q = 0; q < 3; q++) sheets[k][(nv + s * per + j) * 3 + q] = a2[q] + e2[q] * u + f2[q] * v + w3[q] * k3 + n2[q] * z;
      });
    });
    const lead = ids[u + v < .5 ? 0 : u > v ? 1 : 2];
    for (let j = 0; j < per; j++) for (const k in out) {
      if (k === 'position') continue;
      const w = g.attributes[k].itemSize; for (let q = 0; q < w; q++) out[k][(nv + s * per + j) * w + q] = g.attributes[k].array[lead * w + q] * (k === 'color' ? min(1.1, shade + (j > 1 ? .06 : 0)) : k === 'normal' ? dir : 1);
    }
    normals.forEach((b, k) => { for (let j = 0; j < per; j++) for (let q = 0; q < 3; q++) b[(nv + s * per + j) * 3 + q] = g.morphAttributes.normal[k].array[lead * 3 + q] * dir; });
    const o = nv + s * per; for (const [a, b, c] of blunt ? [[0, 1, 2], [0, 2, 4], [2, 3, 4]] : [[0, 1, 2]]) index.push(o + a, o + (dir > 0 ? c : b), o + (dir > 0 ? b : c));
  }
  const d = new T.BufferGeometry();
  for (const k in out) d.setAttribute(k, new T.BufferAttribute(out[k], g.attributes[k].itemSize, g.attributes[k].normalized));
  d.setIndex(index);
  if (morph.length) d.morphAttributes.position = sheets.slice(1).map(b => new T.BufferAttribute(b, 3));
  if (normals.length) d.morphAttributes.normal = normals.map(b => new T.BufferAttribute(b, 3));
  d.boundingSphere = g.boundingSphere; return d;
}

/** 메시의 모양을 보는 거리 d 에 맞춘다 */
export function dress(T, mesh, d, fur, low = plainView()) {
  const was = mesh.userData.tier ?? 1, tier = !low && d < NEAR + (was === 2) ? 2 : d < FAR + (was > 0) * 2 ? 1 : 0;
  mesh.userData.tier = tier;
  show(mesh, tier, base => tier ? coat(T, base, fur) : thin(T, base, fur.cell));
  return tier;
}

// 종마다 심는 털과 깃. 좌표는 각 동물의 몸 좌표(+x 가 머리 쪽)
const dark = c => c[0] + c[1] + c[2] < .12;
export const FUR = {
  deer: { cell: [.041, .31, .7], n: 2600, len: .034, wide: .0042, lift: .006, flow: () => [-1, -.45, 0], where: ([x, y], c) => y > .3 && x < .33 && !dark(c) },
  goral: { cell: [.05, .31, .86], n: 2600, len: .04, wide: .0046, lift: .008, flow: () => [-1, -.5, 0], where: ([x, y], c) => y > .3 && x < .5 && y < .78 && !dark(c) },
  heron: { n: 620, len: .04, wide: .008, lift: .003, blunt: true, flow: ([x]) => x > .09 ? [-.3, -1, 0] : [-1, -.25, 0], where: ([x, y], c) => y > .39 && y < .7 && !dark(c) },
  crane: { n: 700, len: .07, wide: .015, lift: .005, blunt: true, flow: ([x]) => x > .24 ? [-.3, -1, 0] : [-1, -.2, 0], where: ([x, y], c) => y > .72 && y < 1.02 && x > -.45 && !dark(c) },
};
