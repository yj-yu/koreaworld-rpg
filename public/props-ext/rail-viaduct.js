// 고가 철도의 구조 (railways.js가 쓰는 조각, 같은 메시에 들어가므로 그리기 호출은 늘지 않음).
// 자료의 선로는 한 줄씩이라 그대로 그리면 복선 고가가 겹친 단선 다리 두 개와 어긋난 교각 숲이 된다. 여기서
//  1) 나란한 고가 선로를 찾아(laneIndex) 상판을 가운데에서 맞대고, 방호벽과 난간은 바깥쪽에만 두고,
//  2) 교각은 묶음 전체에 하나(T형) 또는 문형(기둥 2~4개, 넓은 역 구간과 차로 위)을 25 m 안팎마다 놓고,
//  3) 고가역 승강장에 지붕, 트러스, 기둥, 스크린도어, 바깥벽을 세운다.
// 교각 형식과 간격, 방음벽 구간(실제 방음벽 목록이 없어 위치로 정한 추정), 지붕 높이와 기둥 간격은 모두 추정이다. 상표와 운영사 표시는 없다.
// aR.y 부호화(셰이더): -12 ~ -5.2 콘크리트(줄눈, 빗물 자국), -16 ~ -12 방음벽, 9.5 ~ 12 스크린도어, 그 아래 -16은 HALL_FINISH 천장(등 포함).
import { pierClear } from '../metro/metro-clearance.js';
import { roofAt } from './platform-roofs.js';
export const LANE_GAP = 9.5, PIER_STEP = 25;
const MOD = 5, FLAT = [0, 9];
const CON = [.50, .50, .48], CAP = [.45, .45, .435], PIER = [.45, .45, .435], STEEL = [.30, .33, .36], ROOF = [.42, .45, .48], PAD = [.13, .13, .14], WHITE = [.70, .72, .73];
// 콘크리트 면의 (가로 거리, 윗변에서 내려온 깊이). 가로가 음수면 기둥(거푸집 줄눈)
export const conc = (s, h) => [s, -5.4 - Math.min(6.5, h)];

// 고가 선로 선분 색인: lateral()은 (x, z)를 지나는 수직선이 나란한 고가 선로와 만나는 자리의 가로 거리들(n 쪽이 +)
// ground = true면 지상 구간만(railways.js의 노반 잇기와 울타리)
export function laneIndex(ground = false) {
  const G = new Map(); let mark = 0;
  return {
    add(p) {
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1], b = p[i]; if (a[3] === 3 || b[3] === 3 || (a[3] !== 1 && b[3] !== 1) !== ground) continue;
        const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < .05) continue;
        const s = { x: a[0], z: a[1], dx, dz, L, y: p.kr ? NaN : a[2], dy: b[2] - a[2], m: 0 }, n = Math.ceil(L / 10); let prev = '';
        for (let k = 0; k <= n; k++) {
          const c = Math.floor((s.x + dx * k / n) / 20) + ',' + Math.floor((s.z + dz * k / n) / 20);
          if (c !== prev) (G.get(c) || G.set(c, []).get(c)).push(s);
          prev = c;
        }
      }
    },
    lateral(x, z, y, ux, uz, R) {
      const out = [], r = Math.ceil(R / 20), cx = Math.floor(x / 20), cz = Math.floor(z / 20); mark++;
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const s of G.get((cx + i) + ',' + (cz + j)) || []) {
        if (s.m === mark) continue; s.m = mark;
        const q = s.dx * ux + s.dz * uz; if (Math.abs(q) < .9 * s.L) continue;
        const t = ((x - s.x) * ux + (z - s.z) * uz) / q; if (t < -.002 || t > 1.002) continue;
        const o = (s.x + s.dx * t - x) * uz - (s.z + s.dz * t - z) * ux; if (Math.abs(o) > R || Math.abs(s.y + s.dy * t - y) > 1.3) continue;
        if (!out.some(v => Math.abs(v - o) < .25)) out.push(o);
      }
      return out.sort((a, b) => a - b);
    },
  };
}
// 한 점에서 양옆 이웃 선로까지 거리 [왼쪽(-n), 오른쪽(+n)], 없으면 0
export function sideGaps(lanes, x, z, y, ux, uz) {
  let l = 0, r = 0;
  for (const o of lanes.lateral(x, z, y, ux, uz, LANE_GAP)) { if (o < -.25) l = -o; else if (o > .25 && !r) r = o; }
  return [l, r];
}
// 이웃 거리에서 상판 가장자리까지: 맞대는 쪽은 절반, 바깥은 2.6 m
const edge = d => d ? d / 2 : 2.6;
// 방음벽 구간(추정): 약 120 m 칸의 위치만으로 정해 다시 만들어도 같은 자리
const screened = (x, z) => { const n = Math.sin(Math.floor(x / 120) * 127.1 + Math.floor(z / 120) * 311.7) * 43758.5453; return n - Math.floor(n) < .42; };

// 상판 한 칸(a에서 b, 점 = [x, z, y, 상태, 거리, 원래 높이]). ga, gb = [왼쪽, 오른쪽 이웃 거리, 꺾임을 나눈 법선 x, z], wall = 그 쪽에 승강장이 붙음, hall = 역 구간 바깥벽
export function deckSpan(quad, a, b, ga, gb, near, wall, hall) {
  const Q = (s, o, y) => { const g = s === a ? ga : gb; return [s[0] + g[2] * o, s[2] + y, s[1] + g[3] * o]; };
  const s0 = a[4], s1 = b[4];
  const strip = (oa, ya, ub, yb, col, oa2 = oa, ub2 = ub, h0 = -1, h1 = h0) => h0 < 0
    ? quad(Q(a, oa, ya), Q(a, ub, yb), Q(b, ub2, yb), Q(b, oa2, ya), col)
    : quad(Q(a, oa, ya), Q(a, ub, yb), Q(b, ub2, yb), Q(b, oa2, ya), col, conc(s0, h0), conc(s0, h1), conc(s1, h1), conc(s1, h0));
  for (let k = 0; k < 2; k++) {
    const sd = k ? 1 : -1, da = ga[k], db = gb[k], ea = edge(da) * sd, eb = edge(db) * sd, joined = da && db;
    // 상판 윗면(노반 비탈 바깥)
    if (Math.abs(ea) > 2.31 || Math.abs(eb) > 2.31) strip(Math.min(2.3, Math.abs(ea)) * sd, 0, ea, 0, CON, Math.min(2.3, Math.abs(eb)) * sd, eb);
    // 거더 복부와 상판 밑면. 복선이면 두 거더 사이로 오목한 밑면이 보인다
    const wa = Math.min(1.87, Math.abs(ea)) * sd, wb = Math.min(1.87, Math.abs(eb)) * sd;
    strip(wa, -.45, 1.52 * sd * Math.min(1, Math.abs(wa) / 1.6), -1.8, [.38, .39, .39], wb, 1.52 * sd * Math.min(1, Math.abs(wb) / 1.6), .6, 1.9);
    if (Math.abs(ea) > 1.9 || Math.abs(eb) > 1.9) strip(ea, joined ? -.45 : -.3, wa, -.45, [.085, .088, .088], eb, wb, 3, 3.4);
    if (joined || (da > 6 || db > 6 ? false : da || db) || wall[k]) continue;
    // 바깥쪽: 방호벽(바깥, 위, 안), 물끊기 턱, 난간 또는 방음벽
    const o = 2.6 * sd, i = 2.4 * sd;
    strip(o, 1, o, .02, CON, o, o, 0, 1);
    strip(2.66 * sd, .02, 2.66 * sd, -.3, CAP, 2.66 * sd, 2.66 * sd, 1, 1.3);
    if (near) strip(o, .02, 2.66 * sd, .02, CAP);
    strip(o, 1, i, 1, CAP);
    strip(i, 1, i, 0, CON, i, i, 0, 1);
    const tall = hall ? 2.9 : 2;
    if (hall || screened((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) {
      const m = 2.5 * sd;
      quad(Q(a, m, 1), Q(a, m, 1 + tall), Q(b, m, 1 + tall), Q(b, m, 1), WHITE, [s0, -15.95], [s0, -15.95 + tall], [s1, -15.95 + tall], [s1, -15.95]);
      if (near) strip(2.56 * sd, 1 + tall, 2.44 * sd, 1 + tall, STEEL);
    } else if (near) {
      strip(i, 1.39, i, 1.46, STEEL); strip(i, 1.76, i, 1.84, STEEL);
      quad(Q(a, i, 1), Q(a, i, 1.84), Q(a, 2.48 * sd, 1.84), Q(a, 2.48 * sd, 1), STEEL);
    }
    // 케이블 트로프(뚜껑 콘크리트)
    if (near) { strip(1.98 * sd, .34, i, .34, [.66, .66, .63]); strip(1.98 * sd, -.2, 1.98 * sd, .34, CAP); }
  }
  quad(Q(a, 1.52 * Math.min(1, edge(ga[1]) / 1.6), -1.8), Q(a, -1.52 * Math.min(1, edge(ga[0]) / 1.6), -1.8), Q(b, -1.52 * Math.min(1, edge(gb[0]) / 1.6), -1.8), Q(b, 1.52 * Math.min(1, edge(gb[1]) / 1.6), -1.8), [.105, .108, .106], conc(s0, 3), conc(s0, 5), conc(s1, 5), conc(s1, 3));
}

// 교각 자리: 선로 방향에 가장 가까운 8방위 축에 25 m마다 세운 세계 고정 면과 선분이 만나는 곳. 두 선로와 다시 만들기에서 같은 자리가 나온다
export function pierMarks(a, b) {
  const ax = Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) / (Math.PI / 4)) * Math.PI / 4, c = Math.cos(ax), s = Math.sin(ax);
  const f0 = a[0] * c + a[1] * s, f1 = b[0] * c + b[1] * s, out = [];
  if (f1 > f0) for (let k = Math.ceil(f0 / PIER_STEP); k * PIER_STEP < f1; k++) out.push((k * PIER_STEP - f0) / (f1 - f0));
  return out;
}
// 차도 가운데 분리대 자리. 실제 2호선 고가의 교각은 대로 중앙분리대에 서는데, 자료의 두 방향 차도 폭(추정)이 서로 닿거나 조금 겹쳐
// 가운데에 빈 땅이 남지 않는다. 마주 보는 일방 차도 한 쌍의 사이, 또는 12 m 넘는 양방향 차도의 중앙선을 찾아 [가로 위치, 빈 폭, 왼쪽 길 끝, 오른쪽 길 끝].
// 차는 두 방향 모두 중앙에서 0.6 m 넘게 떨어져 달리므로(src/traffic/lanes.js) 폭 1.1 m 벽식 교각은 차로를 막지 않는다. 가로지르는 길 위에는 세우지 않는다.
export function medianAt(ways, x, z, y, ux, uz) {
  const nx = uz, nz = -ux, along = [], cross = [];
  for (const w of ways) {
    if (w.c > 5) continue;
    for (let i = 1; i < w.pts.length; i++) {
      const [ax, az] = w.pts[i - 1], [bx, bz] = w.pts[i], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < .05) continue;
      if ((w.f & 1) && w.ys?.[i] > y + 1) continue; // 고가보다 위로 지나는 다리
      const q = dx * ux + dz * uz; if (Math.abs(q) < .9 * L) { cross.push({ ax, az, bx, bz, w: w.w }); continue; }
      const t = ((x - ax) * ux + (z - az) * uz) / q; if (t < 0 || t > 1) continue;
      const o = (ax + dx * t - x) * nx + (az + dz * t - z) * nz; if (Math.abs(o) < 30 && !along.some(v => Math.abs(v[0] - o) < .3)) along.push([o, w.w / 2, w.f & 2 ? Math.sign(q) : 0, w.f & 1]);
    }
  }
  along.sort((a, b) => a[0] - b[0]);
  let best = null;
  const take = (o, gap, lo, hi) => {
    if (along.some(v => v[3] && Math.abs(v[0] - o) < v[1] + .7)) return;
    if (along.some(v => !v[3] && v[0] - v[1] + .7 < o && v[0] + v[1] - .7 > o && (v[2] ? Math.min(o - v[0] + v[1], v[0] + v[1] - o) > 1.9 : Math.abs(v[0] - o) > 1.5))) return;
    if (!pierClear(x + nx * o, z + nz * o, .9, cross)) return;
    if (!best || Math.abs(o) < Math.abs(best[0])) best = [o, gap, lo, hi];
  };
  const one = along.filter(v => v[2]);
  for (let i = 1; i < one.length; i++) {
    const a = one[i - 1], b = one[i], g = b[0] - b[1] - a[0] - a[1];
    if (a[2] !== b[2] && g > -3.6 && g < 9) take(g > 1.5 ? (b[0] - b[1] + a[0] + a[1]) / 2 : (a[0] + b[0]) / 2, g, a[0] - a[1], b[0] + b[1]);
  }
  for (const v of along) if (!v[2] && v[1] >= 6) take(v[0], 0, v[0] - v[1], v[0] + v[1]);
  return best;
}
// 교각 놓기. ok(x, z, y, r)는 차로, 지하철 출입구와 부딪히지 않는지, floor(x, z)는 땅 높이
// solo: 한강 접속 고가처럼 실측한 자리에 선로마다 하나씩(옮기거나 묶지 않음)
// 돌려주는 값: 기둥 [x, z, 땅 높이, 반지름] 목록(놓을 곳이 없으면 null)
export function setPier(quad, { x, z, y, ux, uz, slope, lanes, near, ok, floor, placed, onDeck, solo, ways, free }) {
  const nx = uz, nz = -ux, all = solo ? [0] : lanes.lateral(x, z, y, ux, uz, 32); let lo = 0, hi = 0;
  for (const o of all) if (o > hi + .25 && o - hi < LANE_GAP) hi = o;
  for (let i = all.length; i--;) if (all[i] < lo - .25 && lo - all[i] < LANE_GAP) lo = all[i];
  // 바깥에 승강장이 붙은 상대식 역: 머리보와 기둥 사이를 승강장 밑까지 넓힌다
  const real = [lo, hi];
  if (onDeck?.(x + nx * (lo - 3.2), z + nz * (lo - 3.2))) lo -= 3;
  if (onDeck?.(x + nx * (hi + 3.2), z + nz * (hi + 3.2))) hi += 3;
  const W = hi - lo, mid = (lo + hi) / 2, cx = x + nx * mid, cz = z + nz * mid;
  if (!solo && placed.some(p => (p[0] - cx) ** 2 + (p[1] - cz) ** 2 < 13 * 13 && Math.abs(p[2] - y) < 3)) return [];
  const tee = W <= 6, tries = [], C = (o, hw, hd = hw) => [o, hw, hd];
  // 넓은 묶음의 기둥 사이는 12.5 m 안쪽. 차로에 걸리면 중앙분리대(길이 넓으면 보도 쪽 기둥과 함께), 그다음 바깥으로 벌린 문형
  const cols = e => { const h = W / 2 + e, n = Math.max(1, Math.ceil(2 * h / 12.5)); return Array.from({ length: n + 1 }, (_, i) => C(-h + 2 * h * i / n, .75)); };
  const single = C(0, W > 1 ? 1.05 : .85, .85), shifts = [0, 5, -5], far = [0, 5, -5, 10, -10];
  if (solo) tries.push([0, [single]]);
  else {
    for (const d of shifts) { if (tee) tries.push([d, [single]]); else tries.push([d, cols(-.6)], [d, cols(1.4)]); }
    if (ways) { if (!tee) tries.push(...far.map(d => [d, 2])); tries.push(...far.map(d => [d, 1])); }
    for (const d of far) for (const e of [2.8, 4.4]) tries.push([d, [C(-W / 2 - e, .75), C(W / 2 + e, .75)]]);
    if (tee) tries.push([10, [single]], [-10, [single]]);
  }
  const at = (d, o) => [cx + ux * d + nx * o, cz + uz * d + nz * o];
  const centre = new Map();
  for (const [d, plan] of tries) {
    const Y = y + slope * d; let os = plan, m = null;
    if (typeof plan === 'number') {
      if (!centre.has(d)) { const [px, pz] = at(d, 0); centre.set(d, medianAt(ways(px, pz), px, pz, Y, ux, uz)); }
      m = centre.get(d); if (!m || Math.abs(m[0]) > W / 2 + 1.2) continue;
      const col = C(m[0], Math.min(W > 6 ? .9 : .75, Math.max(.55, m[1] / 2 - .35)), 1.3);
      os = plan === 2 ? [C(m[2] - 1.2, .75), col, C(m[3] + 1.2, .75)].filter(c => c === col || Math.abs(c[0]) < W / 2 + 7) : [col];
      if (plan === 2 && os.length < 3) continue;
      m = col;
    }
    const one = os.length === 1, r = one ? 1.2 : .85, foot = [];
    for (const c of os) { const [px, pz] = at(d, c[0]), g = floor(px, pz); if (Y - g <= 3 || !(c === m ? free(px, pz, Y, .8) : ok(px, pz, Y, r))) break; foot.push([px, pz, g, c === m ? .8 : r]); }
    if (foot.length < os.length) continue;
    placed.push([cx, cz, y]);
    const P = (o, t, h) => [cx + ux * (d + t) + nx * o, h, cz + uz * (d + t) + nz * o];
    // 모를 딴 기둥(가까우면 8각, 멀면 4각)
    const shaft = (o, hw, hd, y0, y1) => {
      if (y1 <= y0) return;
      const c = near ? Math.min(hw, hd) * .42 : 0, ring = near
        ? [[hw - c, -hd], [hw, -hd + c], [hw, hd - c], [hw - c, hd], [-hw + c, hd], [-hw, hd - c], [-hw, -hd + c], [-hw + c, -hd]] : [[hw, -hd], [hw, hd], [-hw, hd], [-hw, -hd]];
      let s = 1 + Math.abs(cx % 97) + (o + 40) * 3; const H = (y1 - y0) / 3;
      for (let i = 0; i < ring.length; i++) {
        const p = ring[i], q = ring[(i + 1) % ring.length], e = s + Math.hypot(q[0] - p[0], q[1] - p[1]);
        quad(P(o + q[0], q[1], y0), P(o + p[0], p[1], y0), P(o + p[0], p[1], y1), P(o + q[0], q[1], y1), PIER, conc(-e, H), conc(-s, H), conc(-s, 0), conc(-e, 0));
        s = e;
      }
    };
    // 코핑(머리보): 앞뒤 면, 끝 면, 밑면, 윗면. 단면은 [가로 위치, 밑 높이] 점들
    const head = (pts, hd, top) => {
      for (let i = 1; i < pts.length; i++) {
        const [o0, b0] = pts[i - 1], [o1, b1] = pts[i];
        for (const sd of [-1, 1]) quad(P(o0, hd * sd, b0), P(o1, hd * sd, b1), P(o1, hd * sd, top), P(o0, hd * sd, top), CAP, conc(-o0 - 60, (top - b0) / 3), conc(-o1 - 60, (top - b1) / 3), conc(-o1 - 60, 0), conc(-o0 - 60, 0));
        quad(P(o0, -hd, b0), P(o0, hd, b0), P(o1, hd, b1), P(o1, -hd, b1), [.15, .152, .15]);
      }
      for (const [o, b] of [pts[0], pts[pts.length - 1]]) quad(P(o, -hd, b), P(o, hd, b), P(o, hd, top), P(o, -hd, top), CAP);
      quad(P(pts[0][0], -hd, top), P(pts[pts.length - 1][0], -hd, top), P(pts[pts.length - 1][0], hd, top), P(pts[0][0], hd, top), CAP);
    };
    const top = Y - 2.04, wing = W / 2 + (solo ? 1.9 : 2.05);
    if (one) {
      const [o, hw, hd] = os[0], deep = W > 6 ? 2.8 : 2, low = Math.max(foot[0][2] + 1, top - deep), tip = Math.max(low, top - (W > 6 ? 1.1 : .85));
      shaft(o, hw, hd, foot[0][2] - .5, low);
      head([[Math.min(-wing, o - hw - .3), tip], [o - hw, low], [o + hw, low], [Math.max(wing, o + hw + .3), tip]], Math.max(.95, hd + .05), top);
      if (near) shaft(o, hw + (m ? .12 : .35), hd + (m ? .5 : .35), foot[0][2] - .5, foot[0][2] + (m ? .32 : .25));
    } else {
      const low = top - 1.5, h0 = Math.min(-wing, os[0][0] - .85), h1 = Math.max(wing, os[os.length - 1][0] + .85);
      os.forEach(([o, hw, hd], i) => { shaft(o, hw, hd, foot[i][2] - .5, low); if (near) shaft(o, hw + .25, hd + .25, foot[i][2] - .5, foot[i][2] + .25); });
      head([[h0, low], [h1, low]], Math.max(...os.map(c => c[2])) + .1, top);
    }
    // 받침(선로마다 둘), 상판 이음매, 기둥을 타고 내려오는 배수관
    for (const o of all) if (o >= real[0] - .1 && o <= real[1] + .1) for (const s of [-1, 1]) {
      const c = o - mid + s;
      if (near) for (const sd of [-1, 1]) quad(P(c - .34, .45 * sd, top), P(c + .34, .45 * sd, top), P(c + .34, .45 * sd, Y - 1.8), P(c - .34, .45 * sd, Y - 1.8), PAD);
      quad(P(c + .34 * s, -.45, top), P(c + .34 * s, .45, top), P(c + .34 * s, .45, Y - 1.8), P(c + .34 * s, -.45, Y - 1.8), PAD);
    }
    if (near) {
      for (const s of [-1, 1]) if (s < 0 ? lo === real[0] : hi === real[1]) { const o = (W / 2 + 2.675) * s; quad(P(o, -.04, Y - .32), P(o, .04, Y - .32), P(o, .04, Y + 1), P(o, -.04, Y + 1), PAD); }
      const [o0, , hd] = os[0], o = o0 + .2, t = hd + .08, g = foot[0][2], h1 = one ? top - (W > 6 ? 2.8 : 2) : top - 1.5;
      if (h1 > g) for (const [u, v] of [[P(o - .08, t, g), P(o + .08, t, g)], [P(o - .08, t - .2, g), P(o - .08, t, g)], [P(o + .08, t, g), P(o + .08, t - .2, g)]]) quad(u, v, [v[0], h1, v[2]], [u[0], h1, u[2]], [.40, .43, .44]);
    }
    return foot;
  }
  return null;
}

// 승강장 위 구조: 지붕(완만한 박공, 밑면은 등이 든 천장), 가로보와 가새, 기둥, 스크린도어, 바깥벽.
// X, Z = 다각형 점, em = 변마다 선로 쪽이면 '1', near = 자세히, psd = 스크린도어를 세우는 역(서울)
export function platformKit(quad, { n, X, Z, em, Y, near, roof, bands, psd, walls, spanned, style, boards }) {
  const beam = style?.beam || STEEL;
  let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += X(i); cz += Z(i); } cx /= n; cz /= n;
  let sxx = 0, sxz = 0, szz = 0; for (let i = 0; i < n; i++) { const dx = X(i) - cx, dz = Z(i) - cz; sxx += dx * dx; sxz += dx * dz; szz += dz * dz; }
  const th = .5 * Math.atan2(2 * sxz, sxx - szz), ux = Math.cos(th), uz = Math.sin(th), nx = -uz, nz = ux;
  let t0 = Infinity, t1 = -Infinity; for (let i = 0; i < n; i++) { const t = (X(i) - cx) * ux + (Z(i) - cz) * uz; t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
  const P = (t, o, y) => [cx + ux * t + nx * o, y, cz + uz * t + nz * o];
  let area = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += X(i) * Z(j) - X(j) * Z(i); }
  const turn = area > 0 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = X(i), az = Z(i), bx = X(j), bz = Z(j), L = Math.hypot(bx - ax, bz - az); if (L < 1.5) continue;
    const ix = -(bz - az) / L * turn, iz = (bx - ax) / L * turn, S = (d, k, y) => [ax + (bx - ax) * k + ix * d, y, az + (bz - az) * k + iz * d];
    if (em[i] == '1') {
      if (!psd || L < 6) continue;
      quad(S(.16, 0, Y), S(.16, 1, Y), S(.16, 1, Y + 2.35), S(.16, 0, Y + 2.35), [.17, .23, .27], [0, 9.6], [L, 9.6], [L, 11.95], [0, 11.95]);
      if (near) quad(S(.16, 0, Y + 2.35), S(.16, 1, Y + 2.35), S(.38, 1, Y + 2.35), S(.38, 0, Y + 2.35), WHITE);
      if (near) quad(S(.38, 0, Y + 1.98), S(.38, 1, Y + 1.98), S(.38, 1, Y + 2.35), S(.38, 0, Y + 2.35), WHITE);
    } else if (walls) {
      // 바깥쪽 긴 변: 허리벽 + 창 띠, 짧은 끝 변: 허리벽만. 바닥 높이에 물끊기 띠
      if (near) { quad(S(-.09, 0, Y - .3), S(-.09, 1, Y - .3), S(-.09, 1, Y + .05), S(-.09, 0, Y + .05), WHITE); quad(S(-.09, 0, Y + .05), S(-.09, 1, Y + .05), S(.05, 1, Y + .05), S(.05, 0, Y + .05), WHITE); }
      const long = L > 20 && roof;
      quad(S(.05, 0, Y), S(.05, 1, Y), S(.05, 1, Y + 1.15), S(.05, 0, Y + 1.15), CON, conc(0, 1.15), conc(L, 1.15), conc(L, 0), conc(0, 0));
      if (long) quad(S(.05, 0, Y + 1.15), S(.05, 1, Y + 1.15), S(.05, 1, Y + 3.62), S(.05, 0, Y + 3.62), WHITE, [0, -15.35], [L, -15.35], [L, -12.9], [0, -12.9]);
    }
  }
  if (!roof || spanned) return;
  // 가로 단면: 다각형과 축에 수직인 선이 만나는 폭
  const cut = t => {
    let a = Infinity, b = -Infinity;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, p = (X(i) - cx) * ux + (Z(i) - cz) * uz, q = (X(j) - cx) * ux + (Z(j) - cz) * uz; if ((p > t) === (q > t)) continue;
      const f = (t - p) / (q - p), o = (X(i) + (X(j) - X(i)) * f - cx) * nx + (Z(i) + (Z(j) - Z(i)) * f - cz) * nz; a = Math.min(a, o); b = Math.max(b, o);
    }
    return b - a > .8 ? [a, b, (a + b) / 2] : null;
  };
  const bays = Math.max(1, Math.round((t1 - t0 - .4) / (near ? MOD * 1.2 : 24))), E = Y + 3.6;
  let prev = null, pt = 0;
  for (let k = 0; k <= bays; k++) {
    const t = t0 + .2 + (t1 - t0 - .4) * k / bays, c = cut(t); if (!c) { prev = null; continue; }
    const rise = Math.min(.75, (c[1] - c[0]) * .09), w = c[1] - c[0];
    // 이 칸의 지붕 색. null이면 지붕이 없는 구간이라 앞뒤 끝막이만 남긴다
    const tone = i => i < 0 || i >= bays ? null : bands ? roofAt(bands, (i + .5) / bays) : ROOF, paint = prev && tone(k - 1), after = tone(k);
    if (paint) {
      const q = prev, r0 = Math.min(.75, (q[1] - q[0]) * .09);
      for (const s of [0, 1]) {
        // 지붕 윗면과 처마 띠
        const A = P(pt, q[s], E + .3), B = P(t, c[s], E + .3), C = P(t, c[2], E + .3 + rise), D = P(pt, q[2], E + .3 + r0);
        const ra = [pt - t0, 800 + q[s]], rb = [t - t0, 800 + c[s]], rc = [t - t0, 800 + c[2]], rd = [pt - t0, 800 + q[2]];
        if (s) quad(A, B, C, D, paint, ra, rb, rc, rd); else quad(D, C, B, A, paint, rd, rc, rb, ra);
        quad(P(pt, q[s], E), P(t, c[s], E), B, A, WHITE);
        // 밑면: 길이 방향 등 띠가 든 천장(HALL_FINISH)
        const lamp = (o, m, tt) => [o - m + 2.25, -512 + tt - t0];
        const a = P(pt, q[s], E + .02), b = P(t, c[s], E + .02), d = P(t, c[2], E + .02 + rise), e = P(pt, q[2], E + .02 + r0);
        if (s) quad(e, d, b, a, WHITE, lamp(q[2], q[2], pt), lamp(c[2], c[2], t), lamp(c[1], c[2], t), lamp(q[1], q[2], pt));
        else quad(a, b, d, e, WHITE, lamp(q[0], q[2], pt), lamp(c[0], c[2], t), lamp(c[2], c[2], t), lamp(q[2], q[2], pt));
      }
    }
    if (!paint !== !after) for (const s of [0, 1]) quad(P(t, c[s], E), P(t, c[2], E + rise), P(t, c[2], E + .3 + rise), P(t, c[s], E + .3), WHITE);
    if (near && (paint || after)) {
      // 가로보(지붕 물매를 따름)와 두 칸마다 기둥, 가새
      for (const s of [0, 1]) quad(P(t, c[s], E - .1), P(t, c[2], E - .16 + rise), P(t, c[2], E + .02 + rise), P(t, c[s], E + .02), beam);
      if (boards && k % 8 === 3 && w > 4) {
        const [x, , z] = P(t, c[2], Y);
        boards.push([x, z, ux, uz, 3.25]);
        for (const s of [-1, 1]) {
          const o = c[2] + s * 1.16;
          quad(P(t, o - .025, Y + 3), P(t, o + .025, Y + 3),
            P(t, o + .025, E + rise - .22), P(t, o - .025, E + rise - .22), style.post);
        }
      }
      if (k % 2 === 0 && k && k < bays && w > 2.6) {
        const o = c[2], q = (dt, dn) => P(t + dt, o + dn, 0), R = style?.column || [[-.14, -.14], [.14, -.14], [.14, .14], [-.14, .14]];
        for (let i = 0; i < R.length; i++) {
          const u = q(...R[i]), v = q(...R[(i + 1) % R.length]);
          const face = (a, b, colour) => quad([u[0], a, u[2]], [v[0], a, v[2]], [v[0], b, v[2]], [u[0], b, u[2]], colour);
          if (style) {
            face(Y, Y + 1.35, style.post);
            face(Y + 1.35, Y + 1.65, style.band);
            face(Y + 1.65, E + rise, style.post);
          } else face(Y, E + rise, STEEL);
        }
        for (const s of [-1, 1]) quad(P(t, o + .1 * s, Y + 2.75), P(t, o + .1 * s, Y + 2.95), P(t, o + w * .3 * s, E + rise * .4), P(t, o + w * .3 * s, E + rise * .4 - .14), beam);
      }
    }
    prev = c; pt = t;
  }
}

// 두 승강장과 선로를 함께 덮는 고가역 지붕(platform-roofs.js SPAN_ROOFS). a, b = 두 승강장의 [x, z, ...] 윤곽(m), Y = 승강장 윗면
// 처마는 승강장 바깥 변, 용마루는 두 바깥 변의 가운데. 선로 위 밑면은 조가선(승강장 위 약 5.2 m)보다 높다
export function spanRoof(quad, { a, b, Y, near, colour, mid, solar }) {
  let cx = 0, cz = 0, far = 0, ux = 1, uz = 0; const m = a.length / 2;
  for (let i = 0; i < m; i++) { cx += a[i * 2] / m; cz += a[i * 2 + 1] / m; }
  for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const dx = a[j * 2] - a[i * 2], dz = a[j * 2 + 1] - a[i * 2 + 1], d = Math.hypot(dx, dz); if (d > far && dx >= 0) { far = d; ux = dx / d; uz = dz / d; } }
  const nx = -uz, nz = ux, T = (f, i) => (f[i * 2] - cx) * ux + (f[i * 2 + 1] - cz) * uz, O = (f, i) => (f[i * 2] - cx) * nx + (f[i * 2 + 1] - cz) * nz;
  const P = (t, o, y) => [cx + ux * t + nx * o, y, cz + uz * t + nz * o];
  const cut = (f, t) => {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0, n = f.length / 2; i < n; i++) { const j = (i + 1) % n, p = T(f, i), q = T(f, j); if ((p > t) === (q > t)) continue; const o = O(f, i) + (O(f, j) - O(f, i)) * (t - p) / (q - p); lo = Math.min(lo, o); hi = Math.max(hi, o); }
    return hi - lo > .8 ? [lo, hi] : null;
  };
  let t0 = Infinity, t1 = -Infinity; for (const f of [a, b]) for (let i = 0; i < f.length / 2; i++) { t0 = Math.min(t0, T(f, i)); t1 = Math.max(t1, T(f, i)); }
  const bays = Math.max(1, Math.round((t1 - t0) / (near ? 6 : 24))), E = Y + 4.2, RISE = 2, dark = [.12, .13, .14];
  let prev = null, pt = 0;
  for (let k = 0; k <= bays; k++) {
    const t = t0 + .3 + (t1 - t0 - .6) * k / bays, p = cut(a, t), q = cut(b, t); if (!p || !q) { prev = null; continue; }
    const [l, r] = p[0] < q[0] ? [p, q] : [q, p], L = l[0] - .35, H = r[1] + .35, c = (L + H) / 2;
    const at = o => E + RISE * (1 - Math.abs(o - c) / ((H - L) / 2));
    // 단면의 꺾이는 자리: 처마, 승강장 안쪽 변, 용마루
    const s = { o: [L, l[1], c, r[0], H], at, l, r };
    if (prev) {
      for (let i = 0; i < 4; i++) {
        const o0 = prev.o[i], o1 = prev.o[i + 1], c0 = s.o[i], c1 = s.o[i + 1], tone = mid && (i === 1 || i === 2) ? mid : colour;
        quad(P(pt, o1, prev.at(o1) + .25), P(t, c1, at(c1) + .25), P(t, c0, at(c0) + .25), P(pt, o0, prev.at(o0) + .25), tone);
        const lamp = (o, tt, side) => [o - side + 2.25, -512 + tt - t0], w = i < 2 ? l : r, v = i < 2 ? prev.l : prev.r, wc = (w[0] + w[1]) / 2, vc = (v[0] + v[1]) / 2;
        quad(P(pt, o0, prev.at(o0)), P(t, c0, at(c0)), P(t, c1, at(c1)), P(pt, o1, prev.at(o1)), WHITE, lamp(o0, pt, vc), lamp(c0, t, wc), lamp(c1, t, wc), lamp(o1, pt, vc));
      }
      for (const i of [0, 4]) quad(P(pt, prev.o[i], Y + 3.55), P(t, s.o[i], Y + 3.55), P(t, s.o[i], E + .32), P(pt, prev.o[i], E + .32), WHITE);
      if (near) {
        // 용마루 점검로
        const h = E + RISE + .25;
        for (const d of [-.45, .45]) quad(P(pt, prev.o[2] + d, h - .1), P(t, c + d, h - .1), P(t, c + d, h + .22), P(pt, prev.o[2] + d, h + .22), dark);
        quad(P(pt, prev.o[2] + .45, h + .22), P(t, c + .45, h + .22), P(t, c - .45, h + .22), P(pt, prev.o[2] - .45, h + .22), STEEL);
        // 남쪽(+z) 면의 태양광 판. 칸마다 사이를 띄운다
        if (solar) { const d = nz > 0 ? 1 : -1, g = (t - pt) * .08, S = (tt, q, f) => { const o = q.o[2] + d * f * (q.o[4] - q.o[0]) / 2; return P(tt, o, q.at(o) + .38); }; const A = S(pt + g, prev, .2), B = S(t - g, s, .2), C = S(t - g, s, .85), D = S(pt + g, prev, .85); if (d > 0) quad(D, C, B, A, [.03, .045, .075]); else quad(A, B, C, D, [.03, .045, .075]); }
      }
    }
    if (!prev || k === bays) for (let i = 0; i < 4; i++) quad(P(t, s.o[i], at(s.o[i]) - .35), P(t, s.o[i + 1], at(s.o[i + 1]) - .35), P(t, s.o[i + 1], at(s.o[i + 1]) + .25), P(t, s.o[i], at(s.o[i]) + .25), WHITE);
    if (near) {
      // 가로 트러스의 윗대와 승강장마다 선 기둥
      for (let i = 0; i < 4; i++) quad(P(t, s.o[i], at(s.o[i]) - .24), P(t, s.o[i + 1], at(s.o[i + 1]) - .24), P(t, s.o[i + 1], at(s.o[i + 1]) + .01), P(t, s.o[i], at(s.o[i]) + .01), STEEL);
      if (k % 2 && k < bays) for (const w of [l, r]) {
        const o = (w[0] + w[1]) / 2, top = at(o), R = [[-.14, -.14], [.14, -.14], [.14, .14], [-.14, .14]];
        for (let i = 0; i < 4; i++) { const [d, e] = R[i], [f, g] = R[(i + 1) % 4]; quad(P(t + d, o + e, Y), P(t + f, o + g, Y), P(t + f, o + g, top), P(t + d, o + e, top), STEEL); }
      }
    }
    prev = s; pt = t;
  }
}

// 위 면들의 무늬. HALL_FINISH 뒤에 붙는다(hallBand, hallSeam, hallNight를 씀)
export const VIADUCT_FINISH = `
float railHash(float n) { return fract(sin(n*12.9898)*43758.5453); }
float railNoise(float s) { float i=floor(s),f=fract(s); return mix(railHash(i),railHash(i+1.),f*f*(3.-2.*f)); }
// Platform floors (500 to 600 in the open, 600 to 700 below a roof: stone slabs 60 cm wide) and platform roofs (700 to 900: standing seams,
// streaks of dirt down the slope). vR.x runs along the platform.
void finishPlatform(inout vec3 base, inout vec3 emission) {
  vec2 px=max(fwidth(vR),vec2(.0005));
  if(vR.y<700.&&fract(vR.y/100.)>.895){
    // Yellow tiles with raised studs: 30 cm, six by six, worn and dirty. Each stud is lit from one side
    vec2 q=vec2(vR.x,mod(vR.y,100.)-90.), g=fract(q/.05)-.5, t=floor(q/.3);
    float near=1.-smoothstep(.008,.028,max(px.x,px.y)), d=length(g), stud=1.-smoothstep(.27,.36,d);
    float edge=stud*smoothstep(.14,.32,d), lean=dot(g,vec2(-.8,.6))*3.;
    float joint=max(hallBand(hallSeam(vec2(q.x),vec2(.3)).x,.003,px.x),hallBand(hallSeam(vec2(q.y),vec2(.3)).x,.003,px.y));
    float dirt=railNoise(q.x*.9+t.y*7.)*.6+railNoise(q.x*4.1+q.y*3.)*.4;
    base=vec3(.60,.41,.055)*(.82+.2*railHash(t.x*1.7+t.y*31.))*(1.-.34*dirt)*(1.-.5*joint);
    base*=mix(.93,.84+.22*stud+.4*edge*lean-.2*(1.-stud)*smoothstep(.5,.36,d),near);
    if(vR.y>600.){ base*=.62; emission+=base*hallNight*.8; }
  }else if(vR.y<700.){
    vec2 cell=floor(vR/.6);
    float fine=1.-smoothstep(.15,.5,max(px.x,px.y)), tone=railHash(cell.x*3.1+mod(cell.y,97.)*17.3);
    float joint=max(hallBand(hallSeam(vec2(vR.x),vec2(.6)).x,.004,px.x),hallBand(hallSeam(vec2(vR.y),vec2(.6)).x,.004,px.y));
    float wear=railNoise(vR.x*.23+mod(cell.y,97.)*.05)*.6+railNoise(vR.x*1.7+vR.y*.9)*.4;
    base*=vec3(.62,.62,.63)*(.90+.16*wear)*(1.+fine*(.12*(tone-.5)-.32*joint));
    // The roof casts no shadow of its own: take the sun off here, and light the floor from the lamps at night
    if(vR.y>600.){ base*=.5; emission+=base*hallNight*.9; }
  }else{
    float seam=hallBand(hallSeam(vec2(vR.x),vec2(.45)).x,.022,px.x), sheet=railHash(floor(vR.x/5.4)+11.);
    float dirt=railNoise(vR.x*2.3+3.)*.6+railNoise(vR.x*.21)*.4;
    base*=(.86+.18*sheet)*(1.-.22*dirt)*(1.-.30*seam);
  }
}
void finishRail(inout vec3 base, inout vec3 emission) {
  vec2 px=max(fwidth(vR),vec2(.001));
  float detail=1.-smoothstep(.15,.9,px.x);
  if(vR.y<-12.){
    // Noise barrier and station side screen: louvred metal below, clear
    // sheet above, H posts every 2 m.
    float s=vR.x, y=vR.y+15.95;
    float post=hallBand(hallSeam(vec2(s),vec2(2.)).x,.075,px.x);
    float slat=hallBand(hallSeam(vec2(y),vec2(.2)).x,.016,px.y);
    float pane=smoothstep(1.-px.y,1.+px.y,y);
    float rail=hallBand(abs(y-1.),.04,px.y)+hallBand(abs(y-2.12),.05,px.y);
    float tone=railHash(floor(s*.5)+3.);
    vec3 metal=base*(.86+.1*tone)*(1.-.4*slat);
    vec3 clear=vec3(.40,.49,.51)*(.84+.2*tone+.08*y);
    base=mix(metal,clear,pane);
    base=mix(base,vec3(.33,.36,.38),clamp(post+rail,0.,1.));
  }else if(vR.y<0.){
    // Concrete: stains that run down from the top edge, casting joints.
    float s=vR.x, h=-5.4-vR.y;
    float run=smoothstep(.55,1.,railNoise(s*3.7))*(.4+.6*railNoise(s*.7))*exp(-1.1*h);
    float broad=railNoise(s*.31+7.);
    float joint=s<0. ? hallBand(hallSeam(vec2(h),vec2(.6)).x,.005,px.y) : hallBand(hallSeam(vec2(s),vec2(5.)).x,.022,px.x);
    base*=(.93+.12*broad)*(1.-detail*(.38*run+.38*joint));
    base=mix(base,base*vec3(.86,.82,.74),detail*.7*run);
  }else{
    // Platform screen doors: 5 m door pitch, header with a light strip.
    float s=vR.x, y=vR.y-9.6;
    float at=abs(fract(s/5.)-.5)*5.;
    float seam=hallSeam(vec2(s),vec2(1.25)).x;
    float frame=hallBand(seam,.035,px.x);
    float leaf=hallBand(abs(at-1.),.06,px.x);
    float head=smoothstep(2.0-px.y,2.0+px.y,y), kick=1.-smoothstep(.22-px.y,.22+px.y,y);
    float metal=clamp(max(max(frame*step(1.,at),leaf),max(head,kick)),0.,1.);
    // Recessed gaskets around fixed and sliding panes, with a safety
    // strip across the glass. Thin parts fade at subpixel scale.
    float rim=min(min(abs(at-1.),min(at,seam+step(at,1.))),min(abs(y-.22),abs(y-2.)));
    float gasket=hallBand(rim,.062,max(px.x,px.y))*detail;
    vec3 glass=base*(.58+.44*y)*(1.-.76*gasket);
    float band=hallBand(abs(y-.93),.026,px.y)*detail;
    glass=mix(glass,vec3(.37,.046,.023),band);
    base=mix(glass,vec3(.60,.63,.65),metal);
    float strip=hallBand(abs(y-2.12),.03,px.y);
    emission+=vec3(.95,.93,.85)*(strip*(.25+.6*hallNight)+(1.-metal)*hallNight*.05);
  }
}
`;
