import { shapes } from './shapes.js';
import { repeat } from './forum-stage.js';

const frame = '#78848b',
  pearl = '#ebedee',
  dark = '#293343';

// Each cross aisle opens through to the next bank. Booth counters and the
// back walls use separate colliders, so visitors can step into a stand.
export function exhibit(a, r) {
  const { T, atlas, place, trim, paint, make } = a;
  const { x, w, h, back, S, L, group, title, theme } = r;
  const truss = Math.min(8.6, w / 3);
  const rise = r.vault || 0;
  for (let z = -3; z > back; z -= 6) {
    let last;
    for (let i = 0; i <= 12; i++) {
      const u = x + w * (i / 12 - 0.5),
        v = h - 0.32 + rise * Math.sin((i * Math.PI) / 12);
      const top = [u, v, z],
        foot = [u, v - 1.18, z];
      if (last) {
        S.bar(last.top, top, 0.105, frame);
        S.bar(last.foot, foot, 0.095, frame);
        S.bar(i % 2 ? last.foot : last.top, i % 2 ? top : foot, 0.062, frame);
        S.bar(last.top, [u, v, z + 0.97], 0.054, frame);
      }
      S.bar(top, foot, 0.059, frame);
      if (i % 2 === 1) {
        S.bar(foot, [u, h - 1.93, z], 0.025, '#465464');
        S.box(u, h - 2, z, 1.78, 0.12, 0.57, frame);
        L.box(u, h - 2.08, z, 1.69, 0.11, 0.49, '#fffcee');
      }
      last = { top, foot };
    }
  }
  for (let i = 0; i < 12; i++) {
    const edge = (j, z) => [x + w * (j / 12 - 0.5), h + 0.02 + rise * Math.sin((j * Math.PI) / 12), z];
    S.quad(edge(i, back), edge(i + 1, back), edge(i + 1, 0), edge(i, 0), i % 2 ? '#8c9da8' : '#9aa9af');
    const [u, v] = edge(i, 0);
    S.box(u, v - 0.27, back / 2, 0.14, 0.29, -back, '#627580');
  }
  for (const t of [-1, 1]) {
    S.bar([x + t * truss, h - 1.16, -1], [x + t * truss, h - 1.16, back], 0.24, '#94a1a5', 10);
    for (let z = -4; z > back; z -= 6) S.box(x + t * (w / 2 - 0.15), 0, z, 0.38, h, 0.43, '#89939e');
  }
  const carpet = theme.accent;
  S.box(x, 0.002, back / 2, 4.3, 0.008, -back, carpet);
  for (const sign of [-1, 1]) S.box(x + sign * 1.93, 0.012, back / 2, 0.044, 0.006, -back, trim);
  const cells = [[], []],
    products = [];
  const banks = Math.max(1, Math.floor((w / 2 - 2.2) / 6.5));
  const n = Math.floor((-back - 5) / 7.4);
  for (let row = 0; row < n; row++) {
    const z = -7.6 - row * 7.4;
    for (const side of [-1, 1])
      for (let col = 0; col < banks; col++) {
        const u = x + side * (5.45 + 6.6 * col);
        const yaw = (-side * Math.PI) / 2;
        if (row === 0 && col === 0) {
          const podium = new T.Group();
          podium.position.set(u, 0, z);
          group.add(podium);
          for (const [rad, y, len, c] of [
            [2.15, 0.012, 0.22, dark],
            [2.03, 0.232, 0.06, trim],
            [2, 0.292, 0.08, pearl],
          ])
            S.tube(u, y, z, rad, rad, len, c, 32);
          L.tube(u, 0.225, z, 2.13, 2.13, 0.04, '#f9ead2', 32);
          r.solid(u, z, 4.15, 4.15, 0.37, 'round');
          const wallX = x + side * (w / 2 - 0.32);
          const board = atlas.label(theme.name, carpet, '#fff', true);
          S.box(wallX, 0, z, 0.26, 4.32, 6.55, dark);
          L.face(wallX - side * 0.15, 1.18, z, 6.48, 2.9, yaw, board);
          for (const dx of [-1, 1]) {
            const m = u + dx * 1.57;
            S.tube(m, 0.008, z + 2.04, 0.19, 0.19, 0.083, frame, 12);
            S.tube(m, 0.08, z + 2.04, 0.037, 0.037, 0.85, frame, 8);
            S.ball(m, 0.94, z + 2.04, 0.061, trim, 8);
            r.solid(m, z + 2.04, 0.17, 0.17, 1);
            S.bar([m, 0.91, z + 2.04], [u, 0.71, z + 2.04], 0.025, carpet);
          }
          r.solid(u, z + 2.04, 3.12, 0.05, 0.96);
          const panelX = u - side * 1.87;
          S.box(panelX, 0, z + 1.62, 0.071, 1.05, 1.03, frame);
          L.face(panelX - side * 0.047, 0.56, z + 1.62, 1, 0.44, yaw, atlas.label(theme.name, carpet));
          r.solid(panelX, z + 1.62, 0.1, 1.03, 1.1);
          const action = make(T, podium, theme, side, paint);
          a.actions.push({ x: u - side * 2.47, y: r.level, z, ...action });
          continue;
        }
        cells[(row + col + (side < 0 ? 0 : 1)) % 2].push({ x: u, y: 0, z, yaw });
        r.solid(u + side * 1.92, z, 0.16, 5.7, 3.3);
        r.solid(u - side * 1.55, z + side * 1.22, 0.81, 2.05, 1);
        r.solid(u, z + side * 2.77, 3.94, 0.12, 2.4);
        r.solid(u - side * 1.9, z - side * 2.77, 0.12, 0.12, 3.3);
        products.push({ x: u - side * 1.55, y: 1, z: z + side * 1.22, yaw });
      }
    if (row % 3 === 0) {
      const top = Math.min(h - 2.4, 6.9);
      S.box(x, top - 1.3, z, 4.75, 1.35, 0.13, dark);
      for (const s of [-1, 1]) S.bar([x + s * 2, top, z], [x + s * 2, h, z], 0.015, frame);
      L.face(x, top - 1.26, z + 0.074, 4.66, 1.25, 0, atlas.label(title, carpet));
      L.face(x, top - 1.26, z - 0.074, 4.66, 1.25, Math.PI, atlas.label('EXIT   ↑', '#19634c'));
    }
  }
  const uv = atlas.label(theme.name, carpet, '#fff', true);
  for (let version = 0; version < 2; version++) {
    const B = shapes(T);
    const accent = version ? dark : carpet;
    B.box(0, 0.008, 0, 5.8, 0.018, 4.2, '#76858a');
    B.box(0, 0.026, -1.92, 5.72, 3.15, 0.12, pearl);
    B.box(2.77, 0.026, 0, 0.12, 2.52, 3.93, pearl);
    B.box(0, 3, 1.9, 5.8, 0.46, 0.21, accent);
    B.box(0, 3.4, 0, 5.8, 0.075, 3.95, frame);
    for (const s of [-1, 1]) {
      B.box(s * 2.77, 0.018, 1.9, 0.083, 3.35, 0.083, frame);
      B.tube(s * 1.84, 3.02, -0.38, 0.142, 0.09, 0.34, dark, 8);
    }
    B.box(1.22, 0.03, 1.55, 2, 0.88, 0.74, accent);
    B.box(1.22, 0.91, 1.55, 2.06, 0.085, 0.81, pearl);
    B.box(1.22, 0.09, 1.928, 1.81, 0.035, 0.03, trim);
    if (version) {
      // Open display, anodized ribs and a stepped presentation plinth.
      B.box(-1.23, 0.02, -1.42, 2.14, 0.73, 0.82, dark);
      B.box(-1.23, 0.75, -1.42, 2.2, 0.08, 0.88, trim);
      for (let j = 0; j < 8; j++) B.box(2.49 - j * 0.22, 0.03, -1.795, 0.094, 2.96, 0.078, '#a77a50');
      for (const x of [-1.89, -1.27, -0.65]) {
        B.tube(x, 0.83, -1.4, 0.23, 0.23, 0.08, frame);
        if (place.code === 'DCC') {
          B.tube(x, 0.91, -1.4, 0.107, 0.107, 0.68, pearl);
          B.tube(x, 1.59, -1.4, 0.108, 0.006, 0.31, carpet);
          for (const a of [-1, 1]) B.tube(x + a * 0.127, 0.91, -1.4, 0.073, 0.061, 0.39, dark);
        } else if (place.code === 'UECO') {
          for (const a of [-1, 1]) B.tube(x + a * 0.095, 0.91, -1.4, 0.085, 0.085, 0.49, carpet);
          B.box(x, 1.41, -1.4, 0.36, 0.066, 0.16, frame);
        } else {
          B.box(x, 0.91, -1.4, 0.47, 0.16, 0.23, carpet);
          B.box(x, 1.07, -1.4, 0.34, 0.15, 0.18, pearl);
          B.tube(x, 1.17, -1.4, 0.016, 0.016, 0.24, frame);
        }
      }
      B.face(-0.95, 2, -1.841, 2.94, 0.8, 0, uv);
      B.face(2.842, 0.094, 0, 3.61, 2.31, Math.PI / 2, atlas.label(place.code, dark, trim, true));
    } else {
      B.box(-1.35, 0.12, -1.72, 2.24, 1.45, 0.4, frame);
      for (let i = 0; i < 4; i++) B.box(-1.3, 0.3 + i * 0.37, -1.46, 2.18, 0.055, 0.42, pearl);
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 7; i++)
          B.box(
            -2.16 + i * 0.277,
            0.36 + 0.37 * j,
            -1.39,
            0.183,
            0.18 + (i % 3) * 0.047,
            0.18,
            [trim, carpet, pearl][(i + j) % 3],
          );
      B.face(2.84, 1.07, 0, 3.6, 1.22, Math.PI / 2, uv);
      B.face(0.36, 1.72, -1.845, 4.38, 1.21, 0, uv);
    }
    B.face(0, 3.02, 2.01, 3, 0.42, 0, atlas.label(version ? place.code : theme.name, accent));
    repeat(T, group, B, a.printed, cells[version], 'booths');
  }
  const sample = shapes(T);
  sample.box(0, 0, 0, 0.96, 0.04, 0.43, dark);
  sample.box(0, 0.04, 0, 0.94, 0.61, 0.055, dark);
  sample.face(0, 0.06, 0.034, 0.86, 0.54, 0, uv);
  for (let i = 0; i < 3; i++) sample.box(0.63, 0.018 + i * 0.048, 0.03, 0.27, 0.045, 0.33, i === 1 ? trim : pearl);
  repeat(T, group, sample, a.printed, products, 'displays');
  S.box(x, 0, back + 0.28, Math.min(13, w - 0.6), 4.75, 0.42, carpet);
  L.face(x, 1.25, back + 0.51, Math.min(11, w - 1), 2.78, 0, uv);
  r.solid(x, back + 0.28, Math.min(13, w - 0.6), 0.45, 4.75);
}

export function meeting(a, r) {
  const { S, L, x, back, w, h } = r;
  S.box(x, h - 0.15, back / 2, w, 0.15, -back, '#e6ded1');
  for (let z = -2; z > back; z -= 3) {
    L.box(x, h - 0.18, z, w - 2, 0.08, 0.2, '#fff9ec');
    for (const side of [-1, 1]) {
      const u = x + side * 2.48;
      S.box(u, 0.7, z, 2.23, 0.083, 1, '#9f7353');
      for (const s of [-1, 1]) {
        S.box(u + s * 0.95, 0, z, 0.11, 0.73, 0.91, '#4d4c4e');
        S.box(u + s * 0.49, 0.8, z, 0.31, 0.02, 0.23, '#fffdef');
        S.tube(u + s * 0.49, 0.81, z - 0.24, 0.047, 0.04, 0.19, '#9bcbdb', 8);
        a.chair(r, u + s * 0.53, z + 0.91);
      }
      r.solid(u, z, 2.2, 1, 0.79);
    }
  }
  L.face(x, 1.2, back + 0.27, 6, 2.3, 0, a.atlas.label(r.title, a.place.color, '#ffffff', true));
}
