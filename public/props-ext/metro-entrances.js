// [BLDG-B] Regional metro entrances (Busan, Daegu, Gwangju, Daejeon): the Seoul entrance canopy (public/data/subway-meta.json geo.canopy
// and geo.glass, the boxes src/subway.js builds its canopies from) at the regional subway entrances in public/props-ext/regional-metro.json
// (scripts/bake-regional-subway.mjs, OpenStreetMap ODbL; direction and estimated entrances flagged there). Out of the bundle, loaded by
// sign-extras.js with the other props. Entrances within 900 m of the player, one canopy mesh and one glass mesh (2 draw calls, regional only).
// The stair mouth of each placed canopy (model -z, as Seoul) goes to scene.userData.mx with mxV raised, for the citizens going in and out
// (public/npc/regional-crowd.js createMetroFlow).
const R = 900, MOUTH = 2.6;
export function createMetroEntrances({ THREE }, scene, heightAt) {
  let D = null, G = null, can = null, gl = null, key = '', dead = 0, lp = null;
  const base = new URL('.', import.meta.url).href;
  Promise.all([fetch(base + 'regional-metro.json').then(r => r.json()), fetch(new URL('data/subway-meta.json', document.baseURI)).then(r => r.json())])
    .then(([d, m]) => { if (dead) return; D = d; G = m.geo; if (lp) api.update(lp[0], lp[1]); }, e => console.warn('[metro-entrances] off', e.message));
  // boxes [w, h, d, x, y, z, hex, rx, ry, rz] merged into one vertex-coloured geometry (subway.js mBoxes without the addons import)
  const boxes = specs => {
    const P = [], N = [], C = [], c = new THREE.Color();
    for (const [w, h, d, x, y, z, hex, rx, ry, rz] of specs) {
      const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z);
      c.setHex(hex ?? 0xffffff); const n = g.attributes.position.count;
      P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < n; i++) C.push(c.r, c.g, c.b); g.dispose();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.computeBoundingSphere(); return g;
  };
  const build = n => {
    can = new THREE.InstancedMesh(boxes(G.canopy), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .3 }), n);
    gl = new THREE.InstancedMesh(boxes(G.glass), new THREE.MeshStandardMaterial({ color: 0x627788, roughness: .16, metalness: .36, transparent: true, opacity: .44, depthWrite: false, side: THREE.DoubleSide }), n);
    can.name = 'regional-metro-entrances'; gl.name = 'regional-metro-glass'; can.receiveShadow = true;
    for (const m of [can, gl]) { m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
  };
  const M = new THREE.Matrix4();
  const api = {
    update(px, pz) {
      lp = [px, pz]; if (!D || dead) return;
      const k = Math.round(px / 300) + ',' + Math.round(pz / 300); if (k === key) return; key = k;
      const sel = [];
      for (const e of D.e) if ((e[1] - px) ** 2 + (e[2] - pz) ** 2 < R * R) sel.push(e);
      if (!can) build(Math.max(64, sel.length));
      if (sel.length > can.instanceMatrix.count) sel.length = can.instanceMatrix.count;
      const mx = [];
      sel.forEach(([si, x, z, yd, ref, est], i) => {
        const y = yd * Math.PI / 180, sy = Math.sin(y), cy = Math.cos(y), h = Math.min(heightAt(x, z), heightAt(x - sy * MOUTH, z - cy * MOUTH));
        M.makeRotationY(y).setPosition(x, h, z); can.setMatrixAt(i, M); gl.setMatrixAt(i, M);
        mx.push({ x, z, yaw: y, mx: x - sy * MOUTH, mz: z - cy * MOUTH, y: h, name: D.s[si]?.[0] || '', ref: ref || '', est: !!est });
      });
      for (const m of [can, gl]) { m.count = sel.length; m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); m.visible = sel.length > 0; }
      scene.userData.mx = mx; scene.userData.mxV = (scene.userData.mxV | 0) + 1;
    },
    get count() { return can?.count | 0; },
    dispose() { dead = 1; for (const m of [can, gl]) if (m) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } scene.userData.mx = []; scene.userData.mxV = (scene.userData.mxV | 0) + 1; },
  };
  // sign-extras calls update only when the props are rebuilt (chunk commits or 140 m of movement); a player standing still after the
  // last rebuild got no canopies (headless probe at Seomyeon). Also look at the player once a second (cheap: returns unless the 300 m cell changed)
  const iv = setInterval(() => { const p = globalThis.__game?.st?.pos; if (p && !dead) api.update(p.x, p.z); }, 1000);
  const dispose0 = api.dispose; api.dispose = () => { clearInterval(iv); dispose0(); };
  return api;
}
