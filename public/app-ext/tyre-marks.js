// 번들 밖 모듈(public/app-ext/fleet.js 가 부름): 미끄러진 타이어가 마른 포장에 남기는 검은 자국. 그리기 1번, 자국이 있을 때만.
// 바퀴마다 STEP m 에 한 칸씩 이어 붙이고 CAP 칸을 돌려 쓴다. LIFE 초 뒤부터 옅어진다(실제로는 며칠 남지만 줄였다). 폭과 짙기는 추정.
// 곧게 끌리면 접지면의 홈 자리가 옅은 줄로 남고 양 어깨가 짙다. 옆으로 밀리면 비스듬한 줄무늬가 된다. 무늬의 모양과 짙기도 추정.
export const CAP = 480, STEP = .22, LIFE = 45;
const SIZE = 64, REACH = 1.6, DARK = .85; // 무늬 한 장의 점 수(왼쪽 절반은 곧은 자국, 오른쪽 절반은 옆으로 밀린 자국)와 그 한 장이 덮는 길이(m)
/** 자국 무늬의 짙기 0..1. x 는 자국을 가로질러 0..1, y 는 자국을 따라 0..1(끝과 처음이 이어진다) */
export function treadAt(x, y, side) {
  const e = Math.min(x, 1 - x), s = Math.min(1, Math.max(0, e / .09)), edge = s * s * (3 - 2 * s), T = Math.PI * 2;
  const uneven = .5 + .2 * Math.sin(T * (y + x * 1.7)) + .18 * Math.sin(T * (3 * y - x * 2.3) + 1.3) + .12 * Math.sin(T * (7 * y + x * 5.1) + 4);
  if (side) { // 줄의 굵기와 짙기가 고르지 않게 세 가지 간격을 섞는다
    const q = y + x * .13, line = .5 + .2 * Math.sin(T * 11 * q) + .17 * Math.sin(T * 17 * q + 2) + .13 * Math.sin(T * 6 * q + 5);
    return edge * (.5 + .27 * line + .23 * uneven);
  }
  const groove = Math.max(0, ...[.24, .41, .59, .76].map(g => 1 - Math.abs(x - g) / .035)), shoulder = Math.max(0, 1 - e / .2);
  const fine = .5 + .5 * Math.sin(x * 97 + 2 * Math.sin(x * 31)); // 아스팔트 알갱이가 긁어 놓은 가는 줄
  return edge * Math.min(1, .5 + .24 * shoulder + .14 * fine + .22 * uneven) * (1 - .72 * groove);
}
function tread(THREE) {
  const d = new Uint8Array(SIZE * SIZE * 4).fill(255), h = SIZE / 2;
  for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) d[(j * SIZE + i) * 4 + 3] = 255 * treadAt((i % h + .5) / h, j / SIZE, i >= h);
  const t = new THREE.DataTexture(d, SIZE, SIZE);
  t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
export function createTyreMarks(THREE, scene) {
  const pos = new Float32Array(CAP * 12), col = new Float32Array(CAP * 16), uv = new Float32Array(CAP * 8), born = new Float32Array(CAP), dark = new Float32Array(CAP), ix = new Uint16Array(CAP * 6);
  for (let i = 0; i < CAP; i++) { const v = i * 4; ix.set([v, v + 1, v + 2, v + 1, v + 3, v + 2], i * 6); for (let k = 0; k < 4; k++) col.set([.012, .012, .013, 0], (v + k) * 4); }
  let mesh = null, next = 0, t = 0, fadeT = 0, alive = 0;
  // Keep the original blending order across the ring seam. Empty slots
  // between two runs stay transparent until the older run expires.
  let first = CAP, end = 0;
  const last = [null, null, null, null];
  function make() {
    const g = new THREE.BufferGeometry(), p = new THREE.BufferAttribute(pos, 3), c = new THREE.BufferAttribute(col, 4), w = new THREE.BufferAttribute(uv, 2);
    p.setUsage(THREE.DynamicDrawUsage); c.setUsage(THREE.DynamicDrawUsage); w.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', p); g.setAttribute('color', c); g.setAttribute('uv', w); g.setIndex(new THREE.BufferAttribute(ix, 1));
    mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tread(THREE), vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    mesh.name = 'tyre-marks'; mesh.frustumCulled = false; mesh.renderOrder = 1; scene.add(mesh);
  }
  const sent = (name, from, n) => { const a = mesh.geometry.attributes[name]; a.addUpdateRange(from, n); a.needsUpdate = true; };
  return {
    get mesh() { return mesh; }, get alive() { return alive; },
    /** 바퀴 k(0..3)가 (x, y, z)에서 짙기 a(0..1)로 끌린다. a 가 0 이면 자국이 끊긴다. (hx, hz)는 바퀴가 보는 쪽 */
    drag(k, x, y, z, a, wide = .1, hx = 0, hz = 0) {
      if (!(a > .05)) { last[k] = null; return; }
      const L = last[k]; if (!L) { last[k] = { x, y, z, a: 0, nx: 0, nz: 0, v: 0 }; return; }
      const dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz); if (d < STEP) return;
      if (d > 4) { last[k] = null; return; } // 순간이동
      if (!mesh) make();
      const nx = -dz / d * wide, nz = dx / d * wide, i = next, o = i * 12, had = L.nx || L.nz; next = (next + 1) % CAP;
      const px = had ? L.nx : nx, pz = had ? L.nz : nz;
      pos.set([L.x - px, L.y, L.z - pz, L.x + px, L.y, L.z + pz, x - nx, y, z - nz, x + nx, y, z + nz], o);
      const side = (hx || hz) && Math.abs(dx * hx + dz * hz) < d * .94 ? .5 : 0, v = L.v % 1, to = v + d / REACH; // 20도 넘게 틀어져 밀리면 옆 자국
      uv.set([side, v, side + .5, v, side, to, side + .5, to], i * 8);
      col[i * 16 + 3] = col[i * 16 + 7] = L.a; col[i * 16 + 11] = col[i * 16 + 15] = a * DARK;
      born[i] = t; dark[i] = 1; alive = Math.min(CAP, alive + 1); mesh.visible = true;
      first = Math.min(first, i); end = Math.max(end, i + 1);
      mesh.geometry.setDrawRange(first * 6, (end - first) * 6);
      sent('position', o, 12); sent('color', i * 16, 16); sent('uv', i * 8, 8);
      last[k] = { x, y, z, a: a * DARK, nx, nz, v: to };
    },
    update(dt) {
      t += dt; if (!alive || (fadeT += dt) < .5) return;
      const f = Math.exp(-fadeT / 5); fadeT = 0; let n = 0, from = CAP, to = 0;
      for (let i = first; i < end; i++) if (dark[i]) {
        if (t - born[i] < LIFE) { n++; continue; }
        from = Math.min(from, i); to = i + 1;
        if ((dark[i] *= f) < .04) dark[i] = 0; else n++;
        for (let k = 3; k < 16; k += 4) col[i * 16 + k] = dark[i] ? col[i * 16 + k] * f : 0;
      }
      if (to) {
        // Include newly cleared slots and keep writes from any skipped draw.
        sent('color', from * 16, (to - from) * 16);
        while (first < end && !dark[first]) first++;
        while (end > first && !dark[end - 1]) end--;
        mesh.geometry.setDrawRange(first * 6, (end - first) * 6);
        if (!n) { first = CAP; end = 0; }
      }
      alive = n; mesh.visible = n > 0;
    },
    dispose() { if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.map.dispose(); mesh.material.dispose(); mesh = null; } },
  };
}
