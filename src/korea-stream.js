// 대한민국 전국 실시간 스트리밍 엔진 (서울 25구 코어 외곽 수도권 벨트 → 전국 17개 시·도 심리스 확장)
// - 1-Tier 원경: public/data/korea-overview.bin (HDEO 2km 격자, 1 Draw Call, 서울 코어·로드된 1km 타일 마스킹)
// - 2-Tier 중·근경 지형: AWS Terrarium PNG (z14 10m / 고속비행 z12) → 1000m HDEM 실시간 합성 + 서울 경계 무봉합 스티칭
// - 3-Tier 중·근경 도시·도로: OpenFreeMap Planet MVT(z14 .pbf) → 500m SEOU 바이너리 청크 + 3D 한글 간판 실시간 합성
import * as THREE from './three-ns.js';
import {
  CHUNK_SIZE, TERRAIN_TILE_SIZE, COVER_COL, groundMottle, rnd,
  encodeChunk, encodeTerrainTile, decodeTerrainOverview,
  RFLAG_BRIDGE, RFLAG_ONEWAY, BFLAG_GLASS, packRoofFlags, nearestRoofPaletteIndex,
} from './chunk-format.js';

export const KOREA_ATLAS_URL = 'data/korea-atlas.json';
export const KOREA_OVERVIEW_URL = 'data/korea-overview.bin';
export const KOREA_WORLD_BOUNDS = { x0: -220000, x1: 440000, z0: -124000, z1: 504000 };

const { min: Mn, max: Mx, floor: Mf, ceil: Mc, round: Mr, abs: Ma, hypot: Mh, PI, atan: Matan, exp: Mexp, log: Mlog, tan: Mtan, cos: Mcos } = Math;
const TD = new TextDecoder();

const lon2tileF = (lon, z) => ((lon + 180) / 360) * (1 << z);
const lat2tileF = (lat, z) => {
  const r = (lat * PI) / 180;
  return ((1 - Mlog(Mtan(r) + 1 / Mcos(r)) / PI) / 2) * (1 << z);
};
const tile2lon = (x, z) => (x / (1 << z)) * 360 - 180;
const tile2lat = (y, z) => {
  const n = PI - (2 * PI * y) / (1 << z);
  return (180 / PI) * Matan(0.5 * (Mexp(n) - Mexp(-n)));
};

export function decodeMVT(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let p = 0;
  const vr = () => { let v = 0, s = 0, b; do { b = u8[p++]; v += (b & 127) * (2 ** s); s += 7; } while (b & 128); return v; };
  const zz = n => (n >>> 1) ^ -(n & 1);
  const str = n => { const s = TD.decode(u8.subarray(p, p + n)); p += n; return s; };
  const skip = w => { if (w === 0) vr(); else if (w === 1) p += 8; else if (w === 2) p += vr(); else if (w === 5) p += 4; };
  const rdVal = end => {
    let v = null;
    while (p < end) {
      const t = vr(), f = t >>> 3, w = t & 7;
      if (f === 1) v = str(vr());
      else if (f === 2) { v = dv.getFloat32(p, true); p += 4; }
      else if (f === 3) { v = dv.getFloat64(p, true); p += 8; }
      else if (f === 4 || f === 5) v = vr();
      else if (f === 6) v = zz(vr());
      else if (f === 7) v = !!vr();
      else skip(w);
    }
    return v;
  };
  const layers = {};
  while (p < u8.length) {
    const t = vr(), f = t >>> 3, w = t & 7;
    if (f !== 3) { skip(w); continue; }
    const lEnd = vr() + p;
    let name = '', extent = 4096;
    const keys = [], vals = [], feats = [];
    while (p < lEnd) {
      const lt = vr(), lf = lt >>> 3, lw = lt & 7;
      if (lf === 1) name = str(vr());
      else if (lf === 2) { const fe = vr() + p; feats.push([p, fe]); p = fe; }
      else if (lf === 3) keys.push(str(vr()));
      else if (lf === 4) vals.push(rdVal(vr() + p));
      else if (lf === 5) extent = vr();
      else skip(lw);
    }
    layers[name] = { extent, keys, vals, feats };
  }
  return name => {
    const L = layers[name]; if (!L) return [];
    const out = [];
    for (const [f0, fEnd] of L.feats) {
      p = f0;
      let type = 0, tPos = 0, tEnd = 0, gPos = 0, gEnd = 0;
      while (p < fEnd) {
        const ft = vr(), ff = ft >>> 3, fw = ft & 7;
        if (ff === 2) { const n = vr(); tPos = p; tEnd = p + n; p = tEnd; }
        else if (ff === 3) type = vr();
        else if (ff === 4) { const n = vr(); gPos = p; gEnd = p + n; p = gEnd; }
        else skip(fw);
      }
      const props = {};
      p = tPos;
      while (p < tEnd) props[L.keys[vr()]] = L.vals[vr()];
      const rings = [];
      p = gPos;
      let cx = 0, cy = 0, cur = null;
      while (p < gEnd) {
        const cmdInt = vr(), cmd = cmdInt & 7, cnt = cmdInt >>> 3;
        if (cmd === 1) {
          for (let i = 0; i < cnt; i++) { cx += zz(vr()); cy += zz(vr()); cur = [cx, cy]; rings.push(cur); }
        } else if (cmd === 2) {
          for (let i = 0; i < cnt; i++) { cx += zz(vr()); cy += zz(vr()); cur.push(cx, cy); }
        } else if (cmd === 7 && cur && cur.length >= 4) {
          if (cur[0] !== cur[cur.length - 2] || cur[1] !== cur[cur.length - 1]) cur.push(cur[0], cur[1]);
        }
      }
      out.push({ type, props, rings, extent: L.extent });
    }
    return out;
  };
}

function pipFlat(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / ((zj - zi) || 1e-9) + xi) c = !c;
  }
  return c;
}

function mapRoadSpec(cls = '', sub = '', ramp = false) {
  const s = `${cls} ${sub}`.toLowerCase();
  if (/rail|transit|ferry|aerialway|raceway/.test(s)) return null;
  if (/motorway|trunk/.test(s)) return [0, ramp ? 11 : 21];
  if (/primary/.test(s)) return [1, ramp ? 10 : 17.5];
  if (/secondary/.test(s)) return [2, 14];
  if (/tertiary/.test(s)) return [3, 10];
  if (/minor|residential|living_street|unclassified/.test(s)) return [4, 7.2];
  if (/service/.test(s)) return [5, 5.2];
  if (/pedestrian/.test(s)) return [6, 5.5];
  if (/path|footway|cycleway|track|steps/.test(s)) return [7, 2.6];
  return [4, 6.8];
}

function poiCat(cls = '', sub = '') {
  const s = `${cls} ${sub}`.toLowerCase();
  if (/cafe|restaurant|fast_food|bakery|bar|food|biergarten/.test(s)) return 0;
  if (/shop|grocery|supermarket|convenience|clothing|mall|market/.test(s)) return 1;
  if (/hospital|pharmacy|doctors|dentist|clinic|medical/.test(s)) return 2;
  if (/school|college|university|library|book/.test(s)) return 3;
  if (/bank|post|hairdresser|laundry|beauty|lodging|hotel/.test(s)) return 4;
  return 5;
}

// 전통 한옥 밀집 권역 (전주 한옥마을 · 경주 황리단길/교촌 · 안동 하회마을)
const HANOK_ZONES = [
  [35.8151, 127.1530, 1100],
  [35.8325, 129.2145, 1800],
  [36.5391, 128.5180, 1100],
];

export function createKoreaStreamer({ scene, manifest, assetUrl, seoulOv, seoulTilesByNum, terrainDetailInstaller }) {
  const O = manifest.origin;
  const toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
  const toLL = (x, z) => [O.lat - z / O.kz, O.lon + x / O.kx];
  const hanokXZ = HANOK_ZONES.map(([la, lo, r]) => [...toXZ(la, lo), r * r]);

  let kov = null, atlas = null, horizon = null, mvtTpl = null, tplP = null;
  let groundFillHex = 0;
  const demPngCache = new Map(), demPngInflight = new Map();
  const mvtCache = new Map(), mvtInflight = new Map();
  const synthChunkCache = new Map(), synthInflight = new Map();
  const regXZ = [], placeXZ = [];

  const lruGet = (m, k) => { const v = m.get(k); if (v !== undefined) { m.delete(k); m.set(k, v); } return v; };
  const lruSet = (m, k, v, cap) => { m.delete(k); m.set(k, v); while (m.size > cap) m.delete(m.keys().next().value); return v; };

  let scratchCtx = null;
  const getScratch256 = () => {
    if (scratchCtx) return scratchCtx;
    if (typeof OffscreenCanvas !== 'undefined') scratchCtx = new OffscreenCanvas(256, 256).getContext('2d', { willReadFrequently: true });
    else if (typeof document !== 'undefined') {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      scratchCtx = c.getContext('2d', { willReadFrequently: true });
    }
    return scratchCtx;
  };

  function buildHorizonMesh(ov) {
    if (!scene || !ov) return null;
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96, metalness: .02, envMapIntensity: .22 });
    mat.emissive.setHex(groundFillHex);
    terrainDetailInstaller?.(mat);
    const { nx, nz, x0, z0, cell, heights: H, cover: CV } = ov;
    const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), gc = [0, 0, 0];
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k += 3) {
      const q = j * nx + i, cv = CV[q], y = cv === 3 ? -1.2 : H[q], x = x0 + i * cell, z = z0 + j * cell;
      pos[k] = x; pos[k + 1] = y - 3.2; pos[k + 2] = z;
      const sx = H[j * nx + Mn(i + 1, nx - 1)] - H[j * nx + Mx(i - 1, 0)];
      const sz = H[Mn(j + 1, nz - 1) * nx + i] - H[Mx(j - 1, 0) * nx + i];
      const slope = Mh(sx, sz) / (2 * cell), c = COVER_COL[cv] || COVER_COL[0];
      const rock = cv === 1 ? Mx(0, Mn(1, (slope - .35) * 2.4 + (y - 520) / 380)) : 0;
      const jit = cv === 3 ? 1 : .94 + rnd(i, j) * .12;
      gc[0] = c[0]; gc[1] = c[1]; gc[2] = c[2];
      groundMottle(cv, x, z, gc);
      for (let m = 0; m < 3; m++) col[k + m] = (gc[m] * (1 - rock) + .56 * rock) * jit;
    }
    const qW = nx - 1, qH = nz - 1, idx = new Uint32Array(qW * qH * 6);
    const sX0 = seoulOv ? seoulOv.x0 + 1000 : 1e9, sX1 = seoulOv ? seoulOv.x0 + (seoulOv.nx - 1) * seoulOv.cell - 1000 : -1e9;
    const sZ0 = seoulOv ? seoulOv.z0 + 1000 : 1e9, sZ1 = seoulOv ? seoulOv.z0 + (seoulOv.nz - 1) * seoulOv.cell - 1000 : -1e9;
    const seoulQuad = new Uint8Array(qW * qH);
    for (let j = 0, p = 0; j < qH; j++) for (let i = 0; i < qW; i++, p += 6) {
      const qx0 = x0 + i * cell, qz0 = z0 + j * cell;
      if (qx0 >= sX0 && qx0 + cell <= sX1 && qz0 >= sZ0 && qz0 + cell <= sZ1) {
        seoulQuad[j * qW + i] = 1;
        continue;
      }
      const a = j * nx + i, c = a + nx;
      idx[p] = a; idx[p + 1] = c; idx[p + 2] = a + 1;
      idx[p + 3] = a + 1; idx[p + 4] = c; idx[p + 5] = c + 1;
    }
    const baseIdx = idx.slice(), idxAttr = new THREE.BufferAttribute(idx, 1), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(idxAttr); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'korea-horizon-skirt'; mesh.frustumCulled = false; mesh.receiveShadow = mesh.castShadow = false;
    scene.add(mesh);
    return { mesh, mat, idx, baseIdx, idxAttr, qW, qH, nx, nz, x0, z0, cell, seoulQuad, maskedTiles: new Set(), quadCnt: new Uint8Array(qW * qH) };
  }

  function setTileMasked(tx, tz, masked) {
    const h = horizon; if (!h) return;
    const k = tx * 65536 + tz;
    if (masked ? h.maskedTiles.has(k) : !h.maskedTiles.has(k)) return;
    masked ? h.maskedTiles.add(k) : h.maskedTiles.delete(k);
    const qi = Mf((tx * TERRAIN_TILE_SIZE + 500 - h.x0) / h.cell);
    const qj = Mf((tz * TERRAIN_TILE_SIZE + 500 - h.z0) / h.cell);
    if (qi < 0 || qi >= h.qW || qj < 0 || qj >= h.qH) return;
    const q = qj * h.qW + qi;
    if (h.seoulQuad[q]) return;
    const prev = h.quadCnt[q];
    const next = Mx(0, prev + (masked ? 1 : -1));
    h.quadCnt[q] = next;
    if ((prev >= 4) === (next >= 4)) return;
    const p = q * 6;
    if (next >= 4) h.idx.fill(0, p, p + 6);
    else h.idx.set(h.baseIdx.subarray(p, p + 6), p);
    h.idxAttr.needsUpdate = true;
  }

  const readyP = Promise.all([
    fetch(assetUrl(KOREA_OVERVIEW_URL)).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null),
    fetch(assetUrl(KOREA_ATLAS_URL)).then(r => (r.ok ? r.json() : null)).catch(() => null),
  ]).then(([ovBuf, at]) => {
    if (ovBuf) {
      kov = decodeTerrainOverview(ovBuf);
      horizon = buildHorizonMesh(kov);
    }
    if (at) {
      atlas = at;
      for (const [sido, sigungu, la, lo, rKm] of at.regions || []) {
        const [x, z] = toXZ(la, lo);
        regXZ.push({ sido, sigungu, lat: la, lon: lo, x, z, rM: (rKm || 8) * 1000 });
      }
      for (const [name, sub, kind, la, lo] of at.places || []) {
        const [x, z] = toXZ(la, lo);
        placeXZ.push({ name, sub, kind, lat: la, lon: lo, x, z });
      }
    }
    return { kov, atlas };
  });

  function macroHeightAt(x, z) {
    if (!kov) return 0;
    let fx = (x - kov.x0) / kov.cell, fz = (z - kov.z0) / kov.cell;
    if (fx < 0 || fz < 0 || fx > kov.nx - 1 || fz > kov.nz - 1) return 0;
    fx = Mn(Mx(fx, 0), kov.nx - 1.0001); fz = Mn(Mx(fz, 0), kov.nz - 1.0001);
    const i = Mf(fx), j = Mf(fz), u = fx - i, v = fz - j, H = kov.heights, nx = kov.nx;
    const ha = H[j * nx + i], hb = H[j * nx + i + 1], hc = H[(j + 1) * nx + i], hd = H[(j + 1) * nx + i + 1];
    return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
  }

  function macroCoverAt(x, z) {
    if (!kov) return 3;
    const i = Mr((x - kov.x0) / kov.cell), j = Mr((z - kov.z0) / kov.cell);
    return i < 0 || j < 0 || i >= kov.nx || j >= kov.nz ? 3 : kov.cover[j * kov.nx + i];
  }

  function inKoreaTile(tx, tz) {
    const x = tx * TERRAIN_TILE_SIZE, z = tz * TERRAIN_TILE_SIZE;
    return x >= KOREA_WORLD_BOUNDS.x0 && x < KOREA_WORLD_BOUNDS.x1 && z >= KOREA_WORLD_BOUNDS.z0 && z < KOREA_WORLD_BOUNDS.z1;
  }

  function hasLandChunk(tx, tz) {
    const cx = tx * CHUNK_SIZE + 250, cz = tz * CHUNK_SIZE + 250;
    if (cx < KOREA_WORLD_BOUNDS.x0 || cx > KOREA_WORLD_BOUNDS.x1 || cz < KOREA_WORLD_BOUNDS.z0 || cz > KOREA_WORLD_BOUNDS.z1) return false;
    if (!kov) return true;
    const ci = Mr((cx - kov.x0) / kov.cell), cj = Mr((cz - kov.z0) / kov.cell);
    for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
      const i = ci + di, j = cj + dj;
      if (i >= 0 && j >= 0 && i < kov.nx && j < kov.nz && kov.cover[j * kov.nx + i] !== 3) return true;
    }
    return false;
  }

  async function ensureMvtTemplate() {
    if (mvtTpl) return mvtTpl;
    if (!tplP) {
      tplP = fetch('https://tiles.openfreemap.org/planet')
        .then(r => (r.ok ? r.json() : null))
        .then(j => (mvtTpl = j?.tiles?.[0] || null))
        .catch(() => null);
    }
    return tplP;
  }

  async function fetchTerrariumH16(zoom, mx, my, signal) {
    const k = `${zoom}/${mx}/${my}`;
    const hit = lruGet(demPngCache, k);
    if (hit !== undefined) return hit;
    if (demPngInflight.has(k)) return demPngInflight.get(k);
    const prom = (async () => {
      try {
        const ctx = getScratch256();
        if (!ctx || typeof createImageBitmap === 'undefined') return null;
        let res = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${k}.png`, signal ? { signal } : undefined);
        if (!res.ok && res.status !== 404) {
          await new Promise(r => setTimeout(r, 220));
          res = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${k}.png`, signal ? { signal } : undefined);
        }
        if (!res.ok) return res.status === 404 ? lruSet(demPngCache, k, null, 96) : null;
        const bmp = await createImageBitmap(await res.blob());
        ctx.clearRect(0, 0, 256, 256);
        ctx.drawImage(bmp, 0, 0);
        bmp.close?.();
        const d = ctx.getImageData(0, 0, 256, 256).data;
        const h16 = new Int16Array(65536);
        for (let i = 0, p = 0; i < 65536; i++, p += 4) {
          const m = (d[p] * 256 + d[p + 1] + d[p + 2] / 256) - 32768;
          h16[i] = Mx(-500, Mn(32700, Mr(m * 10)));
        }
        return lruSet(demPngCache, k, h16, 96);
      } catch (e) {
        if (e?.name === 'AbortError') throw e;
        return null;
      } finally {
        demPngInflight.delete(k);
      }
    })();
    demPngInflight.set(k, prom);
    return prom;
  }

  function sampleH16(tileMap, zoom, lat, lon) {
    const fx = lon2tileF(lon, zoom), fy = lat2tileF(lat, zoom);
    const mx = Mf(fx), my = Mf(fy), h16 = tileMap.get(`${mx}_${my}`);
    if (!h16) return null;
    const px = Mn(255, Mx(0, (fx - mx) * 256 - 0.5)), py = Mn(255, Mx(0, (fy - my) * 256 - 0.5));
    const x0 = Mf(px), y0 = Mf(py), x1 = Mn(255, x0 + 1), y1 = Mn(255, y0 + 1);
    const u = px - x0, v = py - y0;
    const a = h16[y0 * 256 + x0] * .1, b = h16[y0 * 256 + x1] * .1, c = h16[y1 * 256 + x0] * .1, d = h16[y1 * 256 + x1] * .1;
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  }

  async function fetchMvtParsed(mx, my, signal) {
    const k = `${mx}_${my}`;
    const hit = lruGet(mvtCache, k);
    if (hit !== undefined) return hit;
    if (mvtInflight.has(k)) return mvtInflight.get(k);
    const prom = (async () => {
      try {
        const tpl = await ensureMvtTemplate();
        if (!tpl) return null;
        const u = tpl.replace('{z}', 14).replace('{x}', mx).replace('{y}', my);
        let res = await fetch(u, signal ? { signal } : undefined);
        if (!res.ok && res.status !== 404) {
          await new Promise(r => setTimeout(r, 250));
          res = await fetch(u, signal ? { signal } : undefined);
        }
        if (!res.ok) return res.status === 404 ? lruSet(mvtCache, k, null, 64) : null;
        const rd = decodeMVT(await res.arrayBuffer());
        const projRing = (r, ext, close) => {
          const n = r.length - (close && r.length >= 4 && r[0] === r[r.length - 2] && r[1] === r[r.length - 1] ? 2 : 0);
          if (n < (close ? 6 : 4)) return null;
          const pts = new Float32Array(n);
          let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, cx = 0, cz = 0;
          for (let i = 0; i < n; i += 2) {
            const lon = tile2lon(mx + r[i] / ext, 14), lat = tile2lat(my + r[i + 1] / ext, 14);
            const wx = Mr((lon - O.lon) * O.kx * 10) * .1, wz = Mr(-(lat - O.lat) * O.kz * 10) * .1;
            pts[i] = wx; pts[i + 1] = wz; cx += wx; cz += wz;
            if (wx < x0) x0 = wx; if (wx > x1) x1 = wx;
            if (wz < z0) z0 = wz; if (wz > z1) z1 = wz;
          }
          const vc = n >> 1;
          return { pts, x0, z0, x1, z1, cx: cx / vc, cz: cz / vc };
        };

        const roads = [];
        for (const f of rd('transportation')) {
          if (f.type !== 2 || f.props.brunnel === 'tunnel') continue;
          const spec = mapRoadSpec(f.props.class, f.props.subclass, !!f.props.ramp);
          if (!spec) continue;
          const flags = (f.props.brunnel === 'bridge' ? RFLAG_BRIDGE : 0) | (f.props.oneway ? RFLAG_ONEWAY : 0);
          for (const r of f.rings) {
            const pr = projRing(r, f.extent, false);
            if (pr) roads.push({ c: spec[0], w: spec[1], flags, ...pr });
          }
        }

        const bldgs = [];
        for (const f of rd('building')) {
          if (f.type !== 3 || f.props.hide_3d) continue;
          const rawH = +(f.props.render_height || 0);
          const col = typeof f.props.colour === 'string' && /^#[\da-f]{6}$/i.test(f.props.colour) ? f.props.colour : null;
          for (const r of f.rings) {
            let sa = 0;
            for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) sa += r[j] * r[i + 1] - r[i] * r[j + 1];
            if (sa <= 0) continue; // MVT 다각형 음수 면적 = 중정(구멍) 제외
            const pr = projRing(r, f.extent, true);
            if (!pr || pr.x1 - pr.x0 > 300 || pr.z1 - pr.z0 > 300) continue;
            let area2 = 0, maxE = 0, ax = 1, az = 0;
            const P = pr.pts, nv = P.length >> 1;
            for (let i = 0; i < nv; i++) {
              const j = (i + 1) % nv, xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
              area2 += xi * zj - xj * zi;
              const L = Mh(xj - xi, zj - zi);
              if (L > maxE) { maxE = L; ax = (xj - xi) / L; az = (zj - zi) / L; }
            }
            const area = Ma(area2) * .5;
            if (area < 13) continue;
            let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
            for (let i = 0; i < nv; i++) {
              const u = P[i * 2] * ax + P[i * 2 + 1] * az, v = -P[i * 2] * az + P[i * 2 + 1] * ax;
              if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v;
            }
            const ow = Mx(.5, u1 - u0), od = Mx(.5, v1 - v0), minD = Mn(ow, od), maxD = Mx(ow, od);
            if (minD < 2.3 || maxD / minD > 16) continue;
            bldgs.push({ ...pr, rawH, col, area, minD, aspect: maxD / minD });
          }
        }

        const water = [], waterways = [];
        for (const f of rd('water')) {
          if (f.type !== 3) continue;
          const outers = [], holes = [];
          let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
          for (const r of f.rings) {
            let sa = 0;
            for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) sa += r[j] * r[i + 1] - r[i] * r[j + 1];
            const pr = projRing(r, f.extent, true);
            if (!pr) continue;
            if (pr.x0 < x0) x0 = pr.x0; if (pr.x1 > x1) x1 = pr.x1;
            if (pr.z0 < z0) z0 = pr.z0; if (pr.z1 > z1) z1 = pr.z1;
            (sa >= 0 ? outers : holes).push(pr);
          }
          if (outers.length) water.push({ outers, holes, x0, z0, x1, z1 });
        }
        for (const f of rd('waterway')) {
          if (f.type !== 2 || f.props.brunnel === 'tunnel') continue;
          const w = f.props.class === 'river' ? 28 : f.props.class === 'canal' ? 16 : 9;
          for (const r of f.rings) {
            const pr = projRing(r, f.extent, false);
            if (pr) waterways.push({ ...pr, w });
          }
        }

        const zones = [];
        const addZone = (list, mapFn) => {
          for (const f of list) {
            if (f.type !== 3) continue;
            const zk = mapFn(f.props.class, f.props.subclass);
            if (!zk) continue;
            for (const r of f.rings) {
              let sa = 0;
              for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) sa += r[j] * r[i + 1] - r[i] * r[j + 1];
              if (sa <= 0) continue;
              const pr = projRing(r, f.extent, true);
              if (pr) zones.push({ zk, ...pr });
            }
          }
        };
        addZone(rd('landuse'), c => (
          /school|college|university|kindergarten/.test(c) ? 4
            : /commercial|retail/.test(c) ? 3
              : /industrial|railway/.test(c) ? 6
                : /hospital|civic/.test(c) ? 7
                  : /residential|suburb/.test(c) ? 11
                    : /park|cemetery|grass|pitch|stadium/.test(c) ? 2 : 0
        ));
        addZone(rd('landcover'), c => (c === 'wood' ? 1 : c === 'grass' || c === 'farmland' ? 2 : 0));
        addZone(rd('park'), () => 2);

        const pois = [];
        for (const f of rd('poi')) {
          if (f.type !== 1 || !f.rings.length) continue;
          const nm = f.props['name:ko'] || f.props.name;
          if (!nm || nm.length < 2) continue;
          const r = f.rings[0];
          const lon = tile2lon(mx + r[0] / f.extent, 14), lat = tile2lat(my + r[1] / f.extent, 14);
          const [wx, wz] = toXZ(lat, lon);
          pois.push([Mr(wx * 10) * .1, Mr(wz * 10) * .1, poiCat(f.props.class, f.props.subclass), nm]);
        }

        return lruSet(mvtCache, k, { roads, bldgs, water, waterways, zones, pois }, 56);
      } catch (e) {
        if (e?.name === 'AbortError') throw e;
        return null;
      } finally {
        mvtInflight.delete(k);
      }
    })();
    mvtInflight.set(k, prom);
    return prom;
  }

  async function mvtTilesForBox(x0, z0, x1, z1, signal) {
    const [latN, lonW] = toLL(x0, z0), [latS, lonE] = toLL(x1, z1);
    const mx0 = Mf(lon2tileF(lonW, 14)), mx1 = Mf(lon2tileF(lonE, 14));
    const my0 = Mf(lat2tileF(latN, 14)), my1 = Mf(lat2tileF(latS, 14));
    const jobs = [];
    for (let mx = mx0; mx <= mx1; mx++) for (let my = my0; my <= my1; my++) jobs.push(fetchMvtParsed(mx, my, signal));
    return (await Promise.all(jobs)).filter(Boolean);
  }

  async function buildTerrain(tx, tz, signal, fast = false) {
    await readyP;
    const n = 105, cell = 10, halo = 2;
    const x0 = tx * TERRAIN_TILE_SIZE - halo * cell, z0 = tz * TERRAIN_TILE_SIZE - halo * cell;
    const x1 = x0 + (n - 1) * cell, z1 = z0 + (n - 1) * cell;
    const [latN, lonW] = toLL(x0, z0), [latS, lonE] = toLL(x1, z1);
    const zoom = fast ? 12 : 14;
    const mx0 = Mf(lon2tileF(lonW, zoom)), mx1 = Mf(lon2tileF(lonE, zoom));
    const my0 = Mf(lat2tileF(latN, zoom)), my1 = Mf(lat2tileF(latS, zoom));

    const demJobs = [];
    for (let mx = mx0; mx <= mx1; mx++) for (let my = my0; my <= my1; my++) {
      demJobs.push(fetchTerrariumH16(zoom, mx, my, signal).then(v => [`${mx}_${my}`, v]));
    }
    const [demEntries, mvts] = await Promise.all([
      Promise.all(demJobs),
      !fast && hasLandChunk(tx * 2, tz * 2) ? mvtTilesForBox(x0 + 20, z0 + 20, x1 - 20, z1 - 20, signal) : Promise.resolve([]),
    ]);
    const demMap = new Map(demEntries.filter(([, v]) => v));

    const heights = new Float32Array(n * n);
    const cover = new Uint8Array(n * n);
    for (let j = 0; j < n; j++) {
      const wz = z0 + j * cell;
      for (let i = 0; i < n; i++) {
        const wx = x0 + i * cell, q = j * n + i;
        const [la, lo] = toLL(wx, wz);
        let h = sampleH16(demMap, zoom, la, lo);
        if (h === null) h = macroHeightAt(wx, wz);
        const mCv = macroCoverAt(wx, wz);
        if (h <= 0.12 && mCv === 3) { heights[q] = 0; cover[q] = 3; }
        else { heights[q] = Mx(0, h); cover[q] = mCv === 3 ? 2 : mCv; }
      }
    }

    // 경사도 기반 산림 기본 피복 분류 + MVT 정밀 수계/공원/시가지 피복 합성
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const q = j * n + i;
      if (cover[q] === 3) continue;
      const sx = heights[j * n + Mn(n - 1, i + 1)] - heights[j * n + Mx(0, i - 1)];
      const sz = heights[Mn(n - 1, j + 1) * n + i] - heights[Mx(0, j - 1) * n + i];
      const slp = Mh(sx, sz) / (2 * cell);
      if (heights[q] > 95 || slp > 0.13) cover[q] = 1;
    }

    for (const m of mvts) {
      for (const z of m.zones) {
        if (z.x1 < x0 || z.x0 > x1 || z.z1 < z0 || z.z0 > z1) continue;
        const cv = z.zk === 1 ? 1 : z.zk === 2 ? 2 : z.zk === 4 ? 5 : 0;
        const i0 = Mx(0, Mc((z.x0 - x0) / cell)), i1 = Mn(n - 1, Mf((z.x1 - x0) / cell));
        const j0 = Mx(0, Mc((z.z0 - z0) / cell)), j1 = Mn(n - 1, Mf((z.z1 - z0) / cell));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          if (cover[j * n + i] !== 3 && pipFlat(x0 + i * cell, z0 + j * cell, z.pts)) cover[j * n + i] = cv;
        }
      }
      for (const b of m.bldgs) {
        const i = Mr((b.cx - x0) / cell), j = Mr((b.cz - z0) / cell);
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          const ii = i + di, jj = j + dj;
          if (ii >= 0 && jj >= 0 && ii < n && jj < n && cover[jj * n + ii] !== 3) cover[jj * n + ii] = 0;
        }
      }
      for (const w of m.water) {
        if (w.x1 < x0 || w.x0 > x1 || w.z1 < z0 || w.z0 > z1) continue;
        const i0 = Mx(0, Mc((w.x0 - x0) / cell)), i1 = Mn(n - 1, Mf((w.x1 - x0) / cell));
        const j0 = Mx(0, Mc((w.z0 - z0) / cell)), j1 = Mn(n - 1, Mf((w.z1 - z0) / cell));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const wx = x0 + i * cell, wz = z0 + j * cell;
          if (w.outers.some(o => wx >= o.x0 && wx <= o.x1 && wz >= o.z0 && wz <= o.z1 && pipFlat(wx, wz, o.pts))
            && !w.holes.some(h => wx >= h.x0 && wx <= h.x1 && wz >= h.z0 && wz <= h.z1 && pipFlat(wx, wz, h.pts))) {
            const q = j * n + i;
            cover[q] = 3;
            heights[q] = heights[q] < 6 ? 0 : heights[q] - 1.1;
          }
        }
      }
      for (const ww of m.waterways) {
        if (ww.x1 < x0 || ww.x0 > x1 || ww.z1 < z0 || ww.z0 > z1 || ww.w < 14) continue;
        const P = ww.pts, hr = Mx(1, Mr(ww.w / (2 * cell)));
        for (let k = 0; k + 3 < P.length; k += 2) {
          const ax = P[k], az = P[k + 1], bx = P[k + 2], bz = P[k + 3], st = Mx(1, Mc(Mh(bx - ax, bz - az) / 8));
          for (let s = 0; s <= st; s++) {
            const ci = Mr((ax + (bx - ax) * (s / st) - x0) / cell), cj = Mr((az + (bz - az) * (s / st) - z0) / cell);
            for (let dj = -hr; dj <= hr; dj++) for (let di = -hr; di <= hr; di++) {
              const ii = ci + di, jj = cj + dj;
              if (ii >= 0 && jj >= 0 && ii < n && jj < n) cover[jj * n + ii] = 3;
            }
          }
        }
      }
    }

    // 인접 서울 1000m 프리베이크 타일과 경계 고도 무봉합 스티칭 (T-균열 0.000m 보장)
    if (seoulTilesByNum) {
      const stitch = (ntx, ntz, fn) => {
        const nb = seoulTilesByNum.get(ntx * 65536 + ntz);
        if (nb && nb.n === n) fn(nb);
      };
      // 서쪽(tx-1): b=0..4 -> ni=100..104 (b=2 공유 경계 <-> ni=102), b=5..8 완충 블렌딩
      stitch(tx - 1, tz, nb => {
        for (let j = 0; j < n; j++) for (let b = 0; b <= 8; b++) {
          const ni = Mn(104, 100 + b), w = b <= 3 ? 1 : (9 - b) / 6;
          heights[j * n + b] = nb.heights[j * n + ni] * w + heights[j * n + b] * (1 - w);
          if (b <= 3) cover[j * n + b] = nb.cover[j * n + ni];
        }
      });
      // 동쪽(tx+1): i=104-b, b=0..4 -> ni=4..0 (b=2,i=102 공유 경계 <-> ni=2)
      stitch(tx + 1, tz, nb => {
        for (let j = 0; j < n; j++) for (let b = 0; b <= 8; b++) {
          const i = n - 1 - b, ni = Mx(0, 4 - b), w = b <= 3 ? 1 : (9 - b) / 6;
          heights[j * n + i] = nb.heights[j * n + ni] * w + heights[j * n + i] * (1 - w);
          if (b <= 3) cover[j * n + i] = nb.cover[j * n + ni];
        }
      });
      // 북쪽(tz-1): b=0..4 -> nj=100..104 (b=2 공유 경계 <-> nj=102)
      stitch(tx, tz - 1, nb => {
        for (let i = 0; i < n; i++) for (let b = 0; b <= 8; b++) {
          const nj = Mn(104, 100 + b), w = b <= 3 ? 1 : (9 - b) / 6;
          heights[b * n + i] = nb.heights[nj * n + i] * w + heights[b * n + i] * (1 - w);
          if (b <= 3) cover[b * n + i] = nb.cover[nj * n + i];
        }
      });
      // 남쪽(tz+1): j=104-b, b=0..4 -> nj=4..0 (b=2,j=102 공유 경계 <-> nj=2)
      stitch(tx, tz + 1, nb => {
        for (let i = 0; i < n; i++) for (let b = 0; b <= 8; b++) {
          const j = n - 1 - b, nj = Mx(0, 4 - b), w = b <= 3 ? 1 : (9 - b) / 6;
          heights[j * n + i] = nb.heights[nj * n + i] * w + heights[j * n + i] * (1 - w);
          if (b <= 3) cover[j * n + i] = nb.cover[nj * n + i];
        }
      });
    }

    return encodeTerrainTile({ tx, tz, cell, n, halo, heights, cover });
  }

  async function buildChunk(tx, tz, signal) {
    const ck = `${tx},${tz}`;
    const hit = lruGet(synthChunkCache, ck);
    if (hit) return hit;
    if (synthInflight.has(ck)) return synthInflight.get(ck);

    const prom = (async () => {
      try {
        await readyP;
        const cx0 = tx * CHUNK_SIZE, cz0 = tz * CHUNK_SIZE, cx1 = cx0 + CHUNK_SIZE, cz1 = cz0 + CHUNK_SIZE;
        const mvts = await mvtTilesForBox(cx0 - 25, cz0 - 25, cx1 + 25, cz1 + 25, signal);

        const roads = [], roadGrid = new Map(), seenSeg = new Set();
        const rgK = (ix, iz) => ix * 100003 + iz;
        const addRSeg = (ax, az, bx, bz) => {
          for (let gx = Mf(Mn(ax, bx) / 28), gx1 = Mf(Mx(ax, bx) / 28); gx <= gx1; gx++)
            for (let gz = Mf(Mn(az, bz) / 28), gz1 = Mf(Mx(az, bz) / 28); gz <= gz1; gz++) {
              const k = rgK(gx, gz); let a = roadGrid.get(k); if (!a) roadGrid.set(k, a = []); a.push([ax, az, bx, bz]);
            }
        };

        if (mvts.length) {
          for (const m of mvts) {
            for (const r of m.roads) {
              if (r.x1 < cx0 - 30 || r.x0 > cx1 + 30 || r.z1 < cz0 - 30 || r.z0 > cz1 + 30) continue;
              const P = r.pts;
              let run = null;
              for (let i = 0; i + 3 < P.length; i += 2) {
                const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3];
                const mx = (ax + bx) * .5, mz = (az + bz) * .5;
                if (Mf(mx / CHUNK_SIZE) === tx && Mf(mz / CHUNK_SIZE) === tz) {
                  const sk = `${r.c}:${Mr(mx * 2)},${Mr(mz * 2)}`;
                  if (seenSeg.has(sk)) { if (run && run.length >= 4) roads.push({ c: r.c, w: r.w, flags: r.flags, pts: run }); run = null; continue; }
                  seenSeg.add(sk);
                  if (!(r.flags & RFLAG_BRIDGE) && r.c <= 4) addRSeg(ax, az, bx, bz);
                  if (!run) run = [ax, az, bx, bz];
                  else { run.push(bx, bz); }
                } else if (run) {
                  if (run.length >= 4) roads.push({ c: r.c, w: r.w, flags: r.flags, pts: run });
                  run = null;
                }
              }
              if (run && run.length >= 4) roads.push({ c: r.c, w: r.w, flags: r.flags, pts: run });
            }
          }
        } else if (atlas?.roads) {
          // 오프라인 폴백: 전국 고속도로·국도 간선망에서 이 청크 통과 구간 합성
          for (const ar of atlas.roads) {
            const c = ar[0], w = ar[1];
            for (let i = 2; i + 3 < ar.length; i += 2) {
              const ax = ar[i], az = ar[i + 1], bx = ar[i + 2], bz = ar[i + 3];
              if (Mx(ax, bx) < cx0 - 60 || Mn(ax, bx) > cx1 + 60 || Mx(az, bz) < cz0 - 60 || Mn(az, bz) > cz1 + 60) continue;
              roads.push({ c, w, flags: 0, pts: [Mn(cx1 + 120, Mx(cx0 - 120, ax)), Mn(cz1 + 120, Mx(cz0 - 120, az)), Mn(cx1 + 120, Mx(cx0 - 120, bx)), Mn(cz1 + 120, Mx(cz0 - 120, bz))] });
            }
          }
        }

        // 토지이용 구역 판별 및 한옥 권역 체크
        const zonePolys = [];
        for (const m of mvts) for (const z of m.zones) {
          if (z.x1 >= cx0 && z.x0 <= cx1 && z.z1 >= cz0 && z.z0 <= cz1 && z.zk >= 3) zonePolys.push(z);
        }
        const zoneAt = (x, z) => {
          for (const zp of zonePolys) if (x >= zp.x0 && x <= zp.x1 && z >= zp.z0 && z <= zp.z1 && pipFlat(x, z, zp.pts)) return zp.zk;
          return 0;
        };
        const cMidX = cx0 + 250, cMidZ = cz0 + 250;
        const inHanokZone = hanokXZ.some(([hx, hz, r2]) => (cMidX - hx) ** 2 + (cMidZ - hz) ** 2 <= r2);

        const bCands = [], seenB = new Set();
        for (const m of mvts) {
          for (const b of m.bldgs) {
            if (b.cx < cx0 || b.cx >= cx1 || b.cz < cz0 || b.cz >= cz1) continue;
            const bk = `${Mr(b.cx)},${Mr(b.cz)}`;
            if (seenB.has(bk)) continue;
            seenB.add(bk);

            // 도로 중심선 침범 제거
            let hitR = false;
            for (let gx = Mf(b.x0 / 28), gx1 = Mf(b.x1 / 28); gx <= gx1 && !hitR; gx++) {
              for (let gz = Mf(b.z0 / 28), gz1 = Mf(b.z1 / 28); gz <= gz1 && !hitR; gz++) {
                const segs = roadGrid.get(rgK(gx, gz)); if (!segs) continue;
                for (const [ax, az, bx, bz] of segs) {
                  if (Mx(ax, bx) < b.x0 || Mn(ax, bx) > b.x1 || Mx(az, bz) < b.z0 || Mn(az, bz) > b.z1) continue;
                  const st = Mx(1, Mc(Mh(bx - ax, bz - az) / 2));
                  for (let s = 0; s <= st; s++) {
                    const qx = ax + (bx - ax) * (s / st), qz = az + (bz - az) * (s / st);
                    if (qx >= b.x0 && qx <= b.x1 && qz >= b.z0 && qz <= b.z1 && pipFlat(qx, qz, b.pts)) { hitR = true; break; }
                  }
                  if (hitR) break;
                }
              }
            }
            if (hitR) continue;

            const zk = zoneAt(b.cx, b.cz), hSeed = rnd(Mr(b.cx * 3), Mr(b.cz * 3)), rSeed = rnd(Mr(b.cz * 5), Mr(b.cx * 2));
            let kind = zk === 4 ? 4 : zk === 6 ? 6 : zk === 7 ? 7 : zk === 3 ? 3 : 0;
            let h = b.rawH;
            if (h > 6.5) {
              if (!kind) kind = (h >= 28 && b.aspect >= 1.9 && zk !== 3) ? 1 : h <= 11 && b.area < 210 ? 2 : 3;
            } else {
              // OSM 높이 미기재 건물: 용도지역·바닥면적·형상비 기반 한국 도시 건축 스케일 복원
              if (inHanokZone && b.area < 360) {
                kind = 2; h = 4.6 + hSeed * 2.2;
              } else if (kind === 4) {
                h = 13.5 + hSeed * 5;
              } else if (kind === 6) {
                h = 8.5 + hSeed * 5;
              } else if (zk === 11 && b.area >= 340 && b.aspect >= 2.15 && b.minD >= 9 && b.minD <= 22) {
                kind = 1; h = 38 + Mf(hSeed * 12) * 2.9; // 한국 판상형 아파트 단지
              } else if (zk === 3 || (b.area >= 175 && rSeed < 0.52)) {
                kind = 3; h = 10.5 + Mf(hSeed * 5) * 3.4; // 근린생활·상가 건물 (1층 상가·간판 생성)
              } else {
                kind = 2; h = 6.8 + Mf(hSeed * 3) * 2.8; // 다세대 빌라·단독주택
              }
            }
            h = Mx(3.6, Mn(560, Mr(h * 10) * .1));

            let roofIdx = 0;
            if (b.col) {
              const hx = b.col;
              roofIdx = nearestRoofPaletteIndex(parseInt(hx.slice(1, 3), 16), parseInt(hx.slice(3, 5), 16), parseInt(hx.slice(5, 7), 16));
            } else if (inHanokZone && h < 10) {
              roofIdx = 8; // 한옥 먹기와
            } else if (kind === 2) {
              roofIdx = [1, 2, 6, 8, 9, 15][Mf(rSeed * 6)];
            } else if (kind === 6) {
              roofIdx = rSeed < 0.6 ? 11 : 9; // 공업단지 청색·징크 강판 지붕
            } else {
              roofIdx = [1, 3, 4, 5, 10, 14][Mf(rSeed * 6)];
            }
            const baseFlags = (kind === 3 && h >= 28 && rSeed < 0.55) ? BFLAG_GLASS : 0;
            bCands.push({ h, k: kind, flags: packRoofFlags(baseFlags, roofIdx), pts: Array.from(b.pts), score: h * 4 + Mn(600, b.area) });
          }
        }
        if (bCands.length > 620) bCands.sort((a, b) => b.score - a.score).length = 620;

        const signs = [], seenP = new Set();
        for (const m of mvts) {
          for (const [px, pz, cat, nm] of m.pois) {
            if (px < cx0 - 8 || px > cx1 + 8 || pz < cz0 - 8 || pz > cz1 + 8) continue;
            const pk = `${Mr(px / 4)},${Mr(pz / 4)}:${nm}`;
            if (seenP.has(pk)) continue;
            seenP.add(pk);
            signs.push([px, pz, 0, cat, nm]);
            if (signs.length >= 44) break;
          }
          if (signs.length >= 44) break;
        }

        const out = { raw: encodeChunk(tx, tz, bCands, roads), signs };
        return lruSet(synthChunkCache, ck, out, 96);
      } finally {
        synthInflight.delete(ck);
      }
    })();
    synthInflight.set(ck, prom);
    return prom;
  }

  function detectRegion(lat, lon) {
    if (!regXZ.length) return null;
    const [x, z] = toXZ(lat, lon);
    let best = null, bestSc = 1e9;
    for (const r of regXZ) {
      const d = Mh(x - r.x, z - r.z), sc = d / Mx(4000, r.rM);
      if (d < bestSc) { bestSc = d; best = r; }
      void sc;
    }
    if (!best) return null;
    let nearP = null, pd = 18000;
    for (const p of placeXZ) {
      const d = Mh(x - p.x, z - p.z);
      if (d < pd) { pd = d; nearP = p; }
    }
    return { sido: best.sido, sigungu: best.sigungu, label: `${best.sido} ${best.sigungu}`, nearPlace: nearP, nearDistM: pd };
  }

  return {
    readyP,
    get kov() { return kov; },
    get atlas() { return atlas; },
    get places() { return placeXZ; },
    get regions() { return regXZ; },
    macroHeightAt,
    macroCoverAt,
    inKoreaTile,
    hasLandChunk,
    setTileMasked,
    setGroundFill: hex => { groundFillHex = hex; horizon?.mat?.emissive.setHex(hex); },
    buildTerrain,
    buildChunk,
    detectRegion,
  };
}
