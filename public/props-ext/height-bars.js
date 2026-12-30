// 높이 제한 막대 (public/data/height-bars.json, scripts/fetch-overture-height-bars.py): OSM barrier=height_restrictor의 자리와 제한 높이(maxheight).
// 번들 밖 모듈, sign-extras.js createTowerNames가 불러온다. 막대는 가장 가까운 청크 이면도로,진입로(8 m 안)를 가로질러 그 폭 + 양쪽 0.5 m로 놓는다.
// 노랑,검정 줄무늬 막대와 가운데 높이 표지(흰 원판 빨간 테두리, "3.9m")의 모양은 한국 높이 제한 시설을 본뜬 추정이다.
// 판,기둥 메시 1개 + 글자 메시 1개, 플레이어 800 m 안.
// 높이 제한은 고가 아래 길에 많아서 바닥은 지면 2 m 위 아래의 표면(surfaceAt의 curY)으로 잡는다
const R2 = 6.4e5;

// 플레이어 가까이의 막대 D = [[x, z, 높이 m], ...]를 배열들에 담는다. 서울 밖 자리는 road-furniture.js가 같은 모양으로 부른다
export function barShapes({ atlas, line }, G, heightAt, D, px, pz, { SP, SC, SI, P, U, I }) {
  const uv = [0, 0, 0, 0];
  // 길이 축 (ax, az) 반길이 hl, 두께 축 (-az, ax) 반두께 hw, 높이 y0..y0+h
  const box = (cx, cz, ax, az, hl, hw, y0, h, c) => {
    const bx = -az, bz = ax, o = SP.length / 3;
    for (const y of [y0, y0 + h]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { SP.push(cx + ax * a * hl + bx * b * hw, y, cz + az * a * hl + bz * b * hw); SC.push(...c); }
    SI.push(o + 4, o + 6, o + 5, o + 4, o + 7, o + 6, o, o + 1, o + 2, o, o + 2, o + 3);
    for (let q = 0; q < 4; q++) { const a = o + q, b = o + (q + 1) % 4; SI.push(a, b, b + 4, a, b + 4, a + 4); }
  };
  // 원판(법선 (nx, nz) 쪽 면), 반지름 r
  const disc = (cx, y, cz, rx, rz, r, c) => {
    const o = SP.length / 3; SP.push(cx, y, cz); SC.push(...c);
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; SP.push(cx + rx * Math.cos(a) * r, y + Math.sin(a) * r, cz + rz * Math.cos(a) * r); SC.push(...c); }
    for (let i = 0; i < 20; i++) SI.push(o, o + 1 + i, o + 1 + (i + 1) % 20);
  };
  const YEL = [.95, .72, .04], BLK = [.06, .06, .07], GREY = [.5, .51, .52], WHITE = [.95, .95, .94], RED = [.8, .06, .05];
  for (const [x, z, h] of D) {
    if ((x - px) ** 2 + (z - pz) ** 2 > R2) continue;
    // OSM 막대는 그 길 위의 점이라 8 m 안 길만 본다. 간선(등급 0, 1)은 고가 아래를 지나는 큰길이 잡히기 쉬워 빼고, 이면도로,진입로 중 가장 가까운 것
    let r = null, bd = 8;
    for (const q of G?.streamer?.roadSegsAround?.(x, z, 8) || []) {
      if (q.c < 2) continue;
      const dx = q.bx - q.ax, dz = q.bz - q.az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - q.ax) * dx + (z - q.az) * dz) / l2)), cx = q.ax + dx * t, cz = q.az + dz * t, d = Math.hypot(cx - x, cz - z), l = Math.sqrt(l2);
      if (d < bd) { bd = d; r = { x: cx, z: cz, dx: dx / l, dz: dz / l, w: q.w }; }
    }
    if (!r) continue;
    const ax = -r.dz, az = r.dx, half = Math.min(9, (r.w || 6) / 2 + .5), g0 = heightAt(r.x, r.z), gy = G?.surfaceAt?.(r.x, r.z, g0 + 2) ?? g0, top = gy + h + .05;
    for (const s of [-1, 1]) box(r.x + ax * s * (half + .1), r.z + az * s * (half + .1), ax, az, .1, .1, gy - .3, h + .65, GREY);
    // 줄무늬 막대(0.5 m 마디)
    const n = Math.max(2, Math.round(half * 2 / .5)), seg = half * 2 / n;
    for (let i = 0; i < n; i++) { const t = -half + seg * (i + .5); box(r.x + ax * t, r.z + az * t, ax, az, seg / 2, .09, top, .26, i % 2 ? BLK : YEL); }
    // 양쪽 면 가운데 높이 표지
    for (const s of [-1, 1]) {
      const nx = r.dx * s, nz = r.dz * s, cx = r.x + nx * .12, cz = r.z + nz * .12, y = top + .13;
      disc(cx, y, cz, ax, az, .42, RED); disc(cx + nx * .01, y, cz + nz * .01, ax, az, .34, WHITE);
      line(atlas, uv, P, U, I, h + 'm', cx + nx * .02, cz + nz * .02, nx, nz, .27, y - .12, .24);
    }
  }
}

export function createHeightBars({ atlas, line, legendMesh, THREE }, scene, heightAt) {
  let D = null, key = '', meshes = [], dead = 0, lp = null;
  fetch(new URL('data/height-bars.json', document.baseURI)).then(r => r.json()).then(j => { D = j.s; key = ''; if (lp) api.update(lp[0], lp[1]); }, () => {});
  const tick = setInterval(() => { const P = globalThis.__game?.st?.pos; if (P) api.update(P.x, P.z); }, 1000);
  const clear = () => { for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); } meshes = []; };
  const api = {
    update(px, pz) {
      lp = [px, pz];
      if (!D || dead) return;
      const G = globalThis.__game, st = G?.streamer, k = Math.round(px / 150) + ',' + Math.round(pz / 150) + ',' + Math.round((st?.committedCount || 0) / 4);
      if (k === key) return;
      key = k;
      const SP = [], SC = [], SI = [], P = [], U = [], I = [];
      barShapes({ atlas, line }, G, heightAt, D, px, pz, { SP, SC, SI, P, U, I });
      clear();
      if (!SP.length) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(SC, 3));
      g.setIndex(SI); g.computeVertexNormals();
      meshes = [Object.assign(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .1, side: THREE.DoubleSide })), { name: 'height-bar-frames' })];
      if (P.length) meshes.push(legendMesh(atlas, P, U, I, 'height-bar-text', [.05, .05, .06], 0));
      for (const m of meshes) scene.add(m);
    },
    dispose() { dead = 1; clearInterval(tick); clear(); D = null; },
  };
  return api;
}
