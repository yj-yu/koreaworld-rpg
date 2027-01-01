// 주차장 입구 표지 (public/data/parking-entrances.json, scripts/fetch-overture-parking-entrances.py): OSM amenity=parking_entrance 자리.
// 번들 밖 모듈, sign-extras.js createTowerNames가 불러온다. 가장 가까운 청크 도로(25 m 안)를 보고, 점이 길 밖이면 그 자리에 길 쪽을 보게,
// 진입로 위면 길 오른쪽 가장자리에 세운다. 파란 네모 "P"와 아래 "입구", "출구", "출입구" 판을 앞뒤 양면으로 그린다(어느 쪽에서 와도 보이게).
// 이름에 입구, 출구가 없으면 출입구. 판 모양, 크기, 자리는 흔한 주차장 안내 표지를 본뜬 추정이다. 메시 2개, 플레이어 500 m 안.
const R2 = 2.5e5, Y = 2.5, WORD = ['출입구', '입구', '출구'];

// 플레이어 가까이의 표지 D = [x, z, 종류, ...]를 배열들에 담는다. words: 나중에 파란 글자로 쓸 말. 서울 밖 자리는 road-furniture.js가 같은 모양으로 부른다
export function entranceShapes({ atlas, line }, G, heightAt, D, px, pz, { SP, SC, SI, P, U, I, words }) {
  const uv = [0, 0, 0, 0];
  const BLUE = [.05, .25, .62], WHITE = [.95, .95, .94], GREY = [.55, .56, .57];
  // 판: 중심 (cx, y, cz), 가로축 (rx, rz), 법선 (nx, nz), 반폭 hw, 반높이 hh, 두께 앞뒤 f
  const quad = (cx, y, cz, rx, rz, nx, nz, f, hw, hh, c) => {
    const o = SP.length / 3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { SP.push(cx + rx * a * hw + nx * f, y + b * hh, cz + rz * a * hw + nz * f); SC.push(...c); }
    SI.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  const post = (cx, cz, y0, h) => {
    const o = SP.length / 3, r = .045;
    for (const y of [y0, y0 + h]) for (const [a, b] of [[-r, -r], [r, -r], [r, r], [-r, r]]) { SP.push(cx + a, y, cz + b); SC.push(...GREY); }
    for (let q = 0; q < 4; q++) { const a = o + q, b = o + (q + 1) % 4; SI.push(a, b, b + 4, a, b + 4, a + 4); }
  };
  for (let i = 0; i < D.length; i += 3) {
    const x = D[i], z = D[i + 1], kind = D[i + 2];
    if ((x - px) ** 2 + (z - pz) ** 2 > R2) continue;
    let r = null, bd = 25;
    for (const q of G.streamer.roadSegsAround(x, z, 25) || []) {
      const dx = q.bx - q.ax, dz = q.bz - q.az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - q.ax) * dx + (z - q.az) * dz) / l2)), cx = q.ax + dx * t, cz = q.az + dz * t, d = Math.hypot(cx - x, cz - z), l = Math.sqrt(l2);
      if (d < bd) { bd = d; r = { x: cx, z: cz, dx: dx / l, dz: dz / l, w: q.w || 5, d }; }
    }
    if (!r) continue;
    let cx = x, cz = z, nx, nz;
    if (r.d > r.w / 2 + .5) { nx = (r.x - x) / r.d; nz = (r.z - z) / r.d; }
    else { const off = Math.min(6, r.w / 2) + .6; cx = r.x - r.dz * off; cz = r.z + r.dx * off; nx = r.dz; nz = -r.dx; }
    const g0 = heightAt(cx, cz), gy = G?.surfaceAt?.(cx, cz, g0 + 2) ?? g0, y = gy + Y, rx = nz, rz = -nx;
    post(cx, cz, gy - .3, Y + .7);
    for (const s of [1, -1]) {
      const fx = nx * s, fz = nz * s, ax = rx * s, az = rz * s;
      quad(cx, y + .3, cz, ax, az, fx, fz, .06, .3, .3, BLUE);
      quad(cx, y - .2, cz, ax, az, fx, fz, .06, .3, .14, WHITE);
      line(atlas, uv, P, U, I, 'P', cx + fx * .075, cz + fz * .075, fx, fz, .16, y + .08, .44);
      words.push([WORD[kind] || WORD[0], cx + fx * .075, cz + fz * .075, fx, fz, .24, y - .29, .18]);
    }
  }
}

export function createParkingEntrances({ atlas, line, legendMesh, THREE }, scene, heightAt) {
  let D = null, key = '', meshes = [], dead = 0, lp = null;
  const uv = [0, 0, 0, 0];
  fetch(new URL('data/parking-entrances.json', document.baseURI)).then(r => r.json()).then(j => { D = j.s; key = ''; if (lp) api.update(lp[0], lp[1]); }, () => {});
  const tick = setInterval(() => { const st = globalThis.__game?.st, P = st?.mode === 'drive' && st.car?.pos || st?.pos; if (P) api.update(P.x, P.z); }, 1000);
  const clear = () => { for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); } meshes = []; };
  const api = {
    update(px, pz) {
      lp = [px, pz];
      const G = globalThis.__game, st = G?.streamer;
      if (!D || dead || !st?.roadSegsAround) return;
      const k = Math.round(px / 120) + ',' + Math.round(pz / 120) + ',' + Math.round((st.committedCount || 0) / 4);
      if (k === key) return;
      key = k;
      const SP = [], SC = [], SI = [], P = [], U = [], I = [], words = [];
      entranceShapes({ atlas, line }, G, heightAt, D, px, pz, { SP, SC, SI, P, U, I, words });
      clear();
      if (!SP.length) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(SC, 3));
      g.setIndex(SI); g.computeVertexNormals();
      meshes = [Object.assign(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .1, side: THREE.DoubleSide })), { name: 'parking-entrance-plates' })];
      if (P.length) { // the white letters first, then the blue words, in one mesh
        const n = P.length / 3; for (const w of words) line(atlas, uv, P, U, I, ...w);
        const m = legendMesh(atlas, P, U, I, 'parking-entrance-text', [.97, .97, .95], .25), { color, aSgEm } = m.geometry.attributes;
        for (let i = n; i < color.count; i++) { color.setXYZ(i, .05, .22, .6); aSgEm.setX(i, 0); }
        meshes.push(m);
      }
      for (const m of meshes) scene.add(m);
    },
    dispose() { dead = 1; clearInterval(tick); clear(); D = null; },
  };
  return api;
}
