import { shapes } from './shapes.js';

export function repeat(T, root, S, material, points, name) {
  if (!points.length) return;
  const mesh = new T.InstancedMesh(S.geometry(), material, points.length);
  const m = new T.Matrix4();
  points.forEach(({ x, y, z, yaw }, i) => mesh.setMatrixAt(i, m.makeRotationY(yaw || 0).setPosition(x, y, z)));
  mesh.name = name;
  root.add(mesh);
}

// The convention halls have removable seats. The auditorium has raked
// seating with two cross aisles. Keep the treads and chair feet in sync.
export function auditorium(a, r) {
  const { T, atlas, ink, trim, place } = a,
    { S, L, group, x, w, back, level, stage } = r;
  const { rows, cols, pitch, rise, blocks, chair, screen } = stage;
  const cross = Math.ceil(rows / 3);
  const line = (i) => -3.4 - i * pitch - Math.floor(i / cross) * 1.3;
  const chairs = [];
  const rowY = (i) => -i * rise;
  const tread = (z) =>
    Math.max(
      0,
      Math.min(
        rows - 1,
        Math.floor(
          (-z -
            3.4 +
            pitch / 2 -
            (z < line(cross) + pitch / 2 ? 1.3 : 0) -
            (z < line(cross * 2) + pitch / 2 ? 1.3 : 0)) /
            pitch,
        ),
      ),
    );
  // Locate the steps by the next riser, including the two deep landings.
  const edges = Array.from({ length: rows }, (_, i) => line(i) + pitch / 2);
  r.height = (z) => {
    if (!rise) return 0;
    let i = tread(z);
    while (i > 0 && z > edges[i]) i--;
    return rowY(i);
  };
  const spans = blocks.map((n) => n * chair);
  const span = cols * chair + 1.6 * (blocks.length - 1);
  const bottom = rowY(rows - 1);
  for (let i = 0; i < rows; i++) {
    const z = line(i),
      y = rowY(i);
    if (rise) {
      const front = i ? edges[i] : 0,
        rear = i === rows - 1 ? back : edges[i + 1];
      S.box(x, y - 0.31, (front + rear) / 2, w, 0.31, front - rear, '#493846');
      for (let j = 0; j <= blocks.length; j++) {
        const u = x - span / 2 - 0.8 + spans.slice(0, j).reduce((n, k) => n + k + 1.6, 0);
        L.box(u, y + 0.005, front - 0.09, 1.16, 0.012, 0.046, '#ffda80');
      }
    }
    let u = x - span / 2;
    for (const n of blocks) {
      r.solid(u + (n * chair) / 2, z + 0.042, n * chair, 0.43, 1, 'row');
      for (let j = 0; j < n; j++) {
        const p = { x: u + (j + 0.5) * chair, y, z, yaw: Math.PI };
        chairs.push(p);
        a.seats.push({ ...p, y: level + y, level });
      }
      u += n * chair + 1.6;
    }
  }
  const c = shapes(T);
  c.box(0, 0, 0, 0.34, 0.055, 0.37, '#231e2a');
  c.tube(0, 0.05, 0, 0.07, 0.055, 0.36, '#38313a', 6);
  c.box(0, 0.36, 0, chair - 0.09, 0.1, 0.44, ink);
  c.box(0, 0.41, 0.2, chair - 0.085, 0.49, 0.082, ink);
  c.box(0, 0.9, 0.2, chair - 0.105, 0.025, 0.08, trim);
  c.box(0, 0.57, 0.244, chair - 0.145, 0.279, 0.018, '#362c37');
  c.box(0, 0.785, 0.258, 0.089, 0.033, 0.009, '#d3b79c');
  for (const d of [-1, 1]) c.box(d * (chair / 2 - 0.026), 0.55, 0, 0.044, 0.063, 0.405, '#493133');
  repeat(T, group, c, a.paint, chairs, 'audience');
  // Three-dimensional proscenium, speaker hangs, lectern and footlights.
  const sw = Math.min(w - 5, stage.width),
    depth = stage.depth,
    deck = bottom + 1;
  const sz = back + depth / 2 + 0.7;
  S.box(x, bottom, sz, sw, 1, depth, '#2a2130');
  S.box(x, deck - 0.06, sz, sw + 0.14, 0.07, depth + 0.16, '#bd956c');
  r.solid(x, sz, sw, depth, 1);
  // Stepped acoustic shell behind the LED wall. The auditorium floor
  // drops towards the stage, so the fly tower rises well above the screen.
  S.box(x, bottom, back + 0.23, w - 0.4, r.h - bottom, 0.1, '#292332');
  for (let j = 0; j < 6; j++) {
    const z = back + 1.6 + j * 0.71,
      u = sw / 2 + 1.2 + j * 0.55,
      top = deck + 7.48 + j * 0.51;
    for (const d of [-1, 1]) {
      S.box(x + d * u, bottom, z, 0.51, top - bottom, 0.63, j % 2 ? '#6e4135' : '#97634b');
      L.box(x + d * (u - 0.2), deck, z + 0.33, 0.062, top - deck - 0.23, 0.04, '#edbe85');
    }
    S.box(x, top, z, 2 * u + 0.51, 0.39, 0.63, '#49302f');
    L.box(x, top + 0.03, z + 0.35, 2 * u, 0.053, 0.043, '#ffd19e');
  }
  S.box(x, deck, back + 0.72, sw, 7, 0.55, '#16192a');
  L.face(
    x,
    deck + 1.24,
    back + 1.04,
    Math.min(sw * 0.79, 23),
    4.7,
    0,
    atlas.label(screen, place.color, '#fff', true),
  );
  L.face(x, deck - 0.77, back + depth + 0.722, 3.4, 0.59, 0, atlas.label(place.code, '#24232f'));
  S.box(x - 3, deck, sz + 1, 0.83, 1.12, 0.51, '#a46846');
  S.bar([x - 3, deck + 1.12, sz + 1], [x - 2.9, deck + 1.42, sz + 0.94], 0.025, '#141d24');
  for (const side of [-1, 1]) {
    const end = x + side * (sw / 2 - 1);
    for (let j = 0; j < 10; j++)
      S.tube(end + side * (j - 4.5) * 0.29, deck, back + 1.27, 0.2, 0.16, 7.8, j % 2 ? '#6c263c' : '#431e35', 7);
    for (let j = 0; j < 7; j++) S.box(end - side * 1.65, deck + 5 - 0.32 * j, sz, 0.89, 0.29, 0.52, '#17161b');
    for (let j = 0; j < 6; j++)
      L.box(end - side * j * 1.65, deck + 0.05, sz + depth / 2 - 0.36, 0.68, 0.055, 0.08, '#f5c36c');
    for (let j = 0; j < 5; j++) {
      const h = (j + 1) * 0.2;
      S.box(end, bottom, sz + depth / 2 + 1.45 - 0.31 * j, 1.7, h, 0.34, '#72534a');
    }
    r.solid(end, sz + depth / 2 + 0.83, 1.7, 1.7, 1);
    const wall = x + side * (w / 2 - 0.25);
    for (let z = -1; z > back; z -= 1.3) {
      S.box(wall, bottom, z, 0.35, r.h - bottom, 1.275, Math.cos(z) > 0 ? '#875038' : '#b2724f', side * 0.065);
      for (const j of [-0.45, -0.285, -0.13, 0.045, 0.23, 0.395])
        S.box(wall - side * 0.2, bottom, z + j, 0.045, r.h - bottom, 0.036, '#5b4134');
      if (Math.round(-z / 1.3) % 4 === 0)
        L.box(wall - side * 0.2, r.height(z) + 1.1, z, 0.04, 2.7, 0.09, '#ffd692');
    }
  }
  for (let z = -4; z > back; z -= 4.6) {
    S.box(x, r.h - 0.89, z, w - 0.4, 0.23, 2.45, '#805637');
    L.box(x, r.h - 0.9, z + 1.19, w - 1, 0.12, 0.09, '#ffe0ae');
    for (let u = x - w / 2 + 2; u < x + w / 2; u += 2.4) L.tube(u, r.h - 0.94, z, 0.14, 0.14, 0.1, '#fff5df', 8);
  }
}
