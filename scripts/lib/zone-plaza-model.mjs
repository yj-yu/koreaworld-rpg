/**
 * zone-plaza-model.mjs — 캠퍼스 정문 광장과 정문 조형물의 지오메트리 (굽기 전용, 런타임 JS 0 B).
 *
 * 존 JSON 기념물(monument.plaza)을 읽어 메시 목록을 만든다. scripts/bake-zone-models.mjs 가 GLB 로 굽고,
 * 게임은 그 GLB 를 읽기만 한다(src/zones.js 존 모델). 특정 캠퍼스 값은 여기 없고 전부 데이터에서 온다.
 *
 * 좌표: [존 로컬 x, 지면 위 높이, 존 로컬 z] (m). 지형 높이는 굽지 않는다. 런타임이 정점마다 지형 높이를 더한다(drape).
 * 정문 조형물만 한 점(기념물 자리)의 지형 높이로 통째로 올린다(rigid: 기둥이 기울지 않게).
 *
 *   poly      [x,z,...]            포장 외곽 (존 로컬 m)
 *   seal      { at, d, tex, color } 바닥 문양: 정문 중심에서 교내 쪽 거리, 지름, 알파 윤곽 이미지, 상감 색
 *   basin     { at, w, l, tiers, glow } 내려앉은 이등변 삼각 수조: 밑변까지 거리, 밑변 폭, 꼭짓점까지 길이, 단 [길이 비, 높이(<0)], 테두리 줄 조명
 *   wall      { line, h, rake, textAt, text } 노출 콘크리트 담장
 *   seats     돌 의자, uplights 야간 등 상자와 빛 받는 면, crossings 횡단보도
 */
import earcut from '../../src/earcut.js';

const { hypot, sin, cos, max } = Math;
// 지면 위 띄움(m): 포장 < 교표 < 횡단보도. 수조 바닥은 포장보다 낮다.
const PAVE = .14, SEAL = .16, ZEBRA = .2, TILE = 2.4;
export const AW = 1024, SEAL_HEX = '#8d8c88';
const SOLID = [.94, .94];
// '#rrggbb' 또는 0xrrggbb (sRGB) → 선형 정점색
export const lin = hex => { const n = typeof hex === 'number' ? hex : parseInt(hex.slice(1), 16); return [16, 8, 0].map(s => { const c = (n >> s & 255) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }); };

function mkGeo() {
  const pos = [], uv = [], col = [];
  // 볼록 다각형 부채꼴. 윗면이 +Y 를 보도록 감는 방향을 맞춘다.
  const face = (V, U, rgb = [1, 1, 1]) => {
    const [a, b, c] = V, up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) >= 0, one = !Array.isArray(U[0]);
    for (let i = 1; i + 1 < V.length; i++) for (const k of up ? [0, i, i + 1] : [0, i + 1, i]) { pos.push(...V[k]); uv.push(...(one ? U : U[k])); col.push(...rgb); }
  };
  // src/zones.js mkCol 과 같은 감는 방향의 삼각형,사각형,상자 (정문 조형물)
  const tri = (ax, ay, az, bx, by, bz, cx, cy, cz, r, g, b) => { pos.push(ax, ay, az, bx, by, bz, cx, cy, cz); for (let i = 0; i < 3; i++) { col.push(r, g, b); uv.push(...SOLID); } };
  const quad = (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, r, g, b) => { tri(ax, ay, az, bx, by, bz, cx, cy, cz, r, g, b); tri(ax, ay, az, cx, cy, cz, dx, dy, dz, r, g, b); };
  const box = (cx, cy, cz, sx, sy, sz, ry, hex) => {
    const [r, g, b] = lin(hex), hx = sx * .5, hy = sy * .5, hz = sz * .5, cyw = cos(ry), syw = sin(ry);
    const V = [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]].map(([a, b2, c]) => [cx + a * hx * cyw + c * hz * syw, cy + b2 * hy, cz - a * hx * syw + c * hz * cyw]);
    for (const [a, b2, c, d, s] of [[3, 2, 6, 7, 1], [1, 0, 4, 5, .94], [0, 3, 7, 4, .88], [2, 1, 5, 6, .9], [7, 6, 5, 4, 1.06]]) quad(...V[a], ...V[b2], ...V[c], ...V[d], Math.min(1, r * s), Math.min(1, g * s), Math.min(1, b * s));
  };
  return { pos, uv, col, face, tri, quad, box };
}

const signedArea = p => { let a = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } return a; };
const turn = (p, k) => { const o = []; for (let i = 0; i < p.length; i += 2) { const j = (k + i) % p.length; o.push(p[j], p[j + 1]); } return o; };
const flip = p => { const o = []; for (let i = p.length - 2; i >= 0; i -= 2) o.push(p[i], p[i + 1]); return o; };
// 외곽 [x,z,...] 과 그 안의 구멍 하나를 잇는 단일 고리. 구멍은 외곽과 반대 방향으로 돈다.
function keyhole(outer, hole) {
  if (signedArea(outer) * signedArea(hole) > 0) hole = flip(hole);
  let best = Infinity, oi = 0, hi = 0;
  for (let i = 0; i < outer.length; i += 2) for (let j = 0; j < hole.length; j += 2) { const d = hypot(outer[i] - hole[j], outer[i + 1] - hole[j + 1]); if (d < best) { best = d; oi = i; hi = j; } }
  const o = turn(outer, oi), h = turn(hole, hi);
  return [...o, o[0], o[1], ...h, h[0], h[1]];
}


/** 기념물 m(plaza 포함) → 메시 목록 [{ name, pos, uv, col, extras? }]. name 은 재질 이름이기도 하다: pave, atlas, recess, glow, gate. */
export function buildPlazaMeshes(m) {
  const P = m.plaza, cr = cos(m.ry || 0), sr = sin(m.ry || 0);
  const at = (p, lift) => [p[0], lift, p[1]];
  // 정문 축 좌표(u: 정문 장축 = 들어설 때 오른쪽, v: 정문에 수직 = 교내 방향). on(u, v) 는 그 역변환이다.
  const axis = p => [-(p[0] - m.x) * cr + (p[1] - m.z) * sr, (p[0] - m.x) * sr + (p[1] - m.z) * cr];
  const on = (u, v) => [m.x - u * cr + v * sr, m.z + u * sr + v * cr];
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  // 수조: 밑변은 정문과 평행, 꼭짓점은 정문 중심선 위.
  const B = P.basin && [on(P.basin.w / 2, P.basin.at), on(-P.basin.w / 2, P.basin.at), on(0, P.basin.at + P.basin.l)];

  // 1. 포장: 광장 외곽에서 수조 삼각형을 뺀 면. 지형을 따르도록 변 중점 분할 2회, 줄눈은 정문 축에 맞춘다.
  //    레포의 earcut 사본은 구멍을 지원하지 않는다. 외곽과 구멍을 가장 가까운 두 꼭짓점에서 이어 한 줄의 고리(열쇠 구멍)로 만든다.
  const pave = mkGeo(), flat = B ? keyhole(P.poly, B.flat()) : P.poly, T = earcut(flat);
  const put = (a, b, c, k) => {
    if (!k) return pave.face([a, b, c].map(p => at(p, PAVE)), [a, b, c].map(p => axis(p).map(t => t / TILE)));
    const ab = lerp(a, b, .5), bc = lerp(b, c, .5), ca = lerp(c, a, .5);
    put(a, ab, ca, k - 1); put(ab, b, bc, k - 1); put(ca, bc, c, k - 1); put(ab, bc, ca, k - 1);
  };
  for (let i = 0; i < T.length; i += 3) put(...[0, 1, 2].map(k => [flat[T[i + k] * 2], flat[T[i + k] * 2 + 1]]), 2);

  const A = mkGeo();
  // 2. 바닥 문양: 윗변이 교내 쪽을 향해, 들어오는 사람이 바로 읽는다.
  if (P.seal) {
    const { at: sv, d } = P.seal, h = d / 2, S = 768 / AW;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [(a / 2 - 1) * h, (b / 2 - 1) * h]);
      A.face(q.map(([u, v]) => at(on(u, sv + v), SEAL)), q.map(([u, v]) => [(u + h) / d * S, 1 - (h - v) / d * S]));
    }
  }
  // 3. 삼각 수조: 가로 턱으로 나뉜 단. tiers 는 꼭짓점 쪽부터 [길이 비, 포장 기준 높이].
  //    바깥 테두리만 포장과 같은 높이, 안쪽은 단마다 내려가는 계단(높이 < 0). 솟은 수조와 물막은 쓰는 곳이 없어 뺐다.
  const R = mkGeo();
  let mouth = null; // 내려앉은 수조의 포장 높이 개구부(안쪽 삼각형) 세 점
  if (B) {
    const { at: bv, w, l, tiers, rim = .3 } = P.basin, sum = tiers.reduce((n, t) => n + t[0], 0), k = w / (2 * l), kr = rim * hypot(1, k), DARK = [.05, .052, .056];
    const row = (t, inset, y) => { const h = max(0, k * t - inset); return [on(h, bv + l - t), on(-h, bv + l - t)].map(p => at(p, PAVE + y)); };
    let t0 = 0;
    {
      // 내려앉은 수조: 바깥 삼각 테두리만 포장 높이. 안쪽은 단마다 바닥이 다른 계단이고, 단 사이는 수직 챌판이다.
      // uv.x = 지형 아래 깊이: 지형보다 앞에 그리려고 깊이를 당기는 데 쓴다.
      const tA = (kr + .05) / k, tB = l - rim, TOP = .004, dep = y => max(0, -(PAVE + y)), RIM = lin(P.basin.color || P.seal?.color || SEAL_HEX);
      const [ap] = row(0, 0, TOP), [b0, b1] = row(l, 0, TOP), [c0, c1] = row(tA, kr, TOP), [d0, d1] = row(tB, kr, TOP);
      for (const q of [[ap, c0, d0, b0], [ap, b1, d1, c1], [d0, d1, b1, b0], [ap, c1, c0]]) A.face(q, SOLID, RIM);
      mouth = [c0, d0, d1];
      const wall = (p, q, y0, y1, sh) => R.face([p(y0)[0], q(y0)[0], q(y1)[0], p(y1)[0]], [y0, y0, y1, y1].map(y => [dep(y), 0]), DARK.map(c => c * sh * 3.6));
      let prev = TOP;
      for (const [share, h] of tiers) {
        const t1 = t0 + share / sum * l, s0 = max(t0, tA), s1 = Math.min(t1, tB);
        if (s1 > s0) {
          const L = t => y => [row(t, kr, y)[0]], Rt = t => y => [row(t, kr, y)[1]];
          R.face([...row(s0, kr, h), ...row(s1, kr, h).reverse()], [dep(h), 0], [.17, .172, .178]);
          wall(L(s0), Rt(s0), prev, h, .5);                                   // 윗단에서 내려오는 챌판(첫 단은 꼭짓점 쪽 안벽)
          wall(L(s0), L(s1), TOP, h, .6); wall(Rt(s1), Rt(s0), TOP, h, .6);   // 양옆 안벽
          if (t1 >= tB) wall(Rt(s1), L(s1), TOP, h, .75);                     // 밑변 쪽 안벽
          prev = h;
        }
        t0 = t1;
      }
    }
  }
  // 4. 노출 콘크리트 담장: line 의 첫 점(정문 쪽)에서 h[0], 끝 점에서 h[1] 로 완만한 곡선을 그리며 낮아진다. 몸체는 뒤로 0.6 m,
  //    정문 쪽 끝면은 위가 높이 × rake 만큼 물러난 경사면. 앞면(진행 방향 오른쪽)은 2 m 거푸집 판 무늬, 흰 글씨 띠(12 × 1.125 m)는 끝에서 textAt m 떨어져 윗부분에 붙는다.
  if (P.wall) {
    const [wx0, wz0, wx1, wz1] = P.wall.line, [h0, h1] = [].concat(P.wall.h, P.wall.h), wl = hypot(wx1 - wx0, wz1 - wz0), dx = (wx1 - wx0) / wl, dz = (wz1 - wz0) / wl, n = max(1, Math.round(wl / 2));
    const wp = (s, back, y) => at([wx0 + dx * s + dz * back, wz0 + dz * s - dx * back], y), top = s => h1 + (h0 - h1) * (.5 + .5 * cos(Math.PI * s / wl)), CON = [.62, .615, .59], LIT = [1.45, 1.45, 1.42], rake = h0 * (P.wall.rake ?? .35);
    const uvp = (k, f, y) => [(k * 160 + 2 + f * 156) / AW, 1 - (926 - max(0, Math.min(3, y)) / 3 * 156) / AW];
    for (let i = 0; i < n; i++) {
      const s0 = wl * i / n, s1 = wl * (i + 1) / n, y0 = top(s0), y1 = top(s1), t0 = i ? s0 : rake, k = (i * 7 + 3) % 4;
      A.face([wp(s0, 0, -.2), wp(s1, 0, -.2), wp(s1, 0, y1), wp(t0, 0, y0)], [uvp(k, 0, -.2), uvp(k, 1, -.2), uvp(k, 1, y1), uvp(k, (t0 - s0) / (s1 - s0), y0)], LIT);
      A.face([wp(s1, .6, -.2), wp(s0, .6, -.2), wp(t0, .6, y0), wp(s1, .6, y1)], SOLID, CON.map(c => c * .75));
      A.face([wp(t0, 0, y0), wp(s1, 0, y1), wp(s1, .6, y1), wp(t0, .6, y0)], SOLID, CON.map(c => c * 1.15));
    }
    A.face([wp(0, .6, -.2), wp(0, 0, -.2), wp(rake, 0, h0), wp(rake, .6, h0)], SOLID, CON.map(c => c * .85));
    A.face([wp(wl, 0, -.2), wp(wl, .6, -.2), wp(wl, .6, h1), wp(wl, 0, h1)], SOLID, CON.map(c => c * .9));
    // 돌출 글자: 같은 글자 판을 벽에서 8 cm 까지 여러 겹 쌓아 두께를 낸다. 안쪽 겹은 옆면처럼 어둡게, 맨 앞만 밝게.
    if (P.wall.text) {
      const t0 = P.wall.textAt ?? (wl - 12) / 2, yb = max(.2, top(t0 + 12) - 1.24), N = 8, U = [[0, 2 / AW], [1, 2 / AW], [1, 92 / AW], [0, 92 / AW]]; // 띠 위아래 2~4 px 는 이웃 무늬가 번져 들어오므로 뺀다
      const plate = (d, c) => A.face([wp(t0, d, yb), wp(t0 + 12, d, yb), wp(t0 + 12, d, yb + 1.125), wp(t0, d, yb + 1.125)], U, [c, c, c]);
      for (let i = 1; i <= N; i++) plate(-.08 * i / N, i < N ? .95 : 2.3);
    }
  }
  // 5. 횡단보도: [차도를 가로지르는 선분]. 0.5 m 띠를 1 m 간격으로, 띠 길이 4 m (추정).
  // 돌 의자: 등받이가 높은 통석 의자. seats: [{ at [u, v] 앉는 면 앞 가운데, dir [u, v] 바라보는 쪽, w 폭, d 깊이, seat 앉는 높이, h 등받이 높이, color(없으면 바닥 문양 색) }]
  for (const c of P.seats || []) {
    const { w = .85, d = 1.05, seat = .45, h = 1.35 } = c, fl = hypot(c.dir[0], c.dir[1]) || 1, fu = c.dir[0] / fl, fv = c.dir[1] / fl, G = lin(c.color || P.seal?.color || SEAL_HEX);
    const p = (b, l, y) => at(on(c.at[0] - fu * b - fv * l, c.at[1] - fv * b + fu * l), PAVE + y - (y ? 0 : .1)), sh = k => G.map(t => t * k), a = w / 2, bk = d * .74, lean = d * .07;
    // 옆에서 본 꼴 [뒤로 간 거리, 높이]: 앞면은 아래가 조금 들어가고, 등받이는 위로 갈수록 뒤로 눕는다.
    const F = [[.1, 0], [0, seat], [bk + lean * seat / h, seat], [bk + lean, h], [d + .04, h], [d, 0]], back0 = [bk, 0];
    const strip = (q0, q1, k) => A.face([p(q0[0], -a, q0[1]), p(q0[0], a, q0[1]), p(q1[0], a, q1[1]), p(q1[0], -a, q1[1])], SOLID, sh(k));
    strip(F[0], F[1], .8); strip(F[1], F[2], 1.12); strip(F[2], F[3], .92); strip(F[3], F[4], 1.15); strip(F[4], F[5], .7);
    for (const l of [-a, a]) for (const q of [[F[0], F[1], F[2], back0], [back0, F[3], F[4], F[5]]]) A.face(q.map(t => p(t[0], l, t[1])), SOLID, sh(.86));
  }
  // 바닥 조명: 땅에 박힌 등기구가 aim [u, 높이, v] 한 점을 올려 비춘다. uplights: { at [[u, v, 제 조준점?, 열린 면?, 제 빛줄기 끝 폭?, 제 가운데 높이?], ...], aim, color, w 빛줄기 끝 폭, beam 빛줄기 세기(0~1), reach 빛줄기 길이 비율, box 등 상자, wash 빛 받는 면 }. 높이는 지면 기준.
  // 실제 광원을 두지 않는다(셰이더 비용). 등기구에서 aim 쪽으로 가산 혼합 빛줄기 두 장을 십자로 세우고 밤 세기(nightUniform)로 켠다.
  // 빛줄기는 판이라 닿은 면에서 멈추지 않는다. 구조물을 뚫고 나가 보이지 않도록 reach(0~1, aim 까지 거리의 비율)로 짧게 끊고, 닿는 면은 wash 로 밝힌다.
  const L = mkGeo();
  // 수조 줄 조명: basin.glow [바깥 변에서 안쪽으로 시작, 끝 (m)]. 바깥 삼각형 세 변을 따라 테두리 위에 놓인 줄 광원, 밤에 켜진다.
  if (B && P.basin.glow) {
    const [g0, g1] = P.basin.glow, c = [(B[0][0] + B[1][0] + B[2][0]) / 3, (B[0][1] + B[1][1] + B[2][1]) / 3], side = i => hypot(B[i][0] - B[(i + 1) % 3][0], B[i][1] - B[(i + 1) % 3][1]);
    const per = side(0) + side(1) + side(2), inr = Math.abs((B[1][0] - B[0][0]) * (B[2][1] - B[0][1]) - (B[2][0] - B[0][0]) * (B[1][1] - B[0][1])) / per; // 내접원 반지름 = 2 × 넓이 / 둘레
    const ring = (d, y = .012) => B.map(q => at(lerp(c, q, 1 - d / inr), PAVE + y)), o = ring(g0), n = ring(g1), mid = (g0 + g1) / 2;
    // 줄 자체는 폭이 한 뼘이라 멀리서나 비스듬히 보면 한 픽셀도 안 된다. 바닥에 번지는 옅은 빛(양옆 0.6 m)과 위로 서는 낮은 빛 띠(0.35 m)를 더해 멀리서도 읽히게 한다.
    const ho = ring(mid - .6, .008), hn = ring(mid + .6, .008), lo = ring(mid), up = ring(mid, .35);
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      L.face([o[i], o[j], n[j], n[i]], [[-1, .25], [-1, .25], [1, .25], [1, .25]]);
      L.face([ho[i], ho[j], hn[j], hn[i]], [[-1, .72], [-1, .72], [1, .72], [1, .72]]);
      L.face([lo[i], lo[j], up[j], up[i]], [[0, .55], [0, .55], [1, .55], [1, .55]]);
    }
  }
  if (P.uplights) {
    const { at: spots, w = 4.5, box, beam: bm = 1, reach = 1 } = P.uplights, pt = (u, v, y) => at(on(u, v), y), q4 = [[-1, 0], [1, 0], [1, 1], [-1, 1]], G = [0, .2];
    for (const [u, v, own, open, sw, oy] of spots) {
      const aim = own || P.uplights.aim, gu = aim[0] - u, gv = aim[2] - v, hor = hypot(gu, gv) || 1, len = hypot(hor, aim[1]), du = gu / hor, dv = gv / hor;
      let y1 = .3;
      {
        // 등 상자(모형은 따로 있다: box [u 폭, 높이, v 폭, 가운데 높이]): 열린 두 옆면(open [u 쪽, v 쪽] 부호)만 빛난다. 윗면과 나머지 옆면은 막혀 있다.
        const [bw, bh, bd] = box, by = oy ?? box[3], a = bw / 2 + .012, d = bd / 2 + .012, lo = by - bh / 2 + .03, hi = by + bh / 2 - .03; y1 = by;
        L.face([[u + open[0] * a, v - d + .03, lo], [u + open[0] * a, v + d - .03, lo], [u + open[0] * a, v + d - .03, hi], [u + open[0] * a, v - d + .03, hi]].map(q => pt(...q)), G);
        L.face([[u - a + .03, v + open[1] * d, lo], [u + a - .03, v + open[1] * d, lo], [u + a - .03, v + open[1] * d, hi], [u - a + .03, v + open[1] * d, hi]].map(q => pt(...q)), G);
      }
      const beam = (ou, oy, ov) => L.face([[-.3, 0], [.3, 0], [.3 + ((sw || w) / 2 - .3) * reach, 1], [-.3 - ((sw || w) / 2 - .3) * reach, 1]].map(([k, t]) => pt(u + gu * t * reach + ou * k, v + gv * t * reach + ov * k, y1 + (aim[1] - y1) * t * reach + oy * k)), q4.map(([x, y]) => [x, max(.02, 1 - bm + y * bm)]));
      beam(-dv, 0, du); beam(-du * aim[1] / len, hor / len, -dv * aim[1] / len);
    }
    // 빛을 받는 면: wash [[점 넷 [u, v, 높이], 가장 밝은 곳?], ...]. 앞의 두 점이 등 쪽(0), 뒤의 두 점이 먼 쪽(1).
    // 빛은 나오는 곳보다 닿아서 멈추는 곳이 밝다: 가장 밝은 곳(0~1, 기본 1 = 먼 쪽 끝)을 중심으로 밝고 거기서 멀수록 옅다. uv.x = 2 + 그 값.
    for (const [p0, p1, p2, p3, pk = 1] of P.uplights.wash || []) L.face([p0, p1, p2, p3].map(q => pt(...q)), [[2 + pk, 0], [2 + pk, 0], [2 + pk, 1], [2 + pk, 1]]);
  }
  for (const [ax, az, bx, bz] of P.crossings || []) {
    const l = hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l;
    for (let s = .25; s + .5 <= l; s++) A.face([[s, -2], [s + .5, -2], [s + .5, 2], [s, 2]].map(([a, n]) => at([ax + ux * a - uz * n, az + uz * a + ux * n], ZEBRA)), SOLID, [.8, .8, .76]);
  }


  // 정문 조형물 (기념물 kind 별). 광장과 달리 한 점의 지형 높이로 통째로 올린다.
  const gate = mkGeo();
  if (m.kind === 'snu_sha_gate') {
    const col = gate, wx = m.x, wz = m.z, y0 = 0, ry = m.ry || 0;
    const bx = (lx, dy, lz, sx, sy, sz, hex) => col.box(wx + lx * cr + lz * sr, y0 + dy, wz - lx * sr + lz * cr, sx, sy, sz, ry, hex);
    const outline = [
      [-9, 0], [-8, 0], [0, 8.2], [8.1, 0], [9.25, 0],
      [9.25, 10.9], [10.45, 10.9], [10.45, 11.8], [9.25, 11.8],
      [9.25, 12.8], [10.45, 12.8], [10.45, 13.7], [9.25, 13.7],
      [9.25, 16.4], [5.85, 16.4], [5.85, 15.35], [8.05, 15.35],
      [8.05, 1.8], [0, 10], [-9, .8],
    ];
    // Two parallel plates: D = plate centre offset from the axis, T = half plate thickness (estimated; data: monument.plates).
    const [D, T] = m.plates || [1.2, .5], O = outline, RAIL = T * .5;
    // Extrude a polygon (outline x, y; counter-clockwise) between two depths: both caps plus the side walls.
    const prism = (poly, d0, d1, kf = 1, ks = 1) => {
      const V = (q, d) => [wx - q[0] * cr - d * sr, y0 + q[1], wz + q[0] * sr - d * cr], f = earcut(poly.flat());
      for (let i = 0; i < f.length; i += 3) {
        const [a, b, c] = [poly[f[i]], poly[f[i + 1]], poly[f[i + 2]]];
        col.tri(...V(a, d1), ...V(b, d1), ...V(c, d1), .68 * kf, .70 * kf, .72 * kf);
        col.tri(...V(c, d0), ...V(b, d0), ...V(a, d0), .68 * kf, .70 * kf, .72 * kf);
      }
      for (let i = 0; i < poly.length; i++) { const j = (i + 1) % poly.length; col.quad(...V(poly[i], d0), ...V(poly[j], d0), ...V(poly[j], d1), ...V(poly[i], d1), .46 * ks, .48 * ks, .50 * ks); }
    };
    // Drone photo (eye reference only): both legs of each plate are open right through, top to bottom, between two side rails,
    // and steel bars cross the opening at intervals. So a plate is three layers: rail, middle, rail. The middle layer keeps the
    // post, the feet, the solid ends of the legs and the bars; the rest of each leg is left out.
    const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    // A leg is the band between its lower edge a0->a1 and upper edge b0->b1; t runs along it, k across it (0 = lower edge).
    const band = (a0, a1, b0, b1, t0, t1, k0 = 0, k1 = 1) => [[t0, k0], [t1, k0], [t1, k1], [t0, k1]].map(([t, k]) => mix(mix(a0, a1, t), mix(b0, b1, t), k));
    // Only the upper part of each leg is open, and the opening runs on through the apex where the two legs join.
    // Left leg: t = 0 at the foot, 1 at the apex. Right leg: t = 0 at the apex, 1 at the foot.
    const legs = [[O[1], O[2], O[19], O[18], .46, 1], [O[2], O[3], O[18], O[17], 0, .54]]; // [lower edge, upper edge, open from, to]
    const middle = [O.slice(3, 18), [O[0], O[1], O[19]]], bars = [];
    for (const [a0, a1, b0, b1, from, to] of legs) {
      if (from > 0) middle.push(band(a0, a1, b0, b1, 0, from));
      if (to < 1) middle.push(band(a0, a1, b0, b1, to, 1));
      const n = Math.round((to - from) * hypot(a1[0] - a0[0], a1[1] - a0[1]) / .75);
      for (let i = 1; i < n; i++) { const t = from + (to - from) * i / n; bars.push(band(a0, a1, b0, b1, t - .006, t + .006, .32, .68)); }
    }
    for (const depth of [-D, D]) {
      prism(O, depth - T, depth - T + RAIL); prism(O, depth + T - RAIL, depth + T);
      for (const poly of middle) prism(poly, depth - T + RAIL, depth + T - RAIL);
      for (const poly of bars) prism(poly, depth - T + RAIL, depth + T - RAIL, .5, .7);
    }
    // Struts between the two plates: frame ends at the top, the two arms, the apex, and one part-way up each leg.
    for (const [x, y, width] of [[6.2, 15.85, .7], [8.75, 15.85, .7], [9.9, 13.25, .8], [9.9, 11.35, .8], [0, 9.1, .65], [-4.6, 4.5, .6], [4.5, 4.6, .6]]) {
      bx(-x, y, 0, width, .55, D * 2, 0xa6aaac);
    }
    for (const x of [-8.55, 8.65]) {
      bx(-x, .25, 0, 2.35, .15, D * 2 + T * 2 + 1.5, 0xa6a29b);
      for (const depth of [-D, D]) {
        bx(-x, .37, depth, 1.48, .12, T * 2 + .6, 0x697078);
        for (const side of [-1, 1]) {
          bx(-x + side * .57, .57, depth, .16, .42, T * 2 + .26, 0x858b8d);
          for (const end of [-1, 1]) bx(-x + side * .58, .46, depth + end * (T + .18), .14, .09, .14, 0x494d50);
        }
      }
    }
    // 발치를 두르는 등 상자: 위치와 크기는 광장 데이터(plaza.uplights: at [u, v], box [u 폭, 높이, v 폭, 가운데 높이])를 따른다. 빛나는 면은 위의 glow 메시다.
    const lb = m.plaza?.uplights;
    if (lb?.box) for (const t of lb.at) bx(-t[0], t[5] ?? lb.box[3], t[1], lb.box[0], lb.box[1], lb.box[2], 0xbab9b4); // t[5]: 제 가운데 높이(구조물 위에 얹힌 등)
  }
  return [
    { name: 'pave', ...pave },
    { name: 'atlas', ...A },
    { name: 'recess', ...R, extras: mouth && { mouth } },
    { name: 'glow', ...L },
    { name: 'gate', ...gate, extras: { at: [m.x, m.z] } },
  ].filter(g => g.pos.length);
}
