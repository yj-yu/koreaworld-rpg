import { illumination } from './expo-light.js';
import { UPPER, escalators, stairHeight, lift } from './expo-plan.js';
import { studio } from './expo-surfaces.js';
const silver = '#b3c0c7',
  frame = '#414f5a',
  white = '#f4f3f0',
  light = '#fff9dd',
  glass = '#7197a6';
const PI = Math.PI;

function counter(S, x, z) {
  S.box(x, 0, z, 6, 0.96, 1.24, '#8d7056');
  for (let i = -28; i <= 28; i++) S.box(x + i * 0.103, 0.12, z - 0.63, 0.05, 0.74, 0.045, '#c39c71');
  S.box(x, 0.96, z, 6.23, 0.09, 1.4, white);
  S.box(x, 0.04, z - 0.64, 5.95, 0.05, 0.05, light);
  for (const u of [-1.8, 0, 1.8]) {
    S.box(x + u, 1.05, z, 0.09, 0.36, 0.12, frame);
    S.box(x + u, 1.24, z, 0.62, 0.37, 0.06, '#202e39');
    S.box(x + u + 0.68, 1.05, z - 0.33, 0.36, 0.034, 0.23, white);
    S.sign('sign4', x + u, 1.26, z - 0.034, 0.56, 0.29);
  }
  S.box(x, 2.8, z, 6.3, 0.84, 0.24, frame);
  S.sign('sign4', x, 2.84, z - 0.128, 4, 0.76);
  for (const d of [-2.7, 2.7]) S.box(x + d, 0, z, 0.09, 3, 0.09, silver);
}

function plant(S, x, z) {
  S.beam([x, 0, z], [x, 0.65, z], 0.49, '#dbcdbc', 12);
  S.beam([x, 0.65, z], [x, 0.69, z], 0.45, '#544431', 12);
  for (let j = 0; j < 26; j++) {
    const a = j * 2.4,
      l = 0.34 + 0.34 * Math.sin(j * 0.84),
      h = 1.2 + (j % 7) * 0.14;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const p = [x, 0.65, z],
      q = [x + l * dx, h - 0.2, z + l * dz],
      c = [x + dx * l * 0.55, h, z + dz * l * 0.55];
    for (const side of [-1, 1])
      S.quad(
        p,
        [c[0] + side * 0.107 * dz, h - 0.14, c[2] - side * 0.107 * dx],
        q,
        c,
        side > 0 ? '#507447' : '#71915f',
      );
  }
}

function railing(S, x0, x1, z, y) {
  S.box((x0 + x1) / 2, y + 1, z, x1 - x0, 0.064, 0.085, frame);
  S.box((x0 + x1) / 2, y + 0.13, z, x1 - x0, 0.09, 0.06, glass);
  for (let x = x0; x < x1 + 0.01; x += 1.5) S.box(x, y, z, 0.046, 1, 0.06, silver);
}

function skylight(S, x, z, w, d, h, arch) {
  const steps = 12,
    n = Math.ceil(w / 6),
    line = (u, j, off = 0) => [x + u, h + off + arch * Math.sin((PI * j) / steps), z + d * (j / steps - 0.5)];
  for (let j = 0; j < steps; j++) {
    S.quad(line(-w / 2, j), line(w / 2, j), line(w / 2, j + 1), line(-w / 2, j + 1), '#ffffff', S.uv.sky);
    S.beam(line(-w / 2, j, -0.12), line(w / 2, j, -0.12), 0.115, silver);
    for (const u of [-w / 2, w / 2]) {
      const p = line(u, j),
        q = line(u, j + 1);
      S.quad([p[0], h, p[2]], [q[0], h, q[2]], q, p, '#bdd8e6', S.uv.sky);
    }
  }
  for (let i = 0; i <= n; i++) {
    const u = w * (i / n - 0.5);
    for (let j = 0; j < steps; j++) {
      const a = line(u, j, -0.18),
        b = line(u, j + 1, -0.18);
      S.beam(a, b, 0.16, white);
      if (i % 2 === 0) {
        S.beam(line(u, j, -1.28), line(u, j + 1, -1.28), 0.12, silver);
        S.beam(line(u, j, j % 2 ? -1.28 : -0.18), line(u, j + 1, j % 2 ? -0.18 : -1.28), 0.066, white);
      }
    }
  }
}

function escalator(S) {
  for (const z of escalators) {
    for (let i = 0; i < 72; i++) {
      const x = -28 + ((i + 0.5) * 22) / 72,
        y = stairHeight(x);
      S.box(x, y - 0.4, z, 0.308, 0.4, 1.94, '#626973');
      S.box(x + 0.13, y + 0.003, z, 0.025, 0.01, 1.92, '#f4c358');
      for (const e of [-1, 1]) S.box(x, y + 0.01, z + e * 0.91, 0.31, 0.02, 0.055, '#fae09c');
    }
    for (const e of [-1, 1]) {
      const u = z + e * 1.12;
      S.wall([-28, UPPER - 1, u], [-6, -1, u], 1.9, '#819eac', null, [0.34, 0.42, 0.95, 0.96]);
      S.beam([-28, UPPER + 1, u], [-6, 1, u], 0.095, '#252c34', 8);
      S.beam([-28, UPPER + 0.13, u], [-6, 0.13, u], 0.055, light);
      for (const a of [-28, -6]) {
        const x = a + (a === -28 ? -0.75 : 0.75),
          y = stairHeight(a);
        S.box(x, y, u, 1.5, 0.96, 0.15, silver);
        S.box(x, y + 0.96, u, 1.55, 0.084, 0.19, frame);
        S.box(x, y + 0.21, u, 0.84, 0.46, 0.155, '#277854');
      }
    }
  }
  for (const z of [-6, -16]) railing(S, -28, -6, z, UPPER);
  for (const [x, y] of [
    [-6, 0],
    [-28, UPPER],
  ]) {
    S.box(x, y + 3, -11, 0.21, 1, 9, frame);
    S.sign(y ? 'sign3' : 'sign2', x + (y ? -0.11 : 0.11), y + 3.06, -11, 5, 0.88, y ? -PI / 2 : PI / 2);
    for (const z of [-15, -7]) S.box(x, y + 4, z, 0.04, 7, 0.04, frame);
  }
}

// COEX has a polished stone gallery with cylindrical pillars and a roof light
// above the paired escalators. KINTEX uses the long-span vaulted foyer instead.
export function lobbyArt(T, atlas, root, site, layout, benches) {
  const co = site === 'coex',
    second = site === 'k2',
    { lobby: R, obstacle } = layout;
  const group = new T.Group();
  group.rotation.y = R.turn;
  group.position.set(R.x, 0, R.z);
  root.add(group);
  const S = studio(T, atlas, group),
    W = R.w / 2,
    D = R.d,
    sky = atlas.day,
    h = co ? 12 : second ? 19 : 15;
  const fx = (x) => x - R.x;
  const L = illumination(T, atlas, group);
  const exits = [];
  // Place exit prompts on the indoor mats, using the same frame as the doors.
  function exit(x, z, dir) {
    exits.push({ ...R.world(x, z + dir * 1.9), r: 2.4 });
    const at = (d) => z + dir * d;
    S.floor(x, 0.021, at(1.6), 5.9, 2.9, '#35444e');
    for (let j = -8; j <= 8; j++) S.floor(x, 0.022, at(1.6 + j * 0.154), 5.8, 0.027, '#5e727e');
    for (const offset of [-2.3, 0, 2.3]) S.box(x + offset, 0, at(0.31), 0.08, 3.5, 0.12, silver);
    S.sign('glass', x, 0, at(0.26), 4.62, 3.5, dir > 0 ? 0 : PI);
    S.box(x, 3.36, at(0.32), 4.84, 0.9, 0.18, frame);
    S.sign('sign5', x, 3.45, at(0.424), 3.24, 0.68, dir > 0 ? 0 : PI);
    S.box(x, 1.2, at(0.276), 4.6, 0.108, 0.06, white);
    for (const s of [-1, 1]) S.box(x + 0.19 * s, 0.71, at(0.38), 0.052, 1.02, 0.06, white);
  }
  // Fit expansion joints and glazed vestibules between the surveyed hall widths.
  function joinFronts(y, dir) {
    const z = dir > 0 ? -D : 0;
    const spans = layout.halls
      .filter((r) => r.y === y && r.id !== '6' && (!second || Math.sign(r.x) === -dir))
      .map((r) => {
        const u = R.local(r.x, r.z)[0];
        return [u - r.w / 2, u + r.w / 2];
      })
      .sort((a, b) => a[0] - b[0]);
    let end = -W;
    for (const [l, b] of [...spans, [W, W]]) {
      const w = l - end,
        x = (l + end) / 2;
      if (w > 0.01) {
        S.box(x, y, z, w, h, 0.4, frame);
        if (second && w >= 7) {
          S.sign('glass', x, y, z + dir * 0.21, w - 0.18, h, dir > 0 ? 0 : PI);
          for (let k = 4.5; k < h; k += 3) S.box(x, y + k, z + dir * 0.23, w, 0.082, 0.08, silver);
          exit(x, z, dir);
        } else for (let k = end + 0.16; k < l; k += 0.32) S.box(k, y, z + dir * 0.22, 0.076, h, 0.08, silver);
      }
      end = b;
    }
  }
  for (const y of co ? [0, UPPER] : [0]) {
    joinFronts(y, -1);
    if (second) joinFronts(y, 1);
    const nx = Math.ceil(R.w / 6),
      a = co ? [-W, fx(-28), fx(-6), W] : [-W, W],
      b = co ? [-24, -16, -6, 0] : [-D, -D * 0.75, -D * 0.25, 0];
    for (let i = 1; i < a.length; i++)
      for (let j = 1; j < b.length; j++) {
        if (y && i === 2 && j === 2) continue;
        const cols = Math.ceil((a[i] - a[i - 1]) / 6),
          rows = Math.ceil((b[j] - b[j - 1]) / 6);
        const w = (a[i] - a[i - 1]) / cols,
          d = (b[j] - b[j - 1]) / rows;
        for (let u = 0; u < cols; u++)
          for (let v = 0; v < rows; v++) {
            const x = a[i - 1] + (u + 0.5) * w,
              z = b[j - 1] + (v + 0.5) * d;
            const shine = (!co && sky ? 1.25 : 1.04) + 0.05 * Math.cos(x);
            S.floor(x, y, z, w, d, j === 2 ? '#fffdf6' : '#d6dce0', 'stone', [0.74, shine, shine, 0.75]);
            if (y) S.floor(x, y - 0.48, z, w, d, '#e7e6df', 'lamp');
          }
      }
    const X = (t) => (co ? fx(t) : t);
    const edges = co
      ? [
          [-73, -28],
          [-6, 168],
        ]
      : [[-W, W]];
    for (const [a, b] of edges) {
      L.edge(X((a + b) / 2), -1.3, b - a, -2.6, y);
      for (let k = a + 3; k < b - 3; k += 6.1) {
        L.sheen(X(k), -2.7, 4, 0.6, y);
        if (sky && (!co || y)) L.sheen(X(k), -D * 0.52, 4.78, D - 6, y, '#c2deec');
      }
      if (sky) L.glazing(X((a + b) / 2), -D + 5, b - a, 9.9, y);
    }
    if (!second)
      for (const room of layout.halls.filter((r) => r.y === y)) {
        for (const u of room.portals) {
          L.sheen(room.x + u - R.x, -4.55, 17, 9.1, y, room.color);
          L.sheen(room.x + u - R.x, -3.3, 12, 0.62, y);
        }
      }
    for (const z of [-4, -D + 4])
      for (const dz of [0, 0.34]) S.floor(0, y + 0.008, z + dz, R.w, 0.12, co ? '#807264' : '#6f889c');
    // Exterior glazing, brushed aluminium frames and repeated glazed exit doors.
    if (!second)
      for (let j = 0; j < nx; j++) {
        const w = R.w / nx,
          x = -W + (j + 0.5) * w;
        S.sign('glass', x, y, -D - 0.02, w, h, 0);
        for (const dx of [-w / 2, 0]) S.box(x + dx, y, -D + 0.07, 0.1, h, 0.24, silver);
        for (let k = 0; k < h; k += 3) S.box(x, y + k, -D + 0.09, w, 0.09, 0.18, frame);
      }
    if (!second && !y) for (const r of layout.halls) if (!r.y) exit(r.x - R.x, -D, 1);
    for (const dir of [-1, 1]) {
      if (second && dir === 1) continue;
      S.sign('glass', W * dir, y, -D / 2, D, h, (-dir * PI) / 2);
      for (let z = -D; z < 0; z += 2.6) S.box(W * dir, y, z, 0.2, h, 0.096, frame);
    }
    const bays = co
      ? [-61, -39, 23, 51, 79, 103, 140, 158].map(fx)
      : Array.from({ length: 9 }, (_, i) => (i - 4) * 32 + (second ? 0 : 10));
    for (const [j, x] of bays.entries()) {
      if (Math.abs(x) > W - 5) continue;
      const z = second ? -6 : -D + 5.7;
      S.beam([x, y, z], [x, y + h, z], 0.7, co ? '#d4d2d0' : '#cad7d9', 14);
      S.beam([x, y, z], [x, y + 0.41, z], 0.736, frame, 14);
      for (let i = 1; i < h; i += 1.5) S.beam([x, y + i, z], [x, y + i + 0.028, z], 0.71, '#8996a2', 14);
      obstacle(R, x, z, 1.4, 1.4, h, y);
      L.shade(x, z, 3.8, 3.6, y, true);
      L.shade(x + 4, z, 4.9, 1.4, y);
      if (!y) L.shade(x - 2, z, 1.26, 1.3, y, true);
      if (!co)
        for (const side of [-1, 1]) {
          S.beam([x, y + h - 6, z], [x + side * 5, y + h - 1, z], 0.26, white, 8);
          S.beam([x, y + h - 4, z], [x, y + h - 1, z + side * 4], 0.14, white, 6);
        }
      const q = x + 4;
      S.box(q, y + 0.38, z, 4.2, 0.11, 0.92, '#916043');
      for (const i of [-1.6, 1.6]) S.box(q + i, y, z, 0.16, 0.38, 0.78, frame);
      for (let i = -2; i <= 2; i++) S.box(q + i * 0.83, y + 0.49, z, 0.806, 0.03, 0.9, '#cc9768');
      obstacle(R, q, z, 4.2, 0.92, 0.52, y);
      benches.push({ ...R.world(q, z), y, yaw: R.turn });
      if (!y) {
        plant(S, x - 2, z);
        obstacle(R, x - 2, z, 0.95, 0.95, 0.68);
      }
      if (j % 2 === 0) {
        const p = -D * 0.52;
        S.box(x, y + 4.05, p, 0.23, 1.12, 6.6, frame);
        for (const s of [-1, 1]) {
          // The viewer of the -x face is heading along the local +x axis.
          const forward = s < 0;
          const index = co ? (forward ? 6 : 0) + (y ? 1 : 0) : forward ? 0 : 1;
          const end = co ? (forward ? x > fx(122) : x < fx(0)) : second ? !forward && x < -78 : forward && x > 128;
          S.sign(
            'sign' + (end ? (co ? (y ? 3 : 2) : 2) : index),
            x + s * 0.123,
            y + 4.09,
            p,
            6.3,
            1.02,
            (s * PI) / 2,
          );
          S.box(x, y + 5.15, p + s * 2.95, 0.028, h - 5.15, 0.028, frame);
        }
      }
    }
    if (co) {
      const x = fx(lift.x);
      S.box(x, y, -22, 5.2, 5, 3.5, '#615e5b');
      S.box(x, y, -20.22, 3, 3.42, 0.19, '#2d3439');
      for (const s of [-1, 1]) S.box(x + s * 0.67, y, -20.11, 1.3, 3.22, 0.12, '#bac2c2');
      S.sign(y ? 'sign3' : 'sign2', x, y + 3.55, -20.18, 4, 0.91, 0);
      obstacle(R, x, -22, 5.4, 3.8, 5, y);
    }
    if (y) continue;
    if (!second) {
      const x = co ? fx(-10) : -12;
      counter(S, x, -4.6);
      L.shade(x, -4.6, 7.1, 2.1);
      obstacle(R, x, -4.6, 6.26, 1.4, 1.12, y);
    } else {
      counter(S, 103, -8);
      L.shade(103, -8, 7.1, 2.1);
      obstacle(R, 103, -8, 6.24, 1.4, 1.12);
    }
  }
  for (let i = 0; i < Math.ceil(R.w / 4); i++) {
    const w = R.w / Math.ceil(R.w / 4),
      x = -W + (i + 0.5) * w;
    for (const z of [-2, -D + 2]) {
      for (const y of co ? [0, 12] : [0]) {
        S.box(x, y + h - 1, z, w, 0.52, 4, '#e5e4dc');
        S.box(x, y + h - 1.04, z, w - 0.53, 0.05, 0.15, light);
        for (let j = 0; j < 4; j++) S.box(x, y + h - 1.04, z + 0.6 + j * 0.105, w - 0.02, 0.05, 0.043, frame);
      }
    }
  }
  skylight(S, 0, -D / 2, R.w, D - 7, co ? 24 : h, co ? 1.5 : second ? 6 : 3.4);
  L.finish();
  S.finish(co ? 'coex-gallery' : 'kintex-concourse');
  if (co) {
    const steps = studio(T, atlas, root);
    escalator(steps);
    steps.finish('coex-escalators');
  }
  return exits;
}
