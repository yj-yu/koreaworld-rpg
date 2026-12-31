// 번들 밖 모듈(public/app-ext, src/lazy-entry.js 가 URL로 불러 make(의존성)을 부름; node 테스트,스크립트는 src 의 같은 이름 파일이 같은 make 를 불러 같은 이름으로 내보냄)
// 범용 근접 스트리밍 특화 구역 로더 & 서울 4대 캠퍼스 건축 컴파일러
import { cullToView } from '../props-ext/view-cull.js';

export default function make(__lib) {
const { THREE, GLTFLoader, mergeGeometries, heightAt, sampleTri, assetUrl, bounds, nightUniform, disposeObject3D, warmObj, loadGlbGeometries, earcut } = __lib;

const { min: Mn, max: Mx, floor: Mf, round: Mr, ceil: Mc, sin: Ms, cos: Mcs, hypot: Mh, atan2: Ma, PI } = Math;
const LOCAL_KZ = 111327.28, SOLID_U = 0.015, SOLID_V = 0.985;
const STYLE_QUAD = { granite: [0, 0, 0xf7f5f0], brick: [1, 0, 0xf4ebe6], brick_heritage: [1, 0, 0xefe3dc], curtain: [0, 1, 0xe8f2fc], modern: [1, 1, 0xf6f6f4] };
// 잔디, 공원, 운동장(grass, meadow, park, garden, pitch, stadium)은 판으로 덮지 않는다: 큰 earcut 삼각형이 경사에서 떠 있거나 묻히고(서울시립대 대운동장),
// 무늬 없는 연두색 판이 지형 잔디와 색이 달랐다. 그 땅은 지형 셰이더가 피복(잔디, 위성 재분류한 인조잔디와 흙)으로 그린다.
const AREA_PAL = {
  water: [.16, .39, .46, .14], fountain: [.2, .46, .56, .16], square: [.74, .71, .66, .12], track: [.66, .34, .27, .1],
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

function mkCol(withUV = true, view) {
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
    pos.length = nor.length = col.length = 0; if (uv) uv.length = 0; // 캠퍼스 빌드 함수의 클로저 문맥이 이 수집기를 계속 잡고 있어 JS 배열을 비운다
    return g;
  };
  return { tri, quad, box, toGeo, view };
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
  if (k === 'memorial_419') [[0, .25, 0, 6.2, .5, 6.2, 0xc4bdb0], [0, .65, 0, 4.4, .4, 4.4, 0xd4cec2], [-.65, 5.8, 0, .88, 10.2, .88, 0xd8d2c6], [.65, 5.8, 0, .88, 10.2, .88, 0xd8d2c6], [0, 11.2, 0, 1.6, .9, 1.2, 0x8c6d46]].forEach(r => bx(...r));
  else if (k === 'pond_deck') { bx(0, .35, 0, 7.6, .24, 3.8, 0x8b623f); bx(0, .92, 1.82, 7.6, .12, .12, 0x523924); }
  else if (k === 'clock_tower' || k === 'obelisk') { const h = m.h || 8.5; bx(0, .35, 0, 2.8, .7, 2.8, 0xc8c3b8); bx(0, h * .5 + .5, 0, 1.25, h, 1.25, 0xe6e2d8); bx(0, h + .8, 0, 1.55, .55, 1.55, colors?.accent || 0xc89b3c); }
  else if (k === 'modern_canopy_gate') {
    const w = m.w || 15.6, h = m.h || 7.8, mc = colors?.main || '#163d73', ac = colors?.accent || '#c89b3c';
    if (m.island) { // 서울시립대 개방형 진입로는 교문 대신 교통섬의 시대탑이 보인다.
      const [x, z] = m.island;
      bx(x, .12, z, 5, 2.2, 1.73, 0x827d77);
      for (const side of [-1, 1]) bx(x + side * .91, 4.4, z, .87, 6.78, .9, 0xd4cec2, side * .29);
      return null;
    }
    if (m.solids?.length) {
      for (const [u0, v0, u1, v1] of m.solids) bx(-(u0 + u1) / 2, h * .48, (v0 + v1) / 2, u1 - u0, h * .96, v1 - v0, 0xe4e0d6);
    } else for (const s of [-1, 1]) { bx(s * w * .38, h * .48, 0, 1.75, h * .96, 2.1, 0xe4e0d6); bx(s * (w * .38 - .92), h * .46, .4, .2, h * .78, .45, mc); }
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
  g.fillStyle = '#eee8d9'; g.font = 'bold 30px Pretendard Variable,"Noto Sans KR",sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; // Keep letter proportions even on short nameplates.
  const ratio = 8 * spec.plateH / spec.plateW;
  g.save(); g.translate(256,33.3); g.scale(ratio,1);
  g.fillText(spec.plateText,0,0,464/ratio); g.restore();
  for (let row=0; row<64; row++) {
    g.fillStyle = row%3===0 ? 'rgba(239,225,195,.042)' : 'rgba(8,13,17,.034)';
    g.fillRect(0,row,512,1);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: .47, metalness: .28, emissiveMap: tex, emissive: 0x33312e });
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
  if (doc.pavement) return;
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

// 존 모델: 기념물의 model (public/ 기준 GLB, scripts/bake-zone-models.mjs 가 굽는다). 좌표는 [존 로컬 x, 지면 위 높이, 존 로컬 z] 이고 여기서 지형에 얹는다.
//   노드 extras.at [x, z]: 그 점의 지형 높이로 통째로 올린다(기둥이 기울지 않게). 없으면 정점마다 지형 높이를 더한다.
//   재질 extras.off [factor, units]: polygonOffset. 법선은 파일에 없다(GLTFLoader 가 flatShading 으로 그린다).
//   재질 이름 glow: 밤에만 켜지는 가산 혼합 빛. 실제 광원은 두지 않는다. uv 가 밝기 분포다: x > 1.5 는 빛 받는 면(x - 2 = 가장 밝은 곳 0~1, y = 면을 따라 0~1),
//     y <= 0 은 빛나는 면 그대로, 그 밖은 빛줄기(x = 가로 -1~1, y = 길이 0~1).
//   재질 이름 recess: 지면보다 낮은 면(노드 extras.mouth = 지면 높이 개구부 세 점). 지형 메시는 그대로 두고(런타임 지형 수정 금지) 깊이만 시선 방향으로
//     지형면 위 0.3 m 까지 당겨 지형보다 앞에 그린다(uv.x = 지형 아래 깊이). 시선이 개구부 밖을 지나는 조각은 버린다.
function placeZoneModel(node, toW, sampleY, sites) {
  const put = (x, y, z, base) => { const [wx, wz] = toW(x, z); return [wx, y + (base ?? sampleY(wx, wz, x, z)), wz]; };
  const glows = [], disp = [];
  let first = null;
  node.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry, P = g.attributes.position, a = o.userData.at, base = a && put(a[0], 0, a[1])[1], m = o.material, off = m.userData.off, mouth = o.userData.mouth?.map(q => put(...q));
    if (o.userData.campusSite) {
      // Blender 건물은 원거리 외곽선과 같은 바닥을 쓴다. 정점 복사 없이 한 번만 배치한다.
      const [x, z] = toW(0, 0), [x1, z1] = toW(1, 1);
      o.position.set(x, sites?.get(o.userData.campusSite) ?? base, z);
      o.scale.set(x1 - x, 1, z1 - z);
      m.customProgramCacheKey = () => 'campus-lights';
      m.onBeforeCompile = sh => {
        // UV에 구운 밝기와 색온도로 유리와 간판만 발광한다. 광원이나 별도 야간 메시가 없다.
        sh.uniforms.gpN = nightUniform;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 gpLight;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngpLight=uv;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 gpLight;uniform float gpN;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gpN*gpLight.x*mix(vec3(1.,.68,.35),vec3(.57,.79,1.),gpLight.y);');
      };
    } else {
      for (let i = 0; i < P.count; i++) P.setXYZ(i, ...put(P.getX(i), P.getY(i), P.getZ(i), base));
      g.computeBoundingSphere(); g.computeBoundingBox();
    }
    o.receiveShadow = true;
    if (m.map) { m.map.anisotropy = 8; disp.push(m.map); }
    disp.push(g, m);
    if (m.name === 'glow') {
      o.material = new THREE.ShaderMaterial({
        uniforms: { gpN: nightUniform, gpC: { value: m.color } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'uniform float gpN;uniform vec3 gpC;varying vec2 vU;void main(){float e=1.-abs(vU.x),d=(vU.y-vU.x+2.)/.42;gl_FragColor=vec4(gpC*gpN*(vU.x>1.5?.2+.95*exp(-d*d):vU.y<=0.?3.:e*e*(3.-2.*e)*(1.-vU.y)*1.2),1.);}',
      });
      o.renderOrder = 3; glows.push(o); disp.push(o.material);
    } else first ||= o;
    if (mouth) {
      const cx = (mouth[0][0] + mouth[1][0] + mouth[2][0]) / 3, cz = (mouth[0][2] + mouth[1][2] + mouth[2][2]) / 3;
      const edges = mouth.map((p, i) => { const q = mouth[(i + 1) % 3], n = [q[2] - p[2], p[0] - q[0]], l = Mh(...n) * (n[0] * (cx - p[0]) + n[1] * (cz - p[2]) < 0 ? -1 : 1); return new THREE.Vector3(n[0] / l, n[1] / l, -(n[0] * p[0] + n[1] * p[2]) / l); });
      m.customProgramCacheKey = () => 'zone-recess';
      m.onBeforeCompile = sh => {
        sh.uniforms.gpE = { value: edges }; sh.uniforms.gpY = { value: mouth[0][1] };
        sh.vertexShader = 'varying vec3 gpWp;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngpWp=(modelMatrix*vec4(transformed,1.)).xyz;vec3 gpD=normalize(cameraPosition-gpWp);vec4 gpC=projectionMatrix*viewMatrix*vec4(gpWp+gpD*(uv.x>0.?(uv.x+.3)/max(gpD.y,.03):0.),1.);gl_Position.z=gpC.z/gpC.w*gl_Position.w;');
        // 선언은 <common> 뒤에 끼운다: 맨 앞에 붙이면 빌드의 GLSL 압축이 줄바꿈을 지워 '#define STANDARD' 와 한 줄이 된다(프로덕션에서만 컴파일 오류).
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 gpWp;uniform vec3 gpE[3];uniform float gpY;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nvec3 gpR=gpWp-cameraPosition;if(gpR.y<0.&&gpWp.y<gpY){vec3 gpQ=vec3(cameraPosition.xz+gpR.xz*((gpY-cameraPosition.y)/gpR.y),1.);if(dot(gpE[0],gpQ)<-.01||dot(gpE[1],gpQ)<-.01||dot(gpE[2],gpQ)<-.01)discard;}');
      };
    }
    if (off) Object.assign(o.material, { polygonOffset: true, polygonOffsetFactor: off[0], polygonOffsetUnits: off[1] });
  });
  if (first && glows.length) first.onBeforeRender = () => { const on = nightUniform.value > .02; for (const g of glows) g.visible = on; }; // 낮에는 그리지 않는다(Draw Call 0)
  return { node, dispose: () => disp.forEach(d => d.dispose()) };
}

function buildProceduralCampus(doc, O, fineTrees, loadModel, buildForm, waiting, coll, scene) {
  let replaceForm;
  const assets = getSharedCampusAssets(), [lon0, lat0] = doc.origin;
  const ox = (lon0 - O.lon) * O.kx, oz = -(lat0 - O.lat) * O.kz, sx = 111320 * Mcs(lat0 * PI / 180) / O.kx, sz = LOCAL_KZ / O.kz;
  const toW = (dx, dz) => [ox + dx * sx, oz + dz * sz];
  const demB = bounds(), inDem = ox > demB.x0 + 120 && ox < demB.x1 - 120 && oz > demB.z0 + 120 && oz < demB.z1 - 120;
  const grid = doc.relief, cover = grid && new Uint8Array(grid[0].length);
  if (grid) for (const i of grid[6]) cover[i] = 3;
  const sampleY = (wx, wz, dx, dz) => grid ? sampleTri(grid[0],grid[1],grid[2],grid[3],grid[4],grid[5],wx,wz,cover) : inDem ? heightAt(wx, wz) : (doc.hm?.v ? sampleHmGrid(doc.hm, dx ?? (wx - ox) / sx, dz ?? (wz - oz) / sz) : 45);
  // Campus footprints stop feet. The camera uses its own 64 m grid,
  // including overhangs that a walker can pass underneath.
  let sight;
  const view = (pts, low, top) => {
    sight ||= new Map();
    const xs = pts.filter((_, i) => !(i % 2)), zs = pts.filter((_, i) => i % 2);
    const wall = { pts, low, top, x0: Mn(...xs), x1: Mx(...xs), z0: Mn(...zs), z1: Mx(...zs) };
    for (let i = Mf(wall.x0 / 64); i <= Mf(wall.x1 / 64); i++)
      for (let j = Mf(wall.z0 / 64); j <= Mf(wall.z1 / 64); j++) {
        const key = i * 65536 + j;
        if (!sight.has(key)) sight.set(key, []);
        sight.get(key).push(wall);
      }
  };
  const bCol = mkCol(true, view), gCol = mkCol(false), disp = [], footprints = [], treeSpots = [];
  const detail = doc.detail, shells = detail && mkCol(true), sites = detail && new Map();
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
    const detailed = detail?.names.includes(b.n);
    if (detailed) sites.set(b.n, yBase);
    // When the document wins the race, keep just this shell separate.
    // A late form can replace its geometry without rebuilding the campus.
    if (waiting && !detailed && b.n === '포스코 스포츠센터') {
      const shell = mkCol(true, view);
      if (!sportsShell(shell, b, wPts, yBase, minY, sampleY))
        addExtrudedBuilding(shell, wPts, yBase, minY, b.h, b.s || 'modern');
      const mesh = new THREE.Mesh(shell.toGeo(), assets.bldgMat);
      mesh.receiveShadow = true; group.add(mesh);
      disp.push({ dispose: () => mesh.geometry.dispose() });
      replaceForm = form => {
        const col = mkCol(true);
        if (!form?.(col, b, wPts, yBase, minY, sampleY)) return;
        const g = col.toGeo();
        mesh.geometry.dispose(); mesh.geometry = g;
      };
    } else if (detailed || !buildForm?.(bCol, b, wPts, yBase, minY, sampleY))
      addExtrudedBuilding(detailed ? shells : bCol, wPts, yBase, minY, b.h, b.s || 'modern');
    footprints.push({ pts: wPts, x0: bx0, z0: bz0, x1: bx1, z1: bz1, top: yBase + b.h + 1, name: b.n || '', _zoneId: doc.id });
    if (bi % 3 === 0 && treeSpots.length < 180) {
      const dx = wPts[0] - cx, dz = wPts[1] - cz, d = Mh(dx, dz) || 1, tx = wPts[0] + dx / d * 4.8, tz = wPts[1] + dz / d * 4.8;
      treeSpots.push([tx, sampleY(tx, tz), tz, .85 + (bi % 5) * .1]);
    }
  });

  let plateSpec = null;
  // model 이 있는 기념물은 구운 GLB 를 읽어 얹고(placeZoneModel), 없는 것만 여기서 상자로 조립한다. 먼저 해제되면 버린다.
  let dead = false;
  async function campusModel(file) {
    try { return await loadModel(file); }
    catch (err) {
      if (dead) return null;
      if (err.status === 404 || err.response?.status === 404) throw err;
      // A failed decoder import has a one second cooldown. Do not start a
      // replacement request after the player has already left the campus.
      await new Promise(done => setTimeout(done, 1100));
      return dead ? null : loadModel(file);
    }
  }
  for (const m of doc.monuments || []) {
    if (m.model) {
      if (loadModel) campusModel(m.model).then(g => {
        if (!g) return;
        const p = placeZoneModel(g.scene, toW, sampleY);
        if (dead) return p.dispose();
        group.add(p.node);
        disp.push(p);
      }).catch(err => console.warn(m.model, err));
      continue;
    }
    const [wx, wz] = toW(m.x, m.z), pl = addMonument(detail?.gate === m.kind ? shells : bCol, m, wx, wz, sampleY(wx, wz, m.x, m.z), doc.colors);
    if (pl && !plateSpec) plateSpec = pl;
  }
  addCampusGround(gCol, doc, toW, sampleY, !inDem);
  function cullCampus(m) {
    const { index, attributes: { position } } = m.geometry;
    const n = index?.count ?? position.count;
    if (n < 3072) return;
    const Index = position.count > 65535 ? Uint32Array : Uint16Array;
    const ids = index?.array; // The road indices remain in use on every turn.
    disp.push(cullToView(scene, m, {
      // A turn away from the campus can put all 53k road triangles
      // behind the eye. Retire that copy after a few frames.
      plain: true, count: () => n / 3, recheck: 3,
      makeIndex: index ? undefined : size => new THREE.BufferAttribute(new Index(size), 1),
      boxOf(i, box) {
        const a = position.array, k = i * 3;
        const u = ids ? ids[k] * 3 : k * 3, v = ids ? ids[k + 1] * 3 : u + 3, w = ids ? ids[k + 2] * 3 : v + 3;
        for (let q = 0; q < 3; q++) {
          box[q] = Mn(a[u + q], a[v + q], a[w + q]);
          box[q + 3] = Mx(a[u + q], a[v + q], a[w + q]);
        }
      },
    }));
  }
  // 서울대 포장과 차선은 서울 DEM 삼각형 경계에서 잘라 두었다. 다운로드 실패 시 같은 길의 중심선으로 대체한다.
  if (doc.pavement) loadGlbGeometries(assetUrl(doc.pavement)).then(g => g.roads).catch(() => {
    if (dead) return;
    const fallback = mkCol(false);
    addCampusGround(fallback, { roads: doc.roads }, toW, sampleY, false);
    return fallback.toGeo();
  }).then(g => {
    if (!g) return;
    if (dead) return g.dispose();
    const mesh = new THREE.Mesh(g, assets.groundMat);
    mesh.receiveShadow = true;
    group.add(mesh); disp.push(g); cullCampus(mesh);
  });
  for (const a of doc.areas || []) if (a.autoTrees !== false && /^(water|square|grass)$/.test(a.t) && a.p.length >= 6 && treeSpots.length < 220) {
    for (let i = 0; i < a.p.length && treeSpots.length < 220; i += 6) {
      const [wx, wz] = toW(a.p[i], a.p[i + 1]); treeSpots.push([wx, sampleY(wx, wz, a.p[i], a.p[i + 1]), wz, .95]);
    }
  }
  // 존 JSON trees 의 다섯째, 여섯째 값 [.., 보호판 한 변 m, 방위]: 포장 위 가로수 밑동의 흙 자리와 그것을 두르는 철제 보호판(격자).
  for (const [lx, lz, , , pit, ry = 0] of doc.trees || []) if (pit) {
    const [wx, wz] = toW(lx, lz), y = sampleY(wx, wz, lx, lz), c = Mcs(ry), sn = Ms(ry), soil = pit * .5;
    bCol.box(wx, y + .155, wz, pit, .03, pit, ry, 0x4a3a2c); // 흙
    for (let k = 0; k < 4; k++) { // 흙 자리 둘레의 사각 띠 4겹, 사이로 흙이 보인다
      const h = soil / 2 + (pit - soil) / 2 * (k + .5) / 4, t = (pit - soil) / 2 / 4 * .62;
      for (const [a, b, lx2, lz2] of [[h, 0, t, 2 * h + t], [-h, 0, t, 2 * h + t], [0, h, 2 * h + t, t], [0, -h, 2 * h + t, t]]) bCol.box(wx + a * c + b * sn, y + .18, wz - a * sn + b * c, lx2, .04, lz2, ry, 0x3b3e42);
    }
  }
  for (const [col, mat] of [[bCol, assets.bldgMat], [gCol, assets.groundMat]]) {
    const g = col.toGeo();
    if (!g) continue;
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true; group.add(m); disp.push(g);
    cullCampus(m);
  }
  // 가까이에서만 상세 모델을 요청한다. 전송 실패와 로딩 중에는 기존 외곽선을 유지한다.
  let updateDetail, plateParent = group;
  if (shells) {
    const fallback = new THREE.Mesh(shells.toGeo(), assets.bldgMat);
    if (detail.gate) plateParent = fallback;
    fallback.receiveShadow = true;
    group.add(fallback); disp.push(fallback.geometry);
    let requested = false, model;
    updateDetail = (pos, cut) => {
      const near = !cut && (pos.x - ox) ** 2 + (pos.z - oz) ** 2 < 1200 ** 2;
      if (model) {
        model.visible = near;
        fallback.visible = !model.visible; // zero-hitch 가 셰이더 컴파일 중 가리면 외곽선을 유지한다.
      } else if (near && !requested) {
        requested = true;
        campusModel(detail.model).then(g => {
          if (!g) return;
          const p = placeZoneModel(g.scene, toW, sampleY, sites);
          if (dead) return p.dispose();
          model = p.node; model.visible = false;
          group.add(model); disp.push(p);
        }).catch(err => console.warn(detail.model, err));
      }
    };
  }
  // 존 JSON 의 trees: 자리를 지정한 나무 [x, z, 크기, 수종?] (존 로컬 m). 수종('pine' | 'zelk' | 'gink')이 있으면 청크 가로수와 같은 나무로 세우고
  // (크기 = 높이 m, attachProc), 그 나무를 쓸 수 없을 때만 여기서 캠퍼스 기본 나무로 대신한다(크기 = 높이 / 7 배율).
  for (const [lx, lz, s0 = .95, kind] of doc.trees || []) { if (kind && fineTrees) continue; const sc = kind ? s0 / 7 : s0, [wx, wz] = toW(lx, lz); treeSpots.push([wx, sampleY(wx, wz, lx, lz), wz, sc]); }
  if (treeSpots.length) {
    const inst = new THREE.InstancedMesh(assets.treeGeo, assets.treeMat, treeSpots.length), dm = new THREE.Object3D();
    treeSpots.forEach(([tx, ty, tz, sc], i) => { dm.position.set(tx, ty, tz); dm.rotation.set(0, (i * 1.7) % (PI * 2), 0); dm.scale.setScalar(sc); dm.updateMatrix(); inst.setMatrixAt(i, dm.matrix); });
    inst.instanceMatrix.needsUpdate = inst.receiveShadow = true; group.add(inst); disp.push(inst);
  }
  if (plateSpec) { const p = makeGatePlateMesh(plateSpec, doc.colors?.main || '#14386b'); plateParent.add(p.mesh); disp.push(p.geo, p.mat, p.tex); }
  if (coll && sight?.size) {
    coll.siteWalls = [...(coll.siteWalls || []), sight];
    disp.push({ dispose() {
      if (!coll.siteWalls?.includes(sight)) return;
      const rest = coll.siteWalls.filter(grid => grid !== sight);
      if (rest.length) coll.siteWalls = rest;
      else delete coll.siteWalls;
    } });
  }
  return { node: group, footprints, replaceForm, updateDetail, groundAt: sampleY, dispose: () => { dead = true; disp.forEach(d => d.dispose()); } };
}

const sampleHmGrid = (hm, lx, lz) => {
  if (!hm?.v || !(hm.n >= 2) || !Array.isArray(hm.bounds) || !Number.isFinite(lx) || !Number.isFinite(lz)) return 0;
  const [x0, z0, x1, z1] = hm.bounds, n = hm.n;
  const fx = Mx(0, Mn(1, (lx - x0) / ((x1 - x0) || 1))) * (n - 1), fz = Mx(0, Mn(1, (lz - z0) / ((z1 - z0) || 1))) * (n - 1);
  const ix0 = Mf(fx), ix1 = Mn(n - 1, ix0 + 1), iz0 = Mf(fz), iz1 = Mn(n - 1, iz0 + 1), u = fx - ix0, v = fz - iz0;
  return (hm.v[iz0 * n + ix0] * (1 - u) + hm.v[iz0 * n + ix1] * u) * (1 - v) + (hm.v[iz1 * n + ix0] * (1 - u) + hm.v[iz1 * n + ix1] * u) * v;
};

function createZoneManager(scene, zones, onStatus, opts = {}) {
  let gltf = null, worldOrigin = opts.origin || null, lastFogHex = -1, lastCut = false, demB = null, readyDone = false;
  const getGltf = async () => (gltf ||= new GLTFLoader());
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
  let litVersion = 0;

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
    const built = buildProceduralCampus(e.docCache, worldOrigin, !!opts.addTrees, f => getGltf().then(L => L.loadAsync(assetUrl(f))), e.buildForm, e.formPending, opts.coll, scene);
    e.procBuilt = built; procRoot.add(built.node);
    const wet = (e.docCache.areas || []).filter(a => a.t === 'fountain');
    if (wet.length) import(new URL('./fountains.js', import.meta.url).href).then(F => {
      if (e.procBuilt !== built) return;
      built.jets = wet.map(({ p }) => {
        const ring = p.map((v, i) => i % 2 ? e.tx.oz + v * e.tx.sz : e.tx.ox + v * e.tx.sx);
        let y = 0; for (let i = 0; i < ring.length; i += 2) y += built.groundAt(ring[i], ring[i + 1], p[i], p[i + 1]) * 2 / ring.length;
        return F.jetField(THREE, procRoot, F.areaJets(ring, y + AREA_PAL.fountain[3]), 130);
      });
    }).catch(() => {});
    if (opts.addTrees) {
      const by = {};
      for (const [lx, lz, h, kind] of e.docCache.trees || []) if (kind) { const x = e.tx.ox + lx * e.tx.sx, z = e.tx.oz + lz * e.tx.sz; (by[kind] ||= []).push([x, heightAt(x, z), z, h]); }
      e.treeFree = Object.entries(by).map(([kind, ts]) => {
        const m = new Float32Array(ts.length * 16), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
        ts.forEach(([x, y, z, h], i) => { const r = i * 2.4, c = Mcs(r) * h, sn = Ms(r) * h; m.set([c, 0, -sn, 0, 0, h, 0, 0, sn, 0, c, 0, x, y, z, 1], i * 16); [x, y, z].forEach((v, k) => { lo[k] = Mn(lo[k], v - h); hi[k] = Mx(hi[k], v + h + 2); }); });
        return opts.addTrees(kind, m, [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2, Mh(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2]);
      });
    }
    // 가로등 배치(src/props/streetlights.js)에 넘길 간선 차도: 월드 좌표 [x, z] 점열. 청크 도로와 같은 모양에 lit 표시만 붙는다.
    const W = (p, from) => { const pts = []; for (let i = from; i < p.length; i += 2) pts.push([e.tx.ox + p[i] * e.tx.sx, e.tx.oz + p[i + 1] * e.tx.sz]); return pts; };
    // 존 JSON 에 lamps 줄이 있으면 그것만 쓴다: { path [x,z,...], w 차도 폭(없으면 차도 아닌 선), c, sp, start, count, side, tee, pool, dim }. 없으면 간선 차도 전부에 등급 기본 간격.
    e.lit = e.docCache.lamps ? e.docCache.lamps.map(l => ({ c: l.c || 1, w: l.w || 0, pts: W(l.path, 0), lit: { sp: l.sp, start: l.start, count: l.count, side: l.side, tee: l.tee, pool: l.pool, dim: l.dim, path: !l.w } })) : [];
    litVersion++;
    if (opts.coll && built.footprints.length && !e.cfg.b?.length) { rmFp(e.cfg.id); opts.coll.addExtra(built.footprints); }
    // 기념물 충돌체: 존 JSON 기념물의 solids [[u0, v0, u1, v1, 높이], ...] (기념물 축 좌표 m, 높이는 지면 기준). 사람이 못 지나가는 덩어리만 적는다.
    if (opts.coll) {
      rmFp(e.cfg.id + '#m');
      const fp = [];
      for (const m of e.docCache.monuments || []) {
        const cr = Mcs(m.ry || 0), sr = Ms(m.ry || 0), W2 = (u, v) => [e.tx.ox + (m.x - u * cr + v * sr) * e.tx.sx, e.tx.oz + (m.z + u * sr + v * cr) * e.tx.sz];
        for (const [u0, v0, u1, v1, h] of m.solids || []) {
          const c = [W2(u0, v0), W2(u1, v0), W2(u1, v1), W2(u0, v1)], xs = c.map(q => q[0]), zs = c.map(q => q[1]);
          fp.push({ pts: new Float32Array(c.flat()), x0: Mn(...xs), z0: Mn(...zs), x1: Mx(...xs), z1: Mx(...zs), top: heightAt((xs[0] + xs[2]) / 2, (zs[0] + zs[2]) / 2) + h, name: m.name || '', _zoneId: e.cfg.id + '#m' });
        }
      }
      if (fp.length) opts.coll.addExtra(fp);
    }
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
                await warmObj(sc); if (!e.started) return;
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
          // Never hold the whole campus or a walking arrival on optional art.
          if (e.cfg.id === 'snu' && !e.formPending && !e.buildForm) {
            e.formPending = true;
            import(new URL('./snu-sports.js', import.meta.url).href).then(m => {
              e.formPending = false; e.buildForm = m.addSportsCenter.bind(null, sportsShell);
              e.procBuilt?.replaceForm?.(e.buildForm);
            }, () => { e.formPending = false; e.buildForm = sportsShell; });
          }
          const res = await fetch(assetUrl(e.cfg.dataFile || `zones/${e.cfg.id}.json`));
          if (!res.ok) { e.started = false; return; }
          const doc = await res.json();
          // Give an already cached module one turn to join the shared mesh.
          if (e.formPending) await new Promise(done => setTimeout(done, 0));
          e.docCache = doc; syncTx(e);
        }
        if (e.started) attachProc(e);
      } catch (err) { console.warn('campus zone build failed:', e.cfg.id, err); e.started = false; }
      finally { e.loadingPromise = null; }
      return e;
    })());
  }

  const unloadZone = e => {
    if (e.procBuilt) { e.procBuilt.jets?.forEach(f => f.dispose()); procRoot.remove(e.procBuilt.node); e.procBuilt.dispose(); e.procBuilt = null; e.lit = null; litVersion++; e.treeFree?.forEach(f => f()); e.treeFree = null; }
    if (e.root.children.length) { disposeObject3D(e.root); e.root.clear(); }
    if (!e.cfg.b?.length) rmFp(e.cfg.id);
    rmFp(e.cfg.id + '#m');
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
    if (!Number.isFinite(wx) || !Number.isFinite(wz)) return null;
    let best = null, bd = Infinity;
    for (const e of entries) { const d = Mh(wx - e.center.x, wz - e.center.z); if (d <= e.radius && d < bd) { bd = d; best = e.cfg; } }
    return best;
  };

  return {
    entries, ready: readyPromise, sharedAssets: getSharedCampusAssets, activeAt, setCutaway,
    litRoads: () => entries.flatMap(e => e.lit || []), get litVersion() { return litVersion; },
    heightAt(wx, wz) {
      if (!Number.isFinite(wx) || !Number.isFinite(wz)) return null;
      const b = getDemB();
      if (b && wx > b.x0 + 120 && wx < b.x1 - 120 && wz > b.z0 + 120 && wz < b.z1 - 120) return null;
      for (const e of entries) {
        const hm = e.docCache?.hm, t = e.tx, hw = t?.hmWorld;
        if (hm?.v && hw && wx >= hw[0] && wx <= hw[2] && wz >= hw[1] && wz <= hw[3]) return sampleHmGrid(hm, (wx - t.ox) / t.sx, (wz - t.oz) / t.sz);
      }
      return null;
    },
    contains: (wx, wz) => Number.isFinite(wx) && Number.isFinite(wz) && entries.some(e => { const hw = e.tx?.hmWorld; return (hw && wx >= hw[0] + 5 && wx <= hw[2] - 5 && wz >= hw[1] + 5 && wz <= hw[3] - 5) || (wx - e.center.x) ** 2 + (wz - e.center.z) ** 2 <= e.radius ** 2; }),
    clamp(p) {
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return false;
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
      if (!Number.isFinite(wx) || !Number.isFinite(wz)) return null;
      await readyPromise;
      const t = entries.filter(e => Mh(wx - e.center.x, wz - e.center.z) < e.radius && !e.active).map(loadZone);
      if (t.length) await Promise.all(t);
      return activeAt(wx, wz);
    },
    update(pos) {
      if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.z)) return;
      syncLight();
      for (const e of entries) {
        const d2 = (pos.x - e.center.x) ** 2 + (pos.z - e.center.z) ** 2;
        if (!e.started && d2 < e.radius * e.radius) loadZone(e);
        else if ((e.active || e.started) && d2 > e.unloadRadius * e.unloadRadius) unloadZone(e);
        e.procBuilt?.updateDetail?.(pos, lastCut);
        e.procBuilt?.jets?.forEach(f => f.show(pos));
      }
    },
    setTod: p => { if (sharedAssets && p) sharedAssets.bldgMat.emissiveIntensity = p.wallGlow ?? 0; },
    get: id => entries.find(e => e.cfg.id === id),
    dispose: () => { entries.forEach(e => { unloadZone(e); scene.remove(e.root); }); scene.remove(procRoot); },
  };
}
return { createZoneManager };
}

// 관악 71-2동. spolex.snu.ac.kr/intro/intro01.php 전경의 은색 외피, 단부 유리와
// 측면 띠창을 snu.json의 네 변에 맞췄다. 단면, 반대쪽 창과 출입구 위치는 추정.
// The collector, texture atlas, lighting, cutaway and footprint all belong to the original campus.
export function sportsShell(col, b, p, yBase, minY, ground, cladding) {
  if (b.n !== '포스코 스포츠센터' || b.fl !== 4 || p.length !== 8) return false;

  // From the southwest end to the northeast end. Keep both mapped end slopes, including
  // the slight taper. A changed footprint or vertex order should keep its ordinary building.
  const edge = (i, j) => Math.hypot(p[j] - p[i], p[j+1] - p[i+1]);
  const L = edge(2, 4), B = (edge(0, 2) + edge(4, 6)) / 4;
  if (!(L > 78 && L < 86 && B > 19 && B < 22 && p[4] > p[2] && p[5] < p[3] && p[1] < p[3])) return false;
  const point = (x, y, z) => {
    const t = x / L, k = (z + B) / (2 * B);
    const at = j => (p[j] + t * (p[j+6] - p[j])) * (1-k) + (p[j+2] + t * (p[j+4] - p[j+2])) * k;
    return [at(0), y, at(1)];
  };
  const grade = (x,z) => { const [wx,,wz] = point(x, 0, z); return ground(wx, wz); };
  // The approach faces the straight part of the service drive opposite the gym.
  const gate = L * .65, curb = B - .26, floor = grade(gate, curb), eave = floor + 3.45;
  const rise = yBase + b.h - eave, toe = minY - .7;
  if (!(rise > 8 && rise < 16 && Number.isFinite(toe))) return false;

  const face = (a,c,d,e,color) => col.quad(...a, ...c, ...d, ...e, ...color);
  const silver = [.78,.83,.84], rim = [.96,.98,.97], reveal = [.32,.4,.39];
  const stone = [.54,.57,.56], frame = [.63,.72,.71], joint = [.13,.19,.2];
  // Lower left quadrant of the campus atlas. Its matching emissive cells come on at night.
  const pane = [.88,1,.71], light = [...pane,.007,.006,.191,.075];
  const half = [[.84,0],[.898,.062],[.948,.154],[.982,.268],[1,.39],[.996,.509],
    [.966,.624],[.914,.728],[.832,.82],[.727,.888],[.594,.94],[.422,.977],[.22,.995],[0,1]];
  const n = half.length - 1, skin = half.concat(half.slice(0,n).reverse().map(([z,y])=>[-z,y]));
  const section = (x,[z,y],inset = 0) => point(x, eave + inset + (rise-2*inset)*y, (B-inset)*z);
  const inside = .42, skirt = B * half[0][0], w = half[0][0] * (B-inside), recess = 1.95;

  const head = floor+2.75, lip = head+.24, out = B+2.4;
  if (cladding) {
    cladding({ ground, grade, gate, curb, head, col, L, B, point, eave, rise, face, silver, rim, reveal, frame, pane,
      half, n, skin, section, inside, recess });
  } else {
    // Keep the curved outline while the optional glazing and ribs load.
    for (let i = 0; i < 2*n; i++)
      face(section(0,skin[i]),section(L,skin[i]),section(L,skin[i+1]),section(0,skin[i+1]),silver);
    const uv = ([z,y]) => [.25+.242*z,.023+.32*y];
    for (const x of [0,L]) for (let i = 1; i < 2*n; i++) {
      const [u,v] = x ? [skin[i+1],skin[i]] : [skin[i],skin[i+1]];
      col.tri(...section(x,skin[0]),...section(x,u),...section(x,v),...pane,...uv(skin[0]),...uv(u),...uv(v));
    }
  }

  face(point(0,eave,-skirt),point(L,eave,-skirt),point(L,eave,skirt),point(0,eave,skirt),reveal);

  // The low southwest corner exposes the basement. Close the plinth into the terrain.
  // The outer face stays at the existing collision line, with the ribbon of glass set back.
  const sill = floor + 1.34, back = .34, a = gate-4, c = gate+4;
  const course = (x,z,u,v,y,h,mat) => face(point(x,y,z),point(u,y,v),point(u,h,v),point(x,h,z),mat);
  const base = (x,z,u,v,ix,iz,iu,iv) => {
    course(x,z,u,v,toe,cladding ? sill-.2 : sill,stone);
    if (cladding) course(x,z,u,v,sill-.2,sill,joint);
    face(point(x,sill,z),point(u,sill,v),point(iu,sill,iv),point(ix,sill,iz),silver);
    const bays = cladding ? Math.round(Math.hypot(iu-ix,iv-iz)/6) : 1;
    for (let i = 0; i < bays; i++) {
      const dx = (iu-ix)/bays, dz = (iv-iz)/bays;
      course(ix+i*dx,iz+i*dz,ix+(i+1)*dx,iz+(i+1)*dz,sill,eave,light);
    }
  };
  base(back,curb,a,curb,recess,w,a,w);
  base(c,curb,L-back,curb,c,w,L-recess,w);
  base(L-back,curb,L-back,-curb,L-recess,w,L-recess,-w);
  // The mapped corner meets the bend of the drive. Keep its original low kerb and
  // return the taller wall diagonally, clear of the asphalt.
  const turn = 1.95, bend = -curb+4.25, kerb = grade(back,-curb)+.32;
  base(L-back,-curb,turn,-curb,L-recess,-w,recess,-w);
  base(back,bend,back,curb,recess,-w,recess,w);
  course(turn,-curb,back,-curb,toe,kerb,stone);
  course(back,-curb,back,bend,toe,kerb,stone);
  course(turn,-curb,back,bend,kerb,sill,stone);
  col.tri(...point(turn,kerb,-curb),...point(back,kerb,-curb),...point(back,kerb,bend),...silver);
  col.tri(...point(turn,sill,-curb),...point(back,sill,bend),...point(recess,sill,-w),...silver);
  course(a,w,a,curb,sill,eave,reveal);
  course(c,curb,c,w,sill,eave,reveal);

  // The glazed entrance belongs to the same, closed campus footprint. No extra
  // collision posts or raised slab in the pedestrian approach. Sills follow the slope.
  // Both forms have the same walls. Replacing just the cladding does not register them again.
  col.view?.(p, toe, yBase + b.h);
  col.view?.([[a, out], [c, out], [c, curb], [a, curb]].flatMap(([x, z]) => {
    const [wx,,wz] = point(x, 0, z);
    return [wx, wz];
  }), head, lip);
  const door = [.48,.84,.55,.01,.007,.06,.072];
  if (cladding) {
    for (let i = 0; i < 6; i++) {
      const x = a + i*8/6, u = a + (i+1)*8/6, y = grade(x,curb), h = grade(u,curb);
      face(point(x,toe,curb),point(u,toe,curb),point(u,h+.08,curb),point(x,y+.08,curb),stone);
      face(point(x,y+.08,curb),point(u,h+.08,curb),point(u,head,curb),point(x,head,curb),
        i===2 || i===3 ? door : light);
      if (i < 2 || i > 4) course(x-.045,curb+.07,x+.045,curb+.07,y,head,frame);
    }
    course(c-.045,curb+.07,c+.045,curb+.07,grade(c,curb),head,frame);
  } else {
    for (let i = 0; i < 3; i++)
      course(a+i*8/3,curb,a+(i+1)*8/3,curb,toe,head,i===1 ? door : light);
  }
  course(a,curb,c,curb,lip,eave,reveal);
  course(a,out,c,out,head,lip,rim);
  course(a,curb,a,out,head,lip,rim);
  course(c,out,c,curb,head,lip,rim);
  face(point(a,lip,out),point(c,lip,out),point(c,lip,curb),point(a,lip,curb),silver);
  face(point(a,head,curb),point(c,head,curb),point(c,head,out),point(a,head,out),reveal);
  face(point(a,eave,skirt),point(c,eave,skirt),point(c,eave,curb),point(a,eave,curb),reveal);
  return true;
}
