// 국립중앙박물관 ([JS-DIET-8] 스펙 테이블 이관)
import { NMK_SPEC, localFrame, museumPlatforms, WATER_UV } from '../index.js';

export function buildNationalMuseum(A) {
  const o = NMK_SPEC, frame = localFrame(A, o.ry), SK = o.skirt;
  const { V, box, boxes, stairs } = frame;
  box('stone', -30, -0.9, 6, 70, 0.98, 76, 0xd8d2c6);
  box('stone', -30, -0.8, 76, 44, 0.88, 66, 0xcfc9bc);
  for (let lz = -26; lz <= 38; lz += 8) box('stone', -30, 0.08, lz, 58, 0.04, 0.45, 0xbab3a6);
  stairs(-56, -4, 42, 1, 0.45, 0, 0.75, 0xd4cec2);
  for (const w of [o.east, o.west]) {
    const cx = (w.x0 + w.x1) * 0.5, cz = (w.z0 + w.z1) * 0.5, W = w.x1 - w.x0, D = w.z1 - w.z0, H = w.h, mainTop = H - 5.5;
    box('stone', cx, SK, cz, W + 4, 2.2 - SK, D + 4, 0xc4bdb0);
    const [landing, ...steps] = museumPlatforms(w);
    box(...landing);
    box('glass', cx, 2.2, cz, W - 4, 8.8, D - 7, 0x8ea9be, 4, 4.4);
    const nPier = Math.max(4, Math.round(W / 12));
    for (let i = 0; i <= nPier; i++) {
      const lx = w.x0 + 2 + (W - 4) * (i / nPier);
      for (const sz of [w.z0 + 1.5, w.z1 - 1.5]) box('stone', lx, 2.2, sz, 2.1, 9, 2.6, 0xd8d2c6);
    }
    for (const sx of [w.x0 + 1.5, w.x1 - 1.5]) for (let k = 0; k < 4; k++) box('stone', sx, 2.2, w.z0 + 6 + (D - 12) * (k / 3), 2.6, 9, 2.2, 0xd4cec2);
    box('stone', cx, 11, cz, W, mainTop - 11, D, 0xd5cfc3, 0, 0, true);
    for (const y of [11, 19.6, mainTop - 0.8]) box('stone', cx, y, cz, W + 1.4, 0.9, D + 1.4, 0xe2dcd0, 0, 0, true);
    for (const y of [13.2, 22]) for (const z of [w.z1 + 0.12, w.z0 - 0.12]) box('glass', cx, y, z, W - 8, 3.6, 0.25, 0x93aec3, 3.8, 3.6);
    const nFin = Math.round(W / 6.5);
    for (let i = 1; i < nFin; i++) box('stone', w.x0 + (W * i) / nFin, 11.8, w.z1 + 0.45, 0.65, mainTop - 12.6, 0.9, 0xcac3b6);
    box('glass', cx, mainTop, cz, W - 12, 3.4, D - 12, 0x9db8cc, 4.2, 3.4);
    box('stone', cx, mainTop + 3.4, cz, W - 6, 1.5, D - 6, 0xe0dad0, 0, 0, true);
    box('dark', cx, mainTop + 4.9, cz, W - 26, 0.6, D - 26, 0x3a3e44);
    boxes(steps);
    entrance(A, frame, w);
    box('glow', cx, 2.35, w.z1 - 0.1, W - 4, 0.36, 0.36, 0xffd58e);
    box('glow', cx, 2.35, w.z0 + 0.1, W - 4, 0.32, 0.32, 0xffd58e);
    box('glow', cx, 10.85, w.z1 + 0.65, W - 6, 0.34, 0.28, 0xffe2ad);
    box('glow', cx, mainTop + 3.15, w.z1 - 2.9, W - 10, 0.32, 0.3, 0xffe5b8);
    for (let i = 0; i <= nPier; i++) box('glow', w.x0 + 2 + (W - 4) * (i / nPier), 2.4, w.z1 - 0.1, 1.1, 1.4, 0.22, 0xffda94);
  }
  courtRoof(A, frame, o.sky);
  box('glow', -30, 33.85, 38.1, 74, 0.32, 0.26, 0xffe4b2);
  for (const px of [-64.5, 4.5]) for (const pz of [-24, 34]) {
    box('stone', px, 2.2, pz, 4.2, 28.5, 4.2, 0xdcd6ca);
    box('glow', px, 2.4, pz + (pz > 0 ? 2.18 : -2.18), 3.2, 1.6, 0.25, 0xffe0a4);
  }
  const mp = o.pond, mcx = (mp.x0 + mp.x1) * 0.5, mcz = (mp.z0 + mp.z1) * 0.5, mw = mp.x1 - mp.x0, md = mp.z1 - mp.z0;
  {
    const g = A.b.glass, [r, gr, bl] = A.rgb(0x3b5866, 1), [u, v] = WATER_UV;
    const p0 = V(mp.x0, mp.y, mp.z0), p1 = V(mp.x1, mp.y, mp.z0), p2 = V(mp.x1, mp.y, mp.z1), p3 = V(mp.x0, mp.y, mp.z1);
    g.pushTri(...p0, ...p3, ...p2, r, gr, bl, u, v, u, v, u, v);
    g.pushTri(...p0, ...p2, ...p1, r, gr, bl, u, v, u, v, u, v);
  }
  for (const z of [mp.z0 - 1.2, mp.z1 + 1.2]) box('stone', mcx, -2.6, z, mw + 4.8, 3.28, 2.4, 0xc8c1b4);
  for (const x of [mp.x0 - 1.2, mp.x1 + 1.2]) box('stone', x, -2.6, mcz, 2.4, 3.28, md, 0xc8c1b4);
  box('stone', mcx, -0.3, mp.z0 - 3.8, mw * 0.72, 0.98, 3.4, 0xd8d1c4);
  for (const z of [mp.z0 + 0.15, mp.z1 - 0.15]) box('glow', mcx, mp.y + 0.08, z, mw - 2, 0.22, 0.32, 0xffd792);
  for (let lx = mp.x0 + 10; lx <= mp.x1 - 10; lx += 16) for (const z of [mp.z0 - 0.8, mp.z1 + 0.8]) box('glow', lx, 0.72, z, 0.6, 0.35, 0.6, 0xffe0a6);
  const cj = o.pav;
  A.run(o.cjBase);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8, px = cj.wx + Math.cos(a) * 3.9, pz = cj.wz + Math.sin(a) * 3.9;
    A.frustum('stone', px, 1.37, pz, 0.32, 0.32, 0.28, 0.28, 0.24, 6, 0, 0xd8d1c4);
    A.frustum('heritage', px, 1.61, pz, 0.21, 0.21, 0.19, 0.19, 3.35, 8, 0, 0x9c2d20, 0, 0, false, false);
  }
  A.run(o.cjRoof);
}

// The open court frames Namsan. See the museum's M0804010000 building
// description and Korea Tourism Organization, Unique Venues 2020 p. 7.
// Fit the coffers and downlights to the model span. Their pitch is estimated.
function courtRoof(A, { V, box }, sky) {
  for (const slab of sky) box(...slab, 0, 0, true);
  const [, cx, y, cz, w, , d] = sky[2];
  const left = cx - w / 2, back = cz - d / 2;
  const nx = 12, nz = 10, dx = w / nx, dz = d / nz;
  const pale = A.rgb(0xbcb7ab), shadow = A.rgb(0x858480);
  const face = A.rgb(0x646769), lamp = A.rgb(0xffe6bf);
  // Face the courtyard below. The four splays meet the grid at its bottom
  // and the shadowed ceiling panel at its top, 55 cm above the ribs.
  const square = (x, z, h, a, b) => [V(x - a, h, z - b), V(x + a, h, z - b), V(x + a, h, z + b), V(x - a, h, z + b)];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = left + (i + .5) * dx, z = back + (j + .5) * dz;
    const rim = square(x, z, y - .6, dx / 2, dz / 2);
    const recess = square(x, z, y - .05, dx / 2 - .28, dz / 2 - .28);
    for (let a = 0; a < 4; a++) {
      const b = (a + 1) % 4;
      A.b.stone.pushQuad(...rim[a], ...rim[b], ...recess[b], ...recess[a], ...(a < 2 ? pale : shadow), .9, .1);
    }
    A.b.dark.pushQuad(...recess.flat(), ...face);
    A.b.glow.pushQuad(...square(x, z, y - .09, .22, .22).flat(), ...lamp);
  }
  // Hide the exposed ends of the grid behind the front and rear fascia.
  for (const s of [-1, 1]) {
    const z = cz + s * (d / 2 + .3);
    box('stone', cx, y - .64, z, w + .2, 1.4, .68, 0xc4bfb4, 0, 0, true);
    box('glow', cx, y - .68, z, w - 1, .05, .12, 0xffe6be, 0, 0, true);
  }
}

// Look across the court at a recessed door bank below a glazed screen.
// The eastern screen bows out towards the court. The faceting, lights and
// door spacing are estimates. The screen rests on the canopy above the stairs.
function entrance(A, { V, box }, w) {
  const dir = w.dir, edge = dir > 0 ? w.x0 : w.x1, mid = (w.z0 + w.z1) / 2;
  const dark = 0x3b454a, trim = 0xacaea9;
  function panel(k, inset, y, z, d, h, width, color, bay = 0, floor = 0) {
    box(k, edge + dir * inset, y, mid + z, d, h, width, color, bay, floor, true);
  }
  // Keep the doors inside the wing's existing collision line.
  panel('glass', .25, 2.33, 0, .16, 3.8, 14.4, 0x96b8c4, 1.2, 3.8);
  for (const side of [-1, 1]) panel('dark', 1.1, 2.33, side * 7.2, 2.12, 3.8, .36, dark);
  for (let j = -5; j <= 5; j++) panel('dark', .12, 2.33, j * 1.2, .14, 3.8, .085, dark);
  for (const y of [2.35, 3.27, 4.94]) panel('dark', .105, y, 0, .12, .1, 14.1, dark);
  for (const z of [-3.6, 0, 3.6]) for (const s of [-1, 1]) {
    const handle = z + s * .18;
    panel('stone', .055, 3.02, handle, .075, .98, .052, 0xc4bca7);
    for (const y of [3.1, 3.87]) panel('dark', .13, y, handle, .14, .05, .05, dark);
  }
  panel('dark', -.9, 6.12, 0, 6.4, .46, 33.4, dark);
  panel('stone', -.9, 6.58, 0, 6.6, .18, 33.6, trim);
  for (let j = -5; j <= 5; j++) panel('glow', -2.8, 6.06, j * 2.9, .22, .07, 1.05, 0xffe3b1);

  // Each chord uses one column of the four-by-four day and night atlas.
  const low = 6.76, high = 26.76;
  const frame = A.rgb(trim), glass = A.rgb(0x92adb8);
  const point = (j, y, inset) => {
    const f = (j - 6) / 6;
    const depth = inset ?? (-.96 - (dir > 0 ? 1.18 * (1 - f * f) : 0));
    return V(edge + dir * depth, y, mid + dir * 15.6 * f);
  };
  const [rx, , rz] = V(-dir * .055, 0, 0);
  const rail = (p, y) => [p[0] + rx, y, p[2] + rz];
  for (let j = 0; j < 12; j++) {
    const a = point(j, low), b = point(j + 1, low);
    const c = point(j + 1, high), d = point(j, high);
    const u = j / 4, v = u + .25;
    A.b.glass.pushTri(...a, ...b, ...c, ...glass, u, 0, v, 0, v, 1.25);
    A.b.glass.pushTri(...a, ...c, ...d, ...glass, u, 0, v, 1.25, u, 1.25);
    A.b.stone.pushQuad(...d, ...c, ...point(j + 1, high, 2.08), ...point(j, high, 2.08), ...frame, .43, .25);
    if (!j) A.b.dark.pushQuad(...point(0, low, 2.08), ...a, ...d, ...point(0, high, 2.08), ...frame);
    if (j === 11) A.b.dark.pushQuad(...b, ...point(12, low, 2.08), ...point(12, high, 2.08), ...c, ...frame);
    // All four horizontal rails follow the same arc as the glazing.
    for (let row = 1; row < 5; row++) {
      const y = low + row * 4, l = rail(a, y), r = rail(b, y), t = y + .14;
      A.b.dark.pushQuad(...l, ...r, ...rail(b, t), ...rail(a, t), ...frame);
      A.b.dark.pushQuad(...r, ...l, ...point(j, y), ...point(j + 1, y), ...frame);
      A.b.dark.pushQuad(...rail(a, t), ...rail(b, t), ...point(j + 1, t), ...point(j, t), ...frame);
    }
  }
  for (let j = 0; j <= 12; j++) {
    const [x, , z] = point(j, low);
    A.box('dark', x, low, z, .24, high - low + .15, .095, NMK_SPEC.ry, dark);
  }
}
