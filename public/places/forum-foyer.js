import { shapes } from './shapes.js';

const metal = '#a8b6bd',
  black = '#222f3c',
  pearl = '#eeeae4';
export function foyer(a, f) {
  const { T, place, atlas, trim, ink } = a;
  const { level, rooms, S, L, w, group, deck } = f;
  const isSea = place.code === 'BEXCO',
    timber = place.code === 'UECO';
  const glass = shapes(T);
  const high = 10,
    count = Math.ceil(w / 4),
    pitch = w / count;
  const direction = atlas.label(deck.directory, place.color);
  for (const side of [-1, 1]) {
    S.box((side * w) / 2, 0, 9, 0.28, high, 18, pearl);
    L.face(side * (w / 2 - 0.16), 2.8, 9, 9.8, 2.6, (-side * Math.PI) / 2, direction);
    S.box(0, 0.001, 8 + side * 2.55, w, 0.012, 0.09, trim);
  }
  // Brass seams in the gallery terrazzo leave the floor lighting visible.
  for (let i = 0; i < count; i++) S.box((i + 0.5) * pitch - w / 2, 0, 8, 0.023, 0.008, 4.95, place.walk);
  S.box(0, high, 9, w, 0.32, 18, pearl);
  for (let i = 0; i < count; i++) {
    const left = i * pitch - w / 2,
      x = left + pitch / 2;
    const lo = 0.01 + (i % 4) * 0.246;
    glass.face(x, 0, 18, pitch, high, Math.PI, [lo, 0, lo + 0.246, 1]);
    S.box(left, 0, 17.84, 0.095, high, 0.24, metal);
    for (const y of [0.71, 3.4, 6.84, 9.67]) S.box(x, y, 17.86, pitch, 0.083, 0.18, metal);
    // Wave soffit, longitudinal timber battens, or a ribbed ribbon skylight.
    for (let j = 0; j < 6; j++) {
      const u = left + ((j + 0.5) * pitch) / 6;
      const sag = isSea
        ? 1.55 + 1.12 * Math.sin(u * 0.27)
        : timber
          ? 0.44 + 0.17 * Math.sin(u * 0.9)
          : 0.54 + 0.35 * Math.cos(u * 0.33);
      S.box(
        u,
        high - sag,
        9,
        timber ? 0.27 : 0.125,
        sag,
        17.89,
        timber ? ['#b97f52', '#d9aa78', '#c89463'][j % 3] : pearl,
      );
      if (j === 1 || j === 4) L.box(u, high - sag - 0.024, 8.9, 0.08, 0.045, 17, '#fff6d7');
    }
    if (i % 3 === 1 && !rooms.some((r) => Math.abs(r.x - x) < 2) && !f.lifts.some((u) => Math.abs(u - x) < 4.5)) {
      S.tube(x, 0, 12.8, 0.51, 0.46, high, pearl, 20);
      S.tube(x, 0.015, 12.8, 0.57, 0.58, 0.41, metal, 20);
      S.tube(x, 3.6, 12.8, 0.495, 0.495, 1.1, place.color, 20);
      f.solid(x, 12.8, 1.1, 1.1, high);
      S.bar([x, 5.3, 12.8], [x + 1.8, high, 11], 0.16, pearl, 8);
      S.bar([x, 5.3, 12.8], [x - 1.8, high, 11], 0.16, pearl, 8);
    }
    if (i % 4 === 0) {
      S.box(x, 5.51, 7.7, 4.95, 1.05, 0.17, black);
      for (const s of [-1, 1]) {
        L.face(x, 5.54, 7.7 + s * 0.093, 4.8, 0.96, s < 0 ? Math.PI : 0, direction);
        S.bar([x + s * 2, 6, 7.7], [x + s * 2, high, 7.7], 0.019, metal);
      }
    }
  }
  group.add(glass.mesh(new T.MeshBasicMaterial({ map: a.windows, vertexColors: true }), 'curtain-wall'));
  for (const r of rooms) {
    const { x, title, theme } = r;
    const panel = theme?.accent || place.color,
      span = Math.min(5.6, r.w * 0.26);
    for (const d of [-1, 1]) {
      const size = r.w / 2 - span;
      const u = x + d * (span + size / 2);
      S.box(u, 0, 0.065, size, high, 0.23, '#d9d6ce');
      S.box(u, 0, 0.24, size, 0.34, 0.18, metal);
      S.box(u, 4.88, 0.24, size, 0.08, 0.19, trim);
      for (let j = 0; j < size - 0.5; j += 1.4) S.box(x + d * (span + j), 0.1, 0.2, 0.029, 9.9, 0.05, '#a9a29a');
      const b = x + d * (span + 0.5);
      S.box(b, 0, 0.2, 1, 5.24, 0.56, panel);
      for (let k = 0; k < 3; k++) S.box(b + 0.13 * d * k, 0, 0.503, 0.04, 5, 0.032, trim);
      L.box(x + d * span, 0, 0.42, 0.065, 4.15, 0.1, '#fff3dc');
      if (size > 6) {
        L.face(
          x + d * (span + 3.75),
          1.36,
          0.305,
          4.38,
          1.53,
          0,
          atlas.label(theme?.name || title, panel, '#fff', true),
        );
        const p = x + d * (span + 2);
        S.tube(p, 0.02, 1.21, 0.45, 0.59, 0.79, pearl, 12);
        for (let k = 0; k < 13; k++) {
          const v = Math.sin(k * 11) * 0.5,
            t = Math.cos(k * 11) * 0.48;
          S.bar([p, 0.71, 1.21], [p + v, 1.6 + 0.4 * Math.cos(k), 1.21 + t], 0.053, k % 2 ? '#466749' : '#7f9b5b');
          S.ball(p + v, 1.6 + 0.4 * Math.cos(k), 1.21 + t, 0.125, k % 2 ? '#446b55' : '#62936b', 6, 2);
        }
        f.solid(p, 1.21, 1.09, 1.09, 1.86);
      }
    }
    r.door = span;
    S.box(x, 4.07, 0.15, 2 * span, high - 4.07, 0.56, panel);
    S.box(x, 5.89, 0.49, span * 2 + 0.6, 4.11, 0.34, pearl);
    for (let j = 0; j < 30; j++) {
      const u = x + ((j - 14.5) * (2 * span + 0.5)) / 30;
      S.box(u, 5.92, 0.685, 0.105, 3.95, 0.089, timber ? '#bc905f' : '#c3c2b9');
    }
    L.box(x, 5.866, 0.676, 2 * span + 0.49, 0.05, 0.14, '#ffedce');
    L.face(x, 4.22, 0.45, span * 1.82, 1.48, 0, atlas.label(title, panel));
    L.face(x, 4.36, -0.15, 5, 1.05, Math.PI, atlas.label('LOBBY    ↑', '#135d48'));
    S.box(x, 3.97, 0.67, 2 * span + 0.5, 0.16, 1.33, black);
    L.box(x, 3.93, 0.96, span * 1.96, 0.05, 0.105, '#fff2d8');
    for (let d = -1; d <= 1; d += 2) {
      S.box(x + d * (span - 0.45), 0, 0.09, 0.88, 3.94, 0.12, '#86a7b0');
      S.box(x + d * (span - 0.88), 0, 0.19, 0.064, 3.94, 0.06, metal);
      S.box(x + d * (span - 0.82), 0.85, 0.23, 0.04, 0.69, 0.045, black);
    }
    S.box(x, 0.005, 2.47, span * 1.43, 0.014, 4.91, panel);
    if (r.w > 15) {
      const b = x - 5.55;
      S.box(b, 0, 4.33, 3.18, 0.96, 1, place.color);
      S.box(b, 0.96, 4.33, 3.31, 0.1, 1.16, pearl);
      S.box(b, 0, 4.855, 3.08, 0.095, 0.043, metal);
      for (let j = 0; j < 6; j++)
        S.box(b + 0.09 * j - 0.22, 1.06 + 0.014 * j, 4.34, 0.28, 0.02, 0.41, j % 2 ? trim : pearl);
      S.tube(b - 1.36, 1.04, 4.41, 0.075, 0.11, 0.24, metal, 10);
      for (let j = 0; j < 5; j++) S.bar([b - 1.36, 1.26, 4.41], [b - 1.47 + j * 0.052, 1.49, 4.47], 0.017, black);
      L.face(b, 0.2, 4.84, 2.14, 0.55, 0, atlas.label('INFO    i', place.color));
      for (const u of [-0.91, 0.91]) {
        S.box(b + u, 1.06, 4.3, 0.08, 0.38, 0.1, metal);
        S.box(b + u, 1.29, 4.31, 0.65, 0.37, 0.07, black);
      }
      f.solid(b, 4.33, 3.35, 1.21, 1.55);
      a.people.push({ x: b, z: 3.19, y: level, yaw: 0, duty: true });
      for (let j = 0; j < 4; j++) a.chair(f, x + 3.7 + j * 0.72, 4.25, 0);
    }
    // Every hall has a separate return door. Upper lobbies use the lifts.
    if (level === 0) {
      S.box(x, 0, 17.63, 4.63, 3.8, 0.128, '#648796');
      for (let k = -2; k < 3; k++) S.box(x + k * 1.14, 0, 17.5, 0.081, 3.6, 0.17, metal);
      for (const k of [-1, 1]) S.box(x + k * 0.19, 1, 17.35, 0.043, 0.74, 0.08, pearl);
      S.box(x, 3.05, 17.38, 4.68, 0.85, 0.37, black);
      L.face(x, 3.14, 17.184, 3.88, 0.68, Math.PI, atlas.label('출구   EXIT', '#176a4b'));
      a.exits.push({ x, y: 0, z: 16.87, r: 2.25 });
    }
  }
  if (a.decks.length < 2) return;
  // One bank at each primary entrance prevents a long backtrack in the
  // wider buildings. Paired doors cover both destinations at the middle stop.
  const targets = a.decks.filter((q) => q !== deck);
  for (const x of f.lifts) {
    S.box(x, 0, 16.07, 6.6, 5.04, 3.77, '#374957');
    f.solid(x, 16.07, 6.6, 3.77, 5);
    for (let i = 0; i < 2; i++) {
      const target = targets[i % targets.length],
        u = x + (i ? 1 : -1) * 1.56;
      S.box(u, 0, 14.13, 2.48, 3.03, 0.18, metal);
      S.box(u, 0, 14, 0.039, 3, 0.1, black);
      for (const side of [-1, 1]) S.box(u + side * 1.25, 0, 13.986, 0.083, 3.08, 0.12, '#e6e1cd');
      L.face(u, 3.22, 13.948, 2.75, 0.78, Math.PI, atlas.label(target.stop, place.color));
      a.lifts.push({ x: u, z: 13.32, y: level, target });
    }
    L.face(x, 4.12, 14.14, 5.8, 0.71, Math.PI, atlas.label('ELEVATOR   ↕', place.color));
    S.box(x, 0, 14, 0.29, 2.24, 0.11, black);
    L.box(x, 1.33, 13.934, 0.14, 0.22, 0.05, '#ffda81');
  }
}
