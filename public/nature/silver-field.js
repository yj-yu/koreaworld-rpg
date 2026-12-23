// The silvergrass field on top of Haneul Park: upright cards of one grass picture, one draw call, no shadow, at most 8,000 cards (16,000 triangles)
//   and only within 300 m of the field. Cells come from public/data/nature/silver-field.json (scripts/nature/silver-field.mjs).
// Season, after the city's notes (mediahub.seoul.go.kr/archives/2016809): the straw now stands through winter and is cut in March, new leaves
//   shoot in April, plumes open in mid September. ESTIMATES: height of 1.7 to 2.3 m (reported only as taller than a person), dates to the day, colours.
import { hash } from './kit.js';
const { hypot, sin, cos, min, max, PI, floor } = Math, AREA = [-8160, -150, 260], MAXN = 8000;
/** { h: height 0..1, green: 0..1, plume: 0..1 } on day d of the year (0 = 1 January) */
export function silverSeason(d) {
  const r = (a, b) => max(0, min(1, (d - a) / (b - a))); // 74: 15 March, 95: early April, 200: 20 July, 258: 15 September, 285: 12 October
  if (d < 74) return { h: .92, green: 0, plume: .7 };
  return { h: d < 95 ? .1 : .1 + .9 * r(95, 200), green: d < 95 ? 0 : r(95, 115) * (1 - .55 * r(255, 295)) * (1 - r(295, 325)), plume: r(255, 285) * (1 - .3 * r(330, 364)) };
}
export const cells = d => { const s = atob(d.bits), o = []; for (let i = 0; i < d.nx * d.nz; i++) if (s.charCodeAt(i >> 3) >> (i & 7) & 1) o.push(i); return o; };
// 4 m of standing grass, 2.1 m high, that repeats sideways
function picture(sea) {
  const W = 1024, Hh = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const g = cv.getContext('2d', { willReadFrequently: true }); let k = 0; const r = () => hash(++k, 77);
  const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rgb = (c, l) => `rgb(${c.map(v => min(255, v * l) | 0).join()})`, leaf = mixc([172, 152, 112], [104, 128, 56], sea.green), stem = mixc([184, 163, 122], [132, 146, 74], sea.green), hair = mixc([198, 188, 168], [196, 170, 158], sea.green);
  const each = f => { for (const o of [-W, 0, W]) { g.save(); g.translate(o, 0); f(); g.restore(); } };
  for (let i = 0; i < 1500; i++) { // leaves, the back ones darker and first
    const x = r() * W, t = i / 1500, h = (70 + 120 * r()) * (1 - .15 * t), dx = (r() - .5) * 90, w = 1.3 + 1.5 * r(), l = (.42 + .5 * t) * (.8 + .4 * r()), gr = g.createLinearGradient(0, Hh, 0, Hh - h); gr.addColorStop(0, rgb(leaf, l * .42)); gr.addColorStop(.6, rgb(leaf, l)); gr.addColorStop(1, rgb(leaf, l * 1.12));
    each(() => { g.fillStyle = gr; g.beginPath(); g.moveTo(x - w, Hh); g.quadraticCurveTo(x + dx * .1 - w, Hh - h * .75, x + dx, Hh - h + Math.abs(dx) * .3); g.quadraticCurveTo(x + dx * .1 + w, Hh - h * .7, x + w, Hh); g.fill(); });
  }
  for (let i = 0; i < 190; i++) { // flower stems; a plume is a fan of thin silky threads that all hang to one side
    const x = r() * W, h = 165 + 78 * r(), dx = (r() - .35) * 34, l = .68 + .42 * r(), on = r() < sea.plume, k0 = 20 + 14 * r(), q = [...Array(26)].map(() => [r(), r()]); if (sea.plume < .05 && r() < .8) continue;
    each(() => { g.strokeStyle = rgb(stem, l * .85); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, Hh); g.quadraticCurveTo(x, Hh - h * .6, x + dx, Hh - h); g.stroke(); if (!on) return;
      q.forEach(([a, b], j) => { const t = j / 26, px = x + dx - t * dx * .4, py = Hh - h + t * k0 * .6, len = (.5 + .5 * a) * k0 * (1 - .45 * t); g.strokeStyle = rgb(hair, l * (.8 + .4 * b)); g.lineWidth = 1.05; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + (dx < 0 ? -1 : 1) * len * .3, py - len * .3, px + (dx < 0 ? -1 : 1) * (len * (.25 + .4 * b)), py + len * .75); g.stroke(); }); });
  }
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 420; i++) { const x = r() * W, k = 4 + 16 * r() ** 2, w = 2 + 4 * r(); each(() => { g.beginPath(); g.moveTo(x - w, Hh + 1); g.lineTo(x, Hh - k); g.lineTo(x + w, Hh + 1); g.fill(); }); }
  const img = g.getImageData(0, 0, W, Hh), d = img.data, m = leaf.map(v => v * .7); for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = m[0]; d[i + 1] = m[1]; d[i + 2] = m[2]; } // clear pixels keep the leaf colour, so mipmaps grow no dark rim
  img.leaf = leaf.map((v, i) => v * .55 + hair[i] * .4 * sea.plume + v * .3 * (1 - sea.plume)); return img;
}
export function createSilver(env, scene) {
  const { THREE } = env; let mesh = null, top = null, tex = null, D = null, C = null, Y = null, yn = 0, state = 0, lx = 1e9, lz = 1e9, dead = 0;
  const U = { uSilT: { value: 0 }, uSilFill: { value: new THREE.Color(0) } };
  function build() {
    const n9 = new Date(Date.now() + 324e5), q = new URLSearchParams(globalThis.location?.search || '').get('season'), day = { spring: 110, blossom: 100, summer: 210, autumn: 290, bare: 355, winter: 355 }[q] ?? floor((n9 - Date.UTC(n9.getUTCFullYear(), 0, 1)) / 864e5), sea = silverSeason(day), img = picture(sea);
    tex = new THREE.DataTexture(new Uint8Array(img.data.buffer), 1024, 256, THREE.RGBAFormat); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = 4; tex.needsUpdate = true;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, .995, 1, .995, 1, .01, 0, .01], 2)); geo.setIndex([0, 1, 2, 0, 2, 3]);
    const mat = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide, alphaTest: .42 });
    mat.onBeforeCompile = s => { // width of the card picks its piece of the picture; tops sway; both faces are lit from above
      Object.assign(s.uniforms, U);
      s.vertexShader = 'uniform float uSilT;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.x = uv.x * length(instanceMatrix[0].xyz) / 4. + fract(instanceMatrix[3].x * .37 + instanceMatrix[3].z * .73);')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat silA = uSilT * 1.3 + instanceMatrix[3].x * .22 + instanceMatrix[3].z * .13;\ntransformed.z += position.y * position.y * (.09 * sin(silA) + .05 * sin(silA * 2.7));');
      s.fragmentShader = 'uniform vec3 uSilFill;\n' + s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * min(uSilFill / .17, vec3(1.));')
        .replace('#include <alphatest_fragment>', 'vec2 silP = fwidth(vMapUv * vec2(1024., 256.)); diffuseColor.a *= 1. + .3 * max(0., .5 * log2(max(dot(silP, silP), 1.)));\n#include <alphatest_fragment>');
    };
    mat.customProgramCacheKey = () => 'silver-field-1';
    mesh = new THREE.InstancedMesh(geo, mat, MAXN); mesh.instanceColor = new mesh.instanceMatrix.constructor(new Float32Array(MAXN * 3), 3); mesh.name = 'silver-field'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true; mesh.count = 0; mesh.userData.h = sea.h; mesh.userData.leaf = img.leaf;
    mesh.onBeforeRender = () => { U.uSilT.value = performance.now() / 1000 % 1e4; };
  }
  // seen from above (stairs of the lookout, sky suit) the gaps between the cards are closed by the straw canopy: the field's cells as one draped sheet
  function canopy() {
    const { nx, nz, x0, z0 } = D, on = new Uint8Array(nx * nz), y = new Map(), px = new Uint8Array(nx * nz * 4), G4 = 4, P = [], Q = [], N = [], I = [], id = new Map(), leaf = mesh.userData.leaf;
    C.forEach((c, i) => { on[c] = 1; const k = floor(c / nx / G4) * 1e3 + floor(c % nx / G4); y.set(k, max(y.get(k) ?? -1e9, Y[i])); });
    for (let c = 0; c < nx * nz; c++) { const v = .72 + .34 * hash(c, 3) + .12 * sin(c % nx * .23) * cos(floor(c / nx) * .19); for (let j = 0; j < 3; j++) px[c * 4 + j] = min(255, leaf[j] * v); px[c * 4 + 3] = on[c] * 255; }
    const at = (a, b) => { const k = b * 1e3 + a; if (!id.has(k)) { let h = -1e9; for (const [u, v] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) h = max(h, y.get((b + v) * 1e3 + a + u) ?? -1e9); id.set(k, P.length / 3); P.push(x0 + a * G4 * 2, h + mesh.userData.h * 1.2, z0 + b * G4 * 2); Q.push(a * G4 / nx, b * G4 / nz); N.push(0, 1, 0); } return id.get(k); };
    for (const k of y.keys()) { const b = floor(k / 1e3), a = k % 1e3, q = [at(a, b), at(a, b + 1), at(a + 1, b + 1), at(a + 1, b)]; I.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
    const t = new THREE.DataTexture(px, nx, nz, THREE.RGBAFormat), geo = new THREE.BufferGeometry(); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    for (const [n, a, k] of [['position', P, 3], ['normal', N, 3], ['uv', Q, 2]]) geo.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); geo.setIndex(I); geo.computeBoundingSphere();
    const mat = new THREE.MeshLambertMaterial({ map: t, alphaTest: .5, emissiveMap: t, emissive: new THREE.Color(0) });
    mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{ vec2 q = vMapUv * vec2(${nx}., ${nz}.) * 9.; for (int i = 0; i < 2; i++) { vec2 f = fract(q), c = floor(q); f = f * f * (3. - 2. * f); // tufts, 0.2 and 0.7 m, fading out with distance
#define SH(o) fract(sin(dot(c + o, vec2(12.9898, 78.233))) * 43758.5453)
float n = mix(mix(SH(vec2(0.)), SH(vec2(1., 0.)), f.x), mix(SH(vec2(0., 1.)), SH(vec2(1.)), f.x), f.y); diffuseColor.rgb *= mix(1., .5 + n, clamp(1.6 - 1.6 * length(fwidth(q)), 0., 1.)); q *= .31; } }`); };
    mat.customProgramCacheKey = () => 'silver-canopy-1'; top = new THREE.Mesh(geo, mat); top.name = 'silver-canopy'; top.receiveShadow = true; top.visible = false;
  }
  // nested levels: a wide card in every fourth cell at any distance, one in every cell within 48 m, three more within 13 m, so nothing vanishes on the way in
  function fill(px, pz) {
    const low = env.low, far = low ? 130 : 290, mid = low ? 28 : 48, near = low ? 8 : 13, A = mesh.instanceMatrix.array, K = mesh.instanceColor.array, S = [], cap = low ? 3000 : MAXN; let n = 0;
    for (let i = 0; i < C.length; i++) { const c = C[i], a = c % D.nx, b = floor(c / D.nx), x = D.x0 + a * 2 + 1, z = D.z0 + b * 2 + 1, d = hypot(x - px, z - pz), wide = !(a & 1 || b & 1); if (d < (wide ? far : mid)) S.push([d, i, x, z, wide, a, b]); }
    S.sort((p, q) => p[0] - q[0]);
    for (const [d, i, x, z, wide, a, b] of S) for (let e = 0, E = d < near ? 4 : 1; e < E && n < cap; e++, n++) {
      const h = j => hash(a * 7 + e, b * 5, j), t = h(1) * PI, w = e ? 1.3 + .4 * h(2) : wide ? 3.3 + .6 * h(2) : 2.3 + .5 * h(2), y = mesh.userData.h * (1.85 + .4 * h(3) + .22 * sin(x * .06) * cos(z * .05)), o = n * 16, v = .84 + .3 * h(6) + .07 * sin(x * .11 + z * .07);
      A.fill(0, o, o + 16); A[o] = cos(t) * w; A[o + 2] = -sin(t) * w; A[o + 5] = y; A[o + 8] = sin(t); A[o + 10] = cos(t); A[o + 12] = x + (h(4) - .5) * (e ? 1.7 : .7); A[o + 13] = Y[i] - .06; A[o + 14] = z + (h(5) - .5) * (e ? 1.7 : .7); A[o + 15] = 1;
      K[n * 3] = v; K[n * 3 + 1] = v * (.97 + .05 * h(7)); K[n * 3 + 2] = v * (.9 + .16 * h(8));
    }
    mesh.count = n; for (const q of [mesh.instanceMatrix, mesh.instanceColor]) { q.clearUpdateRanges(); q.addUpdateRange(0, n * q.itemSize); q.needsUpdate = true; }
  }
  return {
    get mesh() { return mesh; },
    /** called twice a second with the player's place, ready(s): ground and roads round s are there */
    tick(px, pz, ready, lamp) {
      const d = hypot(px - AREA[0], pz - AREA[1]) - AREA[2];
      if (d > 300) { if (mesh?.parent) { mesh.removeFromParent(); top.removeFromParent(); } return; }
      if (!state) { state = 1; env.json('nature/silver-field.json').then(j => { D = j; C = cells(j); Y = new Float32Array(C.length); state = 2; }, () => {}); }
      if (state === 2 && ready({ x: AREA[0], z: AREA[1], r: 250 })) { // ground heights, 4 ms at a time
        for (const t0 = performance.now(); yn < C.length && performance.now() - t0 < 4;) for (let k = 0; k < 50 && yn < C.length; k++, yn++) { const c = C[yn], x = D.x0 + c % D.nx * 2 + 1, z = D.z0 + floor(c / D.nx) * 2 + 1, H = env.H; Y[yn] = Math.abs(H(x + 6, z) - H(x - 6, z)) + Math.abs(H(x, z + 6) - H(x, z - 6)) > 7 ? -1e4 : H(x, z); } // no grass on a cliff
        if (yn >= C.length) { state = 3; const k = C.map((c, i) => [c, Y[i]]).filter(q => q[1] > -1e3 && q[1] < 9e3), m = k.map(q => q[1]).sort((a, b) => a - b)[k.length >> 1], v = k.filter(q => Math.abs(q[1] - m) < 25); C = v.map(q => q[0]); Y = Float32Array.from(v, q => q[1]); build(); canopy(); }
      }
      if (state !== 3 || dead) return; if (lamp) { U.uSilFill.value.copy(lamp); top.material.emissive.setRGB(min(lamp.r / .17, 1), min(lamp.g / .17, 1), min(lamp.b / .17, 1)); }
      if (!mesh.parent || hypot(px - lx, pz - lz) > 4) { lx = px; lz = pz; fill(px, pz); scene.add(mesh, top); }
      const c = globalThis.__game?.camera?.position; top.visible = !!c && c.y > env.H(c.x, c.z) + 5 && mesh.userData.h > .4;
    },
    dispose() { dead = 1; if (mesh) { for (const m of [top, mesh]) m.removeFromParent(); top.material.map.dispose(); top.material.dispose(); top.geometry.dispose(); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose(); } tex?.dispose(); },
  };
}
