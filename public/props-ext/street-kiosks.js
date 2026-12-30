// Pavement kiosks (보도상 영업시설물): the street news and snack stand (가로판매대) and the shoe repair booth (구두수선대) that stand on
//   wide pavements by Seoul subway exits. Both are city licensed booths of a standard size: the stand about 2.6 x 1.5 x 2.5 m with
//   a front flap, a drinks fridge and goods on shelves, the shoe booth about 1.9 x 1.4 x 2.4 m with a window, a sliding door and a stool
//   (model: app-ext/road-models.js kiosks). Most are the dark tile grey steel booths of 2009; the city began to replace them in 2025, about
//   150 of 1,276 a year, with a lighter tile grey (mediahub.seoul.go.kr/archives/2013476). Which ones are new is an estimate, one in five.
//   Where: near one exit of about 40 % of subway stations (stable hash per station), on the pavement of the nearest class 0 to 2
//   road within 25 m of that exit, 8 to 20 m along the kerb from the exit, 0.7 m in from the kerb, only where the pavement leaves at
//   least 2 m clear behind the booth, away from crossing landings and junction corners, trees, lamps, bus stops and baked street furniture. Which stations have one, the
//   kind (55 % shoe booths) and the spot are estimates: the city's booth list is not in the project data.
//   Drawing: one instanced mesh for both kinds (+1 draw call within 350 m; instance colour r picks the kind, g the paint), name band from a canvas. Booths are solid (collider extra list).
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js).
import { roadModel, roadLevels } from '../app-ext/road-models.js';
const R = 350, MAX = 64;
export const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const LIGHTER = 1.9; // the 2025 paint over the 2009 paint, by eye
export const isNew = id => { let h = 7; for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return hash(h, 5) < .2; };
export const SIZE = [[2.6, 1.5, 2.5], [1.9, 1.4, 2.4]]; // [length along the kerb, depth, height]: news stand, shoe booth
// the stations that have a booth and its kind: [exit index, kind] or null
export const pick = (id, nExits) => {
  let h = 0; for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  if (!nExits || hash(h, 1) >= .4) return null;
  return [Math.floor(hash(h, 2) * nExits), hash(h, 3) < .55 ? 1 : 0];
};

// top row: the name band of each kind (11 to 1, the narrower sides show its middle); bottom row: two small signs a kind
export function bandCanvas() {
  const W = 704, H = 64, c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
  const x = c.getContext('2d'), F = 'px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const put = (t, u, v, w, px, bg, ink) => { x.fillStyle = bg; x.fillRect(u - w / 2, v - H / 2, w, H); x.fillStyle = ink; x.font = 'bold ' + px + F; x.fillText(t, u, v + 2, w - 16); };
  put('신문  음료  복권', W / 2, H / 2, W, 38, '#33373a', '#f1f1ec');
  put('구두수선  열쇠  도장', W * 1.5, H / 2, W, 38, '#33373a', '#f1f1ec');
  [['교통카드 충전', '#1c4f8c', '#fff'], ['복권 판매', '#e9c33b', '#23201a'], ['굽갈이  광택', '#f2f0e8', '#23324f'], ['열쇠  도장', '#f2f0e8', '#8a2318']]
    .forEach(([t, bg, ink], i) => put(t, W / 4 * (i * 2 + 1), H * 1.5, W / 2, 42, bg, ink));
  return c;
}

// a spot on the pavement of the nearest class 0 to 2 road within 25 m of xz for a box of size [along the kerb, depth, height]:
//   [x, y, z, yaw (local +z faces the road), opt.kind, collider] or false (none), null (roads not in yet: try again later).
//   opt.along: offsets along the kerb from the point nearest xz to try in order; opt.cls: the smallest class of road that counts (2), opt.near: how
//   far it stays from xz (4 m), opt.corner: from other roads (14 m), opt.rise: how uneven the ground may be (.35 m),
//   opt.road: it stands on the edge of the carriageway (off below zero) and the pavement stays free. Shared with winter-stalls.js and town-stalls.js.
export function kerbSpot(g, xz, size, opt = {}) {
  const sr = g.streamer, coll = sr.collider;
    const segs = sr.roadSegsAround(xz[0], xz[1], 25, opt.cls ?? 2);
    if (!segs.length) return false;
    const [l, d, hh] = size, H = g.heightAt;
    // pavement: not carriageway, not inside a building or baked furniture (wide pavements and plazas are often plain paved ground)
    const free = (x, z) => coll.kindAt(x, z) !== 1 && !coll.hits?.({ x, z }, .15) && g.coverAt?.(x, z) !== 3;
    const yAt = (x, z) => { const y = coll.sidewalkAt(x, z); return y > -1e8 ? y : H(x, z); };
    let s = null, sd = 1e9;
    for (const q of segs) { const dx = q.bx - q.ax, dz = q.bz - q.az, L = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(L, (xz[0] - q.ax) * dx / L + (xz[1] - q.az) * dz / L)), e = Math.hypot(q.ax + dx / L * t - xz[0], q.az + dz / L * t - xz[1]); if (L > 3 && e < sd) { sd = e; s = q; } }
    // the road surface must already be in the collider (a chunk can be loaded before its road mesh is): else try again later
    if (s && coll.kindAt((s.ax + s.bx) / 2, (s.az + s.bz) / 2) !== 1) return null;
    let best = null;
    // off: gap from the kerb to the near side of the box (0.7 m; the pocha tents start past the yellow guide strip that the paving shader
    //   draws 2.2 to 2.5 m from every kerb), clear: free pavement left behind it
    const off = opt.off ?? .7, clear = opt.clear ?? 2;
    if (s) {
      const dx = s.bx - s.ax, dz = s.bz - s.az, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, t = (xz[0] - s.ax) * ux + (xz[1] - s.az) * uz;
      const side = (xz[0] - s.ax) * -uz + (xz[1] - s.az) * ux > 0 ? 1 : -1, nx = -uz * side, nz = ux * side;
      for (const a of opt.along || [10, -10, 14, -14, 18, -18, 8, -8, 20, -20]) {
        const cx = s.ax + ux * (t + a), cz = s.az + uz * (t + a), at = q => [cx + nx * q, cz + nz * q];
        let k = -1;
        for (let q = Math.max(1, s.w / 2 - 2); q < s.w / 2 + 4; q += .25) if (coll.kindAt(...at(q)) !== 1 && coll.kindAt(...at(q - .25)) === 1) { k = q; break; }
        if (k < 0) continue;
        let ok = true;
        for (let q = k; q < k + off + d + clear && ok; q += .25) ok = free(...at(q));
        if (!ok) continue;
        const c = k + off + d / 2, [bx, bz] = at(c), ys = [];
        for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) {
          const m = v < 0 ? Math.min(.2, Math.max(0, off)) : .2, w = v * (d / 2 + m), px = bx + ux * u * (l / 2 + .2) + nx * w, pz = bz + uz * u * (l / 2 + .2) + nz * w;
          if (opt.road ? coll.hits?.({ x: px, z: pz }, .15) : !free(px, pz)) { ok = false; break; }
          ys.push(yAt(px, pz));
        }
        if (!ok || Math.max(...ys) - Math.min(...ys) > (opt.rise ?? .35) || Math.hypot(bx - xz[0], bz - xz[1]) < (opt.near ?? 4)) continue;
        // not at a crossing landing (zebra or stop bar paint on the road within 5 m along) and not at a junction corner
        let paint = false;
        for (let u = -l / 2 - 5; u <= l / 2 + 5 && !paint; u += 1) for (const q of s.w < 8 ? [k - .8, k - 2] : [k - .8, k - 2.5, k - 4]) { const px = cx + ux * u + nx * q, pz = cz + uz * u + nz * q; if (coll.kindAt(px, pz) === 1 && coll.sidewalkAt(px, pz, 2) > -1e8) { paint = true; break; } }
        if (paint || sr.roadSegsAround(bx, bz, opt.corner ?? 14, 4).some(q => { const L2 = Math.hypot(q.bx - q.ax, q.bz - q.az) || 1; return Math.abs(((q.bx - q.ax) * ux + (q.bz - q.az) * uz) / L2) < .85; })) continue;
        const y = opt.rise ? ys[4] : Math.min(...ys), yaw = Math.atan2(-nx, -nz), pts = new Float32Array(8);
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], i) => { pts[i * 2] = bx + ux * u * l / 2 + nx * v * d / 2; pts[i * 2 + 1] = bz + uz * u * l / 2 + nz * v * d / 2; });
        let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
        for (let i = 0; i < 8; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); z0 = Math.min(z0, pts[i + 1]); z1 = Math.max(z1, pts[i + 1]); }
        best = [bx, y, bz, yaw, opt.kind, { pts, x0, z0, x1, z1, top: y + hh, [opt.tag]: 1 }];
        break;
      }
    }
    return best || false;
}

export function createStreetKiosks({ THREE }, scene) {
  const G = () => globalThis.__game, o3 = new THREE.Object3D(), per = new Map(), C1 = new THREE.Color();
  let S = null, meshes = null, levels = null, key = '', dead = 0, colls = [];
  fetch(new URL('data/subway-stations.json', document.baseURI)).then(r => r.json()).then(j => { S = j.stations || []; key = ''; }, () => {});
  const toXZ = (lat, lon) => { const o = G()?.manifest?.origin; return o ? [(lon - o.lon) * o.kx, -(lat - o.lat) * o.kz] : null; };
  // the booth spot for one station, once its chunk and roads are in: [x, y, z, yaw, kind, collider] or false
  function spot(st) {
    if (per.has(st.id)) return per.get(st.id);
    const p = pick(st.id, st.exits?.length);
    if (!p) { per.set(st.id, false); return false; }
    const g = G(), sr = g.streamer, coll = sr.collider, e = st.exits[p[0]], xz = toXZ(e[0], e[1]);
    if (!xz || !sr.isChunkLoaded?.(Math.floor(xz[0] / 500), Math.floor(xz[1] / 500))) return null;
    if (coll.warmAt && coll.warmAt(xz[0], xz[1], 2) === false) return null;
    const best = kerbSpot(g, xz, SIZE[p[1]], { kind: p[1], tag: 'kiosk' });
    if (best === null) return null;
    per.set(st.id, best || false);
    return best || false;
  }
  function rebuild(px, pz) {
    const g = G(), coll = g.streamer.collider, ex = coll.extra;
    for (const c of colls) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
    colls = [];
    const avoid = [];
    for (const t of g.streamer.boulevardTrees || []) avoid.push([t.x, t.z, 1.9]);
    for (const l of g.streetlights?.lamps || []) avoid.push([l.x, l.z, 1.6]);
    for (const s of g.busStops?.stops || []) avoid.push([s.x, s.z, 7]);
    if (!meshes) {
      const tex = new THREE.CanvasTexture(bandCanvas()); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: tex });
      // both kinds in one mesh (one draw call): instance colour r is the kind, the other kind's vertices collapse to a point
      mat.onBeforeCompile = s => {
        s.vertexShader = 'attribute float aPart;\n' + s.vertexShader
          .replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb = color.rgb * (uv.y < -1.5 ? 1. + instanceColor.g : 1.);\n#endif')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING_COLOR\nif (abs(aPart - instanceColor.r) > .5) transformed = vec3(0.);\n#endif');
        s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\nif (vMapUv.x >= 0.) diffuseColor *= texture2D(map, vMapUv);\n#endif');
      };
      mat.customProgramCacheKey = () => 'street-kiosks-v3';
      const m = new THREE.InstancedMesh(roadModel(THREE, 'kiosks'), mat, MAX * 2); m.name = 'street-kiosks'; m.frustumCulled = false; m.castShadow = true;
      m.setColorAt(0, new THREE.Color(0, 0, 0));
      meshes = [m]; levels = roadLevels(THREE, scene, m, 'kiosks', true);
    }
    const n = [0, 0];
    let cold = !(g.streetlights?.version > 0);
    for (const st of S) {
      const xz = toXZ(st.lat, st.lon);
      if (!xz || (xz[0] - px) ** 2 + (xz[1] - pz) ** 2 > (R + 60) ** 2) continue;
      const b = spot(st);
      if (b === null) { cold = true; continue; }
      if (!b || (b[0] - px) ** 2 + (b[2] - pz) ** 2 > R * R || avoid.some(([ax, az, r]) => (ax - b[0]) ** 2 + (az - b[2]) ** 2 < r * r)) continue;
      const m = meshes[0];
      if (n[b[4]] >= MAX) continue;
      o3.position.set(b[0], b[1] - .02, b[2]); o3.rotation.set(0, b[3], 0); o3.updateMatrix();
      const i = n[0] + n[1]; n[b[4]]++;
      m.setMatrixAt(i, o3.matrix); m.setColorAt(i, C1.setRGB(b[4], isNew(st.id) ? LIGHTER : 0, 0));
      colls.push(b[5]);
    }
    if (colls.length) ex.push(...colls);
    { const m = meshes[0], c = n[0] + n[1]; m.count = c; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; if (c && !m.parent) scene.add(m); else if (!c && m.parent) m.removeFromParent(); }
    return !cold;
  }
  const tick = setInterval(() => {
    if (dead || !S) return;
    const g = G(), P = g?.st?.pos, sr = g?.streamer;
    if (!P || !sr?.roadSegsAround || !sr.collider?.kindAt) return;
    for (const id of per.keys()) if (per.get(id)) { const b = per.get(id); if (!sr.isChunkLoaded?.(Math.floor(b[0] / 500), Math.floor(b[2] / 500))) per.delete(id); }
    const k = Math.round(P.x / 80) + ',' + Math.round(P.z / 80) + ',' + (sr.committedCount >> 3) + ',' + (g.streetlights?.version | 0);
    if (k === key) return;
    key = k;
    if (!rebuild(P.x, P.z)) key = '';
  }, 1000);
  return {
    get count() { return meshes ? meshes[0].count : 0; },
    dispose() {
      dead = 1; clearInterval(tick);
      const ex = G()?.streamer?.collider?.extra;
      if (ex) for (const c of colls) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
      levels?.dispose();
      if (meshes) { meshes.forEach(m => { m.removeFromParent(); m.geometry.dispose(); }); meshes[0].material.map.dispose(); meshes[0].material.dispose(); }
    },
  };
}
