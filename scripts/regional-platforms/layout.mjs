// 승강장이 없는 역에 놓을 승강장의 자리. 선로 사이 틈이 넓으면 섬식, 그런 틈이 없으면 바깥 선로 옆에 상대식으로 놓는다.
//   자리와 폭, 길이는 추정이다: 실제 승강장 자료가 없는 역만 다룬다. 선로는 자료의 자리 그대로이고, 넓은 틈은 실제로도 대개 승강장 자리다.
import { STEP } from './lanes.mjs';
export const GAUGE = 1.75, ISLAND_MIN = 3, ISLAND_MAX = 11, SIDE = 4.5, MAX_ISLANDS = 2, MIN_LEN = 60;
// 서는 열차 가운데 가장 긴 것에 맞춘 길이(m, 추정): KTX, ITX와 무궁화호, 그 밖
export const LENGTH = { fast: 230, loco: 160, tour: 110 };
export const lengthFor = kinds => (kinds.has('KTX') ? LENGTH.fast : kinds.size && [...kinds].every(k => k === '관광열차') ? LENGTH.tour : LENGTH.loco);
const { abs, floor, min } = Math;

/** 두 lane 사이의 틈에서 섬식 승강장 { a, b: 칸마다 양쪽 끝, w } 또는 null */
export function island(p, q, half, clear) {
  const at = k => { const l = p.o.get(k), r = q.o.get(k); if (l === undefined || r === undefined) return null; const w = r - l - 2 * GAUGE; if (w < ISLAND_MIN) return null; return w <= ISLAND_MAX ? [l + GAUGE, r - GAUGE, 1, 1] : abs(l) < abs(r) ? [l + GAUGE, l + GAUGE + ISLAND_MAX - 3, 1, 0] : [r - GAUGE - ISLAND_MAX + 3, r - GAUGE, 0, 1]; };
  return strip(at, half, 'island', clear);
}
/** lane 바깥쪽 dir의 상대식 승강장. free(k, o): 그 자리가 비었는가 */
export function side(lane, dir, half, free, clear) {
  return strip(k => { const o = lane.o.get(k); if (o === undefined) return null; const e = o + dir * GAUGE, f = e + dir * SIDE; return free(k, f) && free(k, (e + f) / 2) ? (dir > 0 ? [e, f, 1, 0] : [f, e, 0, 1]) : null; }, half, 'side', clear);
}
/** 가운데에서 가까운 이어진 칸들. at(k) = [왼쪽 끝, 오른쪽 끝, 왼쪽이 선로 변, 오른쪽이 선로 변] */
function strip(at, half, kind, clear) {
  const n = floor(half / STEP), runs = []; let run = null;
  for (let k = -n; k <= n; k++) { const q = at(k), c = q && clear(k, q[0], q[1]) ? q : null, same = c && run && c[2] === run.l && c[3] === run.r; if (c && same) run.c.push(c); else { run = c ? { k0: k, c: [c], l: c[2], r: c[3], kind } : null; if (run) runs.push(run); } }
  const long = runs.filter(r => (r.c.length - 1) * STEP >= MIN_LEN).sort((a, b) => b.c.length - a.c.length); return long[0] || null;
}
/** 역 하나의 승강장들. lanes는 o 순서, len 길이, free(k, o)는 빈터 검사, clear(k, l, r)는 다른 선로 검사 */
export function platformsFor(lanes, len, free, clear = () => true) {
  const half = len / 2, out = [], used = new Set();
  const gaps = lanes.slice(1).map((q, i) => ({ i, s: island(lanes[i], q, half, clear), d: abs((lanes[i].o.get(0) + q.o.get(0)) / 2) })).filter(g => g.s && g.d < 32).sort((a, b) => b.s.c.length - a.s.c.length || a.d - b.d);
  for (const g of gaps) { if (out.length >= MAX_ISLANDS) break; if (used.has(g.i) || used.has(g.i + 1)) continue; out.push(g.s); used.add(g.i); used.add(g.i + 1); }
  if (out.length) return out;
  const near = lanes.map((l, i) => ({ l, i, d: abs(l.o.get(0)) })).sort((a, b) => a.d - b.d)[0]; if (!near) return [];
  // 섬식 자리가 없다: 가장 가까운 선로가 든 묶음(6.5 m 안에서 나란한 선로)의 바깥 두 편
  let lo = near.i, hi = near.i; const o = i => lanes[i].o.get(0); while (lo > 0 && o(lo) - o(lo - 1) < 2 * GAUGE + ISLAND_MIN) lo--; while (hi + 1 < lanes.length && o(hi + 1) - o(hi) < 2 * GAUGE + ISLAND_MIN) hi++;
  const L = side(lanes[lo], -1, half, free, clear), R = side(lanes[hi], 1, half, free, clear);
  // 단선 역은 한쪽에만: 더 길게 놓이는 편
  if (lo === hi && L && R) return [L.c.length >= R.c.length ? L : R]; if (L || R) return [L, R].filter(Boolean);
  // 갈라지는 선로가 많은 구내: 가까운 세 선로의 어느 한편이라도 가장 길게 놓이는 자리 하나
  const some = lanes.map(l => ({ l, d: abs(l.o.get(0)) })).sort((a, b) => a.d - b.d).slice(0, 3).flatMap(({ l }) => [side(l, -1, half, free, clear), side(l, 1, half, free, clear)]).filter(Boolean).sort((a, b) => b.c.length - a.c.length); return some.slice(0, 1);
}
/** 끝을 len에 맞춰 자른다: 역 점 쪽을 남긴다 */
export const trim = (s, len) => { const most = floor(len / STEP) + 1; let { k0, c } = s; while (c.length > most) { if (abs(k0) > abs(k0 + c.length - 1)) { c = c.slice(1); k0++; } else c = c.slice(0, -1); } return { ...s, k0, c: c.slice(0, min(c.length, most)) }; };
