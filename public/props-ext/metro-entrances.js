// [BLDG-B] Regional metro entrances (Busan, Daegu, Gwangju, Daejeon): the Seoul entrance canopy (public/data/subway-meta.json geo.canopy
// and geo.glass, the boxes src/subway.js builds its canopies from) at the regional subway entrances in public/props-ext/regional-metro.json
// (scripts/bake-regional-subway.mjs, OpenStreetMap ODbL; direction and estimated entrances flagged there). Out of the bundle, loaded by
// sign-extras.js with the other props. Entrances within 900 m of the player, one canopy mesh and one glass mesh (2 draw calls, regional only).
// The stair mouth of each placed canopy (model -z, as Seoul) goes to scene.userData.mx with mxV raised, for the citizens going in and out
// (public/npc/regional-crowd.js createMetroFlow).
import { cullToView } from './view-cull.js';
import { restCanvas } from '../lib/canvas-rest.js';
import { wearProp } from '../app-ext/prop-wear.js';

const R = 900, MOUTH = 2.6;
// [BLDG-B] exit number signs: a generic square plate (navy, yellow number, small 출구 / EXIT; no operator mark) standing on the canopy's
// front beam above the stair mouth, facing out and back, for entrances whose OSM ref is a plain number 1 to SIGN_N. Numbers from OSM
// (ODbL); entrances without one (estimated, or a lift) get no plate. One merged mesh rebuilt with the canopies (1 draw call, regional
// only); the numbers are drawn once into an 8 x 4 atlas of 128 px cells. Plate SIGN_S m square, bottom on the beam top (y 2.9), its two
// faces 2 cm apart just in front of the beam (z -3.05 and -3.03; the beam's front face is at -3.0).
export const SIGN_N = 32, SIGN_S = 0.72, SIGN_Y = 2.9, SIGN_Z = -3.05, SIGN_ZB = -3.03;
export const signNo = ref => (/^[1-9]\d?$/.test(String(ref ?? '')) && +ref <= SIGN_N ? +ref : 0);
// atlas cell of number k (1 to SIGN_N): [u0, v0, u1, v1]
export const signUV = k => { const c = (k - 1) % 8, r = Math.floor((k - 1) / 8); return [c / 8, 1 - (r + 1) / 4, (c + 1) / 8, 1 - r / 4]; };
export function drawSignAtlas(cv) {
  cv.width = 1024; cv.height = 512; const g = cv.getContext('2d'); if (!g) return false;
  for (let k = 1; k <= SIGN_N; k++) {
    const x = ((k - 1) % 8) * 128, y = Math.floor((k - 1) / 8) * 128;
    g.fillStyle = '#0b1f3a'; g.fillRect(x, y, 128, 128);
    g.strokeStyle = '#f5c400'; g.lineWidth = 6; g.strokeRect(x + 5, y + 5, 118, 118);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff'; g.font = '700 17px sans-serif'; g.fillText('출구', x + 64, y + 24);
    g.fillStyle = '#f5c400'; g.font = '900 ' + (k > 9 ? 58 : 68) + 'px sans-serif'; g.fillText(String(k), x + 64, y + 68);
    g.fillStyle = '#ffffff'; g.font = '700 14px sans-serif'; g.fillText('EXIT', x + 64, y + 108);
  }
  return true;
}
// sign quads for placed entrances [{ x, z, yaw, y, n }]: positions relative to (ox, oz) (the mesh stands there: float32 keeps mm
// precision 200 km out), normals, uvs (front facing the mouth side -z, back facing +z)
export function signQuads(list, ox = 0, oz = 0) {
  const P = [], N = [], U = [], h = SIGN_S / 2;
  for (const { x, z, yaw, y, n } of list) {
    const c = Math.cos(yaw), s = Math.sin(yaw), w = (lx, ly, lz) => [x - ox + lx * c + lz * s, y + ly, z - oz - lx * s + lz * c];
    const [u0, v0, u1, v1] = signUV(n);
    for (const [lz, nz] of [[SIGN_Z, -1], [SIGN_ZB, 1]]) {
      // seen from its side, the left edge is +x for the front (facing -z) and -x for the back
      const L = nz < 0 ? h : -h, Rr = -L, a = w(L, SIGN_Y, lz), b = w(Rr, SIGN_Y, lz), cc = w(Rr, SIGN_Y + SIGN_S, lz), d = w(L, SIGN_Y + SIGN_S, lz);
      P.push(...a, ...b, ...cc, ...a, ...cc, ...d);
      const nx = nz * s, nzz = nz * c; for (let i = 0; i < 6; i++) N.push(nx, 0, nzz);
      U.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    }
  }
  return { P, N, U };
}
// subway.js replaces these marker colours in its shader: the band in the colour of the line, and the lamp strip. Here they are plain
// parts: brushed metal (the line colour is not in the data) and a pale lamp cover.
const PLAIN = { 0xff00ff: 0x8b9499, 0x00ff00: 0xe6e2d2 };
// The file is in city order, with the mall exits appended. Index runs
// rather than regrouping entries: order also decides ties at the stairs.
function exitRuns(data) {
  const runs = [];
  let run;
  for (let i = 0; i < data.e.length; i++) {
    const e = data.e[i], city = data.s[e[0]]?.[4], x = e[1], z = e[2];
    if (!run || run.city !== city) {
      run = { city, begin: i, end: i, left: x, right: x, top: z, bottom: z };
      runs.push(run);
    }
    run.end = i + 1;
    run.left = Math.min(run.left, x - R);
    run.right = Math.max(run.right, x + R);
    run.top = Math.min(run.top, z - R);
    run.bottom = Math.max(run.bottom, z + R);
  }
  return runs;
}

export function createMetroEntrances({ THREE }, scene, heightAt) {
  let D = null, runs, G = null, can = null, gl = null, key = '', dead = 0, lp = null, sg = null;
  const base = new URL('.', import.meta.url).href;
  // [BLDG-B] + the underground mall exits of mall-exits.json (scripts/bake-mall-exits.mjs, ESTIMATED; station -1, no number plate),
  //   the same canopy and stair mouth, so the citizens come up and go down there too; without the file, the station exits only
  Promise.all([fetch(base + 'regional-metro.json').then(r => r.json()), fetch(new URL('data/subway-meta.json', document.baseURI)).then(r => r.json()), fetch(base + 'mall-exits.json').then(r => (r.ok ? r.json() : null), () => null)])
    .then(([d, m, ml]) => { if (dead) return; D = ml?.e?.length ? { ...d, e: [...d.e, ...ml.e] } : d; runs = exitRuns(D); G = m.geo; scene.userData.metroData = d; if (lp) api.update(lp[0], lp[1]); }, e => console.warn('[metro-entrances] off', e.message));
  // boxes [w, h, d, x, y, z, hex, rx, ry, rz] merged into one vertex-coloured geometry (subway.js mBoxes without the addons import)
  const boxes = specs => {
    // Each box shares the same faces. Keep Float32 rounding per transform.
    const box = new THREE.BoxGeometry().toNonIndexed();
    const unit = box.attributes.position.array.slice(), normals = box.attributes.normal.array.slice();
    const P = new Float32Array(specs.length * unit.length), N = new Float32Array(P.length);
    const C = new Float32Array(P.length), c = new THREE.Color();
    let offset = 0;
    for (const [w, h, d, x, y, z, hex, rx, ry, rz] of specs) {
      const pos = box.attributes.position.array;
      box.attributes.normal.array.set(normals);
      c.setHex(PLAIN[hex] ?? hex ?? 0xffffff);
      for (let i = 0; i < unit.length; i += 3) {
        pos[i] = unit[i] * w; pos[i + 1] = unit[i + 1] * h; pos[i + 2] = unit[i + 2] * d;
        c.toArray(C, offset + i);
      }
      if (rx) box.rotateX(rx);
      if (ry) box.rotateY(ry);
      if (rz) box.rotateZ(rz);
      box.translate(x, y, z);
      P.set(pos, offset);
      N.set(box.attributes.normal.array, offset);
      offset += unit.length;
    }
    box.dispose();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.computeBoundingSphere(); return g;
  };
  const views = [];
  const build = n => {
    can = new THREE.InstancedMesh(boxes(G.canopy), wearProp(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .3 }), { amount: .8, rust: false }), n);
    gl = new THREE.InstancedMesh(boxes(G.glass), new THREE.MeshStandardMaterial({ color: 0x627788, roughness: .16, metalness: .36, transparent: true, opacity: .44, depthWrite: false, side: THREE.DoubleSide }), n);
    can.name = 'regional-metro-entrances'; gl.name = 'regional-metro-glass'; can.receiveShadow = true;
    for (const m of [can, gl]) {
      m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m);
      // Rotation and translation only. Include the offset from the stair
      // origin so every corner of the sloping canopy stays inside.
      const sphere = m.geometry.boundingSphere, r = sphere.radius + sphere.center.length() + .1;
      views.push(cullToView(scene, m, { few: 8, count: () => m.count, boxOf(i, b) {
        const a = m.instanceMatrix.array, o = i * 16 + 12;
        for (let k = 0; k < 3; k++) { b[k] = a[o + k] - r; b[k + 3] = a[o + k] + r; }
      } }));
    }
  };
  const M = new THREE.Matrix4();
  // exit number plates of the placed canopies (one mesh; skipped where no canvas, e.g. headless)
  const signs = mx => {
    if (sg === null) {
      const cv = globalThis.document?.createElement?.('canvas'); sg = false;
      if (cv && drawSignAtlas(cv)) {
        const t = restCanvas(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
        sg = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.5 }));
        sg.name = 'regional-metro-exit-signs'; sg.frustumCulled = true; scene.add(sg);
      }
    }
    if (!sg) return;
    const ox = Math.round(mx[0]?.x || 0), oz = Math.round(mx[0]?.z || 0), q = signQuads(mx.map(m => ({ x: m.x, z: m.z, yaw: m.yaw, y: m.y, n: signNo(m.ref) })).filter(m => m.n), ox, oz);
    sg.position.set(ox, 0, oz); sg.updateMatrixWorld();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(q.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.U, 2));
    g.computeBoundingSphere(); sg.geometry.dispose(); sg.geometry = g; sg.visible = q.P.length > 0;
  };
  const api = {
    update(px, pz) {
      lp = [px, pz]; if (!D || dead) return;
      const k = Math.round(px / 300) + ',' + Math.round(pz / 300); if (k === key) return; key = k;
      const sel = [];
      for (const run of runs) {
        if (px < run.left || px > run.right || pz < run.top || pz > run.bottom) continue;
        for (let i = run.begin; i < run.end; i++) {
          const e = D.e[i];
          if ((e[1] - px) ** 2 + (e[2] - pz) ** 2 < R * R) sel.push(e);
        }
      }
      // Keep the station list for travel. Only the first departure from
      // a populated cell needs to clear the previous meshes and mouths.
      if (!sel.length && can?.count === 0) return;
      if (!can) build(Math.max(64, sel.length));
      if (sel.length > can.instanceMatrix.count) sel.length = can.instanceMatrix.count;
      const mx = [];
      sel.forEach(([si, x, z, yd, ref, est], i) => {
        const y = yd * Math.PI / 180, sy = Math.sin(y), cy = Math.cos(y), h = Math.min(heightAt(x, z), heightAt(x - sy * MOUTH, z - cy * MOUTH));
        M.makeRotationY(y).setPosition(x, h, z); can.setMatrixAt(i, M); gl.setMatrixAt(i, M);
        mx.push({ x, z, yaw: y, mx: x - sy * MOUTH, mz: z - cy * MOUTH, y: h, name: D.s[si]?.[0] || '', city: D.s[si]?.[4], ref: ref || '', est: !!est });
      });
      for (const m of [can, gl]) { m.count = sel.length; m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); m.visible = sel.length > 0; }
      for (const view of views) view.changed();
      signs(mx);
      scene.userData.mx = mx; scene.userData.mxV = (scene.userData.mxV | 0) + 1;
    },
    get count() { return can?.count | 0; },
    get signs() { return sg || null; },
    dispose() { dead = 1; for (const view of views) view.dispose(); if (sg) { scene.remove(sg); sg.geometry.dispose(); sg.material.map.dispose(); sg.material.dispose(); } for (const m of [can, gl]) if (m) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } delete scene.userData.metroData; scene.userData.mx = []; scene.userData.mxV = (scene.userData.mxV | 0) + 1; },
  };
  // sign-extras calls update only when the props are rebuilt (chunk commits or 140 m of movement); a player standing still after the
  // last rebuild got no canopies (headless probe at Seomyeon). Also look at the player once a second (cheap: returns unless the 300 m cell changed)
  const iv = setInterval(() => { const p = globalThis.__game?.st?.pos; if (p && !dead) api.update(p.x, p.z); }, 1000);
  const dispose0 = api.dispose; api.dispose = () => { clearInterval(iv); dispose0(); };
  return api;
}
