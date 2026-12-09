// 범용 근접 스트리밍 특화 구역 로더 & 서울 4대 캠퍼스 건축 컴파일러
import * as THREE from './three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { heightAt, assetUrl, bounds } from './streamer.js';
import { disposeObject3D } from './zero-hitch.js';
import earcut from './earcut.js';

const { min: Mn, max: Mx, floor: Mf, round: Mr, ceil: Mc, sin: Ms, cos: Mcs, hypot: Mh, atan2: Ma, PI } = Math;
const LOCAL_KZ = 111327.28, SOLID_U = 0.015, SOLID_V = 0.985;
const STYLE_QUAD = { granite: [0, 0, 0xf7f5f0], brick: [1, 0, 0xf4ebe6], brick_heritage: [1, 0, 0xefe3dc], curtain: [0, 1, 0xe8f2fc], modern: [1, 1, 0xf6f6f4] };
const AREA_PAL = {
  water: [.16, .39, .46, .14], fountain: [.2, .46, .56, .16], grass: [.3, .48, .26, .08], meadow: [.32, .5, .27, .08],
  park: [.29, .46, .26, .07], garden: [.31, .49, .28, .08], square: [.74, .71, .66, .12], pitch: [.28, .52, .3, .11],
  track: [.66, .34, .27, .1], stadium: [.32, .5, .32, .1],
};
const _col = new THREE.Color();

let sharedAssets = null;
function getSharedCampusAssets() {
  if (sharedAssets) return sharedAssets;
  const S = 512, H = 256, mkC = () => { const c = document.createElement('canvas'); c.width = c.height = S; return [c, c.getContext('2d')]; };
  const [dc, dg] = mkC(), [ec, eg] = mkC();
  eg.fillStyle = '#000'; eg.fillRect(0, 0, S, S);
  for (const [qx, qy, [base, mortar, rowH, bStep, spandrel, lintel, gTop, gBot, mull, cols, rows, pX, pY, lit]] of [
    [0, 0, ['#e5e1d8', 'rgba(120,115,104,.22)', 8, 24, '#d3cec3', '#f3f0e8', '#35485c', '#536c84', '#beb9ae', 6, 6, .18, .2, 48]],
    [1, 0, ['#a65341', 'rgba(225,214,200,.2)', 5, 12, '#8f4434', '#dfd9cc', '#2c3a48', '#465a6e', '#dcd5c7', 6, 6, .21, .22, 44]],
    [0, 1, ['#5a7690', 'rgba(210,225,240,.25)', 10, 0, '#3d5266', 0, '#4e7191', '#7aa0bf', '#aac0d4', 8, 7, .07, .11, 62]],
    [1, 1, ['#ebe8e0', 'rgba(140,138,132,.16)', 10, 0, '#d8d5cc', '#f7f5f0', '#384c61', '#58738e', '#cfd3d8', 7, 6, .15, .2, 52]],
  ]) {
    const ox = qx * H, oy = qy * H;
    dg.fillStyle = base; dg.fillRect(ox, oy, H, H);
    dg.fillStyle = mortar;
    for (let y = 0; y < H; y += rowH) dg.fillRect(ox, oy + y, H, 1);
    if (bStep) for (let r = 0; r * rowH < H; r++) for (let x = (r % 2) * (bStep >> 1); x < H; x += bStep) dg.fillRect(ox + x, oy + r * rowH, 1, rowH);
    const cw = H / cols, rh = H / rows;
    for (let r = 0; r < rows; r++) {
      const wy = oy + r * rh;
      dg.fillStyle = spandrel; dg.fillRect(ox, wy, H, Mx(2, rh * .22));
      for (let c = 0; c < cols; c++) {
        const wx = ox + c * cw + cw * pX, ww = cw * (1 - pX * 2), wh = rh * (1 - pY * 2), wT = wy + rh * pY + 1;
        if (lintel) { dg.fillStyle = lintel; dg.fillRect(wx - 1, wT - 2, ww + 2, 2); }
        const gr = dg.createLinearGradient(0, wT, 0, wT + wh);
        gr.addColorStop(0, gTop); gr.addColorStop(1, gBot);
        dg.fillStyle = gr; dg.fillRect(wx, wT, ww, wh);
        dg.fillStyle = mull; dg.fillRect(wx + ww * .5 - .6, wT, 1.2, wh);
        const seed = ((qx * 7 + qy * 13 + r * 31 + c * 17) * 1103515245) >>> 0;
        if (seed % 100 < lit) { eg.fillStyle = seed % 5 === 0 ? '#bfe0ff' : seed % 3 === 0 ? '#ffe4ad' : '#ffcc7a'; eg.fillRect(wx + 1, wT + 1, Mx(2, ww - 2), Mx(2, wh - 2)); }
      }
    }
  }
  const map = new THREE.CanvasTexture(dc), emissiveMap = new THREE.CanvasTexture(ec);
  map.colorSpace = emissiveMap.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const bldgMat = new THREE.MeshStandardMaterial({ map, emissive: new THREE.Color(0xffffff), emissiveMap, emissiveIntensity: 0, vertexColors: true, roughness: .62, metalness: .14 });
  const groundMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: .04, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const paint = (g, fn) => {
    const p = g.attributes.position, a = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) fn(a, i * 3, p.getY(i));
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    const ng = g.index ? g.toNonIndexed() : g;
    ng.deleteAttribute('uv');
    return ng;
  };
  const crown = new THREE.SphereGeometry(2.05, 7, 5).scale(1, 1.15, 1).translate(0, 4.35, 0);
  const trunk = new THREE.CylinderGeometry(.22, .3, 2.7, 6).translate(0, 1.35, 0);
  const treeGeo = mergeGeometries([
    paint(crown, (a, o, y) => { const s = .8 + Mx(0, (y - 2.6) * .08); a[o] = .23 * s; a[o + 1] = .43 * s; a[o + 2] = .19 * s; }),
    paint(trunk, (a, o) => { a[o] = .32; a[o + 1] = .24; a[o + 2] = .18; }),
  ]);
  const treeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, flatShading: true });
  return (sharedAssets = { bldgMat, groundMat, treeGeo, treeMat });
}

function mkCol(withUV = true) {
  const pos = [], nor = [], col = [], uv = withUV ? [] : null;
  const tri = (ax, ay, az, bx, by, bz, cx, cy, cz, r, g, b, u0 = SOLID_U, v0 = SOLID_V, u1 = SOLID_U, v1 = SOLID_V, u2 = SOLID_U, v2 = SOLID_V) => {
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Mh(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    nor.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    col.push(r, g, b, r, g, b, r, g, b);
    if (uv) uv.push(u0, v0, u1, v1, u2, v2);
  };
  const quad = (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, r, g, b, u0 = SOLID_U, v0 = SOLID_V, u1 = SOLID_U, v1 = SOLID_V) => {
    tri(ax, ay, az, bx, by, bz, cx, cy, cz, r, g, b, u0, v0, u1, v0, u1, v1);
    tri(ax, ay, az, cx, cy, cz, dx, dy, dz, r, g, b, u0, v0, u1, v1, u0, v1);
  };
  const box = (cx, cy, cz, sx, sy, sz, ry, hex, rz = 0) => {
    _col.set(hex);
    const { r, g, b } = _col, hx = sx * .5, hy = sy * .5, hz = sz * .5, cyw = Mcs(ry), syw = Ms(ry), cr = Mcs(rz), sr = Ms(rz);
    const pt = (lx, ly, lz) => { const rx = lx * cr - ly * sr; return [cx + rx * cyw + lz * syw, cy + lx * sr + ly * cr, cz - rx * syw + lz * cyw]; };
    const V = [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]].map(([a, b2, c]) => pt(a * hx, b2 * hy, c * hz));
    const F = [[3, 2, 6, 7, 1], [1, 0, 4, 5, .94], [0, 3, 7, 4, .88], [2, 1, 5, 6, .9], [7, 6, 5, 4, 1.06]];
    if (rz) F.push([0, 1, 2, 3, .82]);
    for (const [a, b2, c, d, s] of F) quad(...V[a], ...V[b2], ...V[c], ...V[d], Mn(1, r * s), Mn(1, g * s), Mn(1, b * s));
  };
  const toGeo = () => {
    if (!pos.length) return null;
    const g = new THREE.BufferGeometry();
    for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]])
      if (a) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s));
    g.computeBoundingSphere();
    return g;
  };
  return { tri, quad, box, toGeo };
}

function signedArea2D(pts) {
  let s = 0;
  for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) s += pts[j] * pts[i + 1] - pts[i] * pts[j + 1];
  return s * .5;
}

function addExtrudedBuilding(col, worldPts, yBase, yMinG, height, style) {
  const n = worldPts.length >> 1;
  if (n < 3) return;
  let pts = worldPts;
  if (signedArea2D(worldPts) > 0) {
    pts = new Float32Array(worldPts.length);
    for (let i = 0; i < n; i++) { pts[i * 2] = worldPts[(n - 1 - i) * 2]; pts[i * 2 + 1] = worldPts[(n - 1 - i) * 2 + 1]; }
  }
  const [qx, qy, tintHex] = STYLE_QUAD[style] || STYLE_QUAD.modern;
  _col.setHex(tintHex);
  const tr = _col.r, tg = _col.g, tb = _col.b;
  const uMin = qx * .5 + .006, uSpan = .488, vMin = (1 - (qy + 1) * .5) + .006, vSpan = .488;
  const yBot = Mn(yBase, yMinG) - 6, yTop = yBase + height, yPl = yBase + .75;
  const vRep = Mn(.96, Mx(.18, (height / 22) % .92 || .5));
  const pCol = style === 'curtain' ? [.34, .42, .5] : style.startsWith('brick') ? [.76, .73, .68] : [.55, .57, .6];

  let accL = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = pts[i * 2], az = pts[i * 2 + 1], bx = pts[j * 2], bz = pts[j * 2 + 1], segL = Mh(bx - ax, bz - az);
    if (segL < .05) continue;
    col.quad(ax, yBot, az, bx, yBot, bz, bx, yPl, bz, ax, yPl, az, .73, .71, .67);
    const tiles = Mx(1, Mn(3, Mr(segL / 18))), stepL = segL / tiles;
    for (let s = 0; s < tiles; s++) {
      const t0 = s / tiles, t1 = (s + 1) / tiles;
      const u0 = uMin + (((accL + s * stepL) % 24) / 24) * (uSpan * .35);
      col.quad(ax + (bx - ax) * t0, yPl, az + (bz - az) * t0, ax + (bx - ax) * t1, yPl, az + (bz - az) * t1, ax + (bx - ax) * t1, yTop, az + (bz - az) * t1, ax + (bx - ax) * t0, yTop, az + (bz - az) * t0, tr, tg, tb, u0, vMin, Mn(uMin + uSpan, u0 + Mn(uSpan * .64, (stepL / 26) * uSpan)), vMin + vRep * vSpan);
    }
    accL += segL;
    col.quad(ax, yTop, az, bx, yTop, bz, bx, yTop + .46, bz, ax, yTop + .46, az, ...pCol);
  }

  let m = n;
  if (m > 3 && (pts[0] - pts[(m - 1) * 2]) ** 2 + (pts[1] - pts[(m - 1) * 2 + 1]) ** 2 < .01) m--;
  if (m < 3) return;
  const flat = m === n ? pts : pts.subarray(0, m * 2), tris = earcut(flat);
  const rc = style === 'brick_heritage' ? [.42, .3, .27] : style === 'curtain' ? [.36, .43, .5] : [.58, .6, .62];
  for (let i = 0; i < tris.length; i += 3) {
    const a = tris[i] * 2, b = tris[i + 1] * 2, c = tris[i + 2] * 2;
    const ny = (flat[c] - flat[a]) * (flat[b + 1] - flat[a + 1]) - (flat[b] - flat[a]) * (flat[c + 1] - flat[a + 1]);
    const p1 = ny >= 0 ? b : c, p2 = ny >= 0 ? c : b;
    col.tri(flat[a], yTop + .24, flat[a + 1], flat[p1], yTop + .24, flat[p1 + 1], flat[p2], yTop + .24, flat[p2 + 1], ...rc);
  }
  if (style === 'brick_heritage') {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < m * 2; i += 2) { x0 = Mn(x0, flat[i]); x1 = Mx(x1, flat[i]); z0 = Mn(z0, flat[i + 1]); z1 = Mx(z1, flat[i + 1]); }
    col.box((x0 + x1) * .5, yTop + 1.05, (z0 + z1) * .5, Mx(4, (x1 - x0) * .72), 1.35, Mx(4, (z1 - z0) * .72), 0, 0x5c3c35);
  }
}

function addMonument(col, m, wx, wz, y0, colors) {
  const ry = m.ry || 0, cr = Mcs(ry), sr = Ms(ry), k = m.kind;
  const bx = (lx, dy, lz, sx, sy, sz, hex, rz = 0) => col.box(wx + lx * cr + lz * sr, y0 + dy, wz - lx * sr + lz * cr, sx, sy, sz, ry, hex, rz);
  if (k === 'snu_sha_gate') {
    const H = 12.4, T = .88, D = 1.06, st = 0xdce2ea, sd = 0xc2ccd8, dL = Mh(2.35, H - 1.5), t = Ma(2.35, H - 1.5);
    [[0, .28, 0, 16.4, .56, 4.4, 0xcfcac0], [0, .64, 0, 14.8, .24, 3.4, 0xe2ded5], [-5.4, .7 + H * .5, 0, T, H, D, st], [3.8, .7 + H * .5, 0, T, H, D, st],
      [-.6, .7 + H - T * .5, 0, 10.6, T, D, st], [-3.1, 1.55, 0, 5.4, T * .82, D * .92, sd], [-2.45, .7 + H * .48, 0, T * .88, dL, D * .92, st, -t],
      [-.15, .7 + H * .48, 0, T * .88, dL, D * .92, sd, t], [5.25, .7 + H * .64, 0, 2.4, T * .82, D * .9, st], [5.25, .7 + H * .44, 0, 2.4, T * .82, D * .9, st]].forEach(r => bx(...r));
    return { plateText: '서울대학교 · SEOUL NATIONAL UNIVERSITY', plateW: 6.4, plateH: .75, px: wx, py: y0 + 1.25, pz: wz, ry };
  }
  if (k === 'memorial_419') [[0, .25, 0, 6.2, .5, 6.2, 0xc4bdb0], [0, .65, 0, 4.4, .4, 4.4, 0xd4cec2], [-.65, 5.8, 0, .88, 10.2, .88, 0xd8d2c6], [.65, 5.8, 0, .88, 10.2, .88, 0xd8d2c6], [0, 11.2, 0, 1.6, .9, 1.2, 0x8c6d46]].forEach(r => bx(...r));
  else if (k === 'pond_deck') { bx(0, .35, 0, 7.6, .24, 3.8, 0x8b623f); bx(0, .92, 1.82, 7.6, .12, .12, 0x523924); }
  else if (k === 'clock_tower' || k === 'obelisk') { const h = m.h || 8.5; bx(0, .35, 0, 2.8, .7, 2.8, 0xc8c3b8); bx(0, h * .5 + .5, 0, 1.25, h, 1.25, 0xe6e2d8); bx(0, h + .8, 0, 1.55, .55, 1.55, colors?.accent || 0xc89b3c); }
  else if (k === 'modern_canopy_gate') {
    const w = m.w || 15.6, h = m.h || 7.8, mc = colors?.main || '#163d73', ac = colors?.accent || '#c89b3c';
    for (const s of [-1, 1]) { bx(s * w * .38, h * .48, 0, 1.75, h * .96, 2.1, 0xe4e0d6); bx(s * (w * .38 - .92), h * .46, .4, .2, h * .78, .45, mc); }
    [[0, h, 0, w, .92, 2.6, 0x323944], [0, h + .58, 0, w + .6, .36, 2.9, 0xebe7de], [0, h - .52, 0, w * .96, .2, 2.75, mc], [0, h - .68, 0, w * .62, .12, 2.7, ac]].forEach(r => bx(...r));
    return { plateText: m.plate || m.name, plateW: Mn(9.2, w * .58), plateH: .82, px: wx, py: y0 + h + .02, pz: wz, ry };
  }
  return null;
}

function makeGatePlateMesh(spec, bgHex = '#14386b') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = bgHex; g.fillRect(0, 0, 512, 64);
  g.strokeStyle = 'rgba(255,220,140,.75)'; g.lineWidth = 4; g.strokeRect(4, 4, 504, 56);
  g.fillStyle = '#fff'; g.font = 'bold 30px Pretendard,"Noto Sans KR",sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(spec.plateText, 256, 33.3);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide });
  const geo = new THREE.PlaneGeometry(spec.plateW, spec.plateH);
  const f = geo.clone().translate(0, 0, 1.36), bk = geo.clone().rotateY(PI).translate(0, 0, -1.36);
  geo.dispose();
  const merged = mergeGeometries([f, bk]); f.dispose(); bk.dispose();
  const mesh = new THREE.Mesh(merged, mat);
  mesh.position.set(spec.px, spec.py, spec.pz); mesh.rotation.y = spec.ry || 0;
  return { mesh, tex, mat, geo: merged };
}

function addCampusGround(gCol, doc, toWorld, sampleY, needPad) {
  if (needPad && doc.hm?.n >= 2) {
    const { n, bounds: [x0, z0, x1, z1], v } = doc.hm;
    for (let iz = 0; iz < n - 1; iz++) {
      const dz0 = z0 + (z1 - z0) * iz / (n - 1), dz1 = z0 + (z1 - z0) * (iz + 1) / (n - 1);
      for (let ix = 0; ix < n - 1; ix++) {
        const dx0 = x0 + (x1 - x0) * ix / (n - 1), dx1 = x0 + (x1 - x0) * (ix + 1) / (n - 1);
        const [a0, b0] = toWorld(dx0, dz0), [a1, b1] = toWorld(dx1, dz0), [a2, b2] = toWorld(dx1, dz1), [a3, b3] = toWorld(dx0, dz1);
        const y0 = v[iz * n + ix], y1 = v[iz * n + ix + 1], y3 = v[(iz + 1) * n + ix], y2 = v[(iz + 1) * n + ix + 1];
        const et = Mn(1, Mx(0, (y0 - 20) / 80)), r = .3 - et * .05, g = .42 - et * .04, b = .27 - et * .04;
        gCol.tri(a0, y0 - .18, b0, a3, y3 - .18, b3, a2, y2 - .18, b2, r, g, b);
        gCol.tri(a0, y0 - .18, b0, a2, y2 - .18, b2, a1, y1 - .18, b1, r, g, b);
      }
    }
  }
  for (const a of doc.areas || []) {
    const pal = AREA_PAL[a.t]; if (!pal) continue;
    const p = a.p, n = p.length >> 1; if (n < 3) continue;
    const flat = [];
    let sumY = 0;
    for (let i = 0; i < n; i++) {
      const [wx, wz] = toWorld(p[i * 2], p[i * 2 + 1]);
      flat.push(wx, wz); sumY += sampleY(wx, wz, p[i * 2], p[i * 2 + 1]);
    }
    if (flat.length > 6 && (flat[0] - flat[flat.length - 2]) ** 2 + (flat[1] - flat[flat.length - 1]) ** 2 < .01) flat.length -= 2;
    if (flat.length < 6) continue;
    const tris = earcut(flat), flatY = sumY / n + pal[3], isW = a.t === 'water' || a.t === 'fountain';
    for (let i = 0; i < tris.length; i += 3) {
      const i0 = tris[i] * 2, i1 = tris[i + 1] * 2, i2 = tris[i + 2] * 2;
      const ny = (flat[i2] - flat[i0]) * (flat[i1 + 1] - flat[i0 + 1]) - (flat[i1] - flat[i0]) * (flat[i2 + 1] - flat[i0 + 1]);
      const p1 = ny >= 0 ? i1 : i2, p2 = ny >= 0 ? i2 : i1;
      const y0 = isW ? flatY : sampleY(flat[i0], flat[i0 + 1]) + pal[3];
      const y1 = isW ? flatY : sampleY(flat[p1], flat[p1 + 1]) + pal[3];
      const y2 = isW ? flatY : sampleY(flat[p2], flat[p2 + 1]) + pal[3];
      gCol.tri(flat[i0], y0, flat[i0 + 1], flat[p1], y1, flat[p1 + 1], flat[p2], y2, flat[p2 + 1], pal[0], pal[1], pal[2]);
    }
  }
  const [w0x, w0z] = toWorld(0, 0), [w1x, w1z] = toWorld(1, 1), scX = (w1x - w0x) || 1, scZ = (w1z - w0z) || 1;
  for (const r of doc.roads || []) {
    const cls = r[0], hw = r[1] * .5, isPed = cls >= 6, lift = isPed ? .08 : .11;
    const col = cls === 8 ? [.76, .74, .7] : isPed ? [.7, .66, .6] : [.23, .25, .28];
    for (let i = 2; i + 3 < r.length; i += 2) {
      const [ax, az] = toWorld(r[i], r[i + 1]), [bx, bz] = toWorld(r[i + 2], r[i + 3]), dx = bx - ax, dz = bz - az, len = Mh(dx, dz);
      if (len < .25) continue;
      const steps = Mx(1, Mc(len / 5)), nx = -dz / len * hw, nz = dx / len * hw, lnx = nx / scX, lnz = nz / scZ;
      for (let s = 0; s < steps; s++) {
        const t0 = s / steps, t1 = (s + 1) / steps;
        const x0 = ax + dx * t0, z0 = az + dz * t0, x1 = ax + dx * t1, z1 = az + dz * t1;
        const lx0 = r[i] + (r[i + 2] - r[i]) * t0, lz0 = r[i + 1] + (r[i + 3] - r[i + 1]) * t0;
        const lx1 = r[i] + (r[i + 2] - r[i]) * t1, lz1 = r[i + 1] + (r[i + 3] - r[i + 1]) * t1;
        gCol.quad(
          x0 - nx, sampleY(x0 - nx, z0 - nz, lx0 - lnx, lz0 - lnz) + lift, z0 - nz,
          x0 + nx, sampleY(x0 + nx, z0 + nz, lx0 + lnx, lz0 + lnz) + lift, z0 + nz,
          x1 + nx, sampleY(x1 + nx, z1 + nz, lx1 + lnx, lz1 + lnz) + lift, z1 + nz,
          x1 - nx, sampleY(x1 - nx, z1 - nz, lx1 - lnx, lz1 - lnz) + lift, z1 - nz, ...col,
        );
      }
    }
  }
}

function buildProceduralCampus(doc, O) {
  const assets = getSharedCampusAssets(), [lon0, lat0] = doc.origin;
  const ox = (lon0 - O.lon) * O.kx, oz = -(lat0 - O.lat) * O.kz, sx = 111320 * Mcs(lat0 * PI / 180) / O.kx, sz = LOCAL_KZ / O.kz;
  const toW = (dx, dz) => [ox + dx * sx, oz + dz * sz];
  const demB = bounds(), inDem = ox > demB.x0 + 120 && ox < demB.x1 - 120 && oz > demB.z0 + 120 && oz < demB.z1 - 120;
  const sampleY = (wx, wz, dx, dz) => inDem ? heightAt(wx, wz) : (doc.hm?.v ? sampleHmGrid(doc.hm, dx ?? (wx - ox) / sx, dz ?? (wz - oz) / sz) : 45);
  const bCol = mkCol(true), gCol = mkCol(false), disp = [], footprints = [], treeSpots = [];
  const group = new THREE.Group(); group.name = `campus-procedural-${doc.id}`;

  (doc.buildings || []).forEach((b, bi) => {
    const p = b.p, n = p.length >> 1; if (n < 3) return;
    const wPts = new Float32Array(p.length);
    let cx = 0, cz = 0, minY = Infinity, maxY = -Infinity, bx0 = Infinity, bz0 = Infinity, bx1 = -Infinity, bz1 = -Infinity;
    for (let i = 0; i < n; i++) {
      const [wx, wz] = toW(p[i * 2], p[i * 2 + 1]); wPts[i * 2] = wx; wPts[i * 2 + 1] = wz;
      cx += wx; cz += wz; bx0 = Mn(bx0, wx); bx1 = Mx(bx1, wx); bz0 = Mn(bz0, wz); bz1 = Mx(bz1, wz);
      const py = sampleY(wx, wz, p[i * 2], p[i * 2 + 1]); minY = Mn(minY, py); maxY = Mx(maxY, py);
    }
    cx /= n; cz /= n;
    const yBase = Mn(maxY, sampleY(cx, cz) * .65 + minY * .35 + .4);
    addExtrudedBuilding(bCol, wPts, yBase, minY, b.h, b.s || 'modern');
    footprints.push({ pts: wPts, x0: bx0, z0: bz0, x1: bx1, z1: bz1, top: yBase + b.h + 1, name: b.n || '', _zoneId: doc.id });
    if (bi % 3 === 0 && treeSpots.length < 180) {
      const dx = wPts[0] - cx, dz = wPts[1] - cz, d = Mh(dx, dz) || 1, tx = wPts[0] + dx / d * 4.8, tz = wPts[1] + dz / d * 4.8;
      treeSpots.push([tx, sampleY(tx, tz), tz, .85 + (bi % 5) * .1]);
    }
  });

  let plateSpec = null;
  for (const m of doc.monuments || []) {
    const [wx, wz] = toW(m.x, m.z), pl = addMonument(bCol, m, wx, wz, sampleY(wx, wz, m.x, m.z), doc.colors);
    if (pl && !plateSpec) plateSpec = pl;
  }
  addCampusGround(gCol, doc, toW, sampleY, !inDem);
  for (const a of doc.areas || []) if (/^(water|square|grass)$/.test(a.t) && a.p.length >= 6 && treeSpots.length < 220) {
    for (let i = 0; i < a.p.length && treeSpots.length < 220; i += 6) {
      const [wx, wz] = toW(a.p[i], a.p[i + 1]); treeSpots.push([wx, sampleY(wx, wz, a.p[i], a.p[i + 1]), wz, .95]);
    }
  }
  for (const [col, mat] of [[bCol, assets.bldgMat], [gCol, assets.groundMat]]) {
    const g = col.toGeo();
    if (g) { const m = new THREE.Mesh(g, mat); m.receiveShadow = true; group.add(m); disp.push(g); }
  }
  if (treeSpots.length) {
    const inst = new THREE.InstancedMesh(assets.treeGeo, assets.treeMat, treeSpots.length), dm = new THREE.Object3D();
    treeSpots.forEach(([tx, ty, tz, sc], i) => { dm.position.set(tx, ty, tz); dm.rotation.set(0, (i * 1.7) % (PI * 2), 0); dm.scale.setScalar(sc); dm.updateMatrix(); inst.setMatrixAt(i, dm.matrix); });
    inst.instanceMatrix.needsUpdate = inst.receiveShadow = true; group.add(inst); disp.push(inst);
  }
  if (plateSpec) { const p = makeGatePlateMesh(plateSpec, doc.colors?.main || '#14386b'); group.add(p.mesh); disp.push(p.geo, p.mat, p.tex); }
  return { node: group, footprints, dispose: () => disp.forEach(d => d.dispose()) };
}

const sampleHmGrid = (hm, lx, lz) => {
  const [x0, z0, x1, z1] = hm.bounds, n = hm.n;
  const fx = Mx(0, Mn(1, (lx - x0) / ((x1 - x0) || 1))) * (n - 1), fz = Mx(0, Mn(1, (lz - z0) / ((z1 - z0) || 1))) * (n - 1);
  const ix0 = Mf(fx), ix1 = Mn(n - 1, ix0 + 1), iz0 = Mf(fz), iz1 = Mn(n - 1, iz0 + 1), u = fx - ix0, v = fz - iz0;
  return (hm.v[iz0 * n + ix0] * (1 - u) + hm.v[iz0 * n + ix1] * u) * (1 - v) + (hm.v[iz1 * n + ix0] * (1 - u) + hm.v[iz1 * n + ix1] * u) * v;
};

export function createZoneManager(scene, zones, onStatus, opts = {}) {
  let gltfP = null, worldOrigin = opts.origin || null, lastFogHex = -1, lastCut = false, demB = null, readyDone = false;
  const getGltf = () => (gltfP ||= import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader()));
  const procRoot = new THREE.Group(); procRoot.name = 'seoul-campus-zones'; scene.add(procRoot);
  const lastFogCol = new THREE.Color(-1, -1, -1);
  const getDemB = () => { if (!demB) try { demB = bounds(); } catch {} return demB; };

  const makeEntry = z => {
    const root = new THREE.Group(); root.name = 'zone-' + z.id;
    root.position.set(z.ox || 0, z.dy || 0, z.oz || 0); root.scale.set(z.sx || 1, 1, z.sz || 1); scene.add(root);
    let cx = z.ox || 0, cz = z.oz || 0;
    const poly = z.poly || [];
    if (poly.length >= 2) { cx = cz = 0; for (let i = 0; i < poly.length; i += 2) { cx += poly[i]; cz += poly[i + 1]; } cx /= poly.length / 2; cz /= poly.length / 2; }
    else if (Array.isArray(z.origin) && worldOrigin) { cx = (z.origin[0] - worldOrigin.lon) * worldOrigin.kx; cz = -(z.origin[1] - worldOrigin.lat) * worldOrigin.kz; }
    const rad = z.loadRadius || 2600;
    return { cfg: z, root, center: new THREE.Vector3(cx, 0, cz), radius: rad, unloadRadius: z.unloadRadius || Mx(3400, rad + 800), started: false, active: false, loaded: 0, procBuilt: null, docCache: null, tx: null, loadingPromise: null };
  };
  const entries = (zones || []).map(makeEntry);

  const syncTx = e => {
    if (!e.docCache?.origin || !worldOrigin) return;
    const [lon0, lat0] = e.docCache.origin, ox = (lon0 - worldOrigin.lon) * worldOrigin.kx, oz = -(lat0 - worldOrigin.lat) * worldOrigin.kz;
    const sx = 111320 * Mcs(lat0 * PI / 180) / worldOrigin.kx, sz = LOCAL_KZ / worldOrigin.kz, hb = e.docCache.hm?.bounds;
    e.tx = { ox, oz, sx, sz, hmWorld: hb ? [ox + hb[0] * sx, oz + hb[1] * sz, ox + hb[2] * sx, oz + hb[3] * sz] : null };
  };
  const rmFp = id => { const ex = opts.coll?.extra; if (ex) for (let i = ex.length - 1; i >= 0; i--) if (ex[i]._zoneId === id) ex.splice(i, 1); };

  const readyPromise = (async () => {
    try {
      if (!worldOrigin) {
        const m = await fetch(assetUrl('chunks/manifest.json')).then(r => r.ok ? r.json() : null);
        worldOrigin = m?.origin || { lat: 37.5665, lon: 126.978, kx: 111320 * Mcs(37.5665 * PI / 180), kz: 110950 };
      }
      const idx = await fetch(assetUrl('zones/index.json')).then(r => r.ok ? r.json() : null);
      for (const z of idx?.zones || []) {
        let ex = entries.find(e => e.cfg.id === z.id);
        if (!ex) entries.push(ex = makeEntry(z));
        else {
          ex.cfg.gu ||= z.gu; ex.cfg.dataFile ||= z.dataFile; ex.cfg.origin ||= z.origin;
          if (z.loadRadius) ex.radius = Mx(ex.radius, z.loadRadius);
          ex.unloadRadius = Mx(ex.unloadRadius, z.unloadRadius || ex.radius + 900);
        }
        if (Array.isArray(ex.cfg.origin) && !ex.cfg.poly?.length)
          ex.center.set((ex.cfg.origin[0] - worldOrigin.lon) * worldOrigin.kx, 0, -(ex.cfg.origin[1] - worldOrigin.lat) * worldOrigin.kz);
        if (ex.docCache) syncTx(ex);
      }
    } catch {}
    readyDone = true;
  })();

  const attachProc = e => {
    if (!e.started || !e.docCache || e.procBuilt) return;
    syncTx(e);
    const built = buildProceduralCampus(e.docCache, worldOrigin);
    e.procBuilt = built; procRoot.add(built.node);
    if (opts.coll && built.footprints.length && !e.cfg.b?.length) { rmFp(e.cfg.id); opts.coll.addExtra(built.footprints); }
    e.active = true; e.loaded = 1; onStatus?.(e.cfg, 1, 1);
  };

  function loadZone(e) {
    if (e.loadingPromise) return e.loadingPromise;
    e.started = true;
    const files = e.cfg.files || [];
    if (files.length) {
      return (e.loadingPromise = (async () => {
        try {
          onStatus?.(e.cfg, 0, files.length);
          const loader = await getGltf();
          for (const f of files) {
            try {
              const g = await loader.loadAsync(assetUrl((e.cfg.dir || e.cfg.id) + '/' + f));
              if (!e.started) return;
              for (const sc of g.scenes) {
                sc.traverse(o => {
                  if (!o.isMesh) return;
                  if (/quest-navigation/.test(o.name)) { o.visible = false; return; }
                  o.castShadow = o.receiveShadow = true;
                  for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m.map) m.map.anisotropy = 4;
                });
                e.root.add(sc);
              }
            } catch (err) { console.warn('zone', e.cfg.id, f, err); }
            onStatus?.(e.cfg, ++e.loaded, files.length);
          }
          if (e.started) e.active = true;
        } finally { e.loadingPromise = null; }
      })());
    }
    if (readyDone && e.docCache) { onStatus?.(e.cfg, 0, 1); attachProc(e); return Promise.resolve(e); }
    return (e.loadingPromise = (async () => {
      try {
        if (!readyDone) await readyPromise;
        if (!e.started) return;
        onStatus?.(e.cfg, 0, 1);
        if (!e.docCache) {
          const res = await fetch(assetUrl(e.cfg.dataFile || `zones/${e.cfg.id}.json`));
          if (!res.ok) { e.started = false; return; }
          e.docCache = await res.json(); syncTx(e);
        }
        if (e.started) attachProc(e);
      } catch (err) { console.warn('campus zone build failed:', e.cfg.id, err); e.started = false; }
      finally { e.loadingPromise = null; }
      return e;
    })());
  }

  const unloadZone = e => {
    if (e.procBuilt) { procRoot.remove(e.procBuilt.node); e.procBuilt.dispose(); e.procBuilt = null; }
    if (e.root.children.length) { disposeObject3D(e.root); e.root.clear(); }
    if (!e.cfg.b?.length) rmFp(e.cfg.id);
    e.active = e.started = false; e.loaded = 0;
  };
  const setCutaway = on => {
    lastCut = !!on;
    const m = sharedAssets?.bldgMat;
    if (m && m.transparent !== lastCut) { m.transparent = lastCut; m.opacity = lastCut ? .36 : 1; m.depthWrite = !lastCut; m.needsUpdate = true; }
  };
  const syncLight = () => {
    if (!sharedAssets) return;
    if (opts.isCutaway) { const cut = !!opts.isCutaway(); if (cut !== lastCut) setCutaway(cut); }
    const col = scene.fog?.color;
    if (!col || lastFogCol.equals(col)) return;
    lastFogCol.copy(col);
    const hex = col.getHex();
    if (hex !== lastFogHex) { lastFogHex = hex; sharedAssets.bldgMat.emissiveIntensity = hex === 0x0b1220 ? .95 : hex === 0xd49c7a ? .38 : hex === 0xc7d2de ? .06 : 0; }
  };
  const activeAt = (wx, wz) => {
    let best = null, bd = Infinity;
    for (const e of entries) { const d = Mh(wx - e.center.x, wz - e.center.z); if (d <= e.radius && d < bd) { bd = d; best = e.cfg; } }
    return best;
  };

  return {
    entries, ready: readyPromise, sharedAssets: getSharedCampusAssets, activeAt, setCutaway,
    heightAt(wx, wz) {
      const b = getDemB();
      if (b && wx > b.x0 + 120 && wx < b.x1 - 120 && wz > b.z0 + 120 && wz < b.z1 - 120) return null;
      for (const e of entries) {
        const hm = e.docCache?.hm, t = e.tx, hw = t?.hmWorld;
        if (hm?.v && hw && wx >= hw[0] && wx <= hw[2] && wz >= hw[1] && wz <= hw[3]) return sampleHmGrid(hm, (wx - t.ox) / t.sx, (wz - t.oz) / t.sz);
      }
      return null;
    },
    contains: (wx, wz) => entries.some(e => { const hw = e.tx?.hmWorld; return (hw && wx >= hw[0] + 5 && wx <= hw[2] - 5 && wz >= hw[1] + 5 && wz <= hw[3] - 5) || (wx - e.center.x) ** 2 + (wz - e.center.z) ** 2 <= e.radius ** 2; }),
    clamp(p) {
      const b = getDemB();
      if (b && p.x >= b.x0 + 5 && p.x <= b.x1 - 5 && p.z >= b.z0 + 5 && p.z <= b.z1 - 5) return false;
      for (const e of entries) if ((p.x - e.center.x) ** 2 + (p.z - e.center.z) ** 2 <= e.radius ** 2) {
        const hw = e.tx?.hmWorld;
        if (hw) { p.x = Mn(hw[2] - 8, Mx(hw[0] + 8, p.x)); p.z = Mn(hw[3] - 8, Mx(hw[1] + 8, p.z)); }
        return true;
      }
      return false;
    },
    async ensureAt(wx, wz) {
      await readyPromise;
      const t = entries.filter(e => Mh(wx - e.center.x, wz - e.center.z) < e.radius && !e.active).map(loadZone);
      if (t.length) await Promise.all(t);
      return activeAt(wx, wz);
    },
    update(pos) {
      syncLight();
      for (const e of entries) {
        const d2 = (pos.x - e.center.x) ** 2 + (pos.z - e.center.z) ** 2;
        if (!e.started && d2 < e.radius * e.radius) loadZone(e);
        else if ((e.active || e.started) && d2 > e.unloadRadius * e.unloadRadius) unloadZone(e);
      }
    },
    setTod: p => { if (sharedAssets && p) sharedAssets.bldgMat.emissiveIntensity = p.wallGlow ?? 0; },
    get: id => entries.find(e => e.cfg.id === id),
    dispose: () => { entries.forEach(e => { unloadZone(e); scene.remove(e.root); }); scene.remove(procRoot); },
  };
}
