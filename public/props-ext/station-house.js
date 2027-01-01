// 지상역 건물의 겉모습. railways.js의 house()가 선로 위 역 건물(rail-station-houses.json)을 그릴 때 씀.
// 자료의 다각형 가운데 일부는 역 건물이 아니라 승강장 지붕이라, 유리벽 상자 대신 기둥 위 지붕으로 그린다(ROOF).
// 나머지 역 건물(HALL)에는 처마, 바닥보, 벽기둥, 평지붕 위 계단탑과 채광창(두 역은 활꼴 지붕), 실외기, 거리 쪽 역 이름판을 더한다.
// 다각형과 위치는 OSM(ODbL), 처마 깊이, 지붕 모양, 이름판 크기와 자리는 추정. 상표와 기관 마크는 그리지 않는다.
// 선로와 같은 메시에 넣으므로 그리기 호출은 이름판 메시 하나만 는다(이름 있는 역이 가까울 때만).

// 열쇠 = 레일 타일 h 칸 다각형의 첫 점(0.1 m)
// HALL: [역 이름, 영문, 이름판이 볼 방위(도, 북 0 동 90) ...], 이름이 없으면 겉만 다듬는다
export const HALL = {
  '10082,52021': ['서빙고', 'Seobinggo', 0, 180],
  '50476,17132': ['응봉', 'Eungbong', 225, 135],
  '61254,-3396': ['신답', 'Sindap', 235, 55],
  '61117,-3285': [],
  '71052,-26223': ['회기', 'Hoegi', 150, 330],
  '75129,-31923': ['외대앞', 'Hankuk Univ. of Foreign Studies', 300, 120],
  '100873,-36498': ['망우', 'Mangu', 155, 335],
  '114983,-44685': ['양원', 'Yangwon', 165, 345],
  '65088,-85930': ['녹천', 'Nokcheon', 250, 70],
  '61994,-94171': [],
  '71274,-72841': ['월계', 'Wolgye', 90, 270],
  '-72979,-16571': ['수색', 'Susaek', 40, 220],
  '-68575,-12527': ['디지털미디어시티', 'Digital Media City', 220, 40],
  '-71832,-14264': [],
  '-135667,81832': ['온수', 'Onsu', 340, 160],
  '-85289,70816': ['구로', 'Guro', 135, 315],
  '-117523,79845': ['오류동', 'Oryu-dong', 345, 165],
  '-105867,79351': ['개봉', 'Gaebong', 190, 10],
  '-53389,54743': ['신길', 'Singil', 0, 180],
  '-31009,58128': ['노량진', 'Noryangjin', 180, 90],
};
// 지붕 색(선형, 추정)과 꼴: 위성사진(Esri World Imagery)을 눈으로 보고 맞춤. 활꼴 지붕은 수색과 디지털미디어시티뿐이고 나머지는 평지붕이다
// 게임의 낮 햇빛에서 밝게 날아가므로 눈에 보이는 색보다 어둡게 둔다
const WHITE = [.44, .44, .42], BEIGE = [.27, .23, .18], GREEN = [.075, .145, .095], BLUE = [.06, .13, .22], PALE = [.22, .235, .24], BROWN = [.11, .09, .07], VIOLET = [.23, .22, .31];
export const TOP = {
  '10082,52021': GREEN, '50476,17132': GREEN, '71052,-26223': GREEN, '-105867,79351': GREEN,
  '-31009,58128': WHITE, '100873,-36498': WHITE,
  '-117523,79845': BEIGE, '61117,-3285': BEIGE, '61994,-94171': BEIGE,
  '71274,-72841': BLUE, '-71832,-14264': BLUE, '-53389,54743': BROWN,
  '114983,-44685': PALE, '-135667,81832': PALE, '-85289,70816': PALE, '75129,-31923': PALE, '65088,-85930': PALE,
};
const VAULT = { '-72979,-16571': VIOLET, '-68575,-12527': [.05, .13, .08] };
export const ROOF = new Set([
  '26851,41525', // 한남
  '64105,4419', // 용답
  '69265,-24928', '70153,-25435', // 회기
  '78985,-40102', // 신이문
  '60623,-135642', // 도봉산
  '74472,-62742', '75300,-62780', // 광운대
  '-135506,81974', // 온수
]);

const TRIM = [.36, .38, .385], TRIM2 = [.26, .28, .29], DARK = [.085, .10, .11], SHEET = [.46, .52, .55], UNDER = [.50, .50, .49], GLASS = [.16, .21, .25], UNIT = [.36, .365, .35], POST = [.34, .38, .40];
const { abs, max, min, hypot, round, ceil, floor, sin, cos, PI } = Math;

function outline(n, X, Z) {
  let area = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += X(i) * Z(j) - X(j) * Z(i); }
  const s = area > 0 ? 1 : -1, E = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, dx = X(j) - X(i), dz = Z(j) - Z(i), l = hypot(dx, dz) || 1;
    E.push({ x: X(i), z: Z(i), ux: dx / l, uz: dz / l, l, nx: s * dz / l, nz: -s * dx / l });
  }
  // 밖으로 d m 민 모서리(연귀 이음, 뾰족한 모서리는 2배까지)
  const push = d => E.map((e, i) => {
    const p = E[(i + n - 1) % n], mx = e.nx + p.nx, mz = e.nz + p.nz, q = mx * e.nx + mz * e.nz, k = q > .5 ? d / q : 0;
    return k ? [e.x + mx * k, e.z + mz * k] : [e.x + e.nx * d, e.z + e.nz * d];
  });
  return { E, push };
}
const inside = (n, X, Z, x, z) => { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) if ((Z(i) > z) !== (Z(j) > z) && x < (X(j) - X(i)) * (z - Z(i)) / (Z(j) - Z(i)) + X(i)) c = !c; return c; };

// 역 건물 지붕 위 가장 넓은 자리: 긴 벽에 맞춘 틀에서 가운데 점을 옮겨 가며 키운 직사각형 [u, v, 반길이, 반폭]
function roofSpot(n, X, Z, ux, uz) {
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity, best = null;
  for (let i = 0; i < n; i++) { const u = X(i) * ux + Z(i) * uz, v = Z(i) * ux - X(i) * uz; u0 = min(u0, u); u1 = max(u1, u); v0 = min(v0, v); v1 = max(v1, v); }
  const ok = (u, v) => inside(n, X, Z, u * ux - v * uz, u * uz + v * ux);
  const fits = (u, v, a, b) => { for (let k = -4; k <= 4; k++) if (!ok(u + a * k / 4, v - b) || !ok(u + a * k / 4, v + b) || !ok(u - a, v + b * k / 4) || !ok(u + a, v + b * k / 4)) return false; return true; };
  for (let i = 1; i < 10; i++) for (let j = 1; j < 10; j++) {
    const u = u0 + (u1 - u0) * i / 10, v = v0 + (v1 - v0) * j / 10; let a = 2, b = 2;
    if (!fits(u, v, a, b)) continue;
    for (let go = true; go;) { go = false; if (fits(u, v, a + 1, b)) { a++; go = true; } if (fits(u, v, a, b + 1)) { b++; go = true; } }
    if (!best || a * b > best[2] * best[3]) best = [u, v, a, b];
  }
  return best;
}

// 역 건물: 벽과 지붕판(railways.js) 위에 덧붙인다. bays = 변마다 [창틀 번호 시작, 창 수], near = 자세히
export function dressHall(quad, { id, n, X, Z, Yd, Yt, b1, b2, ux, uz, bays, near }) {
  const { E, push } = outline(n, X, Z), O = push(.75), R = push(-.3), B = push(.28);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = O[i], b = O[j], e = E[i], f = E[j], c = R[i], d = R[j];
    if (e.l < .05) continue;
    // 처마: 밑면, 앞판, 윗면, 안쪽 면
    quad([e.x, Yt - .3, e.z], [f.x, Yt - .3, f.z], [b[0], Yt - .22, b[1]], [a[0], Yt - .22, a[1]], TRIM2);
    quad([a[0], Yt - .22, a[1]], [b[0], Yt - .22, b[1]], [b[0], Yt + .5, b[1]], [a[0], Yt + .5, a[1]], TRIM);
    if (!near) continue;
    quad([a[0], Yt + .5, a[1]], [b[0], Yt + .5, b[1]], [d[0], Yt + .5, d[1]], [c[0], Yt + .5, c[1]], TRIM);
    quad([d[0], Yt, d[1]], [c[0], Yt, c[1]], [c[0], Yt + .5, c[1]], [d[0], Yt + .5, d[1]], TRIM2);
    // 바닥보
    const p = B[i], q = B[j];
    quad([p[0], Yd - .75, p[1]], [q[0], Yd - .75, q[1]], [q[0], Yd + .2, q[1]], [p[0], Yd + .2, p[1]], DARK);
    quad([p[0], Yd + .2, p[1]], [q[0], Yd + .2, q[1]], [f.x, Yd + .2, f.z], [e.x, Yd + .2, e.z], TRIM2);
    quad([p[0], Yd - .75, p[1]], [q[0], Yd - .75, q[1]], [f.x, Yd - .75, f.z], [e.x, Yd - .75, e.z], DARK);
    // 벽기둥: 유리 띠 셰이더가 그리는 여섯 칸마다의 기둥 자리(finishHall의 pier)와 맞춘다
    const [s, m] = bays[i];
    for (let k = ceil(s / 6) * 6; k <= s + m; k += 6) {
      const t = e.l * (k - s) / m, P = (dt, o, y) => [e.x + e.ux * (t + dt) + e.nx * o, y, e.z + e.uz * (t + dt) + e.nz * o];
      if (t < .2 || t > e.l - .2) continue;
      quad(P(-.17, .3, Yd + .2), P(.17, .3, Yd + .2), P(.17, .3, Yt - .25), P(-.17, .3, Yt - .25), TRIM);
      for (const g of [-.17, .17]) quad(P(g, 0, Yd + .2), P(g, .3, Yd + .2), P(g, .3, Yt - .25), P(g, 0, Yt - .25), TRIM2);
    }
    // 창 아래 턱과 위 차양 살
    for (const [y, o] of [[b1, .16], [b2, .22]]) quad([e.x + e.nx * o, y - .09, e.z + e.nz * o], [f.x + e.nx * o, y - .09, f.z + e.nz * o], [f.x + e.nx * o, y + .09, f.z + e.nz * o], [e.x + e.nx * o, y + .09, e.z + e.nz * o], TRIM);
  }
  const spot = roofSpot(n, X, Z, ux, uz); if (!spot) return;
  let [cu, cv, a, b] = spot, au = 1; if (b > a) { [a, b] = [b, a]; au = 0; }
  if (a < 5 || b < 3) return;
  const y0 = Yt;
  const P = (s, t, y) => { const u = cu + (au ? s : t), v = cv + (au ? t : s); return [u * ux - v * uz, y, u * uz + v * ux]; };
  // 상자: 네 옆면(glass면 유리 띠)과 뚜껑
  const box = (s0, s1, t0, t1, h, side, top, glass, h0 = 0) => {
    const c = [[s0, t0], [s1, t0], [s1, t1], [s0, t1]];
    for (let k = 0; k < 4; k++) {
      const g = c[k], q = c[(k + 1) % 4], m = glass && max(1, round(hypot(q[0] - g[0], q[1] - g[1]) / 1.55));
      quad(P(...g, y0 + h0), P(...q, y0 + h0), P(...q, y0 + h), P(...g, y0 + h), side, ...(m ? [[0, 64], [m, 64], [m, 65], [0, 65]] : []));
    }
    quad(...c.map(q => P(...q, y0 + h)), top);
  };
  const unit = (s, t) => box(s - .95, s + .95, t - .7, t + .7, 1.5, UNIT, DARK);
  if (!VAULT[id]) {
    // 평지붕: 한쪽 끝 계단탑, 가운데 낮은 채광창, 반대쪽 실외기 줄
    const ta = min(3, a * .28), tb = min(2.4, b * .55);
    box(-a + 1.2, -a + 1.2 + ta * 2, b - 1 - tb * 2, b - 1, 2.9, TRIM, SHEET);
    if (!near) return;
    box(-a + .95, -a + 1.45 + ta * 2, b - .75 - tb * 2 - .5, b - .75, 3.1, TRIM2, SHEET, 0, 2.7);
    const g0 = -a + 1.2 + ta * 2 + 2, g1 = min(a - 2, g0 + 14);
    if (g1 - g0 > 4 && b > 4) { box(g0, g1, -1.1, 1.1, .7, GLASS, GLASS, true); for (let s = g0; s <= g1 + .01; s += (g1 - g0) / round((g1 - g0) / 2)) box(s - .06, s + .06, -1.16, 1.16, .76, TRIM, TRIM); }
    for (let k = 0; k < 5; k++) { const s = a - 2.2 - k * 2.6; if (s < g0 - 1) break; unit(s, -b + 1.9); }
    return;
  }
  // 활꼴 지붕: 옆은 유리 띠, 위는 금속판
  const SKIN = VAULT[id], la = min(a - 1, 40), lb = min(b * .85, 9), rise = min(2.6, lb * .38), side = 1.05, y1 = Yt + side;
  const seg = near ? 8 : 4, arc = k => [-(lb + .45) * cos(PI * k / seg), y1 + rise * sin(PI * k / seg)];
  const cells = max(2, round(la * 2 / 1.55));
  for (const s of [-1, 1]) {
    quad(P(-la, s * lb, y0), P(la, s * lb, y0), P(la, s * lb, y1 + .1), P(-la, s * lb, y1 + .1), GLASS, [0, 64], [cells, 64], [cells, 65], [0, 65]);
    // 박공 유리와 테
    quad(P(s * la, -lb, y0), P(s * la, lb, y0), P(s * la, lb, y1 + .1), P(s * la, -lb, y1 + .1), GLASS, [0, 64], [8, 64], [8, 65], [0, 65]);
    for (let k = 0; k < seg; k++) { const [p, h] = arc(k), [q, g] = arc(k + 1); quad(P(s * la, p, y1), P(s * la, q, y1), P(s * la, q, g), P(s * la, p, h), GLASS); }
  }
  const le = la + .7;
  for (let k = 0; k < seg; k++) {
    const [p, h] = arc(k), [q, g] = arc(k + 1);
    quad(P(-le, p, h), P(-le, q, g), P(le, q, g), P(le, p, h), SKIN);
    if (!near) continue;
    for (const s of [-1, 1]) quad(P(s * le, p, h - .22), P(s * le, q, g - .22), P(s * le, q, g + .06), P(s * le, p, h + .06), TRIM);
    for (let t = -la; t <= la; t += 4) quad(P(t - .07, p, h + .05), P(t - .07, q, g + .05), P(t + .07, q, g + .05), P(t + .07, p, h + .05), TRIM2);
  }
  if (near) for (const s of [-1, 1]) quad(P(-le, s * (lb + .45), y1 - .2), P(le, s * (lb + .45), y1 - .2), P(le, s * (lb + .45), y1 + .08), P(-le, s * (lb + .45), y1 + .08), TRIM);
}

// 승강장 지붕: 완만한 활꼴 판, 앞판, 가로보와 기둥. clear(x, z)가 거짓인 자리(선로 옆)에는 기둥을 세우지 않는다.
// rail = 레일 높이. 두 승강장과 선로를 함께 덮는 넓은 지붕은 전차선 위로 올리고, 좁은 것은 승강장 지붕 높이로 둔다
export function platformRoof(quad, { colour = SHEET, n, X, Z, rail, near, ground, clear }) {
  let cx = 0, cz = 0, sxx = 0, sxz = 0, szz = 0; for (let i = 0; i < n; i++) { cx += X(i) / n; cz += Z(i) / n; }
  // 점이 고르지 않으니 변 길이로 무게를 준 축
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = X(j) - X(i), dz = Z(j) - Z(i); sxx += dx * dx; sxz += dx * dz; szz += dz * dz; }
  const th = .5 * Math.atan2(2 * sxz, sxx - szz), ux = cos(th), uz = sin(th), nx = -uz, nz = ux, T = i => (X(i) - cx) * ux + (Z(i) - cz) * uz, O = i => (X(i) - cx) * nx + (Z(i) - cz) * nz;
  let t0 = Infinity, t1 = -Infinity; for (let i = 0; i < n; i++) { t0 = min(t0, T(i)); t1 = max(t1, T(i)); }
  const cut = t => { let a = Infinity, b = -Infinity; for (let i = 0; i < n; i++) { const j = (i + 1) % n, p = T(i), q = T(j); if ((p > t) === (q > t)) continue; const o = O(i) + (O(j) - O(i)) * (t - p) / (q - p); a = min(a, o); b = max(b, o); } return b > a ? [a, b] : null; };
  const wide = cut((t0 + t1) / 2), W = wide ? wide[1] - wide[0] : 0, span = W > 11, y = rail + (span ? 7.4 : 5.2), step = near ? 6 : 24, m = max(1, round((t1 - t0) / step));
  const P = (t, o, h) => [cx + ux * t + nx * o, h, cz + uz * t + nz * o], seg = span ? 6 : 4;
  let prev = null, pt = 0;
  for (let k = 0; k <= m; k++) {
    const t = t0 + .15 + (t1 - t0 - .3) * k / m, c = cut(t); if (!c || c[1] - c[0] < .8) { prev = null; continue; }
    const w = c[1] - c[0], arc = (q, s) => { const v = q[1] - q[0]; return [q[0] + v * s / seg, y + min(1.3, v * .075) * sin(PI * s / seg)]; };
    if (prev) for (let s = 0; s < seg; s++) {
      const a = arc(prev, s), b = arc(c, s), d = arc(c, s + 1), e = arc(prev, s + 1);
      quad(P(pt, a[0], a[1] + .22), P(t, b[0], b[1] + .22), P(t, d[0], d[1] + .22), P(pt, e[0], e[1] + .22), colour);
      // 밑면: 등 띠가 든 천장(HALL_FINISH)
      const L = (o, h) => [o - c[0], h - t0 - 512];
      quad(P(pt, a[0], a[1]), P(t, b[0], b[1]), P(t, d[0], d[1]), P(pt, e[0], e[1]), UNDER, L(a[0], pt), L(b[0], t), L(d[0], t), L(e[0], pt));
    }
    if (prev) for (const s of [0, 1]) quad(P(pt, prev[s], y - .2), P(t, c[s], y - .2), P(t, c[s], y + .3), P(pt, prev[s], y + .3), TRIM);
    if (!prev || k === m) for (let s = 0; s < seg; s++) { const a = arc(c, s), b = arc(c, s + 1); quad(P(t, a[0], y - .2), P(t, b[0], y - .2), P(t, b[0], b[1] + .3), P(t, a[0], a[1] + .3), TRIM); }
    if (near) {
      for (let s = 0; s < seg; s++) { const a = arc(c, s), b = arc(c, s + 1); quad(P(t, a[0], a[1] - .3), P(t, b[0], b[1] - .3), P(t, b[0], b[1]), P(t, a[0], a[1]), POST); }
      if (k % 2 === 1 || m < 2) for (const o of span ? [c[0] + .7, c[1] - .7] : [(c[0] + c[1]) / 2]) {
        const [x, , z] = P(t, o, 0); if (!clear(x, z)) continue;
        const g = ground(x, z), top = y + (span ? .1 : min(1.3, w * .075) - .1), r = .16;
        for (const [p, q, p2, q2] of [[-r, -r, r, -r], [r, -r, r, r], [r, r, -r, r], [-r, r, -r, -r]]) quad(P(t + p, o + q, g - .3), P(t + p2, o + q2, g - .3), P(t + p2, o + q2, top), P(t + p, o + q, top), POST);
      }
    }
    prev = c; pt = t;
  }
}

// 이름판 자리: 방위마다 그쪽으로 가장 멀리 나온 벽 [x, z, 밖 방향 x, z, 폭]
export function signSpots(n, X, Z, bearings) {
  const { E } = outline(n, X, Z), out = [];
  for (const d of bearings) {
    const bx = sin(d * PI / 180), bz = -cos(d * PI / 180); let b = null, bs = -Infinity;
    for (const e of E) {
      if (e.l < 7 || e.nx * bx + e.nz * bz < .8) continue;
      const mx = e.x + e.ux * e.l / 2, mz = e.z + e.uz * e.l / 2, s = mx * bx + mz * bz + min(e.l, 16) * .8;
      if (s > bs) { bs = s; b = [mx, mz, e.nx, e.nz, min(e.l - 1, 11)]; }
    }
    if (b) out.push(b);
  }
  return out;
}

// 처마 위에 선 역 이름판. 가까운 역들의 글자를 한 장에 그려 메시 하나로 낸다
export function houseSigns(THREE, scene) {
  let mesh = null, key = '';
  const drop = () => { if (!mesh) return; mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.map.dispose(); mesh.material.dispose(); mesh = null; };
  return {
    get mesh() { return mesh; },
    // list: [{ ko, en, y, spots, number?, hanging? }]
    set(list) {
      const k = JSON.stringify(list); if (k === key) return; key = k; drop();
      const cv = list.length && globalThis.document?.createElement?.('canvas'); if (!cv) return;
      const W = 512, H = 88, rows = list.length; cv.width = W; cv.height = H * rows;
      const g = cv.getContext?.('2d'); if (!g) return;
      const pos = [], uv = [], idx = [], nor = [], col = [];
      const face = (p, t, nn, c) => { const o = pos.length / 3; for (let q = 0; q < 4; q++) { pos.push(...p[q]); uv.push(...t[q]); nor.push(...nn); col.push(c, c, c); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
      list.forEach((s, r) => {
        g.fillStyle = s.hanging ? '#144385' : '#0e2a4d'; g.fillRect(0, r * H, W, H);
        g.fillStyle = s.hanging ? '#e8ab34' : '#9fb4c8'; g.fillRect(0, r * H + H - 7, W, 7);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        const text = (str, size, y, c, x = W / 2) => { g.font = `bold ${size}px sans-serif`; const f = min(size, floor(size * 480 / (g.measureText(str).width || 1))); g.font = `bold ${f}px sans-serif`; g.fillStyle = c; g.fillText(str, x, r * H + y); };
        text(s.ko, 50, 31, '#f4f6f5'); text(s.en, 18, 67, '#c9d3dc');
        if (s.number) {
          const x = 90;
          g.beginPath(); g.arc(x, r * H + 41, 29, 0, 2 * Math.PI);
          g.fillStyle = '#07317b'; g.fill();
          g.lineWidth = 2; g.strokeStyle = '#e1e5e8'; g.stroke();
          text(s.number, s.number.length > 1 ? 24 : 39, 42, '#ffffff', x);
        }
        const v1 = 1 - r / rows - .5 / cv.height, v0 = 1 - (r + 1) / rows + .5 / cv.height;
        for (const [x, z, nx, nz, w0] of s.spots) {
          const w = min(w0, 11) / 2, h = w * 2 * H / W, y0 = s.y - .1, y1 = y0 + h, tx = nz, tz = -nx, D = s.hanging ? .11 : .92;
          const P = (a, o, y) => [x + tx * a + nx * o, y, z + tz * a + nz * o], blank = [[.004, v1 - .02], [.004, v1 - .02], [.004, v1 - .02], [.004, v1 - .02]];
          const label = [[0, v0], [1, v0], [1, v1], [0, v1]];
          face([P(-w, D, y0), P(w, D, y0), P(w, D, y1), P(-w, D, y1)], label, [nx, 0, nz], 1);
          face([P(w, D - .22, y0), P(-w, D - .22, y0), P(-w, D - .22, y1), P(w, D - .22, y1)], s.hanging ? label : blank, [-nx, 0, -nz], s.hanging ? 1 : .55);
          for (const e of [-1, 1]) { const q = [P(e * w, D, y0), P(e * w, D - .22, y0), P(e * w, D - .22, y1), P(e * w, D, y1)]; face(e > 0 ? q : q.reverse(), blank, [tx * e, 0, tz * e], .6); }
          face([P(-w, D, y1), P(w, D, y1), P(w, D - .22, y1), P(-w, D - .22, y1)], blank, [0, 1, 0], .7);
          if (s.hanging) {
            face([P(-w, D, y0), P(-w, D - .22, y0), P(w, D - .22, y0), P(w, D, y0)], blank, [0, -1, 0], .55);
            continue;
          }
          // 뒤 받침대
          for (const a of [-.7, 0, .7]) face([P(a * w - .06, D - .24, y1 - .3), P(a * w + .06, D - .24, y1 - .3), P(a * w + .06, D - 1.3, s.y + .02), P(a * w - .06, D - 1.3, s.y + .02)], blank, [-nx, 0, -nz], .35);
        }
      });
      const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeBoundingSphere();
      mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: .55, side: THREE.DoubleSide }));
      mesh.name = 'station-house-names-glow'; mesh.material.name = 'station-name-glow'; scene.add(mesh);
    },
    night(v) { if (mesh) mesh.material.emissiveIntensity = v * .75; },
    dispose() { drop(); key = ''; },
  };
}
