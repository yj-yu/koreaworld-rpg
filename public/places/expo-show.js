// Original exhibits. Keep repeated modules in a single instanced draw in each hall.
import { studio } from './expo-surfaces.js';
const PI = Math.PI,
  steel = '#526270',
  chalk = '#f8f5ea',
  ink = '#172735',
  brass = '#cc8848';
function copies(T, S, root, poses, atlas, name) {
  if (!poses.length) return;
  const mat = new T.MeshBasicMaterial({
    map: atlas.texture,
    vertexColors: true,
    side: T.DoubleSide,
    toneMapped: false,
  });
  const m = new T.InstancedMesh(S.geometry(true), mat, poses.length),
    M = new T.Matrix4();
  for (const [i, [x, z, yaw = 0]] of poses.entries()) m.setMatrixAt(i, M.makeRotationY(yaw).setPosition(x, 0, z));
  m.name = name;
  root.add(m);
}
function library(S) {
  for (const s of [-1, 1]) S.box(s * 2, 0, 0, 0.09, 2.28, 0.48, brass);
  const spines = ['#b39b76', ink, '#c65934', '#235268', '#87876a', chalk, '#9c3741'];
  for (let j = 0; j < 5; j++) {
    const y = 0.14 + j * 0.44;
    S.box(0, y, 0, 4.1, 0.04, 0.49, '#876344');
    for (let i = 0; i < 34; i++) {
      const x = -1.9 + i * 0.115,
        h = 0.24 + ((i * 7 + j * 3) % 8) * 0.018;
      S.box(x, y + 0.04, 0.045, 0.104, h, 0.28, spines[(i * i + j * 3 + i * j) % 7]);
      if (i % 4 === 0) S.box(x, y + h - 0.042, 0.045, 0.108, 0.018, 0.284, chalk);
    }
  }
}

function electric(S, paint) {
  // X is longitudinal. Connect the shoulder, sill and greenhouse sections.
  const rows = [
    [-2.3, 0.6, 0.46, 0.68, 0.69],
    [-2.16, 0.92, 0.27, 0.82, 0.84],
    [-1.57, 0.97, 0.23, 0.94, 0.99],
    [-0.97, 0.95, 0.21, 0.98, 1.07],
    [-0.4, 0.94, 0.22, 1, 1.52],
    [0.4, 0.95, 0.22, 1.05, 1.58],
    [0.89, 0.97, 0.24, 1.09, 1.47],
    [1.76, 0.96, 0.29, 1.09, 1.15],
    [2.17, 0.84, 0.32, 1.05, 1.05],
    [2.26, 0.68, 0.49, 0.89, 0.89],
  ];
  const profile = ([x, w, f, b, r], s) =>
    [
      [x, 0, f],
      [x, w * 0.91, f],
      [x, w, b - 0.2],
      [x, w * 0.98, b],
      [x, w * 0.85, b + 0.015],
      [x, w * 0.71, r],
      [x, 0, r + 0.03],
    ].map(([a, u, y]) => [a, y + 0.15, s * u]);
  for (const s of [-1, 1]) {
    for (let j = 1; j < rows.length; j++) {
      const p = profile(rows[j - 1], s),
        q = profile(rows[j], s);
      for (let k = 0; k < 6; k++)
        S.quad(
          p[k],
          q[k],
          q[k + 1],
          p[k + 1],
          k === 0 ? ink : (k === 4 && j >= 4 && j <= 7) || (k === 5 && (j === 4 || j === 7)) ? '#244259' : paint,
          null,
          [0.29, 0.33, 0.74, 1, 1.12, 1.28][k],
        );
    }
    for (const i of [0, 9]) {
      const p = profile(rows[i], s);
      for (let k = 1; k < 6; k++) S.quad(p[0], p[k], p[k + 1], p[0], paint, null, 0.73);
    }
    for (const x of [-1.42, 1.45]) {
      for (const [u, v, r, c] of [
        [0.755, 1.016, 0.38, '#141b21'],
        [1.018, 1.028, 0.275, '#8f9ba2'],
        [1.029, 1.033, 0.236, '#303a42'],
      ])
        S.beam([x, 0.53, s * u], [x, 0.53, s * v], r, c, 20);
      for (let j = 0; j < 20; j++) {
        const point = (t) => [x + 0.239 * Math.cos(t), 0.53 + 0.239 * Math.sin(t), s * 1.036];
        S.quad([x, 0.53, s * 1.036], point((PI * j) / 10), point((PI * (j + 1)) / 10), [x, 0.53, s * 1.036], ink);
      }
      for (let k = 0; k < 9; k++)
        S.beam(
          [x, 0.53, s * 1.04],
          [x + 0.25 * Math.cos(k * 0.698), 0.53 + 0.25 * Math.sin(k * 0.698), s * 1.04],
          0.032,
          '#b6c8ce',
        );
    }
    S.beam([0.22, 1.17, s * 0.87], [0.22, 1.7, s * 0.66], 0.04, ink);
    S.box(-0.75, 1.18, 1.016 * s, 0.23, 0.1, 0.28, paint);
    for (const x of [0, 1.1]) S.box(x, 1.065, s * 0.942, 0.175, 0.036, 0.025, steel);
    S.box(-2.23, 0.917, s * 0.61, 0.18, 0.059, 0.47, '#ffffff');
    S.box(2.16, 1.066, s * 0.54, 0.15, 0.067, 0.59, '#fc3828');
  }
  S.box(-2.285, 0.65, 0, 0.07, 0.22, 1.18, ink);
  S.box(-2.34, 0.683, 0, 0.048, 0.108, 0.48, chalk);
}

function robot(S) {
  const orange = '#f88232',
    p = [
      [0, 0.34, 0],
      [0, 1, 0],
      [-0.95, 2.74, 0],
      [1.05, 2.33, 0],
      [1.32, 1.7, 0],
    ];
  S.beam([0, 0.15, 0], p[0], 0.55, ink, 14);
  p.forEach((a, i) => {
    if (i) S.beam(p[i - 1], a, 0.36 - i * 0.048, orange, 8);
    const [x, y] = a;
    S.beam([x, y, -0.31], [x, y, 0.31], 0.33 - i * 0.041, steel, 12);
    S.beam([x, y, -0.322], [x, y, 0.322], 0.25 - i * 0.031, orange, 12);
    if (i) S.beam([p[i - 1][0], p[i - 1][1], 0.34], [x, y, 0.34], 0.032, ink);
  });
  for (const x of [1.21, 1.43]) S.box(x, 1.37, 0, 0.06, 0.4, 0.12, ink);
}

function living(S, light) {
  S.box(0, 0.19, 0, 2.83, 0.32, 1.15, '#977456');
  S.box(0, 0.49, 0.46, 2.76, 0.72, 0.22, '#b28963');
  for (const x of [-1.32, 1.32]) S.box(x, 0.39, 0, 0.23, 0.49, 1.15, '#ceaa8a');
  for (const x of [-0.8, 0, 0.8]) {
    S.box(x, 0.51, -0.11, 0.78, 0.19, 0.89, light ? '#e4c49b' : '#7e9395');
    S.box(x, 0.68, 0.32, 0.76, 0.51, 0.23, light ? '#e2b988' : '#54757b');
  }
  S.beam([1.88, 0.15, 0], [1.88, 2, 0], 0.034, brass);
  S.beam([1.88, 1.72, 0], [1.88, 2.21, 0], 0.33, '#fff0b9', 14);
  S.box(-1.97, 0.54, 0, 0.68, 0.05, 0.69, brass);
  for (const dx of [-0.28, 0.28])
    for (const dz of [-0.28, 0.28]) S.box(-1.97 + dx, 0.15, dz, 0.039, 0.4, 0.039, steel);
  for (let j = 0; j < 3; j++) S.box(-1.99, 0.59 + j * 0.049, 0, 0.34, 0.046, 0.42, j === 1 ? chalk : ink, j * 0.2);
}

function gallery(S, r, i) {
  // Two easels and an original relief inlaid with stepped, coloured strips.
  for (const side of [-1, 1]) {
    const x = side * 1.18;
    for (const d of [-1, 1]) S.beam([x + d * 0.71, 0.15, -0.42], [x, 2.56, 0.09], 0.053, brass);
    S.beam([x, 2.46, 0.09], [x, 0.15, 0.78], 0.05, brass);
    S.box(x, 0.59, -0.25, 1.83, 0.089, 0.21, '#976443');
    S.box(x, 0.68, -0.29, 1.59, 1.56, 0.094, '#513c31');
    S.box(x, 0.72, -0.35, 1.51, 1.48, 0.035, '#fffbeb');
    if (side > 0 === !!i) {
      for (let j = 0; j < 21; j++) {
        const h = 0.58 + 0.33 * Math.cos(j * 0.73) + 0.32 * Math.sin(j * 0.35);
        S.box(x + (j - 10) * 0.061, 0.85, -0.4, 0.054, h, 0.06, [r.color, '#ee7b59', '#308b88', brass][j % 4]);
      }
    } else S.sign('art' + r.id, x, 1.12, -0.378, 1.34, 0.68);
  }
}

function workbench(S, i) {
  const wood = '#d4a878';
  S.box(0, 0.94, 0, 4.4, 0.11, 1.26, wood);
  for (const x of [-2, 0, 2]) for (const z of [-0.52, 0.52]) S.box(x, 0.15, z, 0.094, 0.79, 0.094, ink);
  // A row of lamps or wooden architectural models.
  for (let j = -2; j <= 2; j++) {
    const x = j * 0.813;
    if (i) {
      S.beam([x, 1.05, 0], [x, 1.11, 0], 0.26, brass, 12);
      S.beam([x, 1.11, 0], [x - 0.17, 1.83, 0], 0.038, ink);
      S.beam([x - 0.17, 1.83, 0], [x, 1.98, -0.29], 0.038, ink);
      S.beam([x, 1.98, -0.29], [x, 1.79, -0.34], 0.18, j % 2 ? '#fc974f' : '#76bcbc', 12);
      S.beam([x, 1.79, -0.34], [x, 1.76, -0.35], 0.169, '#fff3bf', 12);
    } else {
      for (let k = 0; k < 3; k++) {
        const u = x + (k - 1) * 0.217,
          h = 0.25 + 0.14 * ((j + 2 + k * 2) % 5);
        S.box(u, 1.05, 0, 0.19, h, 0.41, k === 0 ? '#bea077' : chalk);
        for (let y = 1.13; y < 1.04 + h; y += 0.092) S.box(u, y, -0.21, 0.157, 0.034, 0.012, steel);
      }
    }
    S.box(x, 1.06, -0.52, 0.31, 0.125, 0.04, ink);
    S.box(x, 1.137, -0.542, 0.25, 0.014, 0.014, chalk);
  }
}
function exhibit(S, r, i) {
  if (r.show === 'MOBILITY') electric(S, i ? '#d1482a' : '#95c7da');
  else if (r.show === 'ROBOTICS') robot(S);
  else if (r.show === 'LIVING') living(S, i);
  else if (r.id === 'A') workbench(S, i);
  else if (r.id === '6') gallery(S, r, i);
  else if (r.id === 'B') library(S);
  else if (r.show === 'CLEAN ENERGY') {
    for (let j = 0; j < 7; j++) {
      const x = (j - 3) * 0.61;
      for (let k = 0; k < 5; k++) {
        const y = 0.63 + 0.19 * k,
          z = -1 + 0.4 * k;
        S.quad(
          [x - 0.29, y, z],
          [x + 0.29, y, z],
          [x + 0.29, y + 0.18, z + 0.38],
          [x - 0.29, y + 0.18, z + 0.38],
          k % 2 ? '#224566' : '#2f517a',
        );
      }
      S.beam([x, 0.63, -1], [x, 1.58, 1], 0.026, silver);
    }
    for (const x of [-1.6, 1.6]) S.box(x, 0.14, 0.8, 0.06, 1.34, 0.066, steel);
  } else if (r.show === 'SMART FARM') {
    for (let j = 0; j < 3; j++) {
      const y = 0.31 + j * 0.65;
      S.box(0, y, 0, 4.65, 0.16, 1.27, chalk);
      S.box(0, y + 0.55, 0, 4.6, 0.05, 0.85, '#ffe2f7');
      for (let x = -2; x <= 2; x += 0.33)
        for (const s of [-1, 1]) {
          const a = [x, y + 0.15, s * 0.28];
          S.beam(a, [x + 0.095, y + 0.38, s * 0.4], 0.125, s > 0 ? '#7fbc57' : '#629646', 5);
          S.beam(a, [x - 0.12, y + 0.34, s * 0.21], 0.1, '#457445');
        }
    }
    for (const x of [-2.25, 2.25]) S.box(x, 0.15, 0, 0.045, 2.03, 0.045, steel);
  } else {
    // Wrapped light ribbons over a low plinth.
    for (let j = 0; j < 5; j++)
      for (let k = 0; k < 20; k++) {
        const point = (a) => [
          0.79 * (j - 2) + 0.45 * Math.cos(a),
          1.55 + 1.23 * Math.sin(a),
          0.77 * Math.cos(a + j * 0.47),
        ];
        S.beam(
          point((PI * k) / 10),
          point((PI * (k + 1)) / 10),
          0.055,
          [chalk, '#ffb858', r.color, '#5cb6b6', chalk][j],
        );
      }
  }
}
const silver = '#b6c1c7';

function forum(T, S, r, g, atlas, obstacle, chairs, L) {
  const seat = studio(T, atlas, g),
    poses = [];
  seat.box(0, 0.36, 0, 0.51, 0.112, 0.5, '#a74f58');
  // Raked upholstered backs with rounded shoulders and a brushed seat marker.
  const outline = [
    [-0.247, 0.39],
    [-0.26, 0.856],
    [-0.237, 0.916],
    [-0.176, 0.94],
    [0.176, 0.94],
    [0.237, 0.916],
    [0.26, 0.856],
    [0.247, 0.39],
  ];
  const point = ([x, y], t) => [x, y, t - 0.157 - y * 0.122];
  const center = [0, 0.7];
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i],
      b = outline[(i + 1) % outline.length];
    seat.quad(point(a, 0), point(b, 0), point(b, 0.09), point(a, 0.09), '#963e4e', null, 0.69 + 0.47 * a[1]);
    for (const t of [0, 0.09])
      seat.quad(point(a, t), point(b, t), point(center, t), point(center, t), '#964054', null, [
        a[1] * 0.83,
        b[1] * 0.83,
        1,
        1,
      ]);
  }
  seat.box(0, 0.795, -0.267, 0.11, 0.047, 0.016, '#c5a277');
  for (const i of [-1, 1]) {
    seat.box(i * 0.24, 0.035, -0.04, 0.045, 0.55, 0.102, ink);
    seat.box(i * 0.24, 0, -0.02, 0.066, 0.051, 0.425, steel);
    seat.box(i * 0.264, 0.55, 0.025, 0.06, 0.068, 0.41, '#ad7042');
  }
  for (let j = 0; j < 32; j++) {
    const z = 10 + j * 1.28 + (j >= 16 ? 3 : 0);
    for (const bx of [-26, -9, 9, 26]) {
      L.shade(bx, z, 15, 0.45);
      obstacle(r, bx, z, 14.33, 0.46, 0.98);
      for (let k = 0; k < 23; k++) {
        const x = bx + (k - 11) * 0.62;
        poses.push([x, z]);
        chairs.push({ ...r.world(x, z), yaw: 0 });
      }
    }
  }
  copies(T, seat, g, poses, atlas, 'forum-seating');
  S.box(0, 0, 67, 57, 1.15, 17, ink);
  obstacle(r, 0, 67, 57, 17, 2);
  S.box(0, 1.15, 72, 64, 14, 1, '#161931');
  S.sign('gateD', 0, 2.8, 71.4, 44, 11);
  for (const x of [-29, -24, -14, 0, 14, 24, 29]) {
    S.box(x, 1.2, 60.1, 2, 0.28, 1.5, steel);
    S.beam([x, 1.4, 60.1], [x * 0.4, 13.5, 70], 0.086, '#9fd9ff');
    S.beam([x, 1.4, 60.1], [x * 1.05, 15.5, 71], 0.083, '#ee9164');
  }
  for (let i = 0; i < 90; i++) S.box(i * 0.84 - 37.4, 0, 78, 0.71, 16, 0.55, i % 2 ? '#21243d' : '#13182c');
  for (const x of [-25.5, 25.5]) for (let j = 0; j < 14; j++) S.box(x, 6 + j * 0.54, 66, 1.24, 0.51, 1.05, '#252932');
  S.box(-9, 1.15, 62, 1.26, 1.15, 0.69, brass);
  S.sign('numberD', -9, 1.5, 61.64, 0.74, 0.74);
}

export function show(T, S, r, g, atlas, layout, chairs, turntables, L) {
  const { obstacle } = layout;
  if (r.id === 'D') return forum(T, S, r, g, atlas, obstacle, chairs, L);
  const fair = r.id === 'A' && layout.fair;
  if (fair) for (const x of [-9.2, 9.2]) for (const z of [15, 23.5, 32]) L.shade(x, z, 6.4, 6.2);
  const poses = [[], []],
    steps = r.d > 120 ? 14 : 12;
  // Leave the central aisle and the makers fair in A open, with cross aisles.
  const cols = Math.floor((r.w / 2 - 4) / 10);
  for (let j = 0; j < Math.floor((r.d - 3) / steps); j++) {
    const z = steps * j + steps / 2 + 3;
    for (let i = 0; i < cols; i++)
      for (const side of [-1, 1]) {
        // Clear the 18 m structural grid in A and C.
        const x = side * (r.id === 'A' || r.id === 'C' ? [8, 23, 31, 41, 49, 59][i] : 8 + 10 * i);
        if (fair && Math.abs(x) <= 16 && z < 48) continue;
        const v = (i + j + (side < 0 ? 1 : 0)) % 2;
        if (i === 0 && j === 0 && side === 1) {
          const pod = new T.Group();
          pod.position.set(x, 0, z);
          g.add(pod);
          const model = studio(T, atlas, pod);
          model.beam([0, 0, 0], [0, 0.145, 0], 2.8, steel, 32);
          L.shade(x, z, 7, 7, 0, true);
          for (let k = 0; k < 32; k++) {
            const pt = (a) => [2.8 * Math.cos(a), 0.146, 2.8 * Math.sin(a)];
            model.quad(
              [0, 0.146, 0],
              pt((k * PI) / 16),
              pt(((k + 1) * PI) / 16),
              [0, 0.146, 0],
              '#e7decf',
              null,
              [0.68, 0.99, 0.99, 0.68],
            );
          }
          L.shade(x, z, 4.7, 4.6, 0.147, true);
          exhibit(model, r, v);
          model.finish('exhibit-' + r.id);
          turntables.push({ pod, ...r.world(x - 3.3, z), spin: 0 });
          obstacle(r, x, z, 5.52, 5.52, 2.2);
        } else {
          poses[v].push([x, z, side > 0 ? PI / 2 : -PI / 2]);
          L.shade(x, z, 5.94, 6.58);
          // In booth coordinates the front is open. Keep the back panel,
          // side returns, posts, reception desk and exhibit individually solid.
          const solid = (u, v, w, d, h) => obstacle(r, x + side * v, z - side * u, d, w, h);
          layout.deck(r, x, z, 5.1, 6);
          solid(0, 2.36, 6, 0.12, 3.35);
          for (const k of [-1, 1]) {
            solid(2.96 * k, 1.18, 0.08, 2.5, 3.38);
            solid(2.86 * k, -2.35, 0.12, 0.12, 3.31);
          }
          solid(2.12, -1.77, 0.92, 0.61, 1.1);
          solid(
            0,
            0,
            r.show === 'ROBOTICS' ? 3 : 4.65,
            r.id === 'B' ? 0.49 : r.show === 'SMART FARM' ? 1.27 : 2.1,
            3,
          );
          obstacle(r, x, z, 5.16, 6.3, 0.65, 3.22);
        }
      }
  }
  poses.forEach((p, i) => {
    const B = studio(T, atlas, g);
    const tone = i ? r.color : ink;
    B.box(0, 0, 0, 6, 0.146, 5.1, i ? '#eeeae0' : '#c4c9cb');
    B.box(0, 0.14, 2.36, 6, 3.21, 0.12, chalk);
    B.sign('art' + r.id, 0, 0.64, 2.286, 4.04, 2.02);
    B.box(0, 3.22, 0, 6.3, 0.65, 5.16, tone);
    B.sign('gate' + r.id, 0, 3.235, -2.6, 2.46, 0.616);
    B.sign('number' + r.id, 2.86, 3.22, -2.6, 0.625, 0.625);
    for (const k of [-1, 1]) {
      B.box(2.86 * k, 0, -2.35, 0.12, 3.31, 0.12, silver);
      B.box(2.96 * k, 0, 1.18, 0.08, 3.24, 2.5, tone);
      B.box(0, 3.19, k * 2.1, 5.76, 0.045, 0.083, '#fff5cd');
      B.sign('art' + r.id, 3.011 * k, 0.57, 1.14, 2.16, 1.08, (k * PI) / 2);
    }
    B.box(2.12, 0.15, -1.77, 0.92, 0.95, 0.61, tone);
    B.sign('info' + r.id, 2.12, 0.24, -2.086, 0.7, 0.7);
    exhibit(B, r, i);
    copies(T, B, g, p, atlas, 'show-' + r.id + '-' + i);
  });
}
