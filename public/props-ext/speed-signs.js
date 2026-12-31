// Speed limit signs (최고속도제한 규제표지): the white disc with a red ring and black numerals that stands at the right kerb a little
//   after a junction on every Seoul main road since the 안전속도 5030 rollout (50 on arterials, 30 on local and school roads).
//   Values: public/data/speed-limits.json (scripts/build-speed-limits.mjs): OpenStreetMap maxspeed where mapped, else the 5030 rule
//   (estimate, source 'e'), one value per traffic map road. Used only when the file matches the map roads (sig).
//   Where: for each map road of 60 m or more, one sign per driving direction 22 m after its start, at the right kerb (Korea drives on
//   the right) found by scanning the drawn road outward, facing oncoming drivers; none within 80 m of another, never in a building, on
//   paint or on another solid thing. Real sign positions are not in the data: the spots are estimates.
//   Drawing: one instanced mesh (+1 draw call within 300 m, 180 m on the low tier); the number cell rides in instance colour r.
//   Outside Seoul: roads of the street graph whose limit is posted (traffic-ext/speed-survey, OpenStreetMap maxspeed) get signs by
//   speed-signs-regional.js through the same mesh; roads with an estimated limit get none.
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js).
import { uploadTransforms } from '../npc/instance-uploads.js';
import { restCanvas } from '../lib/canvas-rest.js';
import { roadModel, roadLevels } from '../app-ext/road-models.js';
const R = 300, RLOW = 180, MAX = 160, AT = 22, MIN_L = 60;
const forceLow = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';
export const VALUES = [30, 40, 50, 60, 70, 80, 90, 100, 110, 20];
export const roadSig = rs => { let h = 2166136261; for (const r of rs) for (let i = 0; i < r.length; i += 7) h = Math.imul(h ^ Math.round(r[i] * 10), 16777619); return (h >>> 0).toString(36) + ':' + rs.length; };
// one map road row [class, width, x0, z0, x1, z1, ...] -> per driving direction a list of candidate spots [x, z, ux, uz] (road points
// AT, AT + 10 and AT + 20 m in while in the first half, travel direction); the first that passes the kerb checks is used
export function signSpots(row, oneWay) {
  const P = [];
  for (let i = 2; i + 1 < row.length; i += 2) P.push([row[i], row[i + 1]]);
  if (P.length < 2) return [];
  let L = 0; const cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  if (L < MIN_L) return [];
  const at = s => { let i = 1; while (i < P.length - 1 && cum[i] < s) i++; const a = P[i - 1], b = P[i], l = cum[i] - cum[i - 1] || 1, t = (s - cum[i - 1]) / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const fw = [], bw = [];
  for (let a = AT; a <= Math.max(AT, L / 2); a += 10) { fw.push(at(a)); const [x, z, ux, uz] = at(L - a); bw.push([x, z, -ux, -uz]); if (fw.length === 3) break; }
  return oneWay ? [fw] : [fw, bw];
}

// Ten 160 px discs in the old 480 x 480 pixel budget. Crop just 8 px of red
// at top and bottom. ClampToEdge supplies the rest of the rim on the circular
// mesh. The white centre (radius 62.4) and numerals keep their full resolution.
const FACE = 160, HEIGHT = 144;
function faceTexture(THREE) {
  const S = FACE, cv = document.createElement('canvas'); cv.width = S * VALUES.length; cv.height = HEIGHT;
  const x = cv.getContext('2d');
  x.textAlign = 'center'; x.textBaseline = 'middle';
  VALUES.forEach((v, k) => {
    const cx = (k + .5) * S, cy = HEIGHT / 2;
    x.fillStyle = '#d4211a'; x.beginPath(); x.arc(cx, cy, S / 2, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, S / 2 * .78, 0, 7); x.fill();
    x.fillStyle = '#111'; x.font = 'bold ' + (v >= 100 ? 54 : 68) + 'px "Noto Sans KR","Helvetica Neue",Arial,sans-serif'; x.fillText(String(v), cx, cy + 3, S * .66);
  });
  const t = restCanvas(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function createSpeedSigns({ THREE }, scene) {
  const G = () => globalThis.__game, o3 = new THREE.Object3D(), col = new THREE.Color();
  const sheen = { value: 0 };
  let lamps = null, J = null, grid = null, mesh = null, levels = null, key = '', dead = 0, colls = [], RG = null, rgAsked = 0;
  const per = new Map(), why = { cand: 0, notRoad: 0, noKerb: 0, blocked: 0, near: 0, avoid: 0 };
  fetch(new URL('data/speed-limits.json', document.baseURI)).then(r => r.json()).then(j => { J = j; key = ''; }, () => {});
  // map roads by 250 m cell of their sign points (built once): road number x 2 + direction. The spots of a road are worked out
  // again when it is near, since those of all 14,579 roads took 3 MB.
  function index() {
    const g = G(), R0 = g.manifest?.mapRoads;
    if (!R0 || !J) return false;
    if (roadSig(R0.slice(0, J.n)) !== J.sig) { console.warn('[speed-signs] map roads changed, rerun scripts/build-speed-limits.mjs'); J = null; return false; }
    const ow = g.manifest.mapOW || '';
    grid = new Map();
    for (let i = 0; i < J.n; i++) {
      const v = parseInt(J.v[i], 36) * 10, k = VALUES.indexOf(v);
      if (k < 0 || !(R0[i][0] >= 1)) continue; // not on expressways (class 0): decks and ramps need their own placement
      signSpots(R0[i], ow[i] === '1').forEach((opts, dir) => {
        const c = Math.floor(opts[0][0] / 250) + ',' + Math.floor(opts[0][1] / 250);
        (grid.get(c) || grid.set(c, []).get(c)).push(i * 2 + dir);
      });
    }
    return true;
  }
  const candidates = new Map(); // of the cells around the viewer: [spots, number cell, road, direction]
  function inCell(c) {
    let out = candidates.get(c);
    if (!out) candidates.set(c, out = (grid.get(c) || []).map(q => {
      const i = q >> 1, m = G().manifest;
      return [signSpots(m.mapRoads[i], m.mapOW?.[i] === '1')[q & 1], VALUES.indexOf(parseInt(J.v[i], 36) * 10), i, q & 1];
    }));
    return out;
  }
  // the kerb spot for one candidate: [x, y, z, yaw, cell, collider] or false, null while the road is not drawn yet
  function spot(c) {
    const id = c[2] + ':' + c[3];
    if (per.has(id)) return per.get(id);
    const g = G(), sr = g.streamer, coll = sr.collider, k = c[1];
    let res = false;
    for (const [x, z, ux, uz] of c[0]) {
      if (!sr.isChunkLoaded?.(Math.floor(x / 500), Math.floor(z / 500))) return null;
      if (coll.warmAt && coll.warmAt(x, z, 1) === false) return null;
      why.cand++;
      if (coll.kindAt(x, z) !== 1) { why.notRoad++; continue; }
      const nx = -uz, nz = ux;
      let d = 0;
      for (let q = .5; q < 22; q += .25) if (coll.kindAt(x + nx * q, z + nz * q) !== 1) { d = q; break; }
      if (!d) { why.noKerb++; continue; }
      const sx = x + nx * (d + .45), sz = z + nz * (d + .45);
      let ok = coll.kindAt(sx, sz) !== 1 && !coll.hits?.({ x: sx, z: sz }, .35);
      // not on a crossing landing: no zebra or stop bar on the road beside it within 6 m along
      for (let a = -6; a <= 6 && ok; a += 1.5) { const px = x + nx * (d - .8) + ux * a, pz = z + nz * (d - .8) + uz * a; if (coll.kindAt(px, pz) === 1 && coll.sidewalkAt(px, pz, 2) > -1e8) ok = false; }
      if (!ok) { why.blocked++; continue; }
      const y = g.heightAt(sx, sz), sw = coll.sidewalkAt(sx, sz), yy = sw > -1e8 ? sw : y, h = .06;
      res = [sx, yy, sz, Math.atan2(-ux, -uz), k, { pts: new Float32Array([sx - h, sz - h, sx + h, sz - h, sx + h, sz + h, sx - h, sz + h]), x0: sx - h, z0: sz - h, x1: sx + h, z1: sz + h, top: yy + 2.95, aspeed: 1 }];
      break;
    }
    per.set(id, res);
    return res;
  }
  function make() {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: faceTexture(THREE) });
    mat.onBeforeCompile = s => {
      s.uniforms.uSheen = sheen;
      s.vertexShader = s.vertexShader
        .replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb = color.rgb;\n#endif')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n#if defined(USE_MAP) && defined(USE_INSTANCING_COLOR)\nfloat cI = floor(instanceColor.r + .5);\nvMapUv = uv.x >= 0. ? vec2((cI + uv.x) / ' + VALUES.length + '., .5 + (uv.y - .5) * ' + (FACE / HEIGHT) + ') : vec2(-1.);\n#endif');
      s.fragmentShader = 'uniform float uSheen;\n' + s.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\nif (vMapUv.x >= 0.) diffuseColor *= texture2D(map, vMapUv);\n#endif')
        // retroreflective sheeting: after dark it sends headlights and street light back, as the big guide signs do (amount by eye)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_MAP\nif (vMapUv.x >= 0.) totalEmissiveRadiance += diffuseColor.rgb * uSheen;\n#endif');
    };
    mat.customProgramCacheKey = () => 'speed-signs-3';
    mesh = new THREE.InstancedMesh(roadModel(THREE, 'speed'), mat, MAX); mesh.name = 'speed-signs'; mesh.frustumCulled = false; mesh.castShadow = true;
    mesh.setColorAt(0, col.setRGB(0, 0, 0));
    levels = roadLevels(THREE, scene, mesh, 'speed', true);
  }
  function rebuild(px, pz) {
    const g = G(), coll = g.streamer.collider, ex = coll.extra;
    if (!grid && !index()) return false;
    if (!mesh) make();
    for (const c of colls) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
    colls = [];
    const avoid = [];
    for (const t of g.streamer.boulevardTrees || []) avoid.push([t.x, t.z, .8]);
    for (const l of g.streetlights?.lamps || []) avoid.push([l.x, l.z, .8]);
    for (const s of g.busStops?.stops || []) avoid.push([s.x, s.z, 6]);
    if (candidates.size > 64) candidates.clear();
    const RR = forceLow || g.mobile?.lowSpecActive ? RLOW : R, placed = [];
    let n = 0, cold = false;
    const put = c => {
      const o0 = c[0][0];
      if ((o0[0] - px) ** 2 + (o0[1] - pz) ** 2 > RR * RR || n >= MAX) return;
      const b = spot(c);
      if (b === null) { cold = true; return; }
      if (!b) return;
      if (placed.some(([a, d]) => (a - b[0]) ** 2 + (d - b[2]) ** 2 < 6400)) { why.near++; return; }
      if (avoid.some(([a, d, r]) => (a - b[0]) ** 2 + (d - b[2]) ** 2 < r * r)) { why.avoid++; return; }
      placed.push([b[0], b[2]]);
      o3.position.set(b[0], b[1] - .02, b[2]); o3.rotation.set(0, b[3], 0); o3.updateMatrix();
      mesh.setMatrixAt(n, o3.matrix); mesh.setColorAt(n, col.setRGB(b[4], 0, 0)); n++;
      colls.push(b[5]);
    };
    for (let cx = Math.floor((px - RR) / 250); cx <= Math.floor((px + RR) / 250); cx++) for (let cz = Math.floor((pz - RR) / 250); cz <= Math.floor((pz + RR) / 250); cz++) {
      for (const c of inCell(cx + ',' + cz)) put(c);
    }
    // outside Seoul: roads of the street graph with a posted limit (speed-signs-regional.js), through the same mesh
    const gr = g.traffic?.graph;
    if (gr?.vlReal) { if (RG) for (const c of RG.regionalSigns(gr, px, pz, RR, VALUES, signSpots)) put(c); else if (!rgAsked++) import('./speed-signs-regional.js').then(m => { RG = m; key = ''; }, () => {}); }
    if (colls.length) ex.push(...colls);
    mesh.count = n;
    if (mesh.count) uploadTransforms(mesh, mesh.count);
    if (n && !mesh.parent) scene.add(mesh); else if (!n && mesh.parent) mesh.removeFromParent();
    scene.userData.speedSigns = { n, last: placed.slice(0, 6), why };
    return !cold;
  }
  const tick = setInterval(() => {
    if (dead || !J) return;
    const g = G(), P = g?.st?.pos, sr = g?.streamer;
    lamps ||= scene.getObjectByName?.('streetlight-pools') || null;
    sheen.value = .42 * (lamps?.material?.uniforms?.uGlow?.value || 0);
    if (!P || !sr?.collider?.kindAt || !g.heightAt) return;
    for (const [id, b] of per) if (b && !sr.isChunkLoaded?.(Math.floor(b[0] / 500), Math.floor(b[2] / 500))) per.delete(id);
    const k = Math.round(P.x / 60) + ',' + Math.round(P.z / 60) + ',' + (sr.committedCount >> 3) + ',' + (g.streetlights?.version | 0) + ',' + (g.traffic?.graph?.vlRev | 0);
    if (k === key) return;
    key = k;
    if (!rebuild(P.x, P.z)) key = '';
  }, 1000);
  return {
    get count() { return mesh ? mesh.count : 0; },
    dispose() {
      dead = 1; clearInterval(tick);
      const ex = G()?.streamer?.collider?.extra;
      if (ex) for (const c of colls) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
      levels?.dispose();
      if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.map?.dispose(); mesh.material.dispose(); mesh.dispose?.(); }
    },
  };
}
