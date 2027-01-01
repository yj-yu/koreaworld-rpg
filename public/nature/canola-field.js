// The canola fields by Gwangchigi beach, yellow in the middle of winter with Seongsan Ilchulbong behind them: upright cards of one picture, one draw call,
//   no shadow, at most 6,000 cards (12,000 triangles), only within 400 m of the field.
// Place: OpenStreetMap viewpoints 'Canola Flower Field' beside the car park (ODbL). Sown in autumn for visitors, the fields round Seongsan flower from
//   about the new year to April. ESTIMATED: the outline of the plot, plant height, dates to the day, colours.
import { cropDay } from '../lib/jeju-calendar.js';
import { hash } from './kit.js';
import { CANOLA, inCanola } from './jeju-ground.js';
const { hypot, sin, cos, min, max, PI, floor } = Math, MAXN = 6000, S = 1.25;
/** { h: height 0..1, bloom: 0..1 } on day d of the year (0 = 1 January) */
export function canolaSeason(d) {
  const r = (a, b) => max(0, min(1, (d - a) / (b - a))); // 105: mid April, 145: late May, cut; 285: mid October, sown; 340: early December
  if (d > 145 && d < 285) return { h: 0, bloom: 0 };
  return d >= 285 ? { h: .15 + .85 * r(285, 345), bloom: r(325, 350) } : { h: 1, bloom: 1 - r(105, 130) };
}
/** Card places [x, z, wide] on a grid of S metres, every fourth one is a wide card for the distance */
export function cells() { const o = [], [x0, z0, x1, z1] = CANOLA.box; for (let j = 0; z0 + j * S < z1; j++) for (let i = 0; x0 + i * S < x1; i++) { const x = x0 + (i + .5) * S, z = z0 + (j + .5) * S; if (inCanola(x, z)) o.push([x, z, !(i & 1 || j & 1)]); } return o; }
// 2.4 m of the crop, 1.2 m high, that repeats sideways
function picture(sea) {
  const W = 512, Hh = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const g = cv.getContext('2d', { willReadFrequently: true }); let k = 0; const r = () => hash(++k, 91), each = f => { for (const o of [-W, 0, W]) { g.save(); g.translate(o, 0); f(); g.restore(); } };
  for (let i = 0; i < 260; i++) { const x = r() * W, y = Hh - 130 * r(), l = .5 + .5 * r() * (1 - (y - Hh + 130) / 260), a = (r() - .5) * 2.4, s = 13 + 17 * r(); each(() => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${104 * l | 0},${150 * l | 0},${72 * l | 0})`; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-s * .5, -s * .7, 0, -s * 1.5); g.quadraticCurveTo(s * .5, -s * .7, 0, 0); g.fill(); g.restore(); }); }
  for (let i = 0; i < 74; i++) {
    const x = r() * W, h = 150 + 82 * r(), dx = (r() - .5) * 26, l = .7 + .35 * r(); each(() => { g.strokeStyle = `rgb(${104 * l | 0},${138 * l | 0},${62 * l | 0})`; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, Hh); g.quadraticCurveTo(x, Hh - h * .6, x + dx, Hh - h); g.stroke(); });
    for (let b = 0; b < 4; b++) { const u = b ? .74 + .2 * r() : 1, bx = x + dx * u + (b ? (r() - .5) * 44 : 0), by = Hh - h * u - (b ? 10 * r() : 0); each(() => { g.strokeStyle = `rgb(${110 * l | 0},${146 * l | 0},${60 * l | 0})`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x + dx * u * .8, Hh - h * u * .84); g.lineTo(bx, by); g.stroke(); });
      for (let f = 0; f < 30; f++) { const a = r() * 6.3, q = 13 * r() ** .6, fx = bx + cos(a) * q, fy = by + sin(a) * q * .8 + 3, on = r() < sea.bloom, m = (.78 + .27 * r()) * (fy > by + 5 ? .82 : 1), z = 1.6 + 1.1 * r(); each(() => { g.fillStyle = on ? `rgb(${246 * m | 0},${206 * m | 0},${22 * m | 0})` : `rgb(${112 * m | 0},${150 * m | 0},${58 * m | 0})`; for (let p = 0; p < 4; p++) { g.beginPath(); g.arc(fx + cos(p * PI / 2 + a) * z * .7, fy + sin(p * PI / 2 + a) * z * .7, z * (on ? .8 : .4), 0, 7); g.fill(); } }); } }
  }
  const img = g.getImageData(0, 0, W, Hh), d = img.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { const y = floor(i / 4 / W), t = sea.bloom * max(0, 1 - y / 150); d[i] = 60 + 150 * t; d[i + 1] = 88 + 90 * t; d[i + 2] = 36 - 14 * t; } return img; // clear pixels keep a plant colour for the mipmaps
}
export function createCanola(env, scene) {
  const { THREE } = env, U = { uCanT: { value: 0 }, uCanFill: { value: new THREE.Color(0) } }; let dormant = false, mesh = null, tex = null, C = null, sea = null, lx = 1e9, lz = 1e9, lastDay;
  function build() {
    const img = picture(sea); tex = new THREE.DataTexture(new Uint8Array(img.data.buffer), 512, 256, THREE.RGBAFormat); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = 4; tex.needsUpdate = true;
    const geo = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', [-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3], ['normal', [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3], ['uv', [0, .995, 1, .995, 1, .01, 0, .01], 2]]) geo.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); geo.setIndex([0, 1, 2, 0, 2, 3]);
    const mat = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide, alphaTest: .4 });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = 'uniform float uCanT;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.x = uv.x * length(instanceMatrix[0].xyz) / 2.4 + fract(instanceMatrix[3].x * .37 + instanceMatrix[3].z * .73);')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat canA = uCanT * 1.5 + instanceMatrix[3].x * .3 + instanceMatrix[3].z * .17;\ntransformed.z += position.y * position.y * (.06 * sin(canA) + .03 * sin(canA * 2.7));');
      s.fragmentShader = 'uniform vec3 uCanFill;\n' + s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * min(uCanFill / .17, vec3(1.));')
        .replace('#include <alphatest_fragment>', 'vec2 canP = fwidth(vMapUv * vec2(512., 256.)); diffuseColor.a *= 1. + .3 * max(0., .5 * log2(max(dot(canP, canP), 1.)));\n#include <alphatest_fragment>');
    };
    mat.customProgramCacheKey = () => 'canola-field-1';
    mesh = new THREE.InstancedMesh(geo, mat, MAXN); mesh.instanceColor = new mesh.instanceMatrix.constructor(new Float32Array(MAXN * 3), 3); mesh.name = 'canola-field'; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.count = 0; mesh.onBeforeRender = () => { U.uCanT.value = performance.now() / 1000 % 1e4; };
  }
  // wide cards at any distance, one in every cell within 160 m, three more within 14 m, so nothing vanishes on the way in
  function fill(px, pz) {
    const A = mesh.instanceMatrix.array, K = mesh.instanceColor.array, L = []; let n = 0; for (const c of C) { const d = hypot(c[0] - px, c[1] - pz); if (c[2] || d < 160) L.push([d, c]); } L.sort((a, b) => a[0] - b[0]);
    for (const [d, c] of L) for (let e = 0, E = d < 14 ? 4 : 1; e < E && n < MAXN; e++, n++) {
      const [x, z, wide] = c, h = j => hash(x * 3.7 + e, z * 2.9, j), t = h(1) * PI, w = e ? .9 + .3 * h(2) : wide ? 2.1 + .5 * h(2) : 1.5 + .4 * h(2), y = sea.h * (.92 + .3 * h(3) + .08 * sin(x * .3) * cos(z * .23)), lean = (h(8) - .5) * 1.5, X = x + (h(4) - .5) * S, Z = z + (h(5) - .5) * S, o = n * 16, v = .86 + .22 * h(6) + .06 * sin(x * .19 + z * .13);
      A.fill(0, o, o + 16); A[o] = cos(t) * w; A[o + 2] = -sin(t) * w; A[o + 4] = sin(t) * lean * y; A[o + 5] = y; A[o + 6] = cos(t) * lean * y; A[o + 8] = sin(t); A[o + 10] = cos(t); A[o + 12] = X; A[o + 13] = env.H(X, Z) - .05; A[o + 14] = Z; A[o + 15] = 1; K[n * 3] = v; K[n * 3 + 1] = v; K[n * 3 + 2] = v * .95;
    }
    mesh.count = n; for (const q of [mesh.instanceMatrix, mesh.instanceColor]) { q.clearUpdateRanges(); q.addUpdateRange(0, n * q.itemSize); q.needsUpdate = true; }
  }
  return {
    get mesh() { return mesh; },
    tick(px, pz, ready, lamp) {
      if (pz < 43e4 && !mesh) return; const d = hypot(px - CANOLA.x, pz - CANOLA.z) - CANOLA.r; if (d > 400) { mesh?.removeFromParent(); return; }
      const day = cropDay();
      if (day !== lastDay) {
        const next = canolaSeason(day);
        dormant = !next.h;
        if (dormant) { mesh?.removeFromParent(); lastDay = day; return; }
        if (!mesh) {
          if (!ready(CANOLA)) return;
          C = cells().filter(c => env.cover(c[0], c[1]) !== 3 && env.free(c[0], c[1], .8));
          sea = next;
          build();
        } else {
          if (next.bloom !== sea.bloom) {
            tex.image.data.set(picture(next).data);
            tex.needsUpdate = true;
          }
          if (next.h !== sea.h) lx = 1e9;
          sea = next;
        }
        lastDay = day;
      }
      if (dormant) return;
      if (lamp) U.uCanFill.value.copy(lamp); if (!mesh.parent || lx === 1e9 || hypot(px - lx, pz - lz) > 3 && d < 60) { lx = px; lz = pz; fill(px, pz); if (!mesh.parent) scene.add(mesh); }
    },
    dispose() { if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose(); } tex?.dispose(); },
  };
}
