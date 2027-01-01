// Speed humps (과속방지턱) on Seoul alleys and school zone streets: a round topped hump about 3.6 m long and 10 cm high across the
//   carriageway, painted with yellow and white diagonal bands (the national road safety facility guideline shape and marking).
//   Where (estimates, the city's hump list is not in the project data):
//   - school zones (public/data/school-zones.json): every class 3 to 6 way inside a zone, one hump about every 40 m;
//   - other neighbourhood streets: class 5 ways at least 50 m long, about every 70 m with a 45 % chance per spot;
//   - outside Seoul, humps mapped in OpenStreetMap (road-furniture.js) stand where they are mapped and replace the estimates near them;
//   estimates never within 12 m of a way end (junctions), on bridges or decks, where the road surface is not drawn across the full width, or
//   on a painted crossing, or where the carriageway of a main road (class 0 to 2) covers an alley's line. The map data has such lines
//   along the riverside motor roads, and a hump lay across one of their lanes.
//   Drawing: one instanced mesh, a 9 by 3 cell curved strip, its ends run out to the gutter, whose stripes come from the shader (no texture), +1 draw call within R.
//   The player's vehicle rides over it (public/traffic-ext/humps.js, which repeats LEN and H); street cars and walkers pass through as before (simplification).
//   After dark it takes the same street light as the road's own paint, and snow lies on it as on the road (before, it was a black slab at
//   night and bare paint in a snowed up street).
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js).
import { uploadTransforms } from '../npc/instance-uploads.js';
import { watchZones, zonesNear } from '../lib/school-zones.js';
import { hash } from './alley-life.js';
import { inZone } from './school-zone.js';
import { mappedHumps, estimateStays } from './road-furniture-core.js';
import { groundFill, groundSnow, GROUND_NIGHT } from './road-covers.js';
const R = 260, MAX = 500, LEN = 3.6, H = .1;
// hump spots along one way: [[x, z, ux, uz]], u = way direction; zoneAt(x, z) true inside a school zone
export function humpSpots(w, zoneAt, seed) {
  const P = w.pts, out = [];
  if (w.bridge || w.ys || w.c < 3 || w.c > 6 || P.length < 2) return out;
  let L = 0; const cum = [0];
  for (let k = 1; k < P.length; k++) cum.push(L += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
  const at = s => { for (let k = 1; k < P.length; k++) if (s <= cum[k]) { const l = cum[k] - cum[k - 1] || 1, t = (s - cum[k - 1]) / l; return [P[k - 1][0] + (P[k][0] - P[k - 1][0]) * t, P[k - 1][1] + (P[k][1] - P[k - 1][1]) * t, (P[k][0] - P[k - 1][0]) / l, (P[k][1] - P[k - 1][1]) / l, cum[k - 1], cum[k]]; } return null; };
  const zoneStep = 40, step = 70;
  let i = 0;
  for (let s = 12 + hash(seed, 1) * 20; s < L - 12; i++) {
    const q = at(s);
    if (!q) break;
    const inZ = zoneAt(q[0], q[1]);
    // straight enough here: at least 2.5 m of the same segment on both sides
    const ok = s - q[4] > 2.5 && q[5] - s > 2.5;
    if (inZ ? ok : ok && w.c === 5 && L >= 50 && hash(seed, 10 + i) < .45) out.push([q[0], q[1], q[2], q[3]]);
    s += inZ ? zoneStep : step;
  }
  return out;
}
// true if the carriageway of a class 0 to 2 way lies over this spot
export const underMain = (ways, x, z) => ways.some(w => !(w.c > 2) && w.pts?.some((b, k, P) => {
  if (!k) return false;
  const a = P[k - 1], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < (w.w || 12) / 2 + .5;
}));
function humpGeometry(THREE) {
  // local x across the road (unit width, scaled to the road), z along it, y up; profile y = H (1 - (2z / LEN)^2)
  const P = [], U = [], I = [], NZ = 9, X = [-.5, -.44, .44, .5]; // the last 6 % at each side slope down (estimate), so no open edge shows in alleys without a kerb
  for (let j = 0; j <= NZ; j++) for (const x of X) { const z = -LEN / 2 + LEN * j / NZ, f = 2 * z / LEN; P.push(x, Math.abs(x) < .5 ? H * (1 - f * f) : 0, z); U.push(x + .5, j / NZ); }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < 3; i++) { const a = j * 4 + i; I.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I); g.computeVertexNormals();
  return g;
}

export function createSpeedHumps({ THREE }, scene) {
  const G = () => globalThis.__game, per = new Map(), o3 = new THREE.Object3D();
  let Z = null, mesh = null, key = '', dead = 0, seen = 0;
  // Seoul first, the rest of the country once the player is there (lib/school-zones.js)
  const unwatch = watchZones(a => { Z = a; per.clear(); key = ''; });
  // the zones that can reach one chunk: the national list is ten times the Seoul one
  // Designated road points have no surveyed humps. Keep the original school grounds here.
  const zonesBy = (tx, tz) => { const L = zonesNear(Z, tx * 500 + 250, tz * 500 + 250, 650, true); return (x, z) => L.some(q => Math.abs(q[0] - x) < 400 && Math.abs(q[1] - z) < 400 && inZone(q, x, z)); };
  // humps of one chunk: [[x, y, z, yaw, width]] or null while not known. School zone markings keep off them
  function chunkHumps(tx, tz) {
    if (G().streamer.korea?.north?.owns(tx, tz)) return [];
    const k = tx + ',' + tz;
    if (per.has(k)) return per.get(k);
    const g = G(), st = g.streamer, coll = st.collider;
    if (!Z || !st.isChunkLoaded?.(tx, tz)) return null;
    const rows = scene.userData.mappedHumpRows?.(tx, tz);
    if (rows === null) return null;
    const mapped = rows?.length ? mappedHumps(rows, [...st.roadWaysAround(tx * 500 + 250, tz * 500 + 250, 260)]) : [];
    const ways = st.roadsOfChunk(tx, tz) || [], out = [], zoneAt = zonesBy(tx, tz), spots = mapped.map(m => [m.way, m.x, m.z, m.ux, m.uz]);
    for (const w of ways) {
      const p0 = w.pts?.[0];
      if (!p0) continue;
      for (const [x, z, ux, uz] of humpSpots(w, zoneAt, Math.round(p0[0] * 4) * 7919 + Math.round(p0[1] * 4))) {
        if (x < tx * 500 || x >= tx * 500 + 500 || z < tz * 500 || z >= tz * 500 + 500) continue;
        if (underMain(ways, x, z)) continue;
        if (!mapped.length || estimateStays(mapped, w, x, z, zoneAt(x, z))) spots.push([w, x, z, ux, uz]);
      }
    }
    for (const [w, x, z, ux, uz] of spots) {
      if (coll.warmAt && coll.warmAt(x, z, .3) === false) return null;
      const hw = (w.w || 4) / 2, nx = -uz, nz = ux;
      // the drawn road must span the hump: road surface at both edges and both ends, no crossing paint, nearly level across
      const ys = [];
      let ok = true;
      for (const [a, b] of [[0, 0], [hw - .3, 0], [-hw + .3, 0], [0, LEN / 2], [0, -LEN / 2], [hw - .3, LEN / 2], [-hw + .3, -LEN / 2]]) {
        const px = x + nx * a + ux * b, pz = z + nz * a + uz * b, y = coll.roadAt(px, pz);
        if (!(y > -1e8) || coll.kindAt(px, pz) !== 1 || coll.sidewalkAt(px, pz, 2) > -1e8) { ok = false; break; }
        ys.push(y);
      }
      if (!ok || Math.max(...ys) - Math.min(...ys) > .45) continue;
      // tilted with the street, along and across it (a level hump stood out of a sloping alley at one end)
      out.push([x, ys[0] + .015, z, Math.atan2(ux, uz), w.w || 4, (ys[2] - ys[1]) / (2 * hw - .6), (ys[3] - ys[4]) / LEN]);
    }
    per.set(k, out);
    return out;
  }
  scene.userData.speedHumpRows = chunkHumps;
  function rebuild(px, pz) {
    if (!mesh) {
      const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
      mat.onBeforeCompile = s => {
        s.uniforms.uFill = groundFill; s.uniforms.uSnow = groundSnow;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vHu;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvHu = vec2(uv.x * length(instanceMatrix[0].xyz), uv.y * ' + LEN.toFixed(1) + ');');
        // yellow and white bands 0.45 m wide at 45 degrees, worn through to the asphalt in soft patches
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vHu;\nuniform vec3 uFill;\nuniform float uSnow;\nfloat hh(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\nfloat hn(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1., 0.)), f.x), mix(hh(i + vec2(0., 1.)), hh(i + 1.), f.x), f.y); }').replace('#include <color_fragment>', '#include <color_fragment>\nfloat bs = (vHu.x + vHu.y) / .9, ba = clamp(fwidth(bs), .004, .4);\nvec3 pc = mix(vec3(.72, .72, .68), vec3(.74, .47, .03), smoothstep(-ba, ba, .25 - abs(fract(bs + .25) - .5)));\nfloat wr = .1 + .6 * smoothstep(.5, .78, .5 * hn(vHu * 2.3) + .3 * hn(vHu * 9.) + .2 * hn(vHu * 41.));\ndiffuseColor.rgb = mix(pc, vec3(.13, .13, .135), wr);\nfloat lie = .5 * hn(vHu * 1.7) + .3 * hn(vHu * 7.) + .2 * hn(vHu * 33.);\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .835, .89) * (.66 + .3 * lie), smoothstep(.5, .66, .7 * lie + .42 * uSnow - .16 * smoothstep(.5, .15, abs(fract(vHu.x / 1.7) - .5))) * smoothstep(0., .08, uSnow));\ntotalEmissiveRadiance += ' + GROUND_NIGHT('diffuseColor.rgb') + ';');
      };
      mat.customProgramCacheKey = () => 'speed-humps-v3';
      mesh = new THREE.InstancedMesh(humpGeometry(THREE), mat, MAX); mesh.name = 'speed-humps'; mesh.frustumCulled = false; mesh.receiveShadow = true;
    }
    let n = 0, cold = false;
    for (let tx = Math.floor((px - R) / 500); tx <= Math.floor((px + R) / 500); tx++) for (let tz = Math.floor((pz - R) / 500); tz <= Math.floor((pz + R) / 500); tz++) {
      const U = chunkHumps(tx, tz);
      if (!U) { cold = true; continue; }
      for (const [x, y, z, yaw, w, sx, sz] of U) {
        if ((x - px) ** 2 + (z - pz) ** 2 > R * R || n >= MAX) continue;
        o3.position.set(x, y, z); o3.rotation.set(0, yaw, 0); o3.scale.set(w, 1, 1); o3.updateMatrix(); o3.matrix.elements[1] = sx * w; o3.matrix.elements[9] = sz;
        mesh.setMatrixAt(n++, o3.matrix);
      }
    }
    mesh.count = n;
    if (mesh.count) uploadTransforms(mesh, mesh.count);
    // drawn only when some of it can be in view: the sphere around this rebuild's humps (same pixels, one draw call less when they are all behind the camera)
    if (n) { mesh.computeBoundingSphere(); mesh.frustumCulled = true; }
    if (n && !mesh.parent) scene.add(mesh); else if (!n && mesh.parent) mesh.removeFromParent();
    return !cold;
  }
  const tick = setInterval(() => {
    if (dead) return;
    const g = G(), P = g?.st?.pos, sr = g?.streamer;
    if (!P || !sr?.roadsOfChunk || !sr.collider?.roadAt) return;
    for (const k of per.keys()) { const [a, b] = k.split(',').map(Number); if (!sr.isChunkLoaded?.(a, b)) per.delete(k); }
    const v = scene.userData.mappedHumpRows?.version() || 0;
    if (v !== seen) { seen = v; per.clear(); key = ''; }
    const k = Math.round(P.x / 60) + ',' + Math.round(P.z / 60) + ',' + (sr.committedCount >> 3);
    if (k === key) return;
    key = k;
    if (!rebuild(P.x, P.z)) key = '';
  }, 1000);
  return {
    get count() { return mesh ? mesh.count : 0; },
    dispose() { dead = 1; clearInterval(tick); if (scene.userData.speedHumpRows === chunkHumps) delete scene.userData.speedHumpRows; if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose?.(); } },
  };
}
