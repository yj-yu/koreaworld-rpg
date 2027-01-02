import { illumination } from './expo-light.js';
import { studio } from './expo-surfaces.js';
import { show } from './expo-show.js';

const white = '#eef1f3',
  dark = '#253343',
  metal = '#75818b',
  lamp = '#fffadd';
function entrance(S, r, h) {
  const width = r.w / 2;
  function wall(l, u) {
    if (u <= l) return;
    const w = u - l,
      x = (u + l) / 2;
    S.box(x, 0, 0, w, 4, 0.42, '#a3a09b');
    S.box(x, 0, -0.23, w, 0.25, 0.09, dark);
    for (let j = l + 0.12; j < u; j += 1.48) S.box(j, 0.25, -0.23, 0.018, 3.76, 0.05, metal);
  }
  // Front corners and break lines are shared with collision and the glass doors.
  let last = -width;
  for (const x of r.portals) {
    wall(last, x - 4);
    last = x + 4;
    for (const side of [-1, 1]) {
      S.box(x + side * 4.08, 0, 0, 0.34, 4.15, 0.66, dark);
      S.box(x + side * 4.26, 0, -0.49, 0.04, 4.08, 0.04, lamp);
      S.box(x + side * 4.96, 0, -0.34, 1.35, 3.47, 0.28, '#365564');
      S.sign('info' + r.id, x + side * 4.96, 1.19, -0.5, 1.18, 1.18);
      S.box(x + side * 3.93, 0, 0.49, 0.096, 3.75, 1.2, metal);
    }
    S.box(x, 3.61, 0, 8, 0.48, 0.55, metal);
    S.sign('sign5', x, 3.67, 0.29, 2.9, 0.36, 0);
    S.box(x, 4.09, -0.4, 17, 4.48, 0.66, dark);
    S.sign('gate' + r.id, x, 4.23, -0.75, 16.72, 4.18);
    S.box(x, 4.1, -0.77, 16.89, 0.072, 0.08, lamp);
    S.floor(x, 0.013, 0, 7.8, 0.92, dark);
    for (let i = -4; i <= 4; i++) S.floor(x, 0.015, i * 0.09, 7.57, 0.026, metal);
  }
  wall(last, width);
  const n = Math.ceil(r.w / 3);
  for (let j = 0; j < n; j++) {
    const w = r.w / n,
      u = -width + j * w;
    S.wall([u + w, 4, -0.21], [u, 4, -0.21], h - 4, white, null, [0.62, 0.62, 0.96, 0.96]);
    S.wall([u, 4, 0.22], [u + w, 4, 0.22], r.h - 4, '#adb4b9');
    S.box(u, 4, -0.219, 0.025, h - 4, 0.024, '#7b8182');
  }
  for (let i = 4; i < h; i += 1.55) S.box(0, i, -0.24, r.w, 0.031, 0.08, '#7a8486');
  for (const x of [-width + 4, width - 4]) S.sign('number' + r.id, x, 4.5, -0.31, 3.38, 3.38);
}

function roof(S, r, co) {
  const { h, w, d } = r,
    H = h - 1.32;
  const nx = Math.ceil(w / 8),
    nz = Math.ceil(d / 9);
  S.floor(0, h, d / 2, w, d, '#29313a');
  for (let j = 0; j < nz; j++) {
    const z = ((j + 0.5) * d) / nz;
    for (const y of [H, h - 0.17]) {
      S.box(0, y, z, w, 0.14, 0.21, '#63707a');
      S.box(0, y - 0.02, z, w, 0.034, 0.31, metal);
    }
    for (let k = 0; k < nx * 3; k++) {
      const u = -w / 2 + (w * k) / (nx * 3);
      S.beam([u, k % 2 ? H : h - 0.18, z], [u + w / (nx * 3), k % 2 ? h - 0.18 : H, z], 0.095, '#7e888e');
    }
    for (let i = 0; i < nx; i++) {
      const x = w * ((i + 0.5) / nx - 0.5);
      S.box(x, H - 0.37, z, 0.6, 0.22, 0.58, dark);
      S.box(x, H - 0.4, z, 0.51, 0.034, 0.52, lamp);
      S.box(x, H - 0.17, z, 0.05, 0.21, 0.05, metal);
      S.box(x, H + 0.4, z + 2.5, w / nx, 0.068, 0.12, '#92604b');
      S.box(x, H + 0.14, z - 2.6, w / nx - 1, 0.066, 0.22, '#c9d8e1');
    }
  }
  for (let i = 0; i < nx; i++) {
    const x = w * ((i + 0.5) / nx - 0.5);
    S.box(x, H + 0.3, d / 2, 0.18, 0.22, d, metal);
    S.box(x + 2.8, h - 0.57, d / 2, 0.86, 0.53, d, '#6f7781');
    for (let k = 1; k < d; k += 4) S.box(x + 2.8, h - 0.62, k, 0.93, 0.65, 0.06, metal);
    if (i % 2 === 0) {
      S.beam([x + 1, H + 0.27, 0], [x + 1, H + 0.27, d], 0.24, '#556572', 8);
      S.beam([x - 1, H + 0.14, 0], [x - 1, H + 0.14, d], 0.08, '#b5492e');
    }
  }
  if ((r.id === 'C' || r.id === 'A') && co) {
    for (const s of [-1, 1]) S.floor(54 * s, 7.97, d / 2, 36, d, '#55616c');
  }
}

export function buildRoom(T, atlas, root, site, layout, r, chairs, tables) {
  const { obstacle } = layout,
    { w, d, h } = r,
    co = site === 'coex';
  const g = new T.Group();
  g.position.set(r.x, r.y, r.z);
  g.rotation.y = r.turn;
  root.add(g);
  const S = studio(T, atlas, g);
  entrance(S, r, co ? 12 : site === 'k1' ? 16 : 20);
  S.finish('portal-' + r.id);
  const interior = new T.Group();
  g.add(interior);
  const B = studio(T, atlas, interior),
    L = illumination(T, atlas, interior);
  const nx = Math.ceil(w / 9),
    nz = Math.ceil(d / 9);
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const x = ((i + 0.5) / nx - 0.5) * w,
        z = (d * (j + 0.5)) / nz;
      B.floor(x, 0, z, w / nx, d / nz, '#efece2', 'concrete', [(i + j) % 2 ? 0.84 : 0.68, 0.9, 0.97, 0.77]);
    }
  for (const s of [-1, 1]) {
    const side = (s * w) / 2;
    for (let i = 0; i < nz; i++) {
      const z = (d * (i + 0.5)) / nz;
      B.sign('panel', side, 0, z, d / nz, h, (-s * Math.PI) / 2);
      B.box(side - 0.15 * s, 0, z, 0.3, 0.45, d / nz, dark);
      B.box(side - 0.15 * s, 0, z + d / nz / 2, 0.32, h, 0.32, metal);
      B.box(side - 0.22 * s, h * 0.6, z, 0.2, 0.48, d / nz, r.color);
    }
  }
  for (let i = 0; i < nx; i++) {
    const x = w * ((i + 0.5) / nx - 0.5);
    B.sign('panel', x, 0, d, w / nx, h);
    B.box(x, 0, d - 0.15, 0.37, h, 0.3, metal);
    if (i % 3 === 1) {
      B.box(x, 0, d - 0.29, 5.5, 4.82, 0.22, dark);
      for (let a = 0; a < 24; a++) B.box(x, a * 0.19, d - 0.43, 5, 0.163, 0.07, metal);
      B.sign('number' + r.id, x, 5.1, d - 0.28, 1.54, 1.54);
    }
  }
  roof(B, r, co);
  if (r.id !== 'D') {
    B.floor(0, 0.009, d / 2, 4.2, d - 0.5, r.color);
    for (const s of [-1, 1]) B.floor(s * 1.98, 0.011, d / 2, 0.06, d - 0.5, white);
    for (let j = 0; j < d - 1; j += 4) B.floor(0, 0.012, j + 1, 0.16, 0.76, '#f7e1b1');
    for (let j = 15; j < d - 4; j += 24) {
      const a = h - 4.15;
      for (const x of [-4, 4]) {
        B.box(x, a + 0.6, j, 0.06, 3.52, 0.06, metal);
        B.sign('number' + r.id, x, a - 1.7, j, 2.2, 2.2);
        B.sign('number' + r.id, x, a - 1.7, j + 0.02, 2.2, 2.2, 0);
      }
    }
  }
  if (r.id === 'A' || r.id === 'C') {
    // 18 m column spacing. Keep C's tall central bays clear.
    for (let x = -54; x <= 54; x += 18)
      for (let z = 18; z < 72; z += 18) {
        if (Math.abs(x) < 1 || (r.id === 'C' && Math.abs(x) < 36)) continue;
        B.box(x, 0, z, 0.94, h, 0.94, '#d0d2d2');
        B.box(x, 0, z, 1.02, 1.19, 1.02, metal);
        L.shade(x, z, 1.9, 1.9);
        B.sign('number' + r.id, x, 3.65, z - 0.48, 0.91, 0.91);
        obstacle(r, x, z, 1.02, 1.02, h);
      }
  }
  for (let a = 0; a < d; a += 9)
    for (let x = -w / 2 + 4; x < w / 2; x += 8) L.sheen(x, a + 3, 0.45, 3.2, 0, '#f3f3f4');
  L.edge(0, 1, w, 2);
  L.edge(0, d - 1, w, -2);
  show(T, B, r, interior, atlas, layout, chairs, tables, L);
  L.finish();
  B.finish('hall-' + r.id);
  return interior;
}
