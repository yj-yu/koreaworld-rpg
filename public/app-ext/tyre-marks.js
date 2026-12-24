// 번들 밖 모듈(public/app-ext/fleet.js 가 부름): 미끄러진 타이어가 마른 포장에 남기는 검은 자국. 그리기 1번, 자국이 있을 때만.
// 바퀴마다 STEP m 에 한 칸씩 이어 붙이고 CAP 칸을 돌려 쓴다. LIFE 초 뒤부터 옅어진다(실제로는 며칠 남지만 줄였다). 폭과 짙기는 추정.
export const CAP = 480, STEP = .22, LIFE = 45;
export function createTyreMarks(THREE, scene) {
  const pos = new Float32Array(CAP * 12), col = new Float32Array(CAP * 16), born = new Float32Array(CAP), dark = new Float32Array(CAP), ix = new Uint16Array(CAP * 6);
  for (let i = 0; i < CAP; i++) { const v = i * 4; ix.set([v, v + 1, v + 2, v + 1, v + 3, v + 2], i * 6); for (let k = 0; k < 4; k++) col.set([.012, .012, .013, 0], (v + k) * 4); }
  let mesh = null, next = 0, t = 0, fadeT = 0, alive = 0;
  const last = [null, null, null, null];
  function make() {
    const g = new THREE.BufferGeometry(), p = new THREE.BufferAttribute(pos, 3), c = new THREE.BufferAttribute(col, 4);
    p.setUsage(THREE.DynamicDrawUsage); c.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', p); g.setAttribute('color', c); g.setIndex(new THREE.BufferAttribute(ix, 1));
    mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    mesh.name = 'tyre-marks'; mesh.frustumCulled = false; mesh.renderOrder = 1; scene.add(mesh);
  }
  const sent = (name, from, n) => { const a = mesh.geometry.attributes[name]; a.addUpdateRange(from, n); a.needsUpdate = true; };
  return {
    get mesh() { return mesh; }, get alive() { return alive; },
    /** 바퀴 k(0..3)가 (x, y, z)에서 짙기 a(0..1)로 끌린다. a 가 0 이면 자국이 끊긴다 */
    drag(k, x, y, z, a, wide = .1) {
      if (!(a > .05)) { last[k] = null; return; }
      const L = last[k]; if (!L) { last[k] = { x, y, z, a: 0, nx: 0, nz: 0 }; return; }
      const dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz); if (d < STEP) return;
      if (d > 4) { last[k] = null; return; } // 순간이동
      if (!mesh) make();
      const nx = -dz / d * wide, nz = dx / d * wide, i = next, o = i * 12, had = L.nx || L.nz; next = (next + 1) % CAP;
      const px = had ? L.nx : nx, pz = had ? L.nz : nz;
      pos.set([L.x - px, L.y, L.z - pz, L.x + px, L.y, L.z + pz, x - nx, y, z - nz, x + nx, y, z + nz], o);
      col[i * 16 + 3] = col[i * 16 + 7] = L.a; col[i * 16 + 11] = col[i * 16 + 15] = a * .62;
      born[i] = t; dark[i] = 1; alive = Math.min(CAP, alive + 1); mesh.visible = true;
      sent('position', o, 12); sent('color', i * 16, 16);
      last[k] = { x, y, z, a: a * .62, nx, nz };
    },
    update(dt) {
      t += dt; if (!alive || (fadeT += dt) < .5) return;
      const f = Math.exp(-fadeT / 5); fadeT = 0; let n = 0, old = false;
      for (let i = 0; i < CAP; i++) if (dark[i]) {
        if (t - born[i] < LIFE) { n++; continue; }
        old = true; if ((dark[i] *= f) < .04) dark[i] = 0; else n++;
        for (let k = 3; k < 16; k += 4) col[i * 16 + k] = dark[i] ? col[i * 16 + k] * f : 0;
      }
      if (old) { const a = mesh.geometry.attributes.color; a.clearUpdateRanges(); a.needsUpdate = true; }
      alive = n; mesh.visible = n > 0;
    },
    dispose() { if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); mesh = null; } },
  };
}
