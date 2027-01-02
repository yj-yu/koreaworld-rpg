import { doorVisit } from './expo-door.js';
import { shapes, sheet } from './shapes.js';

// Local frames from scripts/gen-goyang-kintex.mjs. All five pairs of doors
// in each bay share a lintel, including the centre entrance of building 2.
export function gates(second) {
  const yaw = second ? -Math.PI / 6 : Math.PI / 3;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const rows = second
    ? [
        [-151.5, 132, 8],
        [-86.5, 132, 7],
        [2, 35, 6],
        [90.5, 132, 10],
        [155.5, 132, 9],
      ]
    : Array.from({ length: 5 }, (_, i) => [-119.5 + i * 61, 143 - 9 * i, 5 - i]);
  return rows.map(([u, v, entry]) => ({
    u,
    v,
    yaw,
    entry: String(entry),
    r: 8.3,
    auto: 7.3,
    x: (second ? -20840 : -20497) + c * u + s * (v + 1.3),
    z: (second ? -10899 : -11387) - s * u + c * (v + 1.3),
  }));
}

function facade(K, doors, second) {
  const T = K.THREE,
    S = shapes(T),
    ranges = [];
  const map = sheet(T, 1024, 1024, (g) => {
    for (let i = 0; i < 5; i++) {
      const y = i * 172;
      g.fillStyle = '#1d364e';
      g.fillRect(0, y, 1024, 172);
      g.fillStyle = '#ed6b34';
      g.fillRect(0, y, 215, 172);
      g.textAlign = 'center';
      g.fillStyle = '#fff';
      g.font = 'bold 154px Arial';
      g.fillText(doors[i].entry, 108, y + 141);
      g.font = 'bold 90px Arial';
      g.fillText('KINTEX', 600, y + 99);
      g.font = 'bold 43px sans-serif';
      g.fillText('전시장 입구 / ENTRANCE', 610, y + 152);
    }
    const panes = g.createLinearGradient(0, 860, 0, 1019);
    ['#4c778b', '#638495', '#d1e3e9', '#798993', '#16374e', '#264556', '#7592a2'].forEach((c, i) =>
      panes.addColorStop(i / 6, c),
    );
    g.fillStyle = panes;
    g.fillRect(0, 860, 1024, 158);
    for (let i = 0; i < 18; i++) {
      const x = i * 61,
        h = 23 + ((i * 31) % 27);
      g.fillStyle = '#14344577';
      g.fillRect(x, 963 - h, 53, h);
      g.fillStyle = '#eaf9ff60';
      for (let k = 1; k < h; k += 5) g.fillRect(x + 2, 963 - h + k, 49, 1);
    }
  });
  const material = new T.MeshBasicMaterial({ vertexColors: true, map });
  for (const [j, { u, v }] of doors.entries()) {
    // The GLB has one foundation. Its frontages meet the pavement at different heights.
    const start = S.vertices;
    S.move(0, 0, 0.42);
    S.box(u, 4.13, v + 0.63, 15.2, 2.2, 0.24, '#112a40');
    S.face(u, 4.21, v + 0.77, 10, 2.02, 0, [0, 1 - (j * 172 + 170) / 1024, 1, 1 - (j * 172 + 2) / 1024]);
    for (let i = -2; i <= 2; i++) {
      const dx = u + i * 3;
      S.box(dx, -0.5, v + 0.71, 2.91, 4.28, 0.08, '#466779');
      S.face(dx, 0, v + 0.756, 2.9, 3.76, 0, [i * 0.196 + 0.404, 0.011, i * 0.196 + 0.591, 0.156]);
      S.box(dx, 0, v + 0.79, 0.058, 3.76, 0.08, '#c2d6df');
      S.box(dx, 1.04, v + 0.83, 2.9, 0.135, 0.05, '#afc3c9');
      S.box(dx, 3.52, v + 0.82, 2.9, 0.11, 0.07, '#fff6c2');
      for (const s of [-1, 1]) {
        S.box(dx + s * 1.44, 0, v + 0.79, 0.072, 3.78, 0.08, '#d8dedb');
        S.box(dx + s * 0.22, 0.79, v + 0.91, 0.035, 1.06, 0.04, '#f8f4e9');
      }
    }
    ranges.push({ start, end: S.vertices, offset: 0 });
  }
  S.move(0, 0, 0);
  const span = second ? 65 : 61;
  for (const { u, v } of doors) {
    if (v <= 40) continue;
    for (let x = u - span / 2 + 4; x < u + span / 2; x += 9) S.tube(x, -6, v + 5, 0.285, 0.285, 6.08, '#aab7be', 8);
  }
  const mesh = S.mesh(material, 'kintex-entrances');
  mesh.rotation.y = doors[0].yaw;
  mesh.castShadow = mesh.receiveShadow = false;
  K.add(mesh);

  // Only the doors follow the pavement. Keep the columns on the foundation
  // and use the original heights so successive terrain updates never drift.
  const p = mesh.geometry.attributes.position;
  const base = Float32Array.from({ length: ranges.at(-1).end }, (_, i) => p.getY(i));
  function fit() {
    let changed = false;
    for (const [i, { x, z }] of doors.entries()) {
      const range = ranges[i];
      const offset = K.ground(x, z) - mesh.position.y;
      if (offset === range.offset) continue;
      for (let k = range.start; k < range.end; k++) p.setY(k, base[k] + offset);
      range.offset = offset;
      changed = true;
    }
    if (changed) {
      p.needsUpdate = true;
      mesh.geometry.computeBoundingSphere();
    }
  }
  return { mesh, fit };
}

export function center(K, second) {
  const doors = gates(second),
    id = second ? 'goyang-kintex-2' : 'goyang-kintex-1';
  const visit = doorVisit(
    K,
    second ? 'k2' : 'k1',
    doors,
    second ? '킨텍스 제2전시장 들어가기' : '킨텍스 제1전시장 들어가기',
  );
  let front,
    refresh = 0;
  return {
    ...visit,
    get busy() { return visit.busy; },
    tick(dt) {
      const m = K.g.landmarks?.get?.(id);
      if (m?.nearLoaded) {
        front ??= facade(K, doors, second);
        const { mesh } = front;
        mesh.visible = true;
        if (mesh.position.y !== m.y) refresh = 0;
        mesh.position.set(m.x, m.y, m.z);
        // The pavement can stream in after the landmark.
        if ((refresh -= dt || 0) <= 0) {
          refresh = 0.5;
          front.fit();
        }
      } else if (front) {
        front.mesh.visible = false;
        refresh = 0;
      }
      visit.tick();
    },
  };
}
export function create(K) {
  return center(K, false);
}
