// 경찰서, 지구대, 소방서, 응급실 병원의 겉모습 만들기 (번들 밖 모듈, base-buildings.js가 부른다). THREE도 문서도 쓰지 않아 시험에서 그대로 부른다.
//   baseShape(줄, { top, floor, roof, at }) -> { p, n, c, t, idx, doors, gates, solid, entrance }   자리는 거점(x, z)에서 잰 m, 높이는 실제 높이
// 건물 윤곽을 SKIN만큼 밖에서 감싸는 외벽 한 겹이다. 벽은 창 한 칸, 한 층마다 그림판(ATLAS)의 네모 하나라 가볍다.
// 생김새는 한국 관공서의 일반형을 추정한 것이다: 경찰서는 밝은 벽에 남색 띠, 지구대는 1층 위 남색 간판 띠, 소방서는 빨간 셔터 차고와 훈련탑, 병원은 옥상 이름 간판과 빨간 응급실 입구.
// 휘장, 로고, 상징은 그리지 않는다. 실제 모습을 아는 곳은 표의 wall, band, style, bays, tower, door 값이 이긴다(data/base-buildings/README.md).
const { min, max, abs, hypot, floor: fl, round, ceil } = Math;
export const SKIN = .32, GARAGE = { BAY: 4.2, POST: .5, HIGH: 4.1, TOP: 5.4, OUT: 1.5, SINK: 1.2 };
export const garageWidth = n => n * GARAGE.BAY + (n + 1) * GARAGE.POST;
// 그림판 512 x 896: [x, y, 너비, 높이] 픽셀. 이름 간판은 SIGN + 칸 번호 x SIGN_H
export const PAGE = [512, 896], SIGN = 512, SIGN_H = 64, SIGNS = 6;
export const ATLAS = {
  window: [0, 0, 128, 128], windowLit: [128, 0, 128, 128], ribbon: [256, 0, 128, 128], ribbonLit: [384, 0, 128, 128],
  brick: [0, 128, 128, 128], brickLit: [128, 128, 128, 128], glass: [256, 128, 128, 128], glassLit: [384, 128, 128, 128],
  doors: [0, 256, 192, 128], shutter: [192, 256, 128, 128], stone: [320, 256, 96, 128], flag: [416, 256, 96, 64], white: [420, 324, 24, 24], lamp: [450, 324, 24, 24],
  er: [0, 384, 320, 64], police: [320, 384, 192, 64], fire: [0, 448, 128, 64], beat: [128, 448, 80, 64],
};
const hex = s => [1, 3, 5].map(i => (parseInt(s.slice(i, i + 2), 16) / 255) ** 2.2);
const NAVY = hex('#1b3869'), RED = hex('#6c1b16'), TRIM = hex('#8b8f92'), DARK = hex('#2a2e33'), STEEL = hex('#d5d8da'), CONC = hex('#a9a7a1'), GREEN = hex('#17784f'), TEAL = hex('#1e6f8f');
export const LOOKS = { // 갈래마다 벽 색들, 창 모양들
  hq: { walls: ['#e3e1da', '#d9d8d3', '#cfd2d3', '#e0d8c8'], styles: ['ribbon', 'window', 'ribbon'], band: NAVY },
  box: { walls: ['#eceae4', '#dfe1e1', '#e6e0d2', '#c9ccce'], styles: ['window', 'window', 'ribbon'], band: NAVY },
  fire: { walls: ['#dedbd3', '#d2d3d1', '#d9cdb8'], styles: ['ribbon', 'window', 'brick'], band: RED },
  centre: { walls: ['#dfdcd4', '#d5d6d4', '#dccfba'], styles: ['window', 'brick', 'ribbon'], band: RED },
  post: { walls: ['#dfdcd4', '#d8d2c4'], styles: ['window', 'window', 'brick'], band: RED },
  er: { walls: ['#efece4', '#e4e2dc', '#e9dfcd', '#d8dcdd'], styles: ['ribbon', 'ribbon', 'window'], band: null },
};
export const formOf = r => r.form ? r.form : r.k === 'police' ? 'hq' : r.k === 'box' ? 'box' : r.k === 'hospital' ? 'er' : /소방서$/.test(r.n) ? 'fire' : /지역대$/.test(r.n) ? 'post' : 'centre';
export const seedOf = r => { let h = 2166136261; for (const c of r.n + r.x) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
const rnd = (s, i) => { let h = Math.imul(s ^ Math.imul(i + 1, 0x9e3779b1), 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const area = P => { let a = 0; for (let i = 0, n = P.length; i < n; i += 2) a += P[i] * P[(i + 3) % n] - P[(i + 2) % n] * P[i + 1]; return a / 2; };

/** 윤곽을 d만큼 밖으로. 뾰족한 모서리는 자른다 */
export function outset(P, d) {
  const n = P.length / 2, s = area(P) < 0 ? -1 : 1, N = [], out = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, x = P[j * 2] - P[i * 2], z = P[j * 2 + 1] - P[i * 2 + 1], L = hypot(x, z) || 1; N.push([s * z / L, -s * x / L]); }
  for (let i = 0; i < n; i++) { const a = N[(i + n - 1) % n], b = N[i], x = a[0] + b[0], z = a[1] + b[1], k = d * min(2.4, 2 / max(.05, x * x + z * z)); out.push(P[i * 2] + x * k, P[i * 2 + 1] + z * k); }
  return out;
}
/** 정면 벽: 가운데 자리, 벽을 따라가는 쪽(u), 밖(n), 길이 */
export function frontOf(r) {
  const P = r.p, n = P.length / 2, i = r.e, j = (i + 1) % n, x = P[j * 2] - P[i * 2], z = P[j * 2 + 1] - P[i * 2 + 1], L = hypot(x, z) || 1, s = area(P) < 0 ? -1 : 1, nx = s * z / L, nz = -s * x / L;
  return { x: (P[i * 2] + P[j * 2]) / 2, z: (P[i * 2 + 1] + P[j * 2 + 1]) / 2, ux: nz, uz: -nx, nx, nz, L }; // u는 밖에서 볼 때 왼쪽에서 오른쪽
}
/** 정면에 무엇이 어디에 놓이나: 차고 칸 수와 자리, 현관 자리(가운데에서 u 쪽 m) */
export function layout(r) {
  const form = formOf(r), F = frontOf(r), L = F.L, want = r.bays ?? { fire: 5, centre: 3, post: 1 }[form] ?? 0;
  let bays = 0; if (want) for (let b = want; b > 0 && !bays; b--) if (garageWidth(b) + (b > 1 && r.bays == null ? 3.4 : 0) < L + .1) bays = b;
  const side = seedOf(r) & 1 ? 1 : -1, gw = bays ? garageWidth(bays) : 0, room = L - gw, garage = bays ? { bays, w: gw, at: room > 4 ? side * (room / 2 - .3) : 0 } : null;
  const door = r.door ?? (garage ? (room > 3.6 ? -side * (L / 2 - room / 2 + .15) : null) : form === 'er' ? (L > 34 ? side * min(L / 4, L / 2 - 8) : 0) : 0);
  return { form, F, garage, door };
}
/** 문 밖에 서는 자리. 지붕 없는 곳까지 나온다 */
export function entranceOf(r) {
  if (r.m === 2 || !r.p) return null;
  const { F, garage, door } = layout(r), s = door ?? garage.at, t = SKIN + (door == null ? 2.2 : 1.1);
  return { x: r.x + F.x + F.ux * s + F.nx * t, z: r.z + F.z + F.uz * s + F.nz * t, nx: F.nx, nz: F.nz, yaw: Math.atan2(F.nx, F.nz) };
}

export function baseShape(r, { base, floor, top, roof = null, slot = 0, open = 30 }) {
  const p = [], q = [], c = [], t = [], idx = [], doors = [], S = seedOf(r), { form, F, garage, door } = layout(r), LK = LOOKS[form], pick = (l, i) => l[fl(rnd(S, i) * l.length)];
  const wall = r.wall ? hex(r.wall) : hex(pick(LK.walls, 1)), band = r.band ? hex(r.band) : LK.band || pick([GREEN, TEAL, NAVY], 2), style = r.style || pick(LK.styles, 3), part = r.m === 3, height = top - floor;
  const uvOf = ([x, y, w, h], in_ = .6) => [(x + in_) / PAGE[0], 1 - (y + h - in_) / PAGE[1], (x + w - in_) / PAGE[0], 1 - (y + in_) / PAGE[1]], W = uvOf(ATLAS.white, 6);
  // 네모: 왼쪽 아래부터 시계 반대쪽(밖에서 볼 때)
  const quad = (v, n, col, uv = W) => { const o = p.length / 3, U = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]; for (let i = 0; i < 4; i++) { p.push(...v[i]); q.push(...n); c.push(...col); t.push(...U[i]); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3); return o; };
  const frameOf = (x, z, ux, uz, nx, nz) => {
    const at = (s, y, d) => [x + ux * s + nx * d, y, z + uz * s + nz * d];
    const face = (a, b, y0, y1, d, col, uv) => quad([at(a, y0, d), at(b, y0, d), at(b, y1, d), at(a, y1, d)], [nx, 0, nz], col, uv);
    const box = (a, b, y0, y1, d0, d1, col, under = false) => {
      face(a, b, y0, y1, d1, col); quad([at(b, y0, d1), at(b, y0, d0), at(b, y1, d0), at(b, y1, d1)], [ux, 0, uz], col); quad([at(a, y0, d0), at(a, y0, d1), at(a, y1, d1), at(a, y1, d0)], [-ux, 0, -uz], col);
      quad([at(a, y1, d1), at(b, y1, d1), at(b, y1, d0), at(a, y1, d0)], [0, 1, 0], col); if (under) quad([at(a, y0, d0), at(b, y0, d0), at(b, y0, d1), at(a, y0, d1)], [0, -1, 0], col);
    };
    return { at, face, box };
  };
  const front = frameOf(F.x, F.z, F.ux, F.uz, F.nx, F.nz), signUv = uvOf([0, SIGN + slot * SIGN_H, 512, SIGN_H], 1);
  const cols = { window: 3.3, brick: 3.3, ribbon: 3.6, glass: 3 }, lit = i => rnd(S, i) < (form === 'er' ? .62 : form === 'hq' ? .45 : .5);

  // ---- 외벽 ----
  if (!part) {
    const O = outset(r.p, SKIN), n = O.length / 2, sg = area(r.p) < 0 ? -1 : 1, para = height > 5 ? .9 : .45, fh = (height - para) / r.f; let k = 100, girth = 0; for (let e = 0; e < n; e++) girth += hypot(O[(e * 2 + 2) % O.length] - O[e * 2], O[(e * 2 + 3) % O.length] - O[e * 2 + 1]);
    const col = cols[style] * max(1, girth / cols[style] * r.f / 900); // 큰 병원은 창 칸을 넓혀 900칸 안으로
    for (let e = 0; e < n; e++) {
      const i = sg > 0 ? (e + 1) % n : e, j = sg > 0 ? e : (e + 1) % n; // 밖에서 볼 때 왼쪽 끝에서 오른쪽 끝으로
      const ax = O[i * 2], az = O[i * 2 + 1], dx = O[j * 2] - ax, dz = O[j * 2 + 1] - az, L = hypot(dx, dz); if (L < .05) continue;
      const ux = dx / L, uz = dz / L, f = frameOf(ax, az, ux, uz, -uz, ux), isFront = e === r.e, shade = wall;
      const bays = L < 1.9 ? 0 : max(1, round(L / col));
      f.face(0, L, base, floor, 0, CONC);
      if (!bays) f.face(0, L, floor, top - para, 0, shade, uvOf(ATLAS.stone, 3));
      else for (let y = 0; y < r.f; y++) for (let b = 0; b < bays; b++) {
        const a0 = L * b / bays, a1 = L * (b + 1) / bays, y0 = floor + y * fh, y1 = y0 + fh, mid = (a0 + a1) / 2 - L / 2, glass = style === 'glass' || isFront && (form === 'hq' && abs(mid - (door || 0)) < 4.6 || form === 'box' && y === 0 && abs(mid) < L / 2 - 1.4);
        const blank = isFront && y === 0 && garage && abs(mid - garage.at) < garage.w / 2 + .6;
        f.face(a0, a1, y0, y1, 0, glass ? STEEL : shade, uvOf(blank ? ATLAS.stone : ATLAS[(glass ? 'glass' : style) + (lit(k++) ? 'Lit' : '')]));
      }
      // 난간벽과 띠
      const stripe = form === 'hq' || form === 'fire' || form === 'centre' || form === 'post';
      f.face(0, L, top - para, top + .15, 0, stripe ? band : shade); quad([f.at(0, top + .15, 0), f.at(L, top + .15, 0), f.at(L, top + .15, -SKIN - .12), f.at(0, top + .15, -SKIN - .12)], [0, 1, 0], TRIM);
      if (form === 'box' && L > 2) f.box(-.05, L + .05, floor + min(fh, 3.7) - .5, floor + min(fh, 3.7) + .45, 0, .16, band, true);
      if (form === 'er' && L > 6) for (const y of [1, r.f - 1]) if (y > 0 && r.f > 2) f.box(0, L, floor + y * fh - .16, floor + y * fh + .14, 0, .07, band);
    }
    if (roof) for (let i = 0; i < roof.length; i += 3) { const o = p.length / 3; for (const a of [roof[i], roof[i + 1], roof[i + 2]]) { p.push(O[a * 2], top - .12, O[a * 2 + 1]); q.push(0, 1, 0); c.push(...CONC); t.push(W[0], W[1]); } const [a, b, d] = [0, 1, 2].map(m => [p[(o + m) * 3], p[(o + m) * 3 + 2]]); idx.push(...((b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]) < 0 ? [o, o + 1, o + 2] : [o, o + 2, o + 1])); }
  }
  const fh = part ? 3.8 : (height - .9) / r.f, L = F.L, skin = part ? .12 : SKIN, gates = [];
  const sign = (s, w, y, d, uv = signUv, col = [1, 1, 1], h = w * SIGN_H / 512) => { front.face(s - w / 2, s + w / 2, y, y + h, d, col, uv); return h; };
  // 처마: 판, 테두리 띠, 기둥
  const canopy = (s, w, y, out, thick, edge, posts) => { front.box(s - w / 2, s + w / 2, y, y + thick, skin, skin + out, STEEL, true); front.box(s - w / 2 - .04, s + w / 2 + .04, y - .05, y + thick + .05, skin + out, skin + out + .06, edge); if (posts) for (const e of [-1, 1]) front.box(s + e * (w / 2 - .35) - .2, s + e * (w / 2 - .35) + .2, base, y, skin + out - .6, skin + out - .2, STEEL); };
  const entry = (s, w = 4.2) => { front.face(s - w / 2, s + w / 2, floor, floor + 2.9, skin + .05, [1, 1, 1], uvOf(ATLAS.doors)); front.box(s - w / 2 - .25, s + w / 2 + .25, base, floor + .04, skin, skin + 1.3, CONC); };

  // ---- 차고 ----
  if (garage) {
    const { BAY, POST, HIGH, TOP, OUT, SINK } = GARAGE, { bays, w, at } = garage, x0 = at - w / 2, bottom = floor - SINK, cap = min(TOP, part ? TOP : max(HIGH + .6, min(TOP, height - .1)));
    for (let i = 0; i <= bays; i++) { const x = x0 + i * (BAY + POST); front.box(x, x + POST, bottom, floor + HIGH, 0, OUT, wall); front.box(x - .02, x + POST + .02, bottom, floor + .7, 0, OUT + .03, TRIM); }
    front.box(x0, x0 + w, floor + HIGH, floor + cap, 0, OUT, wall); front.box(x0 - .06, x0 + w + .06, floor + cap, floor + cap + .14, 0, OUT + .08, TRIM); front.box(x0, x0 + w, floor + HIGH, floor + HIGH + .16, OUT, OUT + .04, RED);
    if (cap > HIGH + 1 && (part || height < 6.5 || L < 7)) sign(at, min(w - .5, 7.2, (cap - HIGH - .3) * 6.4), floor + HIGH + .22, OUT + .03);
    for (let i = 0; i < bays; i++) {
      const a = x0 + POST + i * (BAY + POST), b = a + BAY, n = 4; front.face(a, b, bottom, floor + HIGH, OUT - .36, DARK.map(v => v * .4));
      for (let k = 0; k < n; k++) { const y0 = floor - .5 + k * (HIGH + .5) / n, y1 = y0 + (HIGH + .5) / n, o = front.face(a, b, y0, y1, OUT - .2, [1, 1, 1], uvOf(ATLAS.shutter, 1)); if (i === bays - 1) doors.push([o, y0], [o + 1, y0], [o + 2, y1], [o + 3, y1]); }
    }
    const off = at + w / 2 - POST - BAY / 2; gates.push({ x: F.x + F.ux * off, z: F.z + F.uz * off, nx: F.nx, nz: F.nz, w, at });
  }
  // ---- 현관, 간판, 게양대 ----
  if (door != null) {
    if (form === 'er') { // 응급실 입구: 빨간 띠 간판을 단 깊은 처마. 긴 정면이면 가운데에 본관 현관도
      const w = min(9, L - .6), out = min(5, max(1.6, open - 1.2)); entry(door, min(4.6, w - .6)); canopy(door, w, floor + 3.5, out, .45, RED, out > 2.6);
      sign(door, min(w - .2, 5.4), floor + 3.36, skin + out + .1, uvOf(ATLAS.er), [1, 1, 1], min(w - .2, 5.4) * .2);
      if (L > 34) { const m = -door; entry(m, 4.6); canopy(m, 9, floor + 3.9, min(3.4, out), .4, band, out > 2.6); }
    } else if (form === 'hq') { const w = min(9, L - .4), out = min(3.4, max(1.2, open - 1)); entry(door, min(4.8, w)); canopy(door, w, floor + 3.5, out, .75, NAVY, out > 2.4); sign(door, 2.5, floor + 3.5, skin + out + .09, uvOf(ATLAS.police), [1, 1, 1], .78); }
    else if (form === 'box') { entry(door, min(3.4, L - .4)); }
    else { entry(door, 2.6); canopy(door, 3.2, floor + 3.1, 1.2, .2, RED, false); }
  }
  const yTop = top - .1;
  if (form === 'hq') { const w = min(L * .62, 14); if (part) sign(0, min(L - .4, 7), floor + 4.3, skin + .1); else { sign(0, w, yTop - w * SIGN_H / 512 - .75, skin + .14);  } }
  if (form === 'box') { const y = floor + min(fh, 3.7) - .42, w = min(L - .6, 5); if (part) front.box(-min(L, 9) / 2, min(L, 9) / 2, y - .08, y + .87, 0, skin + .16, band, true); sign(L > 9 && !part ? -L / 2 + w / 2 + .5 : 0, w, y, skin + .19); if (L > 9 && !part) sign(L / 2 - 1.7, 2.4, y, skin + .19, uvOf(ATLAS.police), [1, 1, 1], .75);
    // 벽에서 튀어나온 작은 세로 간판, 양쪽에 글자
    const s = part ? min(L, 9) / 2 - .2 : L / 2 - .3, h = floor + min(max(fh, 3.4), 3.7) + .7, uv = uvOf(ATLAS.beat); if (height > 5 || part) { front.box(s - .09, s + .09, h, h + 1, skin, skin + 1.2, NAVY, true); for (const e of [-1, 1]) { const A = front.at(s + e * .1, h, skin + (e > 0 ? 1.2 : 0)), B = front.at(s + e * .1, h, skin + (e > 0 ? 0 : 1.2)); quad([A, B, [B[0], h + 1, B[2]], [A[0], h + 1, A[2]]], [F.ux * e, 0, F.uz * e], [1, 1, 1], uv); } }
  }
  if (form === 'er') { const w = min(L * .8, max(8, min(22, height * .75))), h = w * SIGN_H / 512; if (part) sign(0, min(L - .4, 8), floor + 4.7, skin + .1); else if (r.sign !== 'wall') { front.box(-w / 2 - .1, w / 2 + .1, top + .15, top + .55, -.5, -.3, DARK); front.box(-w / 2 - .1, w / 2 + .1, top + .55, top + .75 + h, -.62, -.34, STEEL, true); front.face(-w / 2, w / 2, top + .65, top + .65 + h, -.3, [1, 1, 1], signUv); } else sign(0, w, yTop - h - .7, skin + .1); }
  if (['fire', 'centre', 'post'].includes(form) && !part && (!garage || height >= 6.5 && L >= 7)) { const w = min(L * .62, height > 9 ? 12 : 8.5), h = w * SIGN_H / 512; sign(0, w, yTop - h - (height > 9 ? .95 : .1), skin + .12); }
  if (garage && !part && L > garage.w + 3 && height > 7) sign(door ?? 0, 2.4, floor + 4.1, skin + .12, uvOf(ATLAS.fire), [1, 1, 1], 1.2);
  // 소방서 훈련탑: 정면에서 먼 쪽 모서리 옥상
  if (!part && (r.tower ?? (form === 'fire' || form === 'centre' && rnd(S, 7) < .4)) && L > 9) { const a = (garage && garage.at > 0 ? -1 : 1) * (L / 2 - 2), h = form === 'fire' ? 6.5 : 4.5; front.box(a - 1.7, a + 1.7, top - .1, top + h, -3.7, -.35, wall); front.box(a - 1.85, a + 1.85, top + h, top + h + .5, -3.85, -.2, RED); front.face(a - .9, a + .9, top + h * .35, top + h * .8, -.3, STEEL, uvOf(ATLAS.window, 14)); }
  // 게양대 셋(지구대와 지역대는 하나)
  if (!part && open > 4.6 && form !== 'er') {
    const n = form === 'box' || form === 'post' || L < 15 ? 1 : 3, d = min(open - 1.4, garage ? 3 : 5), edge = garage ? (garage.at > 0 ? -1 : 1) : 1, room = garage ? L / 2 : L / 2 - 1.2, tall = n > 1 ? 9 : 6.5, cloth = [[[1, 1, 1], uvOf(ATLAS.flag, 1)], [n > 1 ? hex('#1f56a8') : NAVY, W], [form === 'hq' ? NAVY : RED, W]];
    if (!garage || room - garage.w / 2 > 1) for (let i = 0; i < n; i++) { const s = edge * (room - i * 1.7); front.box(s - .05, s + .05, base, floor + tall, skin + d - .05, skin + d + .05, STEEL); const [col, uv] = cloth[i]; for (const e of [1, -1]) { const A = front.at(s + .06, floor + tall - 1.2, skin + d), B = front.at(s + 1.45, floor + tall - 1.25, skin + d + .25), C = [B[0], floor + tall - .3, B[2]], D = [A[0], floor + tall - .25, A[2]]; quad(e > 0 ? [A, B, C, D] : [B, A, D, C], [F.nx * e, 0, F.nz * e], col, uv); } }
  }
  const solid = garage ? { at: garage.at, w: garage.w, out: GARAGE.OUT } : null;
  return { p, n: q, c, t, idx, doors, gates, solid, F, L };
}
