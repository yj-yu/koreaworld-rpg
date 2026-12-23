// Winter street snack stalls (겨울 길거리 간식 노점) by Seoul subway exits: the fish shaped bread stall (붕어빵), the sweet pancake stall
//   (호떡) and the fish cake and rice cake stall (어묵 떡볶이). Each is a small cart under a coloured vinyl tent with a clear front
//   flap, a cast iron mould plate or a steaming pot on the counter, an LPG bottle under it and a hand written price board. At night
//   the tent glows from the bulb inside, the way these stalls light up a dark pavement.
//   When: from November to mid March (KST date on the news clock), open 11:00 to 21:30 on the game clock; otherwise not drawn.
//   Where: one exit of about 30 % of subway stations (stable hash, a different exit from the news stand when the station has two or
//   more), on the pavement of the nearest main road, found with street-kiosks.js kerbSpot. Which stations, kinds, prices (2024 press
//   reports: 붕어빵 often 3 for 2,000 won) and spots are estimates: street vendors are not in public data.
//   Drawing: one instanced mesh (+1 draw call within 300 m, only in season and open hours). The tent colour rides in instance colour
//   (vertex flag aTint), the kind (price board cell) in a tiny y scale offset. Stalls are solid. Out of the main bundle (sign-extras.js).
import { kerbSpot, pick as kioskPick, hash } from './street-kiosks.js';
import { roadModel, roadLevels } from '../app-ext/road-models.js';
import { kstMD } from './winter-festa.js';
import { boxPool } from './box-pool.js';

// Pojangmacha (포장마차): orange tarp tents that open on the pavement in the evening on the known pocha streets (Jongno 3-ga, Euljiro
//   3-ga, Yeongdeungpo and a few more), with folding tables and red and blue plastic stools under the tarp. The tent shape shares the
//   stall geometry (road-models.js stallPocha, kinds 3 and 4 of KINDS, so no draw call of its own); tables and stools go in the shared
//   street box pool.
//   Which stations, how many tents (per station below), the hours (18:00 to 02:00) and the menus are estimates: the city's street
//   shop permits are not published with places.
export const POCHA_AT = { jongno3: 5, 'ov-118': 3, 'ov-030': 3, 'ov-036': 2, sillim: 2, cheongnyangni: 2, 'ov-128': 2 };
export const POCHA_SIZE = [4.0, 2.6, 2.4];
export const pochaOpen = h => h >= 18 || h < 2;

const R = 300, MAX = 64, SIZE = [2.3, 1.5, 2.3], SHARE = .3;
export const KINDS = [
  // [price board lines, tent colour]
  [['붕어빵', '3개 2,000원'], [.78, .14, .1]],
  [['호떡', '1개 1,500원'], [.16, .33, .66]],
  [['어묵 떡볶이', '어묵 1,000원'], [.86, .42, .08]],
  [['포장마차', '닭발 오뎅탕'], [.88, .36, .06]],
  [['포장마차', '우동 꼼장어'], [.8, .2, .08]],
];
const STALL_KINDS = 3;
// in season (November to 15 March) and open (11:00 to 21:30)
export const inSeason = md => md >= '1101' || md <= '0315';
export const isOpen = h => h >= 11 && h < 21.5;
// the stations with a stall: [exit index, kind] or null
export const pickStall = (id, nExits) => {
  let h = 0; for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 2246822519) + 7;
  if (!nExits || hash(h, 11) >= SHARE) return null;
  let e = Math.floor(hash(h, 12) * nExits);
  const k = kioskPick(id, nExits);
  if (k && k[0] === e && nExits > 1) e = (e + 1) % nExits;
  return [e, Math.floor(hash(h, 13) * STALL_KINDS)];
};

// price boards: one cell per kind, hand lettered look on cardboard
function boardTexture(THREE) {
  const cv = document.createElement('canvas'); cv.width = 256 * KINDS.length; cv.height = 184;
  const x = cv.getContext('2d'), F = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  KINDS.forEach(([lines], k) => {
    const ox = k * 256;
    x.fillStyle = '#d9b77f'; x.fillRect(ox, 0, 256, 184);
    x.strokeStyle = '#7a5a2c'; x.lineWidth = 4; x.strokeRect(ox + 4, 4, 248, 176);
    x.fillStyle = '#b3120c'; x.font = 'bold 54px ' + F; x.fillText(lines[0], ox + 128, 62, 236);
    x.fillStyle = '#141414'; x.font = 'bold 36px ' + F; x.fillText(lines[1], ox + 128, 134, 236);
  });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function createWinterStalls({ THREE }, scene) {
  const G = () => globalThis.__game, o3 = new THREE.Object3D(), per = new Map(), col = new THREE.Color(), night = { value: 0 };
  let S = null, mesh = null, levels = null, lamp = null, key = '', dead = 0, colls = [];
  fetch(new URL('data/subway-stations.json', document.baseURI)).then(r => r.json()).then(j => { S = j.stations || []; key = ''; }, () => {});
  const toXZ = (lat, lon) => { const o = G()?.manifest?.origin; return o ? [(lon - o.lon) * o.kx, -(lat - o.lat) * o.kz] : null; };
  const forced = new URLSearchParams(globalThis.location?.search).get('stalls');
  const on = g => forced != null ? forced !== '0' : inSeason(kstMD(g.news?.now?.() ?? Date.now())) && isOpen(((g.hour ?? 12) % 24 + 24) % 24);
  function spot(st) {
    if (per.has(st.id)) return per.get(st.id);
    const p = pickStall(st.id, st.exits?.length);
    if (!p) { per.set(st.id, false); return false; }
    const g = G(), sr = g.streamer, coll = sr.collider, ne = st.exits.length;
    // the picked exit first, then the others in turn (a vendor takes whichever exit has room on the pavement)
    let b = false;
    for (let k = 0; k < ne && !b; k++) {
      const e = st.exits[(p[0] + k) % ne], xz = toXZ(e[0], e[1]);
      if (!xz || !sr.isChunkLoaded?.(Math.floor(xz[0] / 500), Math.floor(xz[1] / 500))) return null;
      if (coll.warmAt && coll.warmAt(xz[0], xz[1], 2) === false) return null;
      // the stall stands a little further along than a news stand would
      b = kerbSpot(g, xz, SIZE, { kind: p[1], tag: 'stall', along: [-12, 12, -16, 16, -9, 9, -20, 20] });
      if (b === null) return null;
    }
    per.set(st.id, b || false);
    return b || false;
  }
  // pocha tents of one station: up to n kerb spots spread along the roads by its exits ([] while chunks load: null)
  const pper = new Map();
  function pochaSpots(st, n) {
    if (pper.has(st.id)) return pper.get(st.id);
    const g = G(), sr = g.streamer, coll = sr.collider, out = [], ne = st.exits?.length || 0;
    for (let k = 0; k < ne && out.length < n; k++) {
      const e = st.exits[k], xz = toXZ(e[0], e[1]);
      if (!xz || !sr.isChunkLoaded?.(Math.floor(xz[0] / 500), Math.floor(xz[1] / 500))) return null;
      if (coll.warmAt && coll.warmAt(xz[0], xz[1], 2) === false) return null;
      for (const along of [[16, 22], [-16, -22], [28, 34], [-28, -34]]) {
        if (out.length >= n) break;
        const kind = STALL_KINDS + (out.length + k) % 2;
        const b = kerbSpot(g, xz, POCHA_SIZE, { kind, tag: 'stall', along });
        if (b === null) return null;
        if (b && !out.some(q => (q[0] - b[0]) ** 2 + (q[2] - b[2]) ** 2 < 25)) out.push(b);
      }
    }
    pper.set(st.id, out);
    return out;
  }
  // tables and stools under one tent (local: x along the kerb; +z points to the road, where the cart stands, and the opening faces the pavement at -z)
  const pool = boxPool(THREE, scene), PM = new Float32Array(16 * 40 * 20), PC = new Float32Array(3 * 40 * 20), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  let pn = 0;
  const STOOL = [[.75, .1, .1], [.1, .28, .62], [.7, .12, .1]];
  function furnish(b) {
    const [x, y, z, yaw] = b, c = Math.cos(yaw), si = Math.sin(yaw), r0 = hash(Math.round(x * 10), Math.round(z * 10));
    const put = (lx, ly, lz, sx, sy, sz, rgb, a = 0) => {
      if (pn >= 40 * 20) return;
      const wx = x + lx * c + lz * si, wz = z - lx * si + lz * c;
      m4.compose(v3.set(wx, y + ly + sy / 2, wz), q4.setFromAxisAngle(up, yaw + a), s3.set(sx, sy, sz)); m4.toArray(PM, pn * 16);
      PC[pn * 3] = rgb[0]; PC[pn * 3 + 1] = rgb[1]; PC[pn * 3 + 2] = rgb[2]; pn++;
    };
    for (const tx of [-1.0, 1.0]) {
      put(tx, 0, -.35, .75, .04, .6, [.55, .56, .58]); // folding table top (steel)
      put(tx, 0, -.35, .06, .7, .06, [.3, .3, .32]); // one leg post (the frame under it reads as one)
      put(tx, .7, -.35, .75, .03, .6, [.62, .63, .65]); // the top at 70 cm
      for (const [sx, sz] of [[-.45, .1], [.45, .1], [-.45, -.75], [.45, -.75]]) {
        const k = Math.floor(hash(Math.round(tx * 10 + sx * 7), Math.round(r0 * 1e4)) * 3);
        put(tx + sx, 0, sz, .3, .44, .3, STOOL[k], (r0 - .5) * .6);
      }
    }

  }
  function make() {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: boardTexture(THREE) });
    mat.onBeforeCompile = s => {
      s.uniforms.uNight = night;
      s.vertexShader = 'attribute float aFlag;\nvarying float vFlag;\n' + s.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n// one geometry holds the stall and the pojangmacha (aFlag bit 32): show the shape of this instance kind\nfloat pK = floor((length(instanceMatrix[1].xyz) - 1.) * 500. + .5), pT = step(31.5, aFlag);\nif ((pK > ' + (STALL_KINDS - .5).toFixed(1) + ') != (pT > .5)) transformed = vec3(0.);\n#endif')
        .replace('#include <color_vertex>', '#include <color_vertex>\nfloat fA = aFlag - 32. * step(31.5, aFlag);\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb = color.rgb * (mod(fA, 2.) > .5 ? instanceColor.rgb : vec3(1.));\n#endif\nvFlag = fA;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n#if defined(USE_MAP) && defined(USE_INSTANCING)\nfloat kI = floor((length(instanceMatrix[1].xyz) - 1.) * 500. + .5);\nif (uv.x >= 0.) vMapUv = vec2((kI + uv.x) / ' + KINDS.length.toFixed(1) + ', uv.y); else vMapUv = vec2(-1.);\n#endif');
      s.fragmentShader = 'uniform float uNight;\nvarying float vFlag;\n' + s.fragmentShader
        .replace('#include <map_fragment>', '#ifdef USE_MAP\nif (vMapUv.x >= 0.) diffuseColor *= texture2D(map, vMapUv);\n#endif')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat fl = floor(vFlag + .5);\nif (fl >= 16.) totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .85, .6) * .6 * uNight;\nelse if (fl >= 8.) totalEmissiveRadiance += (diffuseColor.rgb * .5 + vec3(.05, .03, .01)) * uNight;\nelse if (fl >= 4.) totalEmissiveRadiance += vec3(1., .8, .5) * 3. * uNight;');
    };
    mat.customProgramCacheKey = () => 'winter-stalls-pocha';
    mesh = new THREE.InstancedMesh(roadModel(THREE, 'stallPocha'), mat, MAX); mesh.name = 'winter-stalls'; mesh.frustumCulled = false; mesh.castShadow = true;
    mesh.setColorAt(0, col.setRGB(1, 1, 1));
    levels = roadLevels(THREE, scene, mesh, 'stallPocha', true);
  }
  function rebuild(px, pz) {
    const g = G(), coll = g.streamer.collider, ex = coll.extra;
    for (const c of colls) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
    colls = [];
    let n = 0, cold = false;
    const why = { none: 0, avoid: 0, kiosk: 0 };
    if (on(g)) {
      if (!mesh) make();
      const avoid = [];
      for (const t of g.streamer.boulevardTrees || []) avoid.push([t.x, t.z, 1.9]);
      for (const l of g.streetlights?.lamps || []) avoid.push([l.x, l.z, 1.6]);
      for (const s of g.busStops?.stops || []) avoid.push([s.x, s.z, 7]);
      cold = !(g.streetlights?.version > 0);
      for (const st of S) {
        const xz = toXZ(st.lat, st.lon);
        if (!xz || (xz[0] - px) ** 2 + (xz[1] - pz) ** 2 > (R + 60) ** 2) continue;
        const b = spot(st);
        if (b === null) { cold = true; continue; }
        if (!b) { why.none++; continue; }
        if (n >= MAX || (b[0] - px) ** 2 + (b[2] - pz) ** 2 > R * R) continue;
        if (avoid.some(([ax, az, r]) => (ax - b[0]) ** 2 + (az - b[2]) ** 2 < r * r)) { why.avoid++; continue; }
        // a news stand or shoe booth already there (its collider is in the extra list)
        if (ex.some(c => c.kiosk && Math.abs((c.x0 + c.x1) / 2 - b[0]) < 3.5 && Math.abs((c.z0 + c.z1) / 2 - b[2]) < 3.5)) { why.kiosk++; continue; }
        o3.position.set(b[0], b[1] - .02, b[2]); o3.rotation.set(0, b[3], 0); o3.scale.set(1, 1 + b[4] * .002, 1); o3.updateMatrix();
        mesh.setMatrixAt(n, o3.matrix); mesh.setColorAt(n, col.setRGB(...KINDS[b[4]][1])); n++;
        colls.push(b[5]);
      }
    }
    pn = 0;
    const hh = ((g.hour ?? 12) % 24 + 24) % 24, pf = new URLSearchParams(globalThis.location?.search).get('pocha');
    if (pf != null ? pf !== '0' : pochaOpen(hh)) {
      if (!mesh) make();
      for (const st of S) {
        const nP = POCHA_AT[st.id];
        if (!nP) continue;
        const xz = toXZ(st.lat, st.lon);
        if (!xz || (xz[0] - px) ** 2 + (xz[1] - pz) ** 2 > (R + 60) ** 2) continue;
        const list = pochaSpots(st, nP);
        if (list === null) { cold = true; continue; }
        for (const b of list) {
          if (n >= MAX || (b[0] - px) ** 2 + (b[2] - pz) ** 2 > R * R) continue;
          if (ex.some(c => (c.kiosk || c.stall) && !colls.includes(c) && Math.abs((c.x0 + c.x1) / 2 - b[0]) < 4 && Math.abs((c.z0 + c.z1) / 2 - b[2]) < 4)) continue;
          o3.position.set(b[0], b[1] - .02, b[2]); o3.rotation.set(0, b[3], 0); o3.scale.set(1, 1 + b[4] * .002, 1); o3.updateMatrix();
          mesh.setMatrixAt(n, o3.matrix); mesh.setColorAt(n, col.setRGB(...KINDS[b[4]][1])); n++;
          colls.push(b[5]); furnish(b);
        }
      }
    }
    pool.set('pocha', PM, PC, pn);
    if (colls.length) ex.push(...colls);
    if (mesh) {
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
      // drawn only when some of it can be in view: the sphere around this rebuild's instances (same pixels, one draw call less when it is all behind the camera)
      if (n) { mesh.computeBoundingSphere(); mesh.frustumCulled = true; }
      if (n && !mesh.parent) scene.add(mesh); else if (!n && mesh.parent) mesh.removeFromParent();
    }
    scene.userData.winterStalls = { on: on(g), stalls: n, ...why };
    return !cold;
  }
  const tick = setInterval(() => {
    if (dead || !S) return;
    const g = G(), P = g?.st?.pos, sr = g?.streamer;
    if (!P || !sr?.roadSegsAround || !sr.collider?.kindAt) return;
    lamp ||= scene.getObjectByName?.('streetlight-pools') || null;
    night.value = lamp?.material?.uniforms?.uGlow?.value || 0;
    for (const id of per.keys()) if (per.get(id)) { const b = per.get(id); if (!sr.isChunkLoaded?.(Math.floor(b[0] / 500), Math.floor(b[2] / 500))) per.delete(id); }
    const k = Math.round(P.x / 80) + ',' + Math.round(P.z / 80) + ',' + (sr.committedCount >> 3) + ',' + (g.streetlights?.version | 0) + ',' + on(g) + ',' + pochaOpen(((g.hour ?? 12) % 24 + 24) % 24);
    for (const id of pper.keys()) if (pper.get(id)?.some(b => !sr.isChunkLoaded?.(Math.floor(b[0] / 500), Math.floor(b[2] / 500)))) pper.delete(id);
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
      levels?.dispose(); pool.set('pocha', PM, PC, 0); pool.release?.();
      if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.map?.dispose(); mesh.material.dispose(); mesh.dispose?.(); }
    },
  };
}
