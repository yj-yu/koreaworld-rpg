// 주차장, 단지 입구 차단기 (public/data/lift-gates.json, scripts/fetch-overture-lift-gates.py): OSM barrier=lift_gate 자리.
// 번들 밖 모듈, sign-extras.js createTowerNames가 불러온다. 가장 가까운 청크 이면도로, 진입로(8 m 안, 등급 2 이상)를 가로질러
// 오른쪽 가장자리에 제어함을 두고 빨강, 흰 줄무늬 막대를 그 길 폭만큼 뻗는다. 모양은 흔한 주차 차단기를 본뜬 추정이다.
// AI 차가 다니는 등급 2 길과 플레이어가 10 m 안에 오면 막대를 올린다. 메시 1개, 플레이어 600 m 안.
const R2 = 3.6e5;

export function createLiftGates({ THREE }, scene, heightAt) {
  let D = null, key = '', mesh = null, dead = 0, lp = null, G0 = null;
  fetch(new URL('data/lift-gates.json', document.baseURI)).then(r => r.json()).then(j => { D = j.s; key = ''; if (lp) api.update(lp[0], lp[1]); }, () => {});
  const tick = setInterval(() => { const st = globalThis.__game?.st, P = st?.mode === 'drive' && st.car?.pos || st?.pos; if (P) api.update(P.x, P.z); }, 500);
  const clear = () => { if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh = null; } };
  // 자리마다 길 맞춤은 한 번만 (청크가 새로 들어오면 다시)
  const fit = (x, z, st) => {
    let r = null, bd = 8;
    for (const q of st?.roadSegsAround?.(x, z, 8) || []) {
      if (q.c < 2) continue;
      const dx = q.bx - q.ax, dz = q.bz - q.az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - q.ax) * dx + (z - q.az) * dz) / l2)), cx = q.ax + dx * t, cz = q.az + dz * t, d = Math.hypot(cx - x, cz - z), l = Math.sqrt(l2);
      if (d < bd) { bd = d; r = { x: cx, z: cz, dx: dx / l, dz: dz / l, w: q.w, c: q.c }; }
    }
    return r;
  };
  const api = {
    update(px, pz) {
      lp = [px, pz];
      if (!D || dead) return;
      const G = globalThis.__game, st = G?.streamer, cc = st?.committedCount || 0;
      if (G0 !== cc >> 2) { G0 = cc >> 2; api.cache = new Map(); }
      const near = [], fits = [];
      for (let i = 0; i < D.length; i += 2) {
        const x = D[i], z = D[i + 1];
        if ((x - px) ** 2 + (z - pz) ** 2 > R2) continue;
        let r = api.cache.get(i);
        if (r === undefined) api.cache.set(i, r = fit(x, z, st));
        if (!r) continue;
        const open = r.c === 2 || (r.x - px) ** 2 + (r.z - pz) ** 2 < 100;
        fits.push(r, open); near.push(i, +open);
      }
      const k = near.join(',');
      if (k === key) return;
      key = k;
      const SP = [], SC = [], SI = [];
      // 축 (ax, ay, az) 반길이 hl 을 가진 상자, 나머지 두 축 반두께 hw
      const box = (cx, cy, cz, ax, ay, az, hl, hw, c) => {
        let bx = -az, bz = ax, bl = Math.hypot(bx, bz) || 1; bx /= bl; bz /= bl;
        const ux = ay * bz, uy = az * bx - ax * bz, uz = -ay * bx, o = SP.length / 3;
        for (const s of [-1, 1]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { SP.push(cx + ax * s * hl + bx * a * hw + ux * b * hw, cy + ay * s * hl + uy * b * hw, cz + az * s * hl + bz * a * hw + uz * b * hw); SC.push(...c); }
        SI.push(o, o + 2, o + 1, o, o + 3, o + 2, o + 4, o + 5, o + 6, o + 4, o + 6, o + 7);
        for (let q = 0; q < 4; q++) { const a = o + q, b = o + (q + 1) % 4; SI.push(a, b, b + 4, a, b + 4, a + 4); }
      };
      const RED = [.82, .08, .06], WHITE = [.95, .95, .94], BOX = [.86, .66, .08], GREY = [.42, .43, .45];
      for (let n = 0; n < fits.length; n += 2) {
        const r = fits[n], open = fits[n + 1];
        const ax = -r.dz, az = r.dx, half = Math.min(4.5, (r.w || 5) / 2), g0 = heightAt(r.x, r.z), gy = G?.surfaceAt?.(r.x, r.z, g0 + 2) ?? g0;
        // 오른쪽(진행 방향 기준) 가장자리에 제어함, 받침대
        const bx = r.x + ax * (half + .35), bz = r.z + az * (half + .35);
        box(bx, gy + .5, bz, 0, 1, 0, .55, .2, BOX);
        box(bx, gy + .02, bz, 0, 1, 0, .04, .32, GREY);
        // 막대: 제어함 위에서 길 건너편으로. 열리면 거의 세운다
        const L = half * 2 + .2, ca = open ? .17 : 1, sa = open ? .985 : 0, dx = -ax * ca, dy = sa, dz = -az * ca;
        const n6 = Math.max(4, Math.round(L / .6)), seg = L / n6;
        for (let i = 0; i < n6; i++) { const t = seg * (i + .5); box(bx + dx * t, gy + .95 + dy * t, bz + dz * t, dx, dy, dz, seg / 2, .045, i % 2 ? WHITE : RED); }
      }
      clear();
      if (!SP.length) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(SC, 3));
      g.setIndex(SI); g.computeVertexNormals();
      mesh = Object.assign(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, side: THREE.DoubleSide })), { name: 'lift-gates' });
      scene.add(mesh);
    },
    cache: new Map(),
    dispose() { dead = 1; clearInterval(tick); clear(); D = null; },
  };
  return api;
}
