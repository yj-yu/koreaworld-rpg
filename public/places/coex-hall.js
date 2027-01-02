// The glass doors of the COEX exhibition hall (scripts/blender/station_coex.py, shopfront and entrance): one can walk in to a fair.
//   The room is fetched and built only when a door is opened and freed when one leaves. Hours and fair are estimates.
import { doorVisit } from './expo-door.js';
import { sheet, shapes } from './shapes.js';
/** World x, z, 1.3 m in front of each pair of doors that shopfront() in the script draws. Work them out again when its list changes */
export const DOORS = [
  [7155.5, 6240.0],
  [7177.6, 6231.2],
  [7199.6, 6222.3],
  [7243.8, 6204.6],
  [7288.0, 6186.8],
  [7310.1, 6177.9],
  [7313.4, 6158.8],
  [7277.2, 6068.6],
  [7086.7, 6112.4],
  [7095.8, 6134.9],
  [7104.9, 6157.5],
  [7113.9, 6180.0],
  [7132.0, 6225.1],
];
/** The wide entrances under the big canopies: south and east */
export const GATES = [
  [7225.4, 6212.7],
  [7319.8, 6110.1],
];
/** Doors at the foot of the Trade Tower lead to offices */
export const OFFICE = [
  [7335.8, 6207.3],
  [7318.4, 6209.6],
  [7295.1, 6219.0],
];

function entryBands(K) {
  const T = K.THREE,
    S = shapes(T);
  const map = sheet(T, 1024, 256, (g) => {
    g.fillStyle = '#182d49';
    g.fillRect(0, 0, 1024, 256);
    g.fillStyle = '#f5f8ff';
    g.font = 'bold 150px Arial';
    g.fillText('COEX', 38, 174);
    g.fillStyle = '#f4aa4e';
    g.fillRect(518, 48, 4, 148);
    g.fillStyle = '#f5f8ff';
    g.font = 'bold 64px sans-serif';
    g.fillText('전시장', 570, 113);
    g.font = 'bold 40px Arial';
    g.fillText('EXHIBITION HALLS', 572, 178);
  });
  // Follow the two entrance frames in station_coex.py. Extend their recessed
  // sill below the uneven paving along the south side.
  for (const [x, z, yaw, w, base] of [
    [-38, 42, 0, 18, -0.35],
    [85.8, -16, Math.PI / 2, 13, -4.82],
  ]) {
    S.move(x, base, z, yaw);
    S.box(0, 4.2, 1.62, 6.86, 1.72, 0.29, '#152439');
    S.face(0, 4.23, 1.78, 6.72, 1.66, 0, [0.01, 0.034, 0.99, 0.99]);
    S.box(0, -3.1, 0.15, w + 0.85, 2.72, 0.18, '#253d50');
    S.box(0, -0.5, 0.27, w, 0.109, 0.09, '#9aa4ad');
    const n = Math.round(w / 3.8);
    for (let j = 0; j <= n * 2; j++) S.box(w * (j / (2 * n) - 0.5), -3, 0.27, 0.096, 2.62, 0.09, '#8c99a7');
    for (const side of [-1, 1]) S.box(side * (w / 2 + 0.21), -3, 0.28, 0.5, 2.18, 0.64, '#818d99');
  }
  const mesh = S.mesh(new T.MeshBasicMaterial({ map, vertexColors: true }), 'coex-entrances');
  mesh.rotation.y = 0.382;
  mesh.castShadow = mesh.receiveShadow = false;
  return K.add(mesh);
}

export function create(K) {
  const doors = [
    ...DOORS.map(([x, z]) => ({ x, z, r: 2.6, entry: z < 6140 ? 'B' : 'A' })),
    ...GATES.map(([x, z], i) => ({
      x,
      z,
      r: 7,
      entry: i ? 'B' : 'A',
      auto: 5.4,
      yaw: 0.382 + (i ? Math.PI / 2 : 0),
    })),
  ];
  const visit = doorVisit(K, 'coex', doors, '코엑스 전시장 들어가기');
  const office = OFFICE.map(([x, z]) => ({
    x,
    z,
    r: 2.4,
    icon: '🏢',
    label: '트레이드타워 로비 문',
    run: () => K.toast('사무실 층이라 출입증이 있어야 들어갈 수 있어요'),
  }));
  let mesh;
  return {
    ...visit,
    get busy() { return visit.busy; },
    tick() {
      const m = K.g.landmarks?.get?.('coex');
      if (m?.nearLoaded) {
        mesh ??= entryBands(K);
        mesh.position.set(m.x, m.y, m.z);
        mesh.visible = true;
      } else if (mesh) mesh.visible = false;
      visit.tick();
    },
    near(x, z, out) {
      visit.near(x, z, out);
      for (const q of office) K.prompt(out, q);
    },
  };
}
