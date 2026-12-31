// 작은 역사의 겉모습: 박공지붕, 유리 출입문과 캐노피, 역 이름판, 문 옆 의자와 화분. 벽과 창은 지금 서 있는 건물(전국 건물 타일)의 것이다.
//   크기와 모양은 작은 역에 흔한 꼴로 잡은 추정이고 실제 역사와 다르다. 운영사 마크는 그리지 않는다. 이름은 실제 역 이름이다.
import { signTitle } from './data.js';
import { builder, edge, wallFrame } from './mesh.js';
const { abs, max, min } = Math;
const GLASS = [.05, .075, .09], FRAME = [.55, .57, .58], CANOPY = [.72, .73, .72], POST = [.42, .44, .45], WALL = [.66, .62, .54], WOOD = [.3, .17, .08], POT = [.34, .3, .26], LEAF = [.06, .13, .035], BOARD = [1, 1, 1], BACK = [.1, .12, .14];
// 지붕 색: 기와와 금속판. 역마다 이름으로 하나
export const ROOFS = [[.09, .1, .115], [.3, .1, .055], [.05, .14, .2], [.07, .15, .1], [.2, .2, .2]];
export const pickOf = (name, n) => { let h = 7; for (const c of name) h = (h * 31 + c.codePointAt(0)) >>> 0; return h % n; };
export const EAVE = .7, PITCH = .42, ROOF_MAX = 2.6;

/** 박공지붕. r: [x, z, ux, uz, 긴 반변, 짧은 반변], y 처마 높이 */
export function gable(g, r, y, col, wall = WALL) {
  const [x, z, ux, uz, hl, hw] = r, up = min(ROOF_MAX, hw * PITCH * 1.2 + .3), F = (a, b, h) => [x + ux * a - uz * b, y + h, z + uz * a + ux * b], e = hl + EAVE, w = hw + EAVE, drop = up / hw * EAVE, T = .16;
  for (const s of [1, -1]) {
    const E0 = F(-e, s * w, -drop), E1 = F(e, s * w, -drop), R0 = F(-e, 0, up), R1 = F(e, 0, up), low = q => [q[0], q[1] - T, q[2]], turn = (a, b, c, d, k) => (s < 0 ? g.quad(a, b, c, d, k) : g.quad(b, a, d, c, k));
    turn(E1, E0, R0, R1, col); turn(low(E0), low(E1), low(R1), low(R0), wall); turn(low(E1), low(E0), E0, E1, wall);
    for (const [k, a, b] of [[1, E1, R1], [-1, E0, R0]]) (k * s < 0 ? g.quad(low(b), low(a), a, b, wall) : g.quad(low(a), low(b), b, a, wall));
  }
  g.tri(F(hl, hw, 0), F(hl, -hw, 0), F(hl, 0, up - .1), wall); g.tri(F(-hl, -hw, 0), F(-hl, hw, 0), F(-hl, 0, up - .1), wall);
  return y + up;
}
/** 글자판의 가로 세로(m). 이름이 길면 넓게, 벽보다 넓지 않게 */
export const signSize = (name, L, tall) => { const h = tall ? 1.15 : .85, w = min(L * .86, max(3, (name.length + 1) * h * .98 + h * 1.5)); return [w, min(h, w / 3)]; };
/** 앞면 하나: 문, 캐노피, 이름판 */
export function entrance(g, e, y, h, name, plain) {
  const f = wallFrame(e.ax, e.az, e.bx, e.bz, e.nx, e.nz, y), door = max(1.8, min(plain ? 2.4 : 5.4, e.L * .4)), top = min(2.7, h - .5), [sw, sh] = signSize(name, e.L, h > 6 && !plain);
  g.quad(f(-door / 2, .3, .02), f(door / 2, .3, .02), f(door / 2, .3, top), f(-door / 2, .3, top), GLASS);
  const n = max(2, Math.round(door / 1.1)); for (let i = 0; i <= n; i++) { const a = -door / 2 + door * i / n; g.box(f, a - .04, a + .04, .02, .37, 0, top, FRAME); }
  g.box(f, -door / 2 - .04, door / 2 + .04, .02, .39, top - .06, top + .08, FRAME); g.box(f, -door / 2, door / 2, .3, .36, 1.02, 1.08, FRAME);
  const deep = plain ? 1.3 : 2.4, half = door / 2 + (plain ? .4 : 1), cy = top + .22; g.box(f, -half, half, .02, deep, cy, cy + .2, CANOPY);
  if (!plain) for (const s of [-1, 1]) g.box(f, s * (half - .2) - .07, s * (half - .2) + .07, deep - .3, deep - .16, 0, cy, POST);
  // 이름판: 벽이 높으면 캐노피 위 벽에, 낮으면 캐노피 앞 끝에 세운다
  const wall = h - .25 > cy + .3 + sh, b = wall ? .5 : deep - .2, y0 = wall ? min(h - .25 - sh, cy + .55) : cy + .22;
  // 벽의 기둥과 간판 띠에 묻히지 않게 받침을 두고 앞으로 낸다
  if (wall) for (const s of [-1, 1]) g.box(f, s * sw * .35 - .06, s * sw * .35 + .06, 0, b - .05, y0 + sh * .4, y0 + sh * .6, POST);
  g.box(f, -sw / 2 - .05, sw / 2 + .05, b - .08, b + .04, y0 - .05, y0 + sh + .05, BACK);
  g.quad(f(-sw / 2, b + .05, y0), f(sw / 2, b + .05, y0), f(sw / 2, b + .05, y0 + sh), f(-sw / 2, b + .05, y0 + sh), BOARD, [[0, .125], [1, .125], [1, 1], [0, 1]]);
  return { f, door, half, sign: [sw, sh, y0] };
}
function bench(g, f, a) { g.box(f, a - .8, a + .8, .35, .8, .4, .47, WOOD); g.box(f, a - .8, a + .8, .3, .37, .55, .85, WOOD); for (const s of [-1, 1]) g.box(f, a + s * .62 - .04, a + s * .62 + .04, .35, .75, 0, .42, POST); }
function pot(g, f, a) { g.box(f, a - .4, a + .4, .35, 1.0, 0, .45, POT); g.box(f, a - .34, a + .34, .41, .94, .45, .95, LEAF); }
/** 뒷면(선로 쪽)으로 삼을 변: 앞면과 가장 반대로 보고 긴 것 */
export function backEdge(P, front) { const a = edge(P, front); let best = -1, v = 0; for (let i = 0; i < P.length / 2; i++) { const e = edge(P, i), s = -(e.nx * a.nx + e.nz * a.nz) * min(e.L, 30); if (s > v && e.L >= 3.5) { v = s; best = i; } } return best; }
/** 역 하나의 메시 자료. y: 바닥(건물 밑 가장 낮은 땅), ground(x, z) 문 앞 땅 */
export function buildHouse(s, y, ground) {
  const g = builder(), { P, front, h, roof } = s.house, e = edge(P, front), title = signTitle(s.name); if (roof) gable(g, roof, y + h, ROOFS[pickOf(s.name, ROOFS.length)]);
  const at = (q, d) => { const gy = ground((q.ax + q.bx) / 2 + q.nx * d, (q.az + q.bz) / 2 + q.nz * d); return Number.isFinite(gy) && abs(gy - y) < h - 2.8 ? gy : y; }, y1 = at(e, 1.2), A = entrance(g, e, y1, y + h - y1, title, false);
  for (const k of [-1, 1]) { const a = k * (A.half + 1.3); if (abs(a) + 1 < e.L / 2) bench(g, A.f, a); if (abs(a) + 2.6 < e.L / 2) pot(g, A.f, a + k * 1.7); }
  // 선로 위에 걸친 역사는 뒷면이 선로 위일 수 있어 뒷문을 달지 않는다
  const b = s.house.over ? -1 : backEdge(P, front); if (b >= 0) { const q = edge(P, b), y2 = at(q, 1); entrance(g, q, y2, y + h - y2, title, true); }
  return g.data();
}
