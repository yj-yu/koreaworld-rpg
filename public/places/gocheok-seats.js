import { sheet } from './shapes.js';
import { batch } from './gocheok-mesh.js';
import { panels, scale, point, TIERS, gap, levels, locate, DECK } from './gocheok-plan.js';

// One instance per seat, not a row texture. The total follows the current
// published capacity, not a claim to reproduce individual ticket assignments.
// https://sisul.or.kr/open_content/skydome/guidance/rent.jsp
export const CAPACITY = 16601;
const { sin, cos, PI, abs, hypot, max, min, round } = Math;
const palettes = [
  ['#882440', '#8f3245', '#a34755', '#792036'],
  ['#1b5784', '#206399', '#165680', '#215e89'],
  ['#62969b', '#80b8b6', '#89beb7', '#91c5be'],
  ['#324d6c', '#425f7e', '#3d6383', '#284566'],
  ['#92a8ad', '#8199a2', '#91a8b0', '#9ab3b6'],
  ['#bf9360', '#c89c67', '#daa968', '#e3ba7b'],
];

// Tapered moulding. Seat-local +z points to the diamond.
function chair(T, close) {
  const B = batch(T),
    frame = batch(T),
    white = '#ffffff',
    steel = '#414759';
  const n = close ? 12 : 3;
  const rim = (i, h, rear = 0) => {
    const u = (i / n) * 2 - 1;
    return [u * (0.235 - 0.021 * h), 0.43 + h * (0.54 - 0.042 * u ** 6), -0.185 - 0.087 * h + 0.063 * u * u - rear];
  };
  const pan = (i, front, base = 0) => {
    const u = (i / n) * 2 - 1;
    return [u * 0.235, 0.438 + 0.024 * u * u + 0.024 * front - base, front ? 0.234 - 0.028 * u ** 4 : -0.17 + 0.047 * u * u];
  };
  for (let i = 0; i < n; i++) {
    const j = i + 1;
    const light = (k) => 1.13 - 0.31 * ((2 * k) / n - 1) ** 2 + 0.088 * cos((k * 2.8) / n);
    const a = light(i),
      b = light(j);
    if (close) {
      B.quad(rim(i, 0), rim(j, 0), rim(j, 0.38), rim(i, 0.38), white, null, [0.23 * a, 0.23 * b, 0.81 * b, 0.81 * a]);
      B.quad(rim(i, 0.38), rim(j, 0.38), rim(j, 0.92), rim(i, 0.92), white, null, [0.81 * a, 0.81 * b, b, a]);
      B.quad(rim(i, 0.92), rim(j, 0.92), rim(j, 1), rim(i, 1), white, null, [a, b, 1.43 * b, 1.43 * a]);
    } else B.quad(rim(i, 0), rim(j, 0), rim(j, 1), rim(i, 1), white, null, [0.32 * a, 0.32 * b, b, a]);
    B.quad(pan(i, 0), pan(j, 0), pan(j, 1), pan(i, 1), white, null, [0.25 * a, 0.25 * b, 1.05 * b, 1.05 * a]);
    B.quad(pan(i, 1), pan(j, 1), pan(j, 1, 0.061), pan(i, 1, 0.061), white, null, 0.54);
    if (!close) continue;
    B.quad(rim(i, 0, 0.051), rim(j, 0, 0.051), rim(j, 1, 0.042), rim(i, 1, 0.042), white, null, [0.24, 0.24, 0.78, 0.78]);
    B.quad(rim(i, 1), rim(j, 1), rim(j, 1, 0.042), rim(i, 1, 0.042), white, null, 1.36);
    B.quad(pan(i, 0, 0.045), pan(j, 0, 0.045), pan(j, 1, 0.061), pan(i, 1, 0.061), white, null, 0.25);
    B.beam(rim(i, 0.98), rim(j, 0.98), 0.009, white);
  }
  if (!close) B.wall([-0.18, 0.02, -0.05], [0.18, 0.02, -0.05], 0.39, '#484855');
  for (const s of [-1, 1]) {
    const x = s * 0.267;
    if (!close) {
      B.quad([x, 0.07, -0.085], [x, 0.642, -0.14], [x, 0.642, 0.171], [x, 0.59, 0.171], steel);
      B.quad([x - 0.025, 0.646, -0.16], [x + 0.025, 0.646, -0.16], [x + 0.025, 0.646, 0.19], [x - 0.025, 0.646, 0.19], white);
      continue;
    }
    const i = s < 0 ? 0 : n;
    B.quad(rim(i, 0), rim(i, 1), rim(i, 1, 0.042), rim(i, 0, 0.051), white, null, 0.63);
    B.quad(pan(i, 0), pan(i, 1), pan(i, 1, 0.061), pan(i, 0, 0.045), white, null, 0.7);
    frame.box(x, 0, -0.05, 0.085, 0.039, 0.3, steel);
    frame.beam([x, 0.02, -0.1], [x, 0.63, 0.015], 0.038, steel, 6);
    frame.beam([x, 0.4, -0.09], [x, 0.65, -0.15], 0.032, steel, 6);
    frame.box(x, 0.599, 0.003, 0.066, 0.048, 0.365, '#252c38');
    frame.box(x, 0.644, 0.003, 0.069, 0.009, 0.36, '#384155');
    frame.beam([x, 0.43, -0.055], [x * 1.1, 0.43, -0.055], 0.031, '#d3d6d6', 8);
  }
  if (close) {
    // Cup holder, lip, sprung hinge, ribs on the back and inset handle.
    frame.box(0, 0.34, 0, 0.51, 0.048, 0.07, steel);
    frame.box(0, 0.29, -0.06, 0.16, 0.09, 0.14, '#181d27');
    for (const x of [-0.265, 0.265]) {
      frame.beam([x, 0.037, -0.146], [x, 0.44, -0.15], 0.045, '#606672', 6);
      frame.beam([x, 0.34, -0.15], [x, 0.46, 0.156], 0.029, '#515a67', 6);
    }
    for (let j = 0; j < 10; j++) {
      const a = (j * PI) / 5,
        b = ((j + 1) * PI) / 5;
      const p = (t) => [0.265 + 0.049 * cos(t), 0.62, 0.224 + 0.049 * sin(t)];
      frame.beam(p(a), p(b), 0.011, '#454c58');
      if (j % 3 === 0) frame.beam(p(a), [0.265, 0.48, 0.224], 0.008, steel);
    }
    for (const x of [-0.14, -0.07, 0, 0.07, 0.14]) B.beam([x, 0.45, -0.242 + x * x], [x, 0.78, -0.299 + x * x], 0.009, white);
    frame.box(0, 0.83, -0.249, 0.162, 0.043, 0.026, '#121825');
    B.box(0, 0.876, -0.252, 0.184, 0.009, 0.028, white);
  }
  return { shell: B.geometry(), frame: close ? frame.geometry() : null };
}

export function layout() {
  const rows = [];
  let weight = 0;
  for (const p of panels)
    for (let k = 0; k < 4; k++) {
      if (k < 2 ? p.eye : !p.upper) continue;
      const tier = TIERS[k],
        height = levels(p, k);
      for (let j = 0; j < tier.rows; j++) {
        const d = tier.d + j + 0.65,
          width = scale(d) * p.length;
        // End the first two rows at the lift core instead of putting seats in it.
        const core = p.gate && (k === 1 || k === 3) && j < 2;
        const left = core && p.i === 0 ? 9.74 : gap(p, k, false) + 0.12;
        const right = core && p.i !== 0 ? 9.74 : gap(p, k, true) + 0.12;
        const w = (width - left - right) * (k === 0 && !p.out ? 0.82 : k > 1 ? 1.06 : 1);
        rows.push({ p, k, j, d, width, left, right, y: height(j), start: weight, w });
        weight += w;
      }
    }
  for (const r of rows) {
    r.count = round(((r.start + r.w) * CAPACITY) / weight) - round((r.start * CAPACITY) / weight);
    r.pitch = (r.width - r.left - r.right) / r.count;
  }
  return rows;
}
export function seat(r, j) {
  const t = (r.left + (j + 0.5) * r.pitch) / r.width;
  const [x, y, z] = point(r.p, t, r.d, r.y);
  return { x, y: y - DECK, z, yaw: r.p.yaw };
}

export function buildSeats(T, base, low) {
  const { shell: high, frame } = chair(T, true),
    far = chair(T, false).shell,
    groups = [],
    rows = layout();
  const badgeMap = sheet(T, 512, 512, (c, w, h) => {
    c.fillStyle = '#faf5df';
    c.fillRect(0, 0, w, h);
    c.font = 'bold 42px Arial';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#142338';
    for (let i = 0; i < 64; i++) c.fillText(String(i + 1), 32 + (i % 8) * 64, 35 + (i >> 3) * 64);
  });
  const frameMat = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true, toneMapped: false });
  const badgeMat = new T.MeshBasicMaterial({ side: T.DoubleSide, map: badgeMap, toneMapped: false });
  const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true, toneMapped: false });
  const M = new T.Matrix4(),
    size = new T.Vector3(),
    color = new T.Color();
  for (const p of panels)
    for (const up of [false, true]) {
      const list = rows.filter((r) => r.p === p && r.k >= 2 === up);
      if (!list.length) continue;
      const m = new T.InstancedMesh(
        far,
        mat,
        list.reduce((s, r) => s + r.count, 0),
      );
      m.name = 'gocheok-seats-' + p.i + (up ? '-high' : '-low');
      const hardware = new T.InstancedMesh(frame, frameMat, m.count);
      const tags = batch(T);
      let index = 0;
      for (const r of list) {
        const section = r.k === 0 ? (p.out ? 3 : p.section <= 3 ? 0 : 1) : r.k === 1 ? (p.out ? 1 : 2) : r.k === 2 ? 4 : 5;
        for (let j = 0; j < r.count; j++) {
          const a = seat(r, j);
          M.makeRotationY(a.yaw);
          M.scale(size.set(min(1.39, r.pitch / 0.625), 1, 1));
          M.setPosition(a.x, a.y + DECK, a.z);
          m.setMatrixAt(index, M);
          hardware.setMatrixAt(index, M);
          const mark = (w, d) => [a.x + cos(a.yaw) * w + sin(a.yaw) * d, r.y + 0.744, a.z - sin(a.yaw) * w + cos(a.yaw) * d];
          const u = (j % 8) / 8,
            v = 1 - (j >> 3) / 8;
          tags.wall(mark(-0.046, -0.224), mark(0.046, -0.224), 0.071, '#ffffff', [u + 0.003, v - 0.121, u + 0.122, v - 0.003]);
          const id = (j * 17 + r.j * 11 + p.i * 7) % 13;
          const light = r.k === 1 && p.upper ? 0.62 - 0.043 * r.j : r.k === 3 ? 1.02 - r.j * 0.048 : r.k === 0 ? 1.01 - r.j * 0.025 : 1;
          color.set(palettes[section][id % 4]).multiplyScalar((0.954 + id * 0.009) * light);
          m.setColorAt(index++, color);
        }
      }
      m.computeBoundingSphere();
      const badges = new T.Mesh(tags.geometry(true), badgeMat);
      hardware.name = 'gocheok-chair-hardware';
      badges.name = 'gocheok-seat-numbers';
      base.add(m, hardware, badges);
      groups.push({ m, hardware, badges });
    }
  let last = null;
  return {
    rows,
    update(pos) {
      if (last && hypot(pos.x - last.x, pos.z - last.z, pos.y - last.y) < 2) return;
      last = { ...pos };
      for (const { m, hardware, badges } of groups) {
        const { center: c, radius } = m.boundingSphere;
        const near = hypot(pos.x - c.x, pos.z - c.z, pos.y + DECK - c.y) < radius + (low ? 5 : 10);
        m.geometry = near ? high : far;
        hardware.visible = badges.visible = near;
      }
    },
    nearest(pos) {
      const s = locate(pos.x, pos.z);
      if (s.d < 1 || s.d > 35) return;
      let best,
        distance = 1.9;
      for (const r of rows) {
        if (abs(r.y - pos.y - DECK) > 1.1 || abs(r.d - s.d) > 1.65) continue;
        const t = ((pos.x / scale(r.d) - r.p.x) * r.p.dx + ((pos.z - 48) / scale(r.d) + 48 - r.p.z) * r.p.dz) / r.p.length ** 2;
        // A radial offset usually has a tangential component as well.
        const j = max(0, min(r.count - 1, Math.floor((t * r.width - r.left) / r.pitch)));
        const a = seat(r, j),
          d = hypot(pos.x - a.x, pos.z - a.z);
        if (d < distance) {
          best = a;
          distance = d;
        }
      }
      return best;
    },
    // The hall owns attached buffers, including the per-section instance data.
    dispose() {
      if (!groups.some(({ m }) => m.geometry === high)) high.dispose();
      if (!groups.some(({ m }) => m.geometry === far)) far.dispose();
    },
  };
}
