// 범용 근접 스트리밍 특화 구역 로더 & 서울 4대 캠퍼스 건축 컴파일러
// (gwanak-rpg SNU · seoultech-rpg · UOS-rpg · knsu-rpg · 향후 특화 GLB 공용)
// - 외부 대용량 GLB가 없을 때도 public/zones/<id>.json 실측 건물·도로·연못·정문 조형물을
//   캠퍼스당 <= 4 Draw Calls로 깔끔하게 프로시저럴 PBR 렌더링하며, 원거리 이탈 시 LRU 회수합니다.
import * as THREE from './three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { heightAt, assetUrl, bounds } from './streamer.js';
import { disposeObject3D } from './zero-hitch.js';

const LOCAL_KZ = 111327.28;

export function zoneFootprints(zone) {
  const out = [];
  for (const a of zone.b || []) {
    const h = a[0], name = a[1], n = (a.length - 2) / 2;
    const pts = new Float32Array(n * 2);
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, cx = 0, cz = 0;
    for (let i = 0; i < n; i++) {
      const x = a[2 + i * 2], z = a[3 + i * 2];
      pts[i * 2] = x; pts[i * 2 + 1] = z;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
      cx += x; cz += z;
    }
    out.push({ pts, x0, z0, x1, z1, top: heightAt(cx / n, cz / n) + h + 1, name });
  }
  return out;
}

// ── 공유 캠퍼스 건축 PBR 외벽 + 야간 창문 발광 아틀라스 (4분할: 화강석 · 적벽돌 · 커튼월 · 모던콘크리트) ──
let sharedCampusAssets = null;
function getSharedCampusAssets() {
  if (sharedCampusAssets) return sharedCampusAssets;

  const S = 512, H = 256;
  const dc = document.createElement('canvas'); dc.width = S; dc.height = S;
  const dg = dc.getContext('2d');
  const ec = document.createElement('canvas'); ec.width = S; ec.height = S;
  const eg = ec.getContext('2d');
  eg.fillStyle = '#000000'; eg.fillRect(0, 0, S, S);

  const drawQuadrant = (qx, qy, [base, mortar, rowH, brickStep, spandrel, lintel, glassTop, glassBot, mullion, cols, rows, padX, padY, litPct]) => {
    const ox = qx * H, oy = qy * H;
    dg.fillStyle = base;
    dg.fillRect(ox, oy, H, H);
    dg.fillStyle = mortar;
    for (let y = 0; y < H; y += rowH) dg.fillRect(ox, oy + y, H, 1);
    if (brickStep) {
      for (let row = 0; row * rowH < H; row++) {
        const shift = (row % 2) * (brickStep >> 1);
        for (let x = shift; x < H; x += brickStep) dg.fillRect(ox + x, oy + row * rowH, 1, rowH);
      }
    }
    const cw = H / cols, rh = H / rows;
    for (let r = 0; r < rows; r++) {
      const wy = oy + r * rh;
      dg.fillStyle = spandrel;
      dg.fillRect(ox, wy, H, Math.max(2, rh * 0.22));
      for (let c = 0; c < cols; c++) {
        const wx = ox + c * cw + cw * padX, ww = cw * (1 - padX * 2), wh = rh * (1 - padY * 2), wTop = wy + rh * padY + 1;
        if (lintel) { dg.fillStyle = lintel; dg.fillRect(wx - 1, wTop - 2, ww + 2, 2); }
        const grad = dg.createLinearGradient(0, wTop, 0, wTop + wh);
        grad.addColorStop(0, glassTop); grad.addColorStop(1, glassBot);
        dg.fillStyle = grad; dg.fillRect(wx, wTop, ww, wh);
        dg.fillStyle = mullion; dg.fillRect(wx + ww * 0.5 - 0.6, wTop, 1.2, wh);
        const seed = ((qx * 7 + qy * 13 + r * 31 + c * 17) * 1103515245) >>> 0;
        if ((seed % 100) < litPct) {
          eg.fillStyle = seed % 5 === 0 ? '#bfe0ff' : seed % 3 === 0 ? '#ffe4ad' : '#ffcc7a';
          eg.fillRect(wx + 1, wTop + 1, Math.max(2, ww - 2), Math.max(2, wh - 2));
        }
      }
    }
  };
  [
    [0, 0, ['#e5e1d8', 'rgba(120,115,104,0.22)', 8, 24, '#d3cec3', '#f3f0e8', '#35485c', '#536c84', '#beb9ae', 6, 6, .18, .20, 48]],
    [1, 0, ['#a65341', 'rgba(225,214,200,0.20)', 5, 12, '#8f4434', '#dfd9cc', '#2c3a48', '#465a6e', '#dcd5c7', 6, 6, .21, .22, 44]],
    [0, 1, ['#5a7690', 'rgba(210,225,240,0.25)', 10, 0, '#3d5266', 0, '#4e7191', '#7aa0bf', '#aac0d4', 8, 7, .07, .11, 62]],
    [1, 1, ['#ebe8e0', 'rgba(140,138,132,0.16)', 10, 0, '#d8d5cc', '#f7f5f0', '#384c61', '#58738e', '#cfd3d8', 7, 6, .15, .20, 52]],
  ].forEach(([qx, qy, q]) => drawQuadrant(qx, qy, q));

  const map = new THREE.CanvasTexture(dc);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const emissiveMap = new THREE.CanvasTexture(ec);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  const bldgMat = new THREE.MeshStandardMaterial({
    map,
    emissive: new THREE.Color(0xffffff),
    emissiveMap,
    emissiveIntensity: 0.0,
    vertexColors: true,
    roughness: 0.62,
    metalness: 0.14,
  });

  const groundMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  });

  const treeGeo = (() => {
    const crown = new THREE.IcosahedronGeometry(2.05, 1);
    crown.scale(1.0, 1.15, 1.0);
    crown.translate(0, 4.35, 0);
    const trunk = new THREE.CylinderGeometry(0.22, 0.30, 2.7, 6);
    trunk.translate(0, 1.35, 0);
    const cArr = new Float32Array(crown.attributes.position.count * 3);
    for (let i = 0; i < crown.attributes.position.count; i++) {
      const y = crown.attributes.position.getY(i);
      const shade = 0.80 + Math.max(0, (y - 2.6) * 0.08);
      cArr[i * 3] = 0.23 * shade; cArr[i * 3 + 1] = 0.43 * shade; cArr[i * 3 + 2] = 0.19 * shade;
    }
    crown.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
    const tArr = new Float32Array(trunk.attributes.position.count * 3);
    for (let i = 0; i < trunk.attributes.position.count; i++) {
      tArr[i * 3] = 0.32; tArr[i * 3 + 1] = 0.24; tArr[i * 3 + 2] = 0.18;
    }
    trunk.setAttribute('color', new THREE.BufferAttribute(tArr, 3));
    const g1 = crown.index ? crown.toNonIndexed() : crown;
    const g2 = trunk.index ? trunk.toNonIndexed() : trunk;
    g1.deleteAttribute('uv'); g2.deleteAttribute('uv');
    return mergeGeometries([g1, g2]);
  })();

  const treeMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    flatShading: true,
  });

  sharedCampusAssets = { bldgMat, groundMat, treeGeo, treeMat };
  return sharedCampusAssets;
}

const STYLE_QUAD = {
  granite: [0, 0, 0xf7f5f0],
  brick: [1, 0, 0xf4ebe6],
  brick_heritage: [1, 0, 0xefe3dc],
  curtain: [0, 1, 0xe8f2fc],
  modern: [1, 1, 0xf6f6f4],
};

// 단색(옥상·기단·조형물) 정점의 UV를 화강석 밝은 석재 픽셀에 고정해 아틀라스 1개로 건물+조형물 통합
const SOLID_UV_U = 0.015;
const SOLID_UV_V = 0.985;

// ── 지오메트리 빌더 유틸 (Zero-Leak 단일 BufferGeometry 병합용) ──────────
class GeoCollector {
  constructor(withUV = true) {
    this.pos = [];
    this.nor = [];
    this.uv = withUV ? [] : null;
    this.col = [];
  }
  pushTri(ax, ay, az, bx, by, bz, cx, cy, cz, r, g, b, u0 = SOLID_UV_U, v0 = SOLID_UV_V, u1 = SOLID_UV_U, v1 = SOLID_UV_V, u2 = SOLID_UV_U, v2 = SOLID_UV_V) {
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    this.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    this.nor.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    this.col.push(r, g, b, r, g, b, r, g, b);
    if (this.uv) this.uv.push(u0, v0, u1, v1, u2, v2);
  }
  pushQuad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, r, g, b, u0 = SOLID_UV_U, v0 = SOLID_UV_V, u1 = SOLID_UV_U, v1 = SOLID_UV_V) {
    this.pushTri(ax, ay, az, bx, by, bz, cx, cy, cz, r, g, b, u0, v0, u1, v0, u1, v1);
    this.pushTri(ax, ay, az, cx, cy, cz, dx, dy, dz, r, g, b, u0, v0, u1, v1, u0, v1);
  }
  pushBox(cx, cy, cz, sx, sy, sz, ry, hex, rz = 0) {
    const c = new THREE.Color(hex);
    const r = c.r, g = c.g, b = c.b;
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const cyaw = Math.cos(ry), syaw = Math.sin(ry);
    const cr = Math.cos(rz), sr = Math.sin(rz);
    const pt = (lx, ly, lz) => {
      const rx = lx * cr - ly * sr;
      const ryL = lx * sr + ly * cr;
      return [cx + rx * cyaw + lz * syaw, cy + ryL, cz - rx * syaw + lz * cyaw];
    };
    const p000 = pt(-hx, -hy, -hz), p100 = pt(hx, -hy, -hz), p101 = pt(hx, -hy, hz), p001 = pt(-hx, -hy, hz);
    const p010 = pt(-hx, hy, -hz), p110 = pt(hx, hy, -hz), p111 = pt(hx, hy, hz), p011 = pt(-hx, hy, hz);
    // 앞/뒤/좌/우/상/하 (경사 빔 밑면 노출 대비)
    this.pushQuad(...p001, ...p101, ...p111, ...p011, r, g, b);
    this.pushQuad(...p100, ...p000, ...p010, ...p110, r * 0.94, g * 0.94, b * 0.94);
    this.pushQuad(...p000, ...p001, ...p011, ...p010, r * 0.88, g * 0.88, b * 0.88);
    this.pushQuad(...p101, ...p100, ...p110, ...p111, r * 0.90, g * 0.90, b * 0.90);
    this.pushQuad(...p011, ...p111, ...p110, ...p010, Math.min(1, r * 1.06), Math.min(1, g * 1.06), Math.min(1, b * 1.06));
    if (rz !== 0) this.pushQuad(...p000, ...p100, ...p101, ...p001, r * 0.82, g * 0.82, b * 0.82);
  }
  toGeometry() {
    if (!this.pos.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.nor), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.col), 3));
    if (this.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2));
    geo.computeBoundingSphere();
    return geo;
  }
}

function signedArea2D(pts) {
  let s = 0;
  for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
    s += pts[j] * pts[i + 1] - pts[i] * pts[j + 1];
  }
  return s * 0.5;
}

function addExtrudedBuilding(col, worldPts, yBase, yMinGround, height, style) {
  const n = worldPts.length >> 1;
  if (n < 3) return;
  // 오른손 좌표계(x 동, +y 상, z 남)에서 모든 외벽 법선이 100% 바깥쪽을 향하도록 signedArea < 0 보장
  const pts = signedArea2D(worldPts) > 0 ? (() => {
    const rev = new Float32Array(worldPts.length);
    for (let i = 0; i < n; i++) {
      rev[i * 2] = worldPts[(n - 1 - i) * 2];
      rev[i * 2 + 1] = worldPts[(n - 1 - i) * 2 + 1];
    }
    return rev;
  })() : worldPts;

  const [qx, qy, tintHex] = STYLE_QUAD[style] || STYLE_QUAD.modern;
  const tint = new THREE.Color(tintHex);
  const uMin = qx * 0.5 + 0.006, uSpan = 0.488;
  const vMin = (1 - (qy + 1) * 0.5) + 0.006, vSpan = 0.488;

  const yBot = Math.min(yBase, yMinGround) - 6.0; // 관악산 급경사지 건물 하단 공중부양 원천 차단
  const yTop = yBase + height;
  const vRep = Math.min(0.96, Math.max(0.18, (height / 22) % 0.92 || 0.5));

  // 1) 외벽 (100% 외부 법선)
  let accLen = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ax = pts[i * 2], az = pts[i * 2 + 1];
    const bx = pts[j * 2], bz = pts[j * 2 + 1];
    const segLen = Math.hypot(bx - ax, bz - az);
    if (segLen < 0.05) continue;

    // 기단부(지하 스커트 ~ 지상 0.75m) 화강석 플린스
    const yPlinth = yBase + 0.75;
    col.pushQuad(
      ax, yBot, az, bx, yBot, bz, bx, yPlinth, bz, ax, yPlinth, az,
      0.73, 0.71, 0.67
    );

    // 주 외벽(아틀라스 타일링)
    const tiles = Math.max(1, Math.min(3, Math.round(segLen / 18)));
    const stepL = segLen / tiles;
    for (let s = 0; s < tiles; s++) {
      const t0 = s / tiles, t1 = (s + 1) / tiles;
      const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0;
      const x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
      const u0 = uMin + (((accLen + s * stepL) % 24) / 24) * (uSpan * 0.35);
      const u1 = Math.min(uMin + uSpan, u0 + Math.min(uSpan * 0.64, (stepL / 26) * uSpan));
      const v0 = vMin;
      const v1 = vMin + vRep * vSpan;
      col.pushQuad(
        x0, yPlinth, z0, x1, yPlinth, z1, x1, yTop, z1, x0, yTop, z0,
        tint.r, tint.g, tint.b, u0, v0, u1, v1
      );
    }
    accLen += segLen;

    // 옥상 파라펫 두겁돌(Parapet Coping, +0.46m)
    const pCol = style === 'curtain' ? [0.34, 0.42, 0.50] : style.startsWith('brick') ? [0.76, 0.73, 0.68] : [0.55, 0.57, 0.60];
    col.pushQuad(
      ax, yTop, az, bx, yTop, bz, bx, yTop + 0.46, bz, ax, yTop + 0.46, az,
      pCol[0], pCol[1], pCol[2]
    );
  }

  // 2) 옥상 슬래브 삼각분할 (+Y 상향 법선 보장)
  const contour = [];
  for (let i = 0; i < n; i++) contour.push(new THREE.Vector2(pts[i * 2], pts[i * 2 + 1]));
  if (contour.length > 3 && contour[0].distanceToSquared(contour[contour.length - 1]) < 0.01) {
    contour.pop();
  }
  if (contour.length < 3) return;
  const tris = THREE.ShapeUtils.triangulateShape(contour, []);
  const roofCol = style === 'brick_heritage'
    ? [0.42, 0.30, 0.27]
    : style === 'curtain'
      ? [0.36, 0.43, 0.50]
      : [0.58, 0.60, 0.62];
  for (const [i0, i1, i2] of tris) {
    const a = contour[i0], b = contour[i1], c = contour[i2];
    // (b - a) x (c - a) in (x, 0, z): ny = (c.x - a.x)*(b.y - a.y) - (b.x - a.x)*(c.y - a.y)
    const ny = (c.x - a.x) * (b.y - a.y) - (b.x - a.x) * (c.y - a.y);
    const p1 = ny >= 0 ? b : c;
    const p2 = ny >= 0 ? c : b;
    col.pushTri(
      a.x, yTop + 0.24, a.y,
      p1.x, yTop + 0.24, p1.y,
      p2.x, yTop + 0.24, p2.y,
      roofCol[0], roofCol[1], roofCol[2]
    );
  }

  // 3) 등록문화재급 적벽돌 건물 박공/우진각 지붕 마루 강조
  if (style === 'brick_heritage') {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const p of contour) {
      if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x;
      if (p.y < z0) z0 = p.y; if (p.y > z1) z1 = p.y;
    }
    const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5;
    const sx = Math.max(4, (x1 - x0) * 0.72), sz = Math.max(4, (z1 - z0) * 0.72);
    col.pushBox(cx, yTop + 1.05, cz, sx, 1.35, sz, 0, 0x5c3c35);
  }
}

// ── 캠퍼스 상징 정문 · 기념조형물 빌더 ──────────────────────────
function addMonument(col, m, wx, wz, y0, colors) {
  const ry = m.ry || 0, cr = Math.cos(ry), sr = Math.sin(ry);
  const bx = (lx, dy, lz, sx, sy, sz, hex, rz = 0) => col.pushBox(wx + lx * cr + lz * sr, y0 + dy, wz - lx * sr + lz * cr, sx, sy, sz, ry, hex, rz);
  const k = m.kind;
  if (k === 'snu_sha_gate') {
    const H = 12.4, T = .88, D = 1.06, st = 0xdce2ea, sd = 0xc2ccd8, dL = Math.hypot(2.35, H - 1.5), t = Math.atan2(2.35, H - 1.5);
    [[0, .28, 0, 16.4, .56, 4.4, 0xcfcac0], [0, .64, 0, 14.8, .24, 3.4, 0xe2ded5], [-5.4, .7 + H * .5, 0, T, H, D, st], [3.8, .7 + H * .5, 0, T, H, D, st],
      [-.6, .7 + H - T * .5, 0, 10.6, T, D, st], [-3.1, 1.55, 0, 5.4, T * .82, D * .92, sd], [-2.45, .7 + H * .48, 0, T * .88, dL, D * .92, st, -t],
      [-.15, .7 + H * .48, 0, T * .88, dL, D * .92, sd, t], [5.25, .7 + H * .64, 0, 2.4, T * .82, D * .9, st], [5.25, .7 + H * .44, 0, 2.4, T * .82, D * .9, st]]
      .forEach(r => bx(...r));
    return { plateText: '서울대학교 · SEOUL NATIONAL UNIVERSITY', plateW: 6.4, plateH: .75, px: wx, py: y0 + 1.25, pz: wz, ry };
  }
  if (k === 'memorial_419') {
    [[0, .25, 0, 6.2, .5, 6.2, 0xc4bdb0], [0, .65, 0, 4.4, .4, 4.4, 0xd4cec2], [-.65, 5.8, 0, .88, 10.2, .88, 0xd8d2c6], [.65, 5.8, 0, .88, 10.2, .88, 0xd8d2c6], [0, 11.2, 0, 1.6, .9, 1.2, 0x8c6d46]].forEach(r => bx(...r));
  } else if (k === 'pond_deck') {
    bx(0, .35, 0, 7.6, .24, 3.8, 0x8b623f); bx(0, .92, 1.82, 7.6, .12, .12, 0x523924);
  } else if (k === 'clock_tower' || k === 'obelisk') {
    const h = m.h || 8.5;
    bx(0, .35, 0, 2.8, .7, 2.8, 0xc8c3b8); bx(0, h * .5 + .5, 0, 1.25, h, 1.25, 0xe6e2d8); bx(0, h + .8, 0, 1.55, .55, 1.55, colors?.accent || 0xc89b3c);
  } else if (k === 'modern_canopy_gate') {
    const w = m.w || 15.6, h = m.h || 7.8, mc = colors?.main || '#163d73', ac = colors?.accent || '#c89b3c';
    for (const s of [-1, 1]) { bx(s * w * .38, h * .48, 0, 1.75, h * .96, 2.1, 0xe4e0d6); bx(s * (w * .38 - .92), h * .46, .4, .2, h * .78, .45, mc); }
    [[0, h, 0, w, .92, 2.6, 0x323944], [0, h + .58, 0, w + .6, .36, 2.9, 0xebe7de], [0, h - .52, 0, w * .96, .2, 2.75, mc], [0, h - .68, 0, w * .62, .12, 2.7, ac]].forEach(r => bx(...r));
    return { plateText: m.plate || m.name, plateW: Math.min(9.2, w * .58), plateH: .82, px: wx, py: y0 + h + .02, pz: wz, ry };
  }
  return null;
}

function makeGatePlateMesh(spec, bgHex = '#14386b') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = bgHex;
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = 'rgba(255,220,140,0.75)';
  g.lineWidth = 4;
  g.strokeRect(4, 4, c.width - 8, c.height - 8);
  g.fillStyle = '#ffffff';
  g.font = 'bold 30px Pretendard, "Noto Sans KR", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(spec.plateText, c.width * 0.5, c.height * 0.52);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  // 정·배면 쿼드가 각각 외향 법선을 가지므로 FrontSide (DoubleSide 시 안쪽 면이 좌우 반전 글자로 노출, SENTINEL-12)
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide });
  const geo = new THREE.PlaneGeometry(spec.plateW, spec.plateH);
  // 앞·뒤 양면 배치 (1 Draw Call)
  const f = geo.clone(); f.translate(0, 0, 1.36);
  const bk = geo.clone(); bk.rotateY(Math.PI); bk.translate(0, 0, -1.36);
  geo.dispose();
  const merged = mergeGeometries([f, bk]);
  f.dispose(); bk.dispose();
  const mesh = new THREE.Mesh(merged, mat);
  mesh.position.set(spec.px, spec.py, spec.pz);
  mesh.rotation.y = spec.ry || 0;
  return { mesh, tex, mat, geo: merged };
}

// ── 캠퍼스 도로 · 광장 · 잔디 · 수변(자하연/붕어방) 지면 컴파일러 ──────
function addCampusGround(gCol, doc, toWorld, sampleY, needLocalTerrainPad) {
  // DEM 미구축 원거리 자치구(노원·동대문·송파 초기 상태)에서도 자연스러운 산자락 지형 패드 생성
  if (needLocalTerrainPad && doc.hm && doc.hm.n >= 2) {
    const { n, bounds: hb, v } = doc.hm;
    const [x0, z0, x1, z1] = hb;
    for (let iz = 0; iz < n - 1; iz++) {
      const dz0 = z0 + ((z1 - z0) * iz) / (n - 1);
      const dz1 = z0 + ((z1 - z0) * (iz + 1)) / (n - 1);
      for (let ix = 0; ix < n - 1; ix++) {
        const dx0 = x0 + ((x1 - x0) * ix) / (n - 1);
        const dx1 = x0 + ((x1 - x0) * (ix + 1)) / (n - 1);
        const [wx00, wz00] = toWorld(dx0, dz0), [wx10, wz10] = toWorld(dx1, dz0);
        const [wx11, wz11] = toWorld(dx1, dz1), [wx01, wz01] = toWorld(dx0, dz1);
        const y00 = v[iz * n + ix], y10 = v[iz * n + ix + 1];
        const y01 = v[(iz + 1) * n + ix], y11 = v[(iz + 1) * n + ix + 1];
        const elevTone = Math.min(1, Math.max(0, (y00 - 20) / 80));
        const r = 0.30 - elevTone * 0.05, g = 0.42 - elevTone * 0.04, b = 0.27 - elevTone * 0.04;
        gCol.pushTri(wx00, y00 - 0.18, wz00, wx01, y01 - 0.18, wz01, wx11, y11 - 0.18, wz11, r, g, b);
        gCol.pushTri(wx00, y00 - 0.18, wz00, wx11, y11 - 0.18, wz11, wx10, y10 - 0.18, wz10, r, g, b);
      }
    }
  }

  // 1) 수변(자하연·붕어방), 잔디광장(버들골·88잔디마당), 운동장 폴리곤
  const areaPalette = {
    water: [0.16, 0.39, 0.46, 0.14],
    fountain: [0.20, 0.46, 0.56, 0.16],
    grass: [0.30, 0.48, 0.26, 0.08],
    meadow: [0.32, 0.50, 0.27, 0.08],
    park: [0.29, 0.46, 0.26, 0.07],
    garden: [0.31, 0.49, 0.28, 0.08],
    square: [0.74, 0.71, 0.66, 0.12],
    pitch: [0.28, 0.52, 0.30, 0.11],
    track: [0.66, 0.34, 0.27, 0.10],
    stadium: [0.32, 0.50, 0.32, 0.10],
  };

  for (const a of doc.areas || []) {
    const pal = areaPalette[a.t];
    if (!pal) continue;
    const p = a.p;
    const n = p.length >> 1;
    if (n < 3) continue;
    const contour = [];
    let sumY = 0;
    for (let i = 0; i < n; i++) {
      const [wx, wz] = toWorld(p[i * 2], p[i * 2 + 1]);
      contour.push(new THREE.Vector2(wx, wz));
      sumY += sampleY(wx, wz, p[i * 2], p[i * 2 + 1]);
    }
    if (contour.length > 3 && contour[0].distanceToSquared(contour[contour.length - 1]) < 0.01) contour.pop();
    if (contour.length < 3) continue;
    if (THREE.ShapeUtils.isClockWise(contour)) contour.reverse();
    const tris = THREE.ShapeUtils.triangulateShape(contour, []);
    const flatWaterY = sumY / n + pal[3];
    const isWater = a.t === 'water' || a.t === 'fountain';
    for (const [i0, i1, i2] of tris) {
      const v0 = contour[i0], v1 = contour[i1], v2 = contour[i2];
      const y0 = isWater ? flatWaterY : sampleY(v0.x, v0.y) + pal[3];
      const y1 = isWater ? flatWaterY : sampleY(v1.x, v1.y) + pal[3];
      const y2 = isWater ? flatWaterY : sampleY(v2.x, v2.y) + pal[3];
      gCol.pushTri(v0.x, y0, v0.y, v2.x, y2, v2.y, v1.x, y1, v1.y, pal[0], pal[1], pal[2]);
    }
  }

  // 2) 캠퍼스 도로 · 보행자 산책로 · 화강석 계단 리본
  for (const r of doc.roads || []) {
    const cls = r[0], width = r[1];
    const hw = width * 0.5;
    const isPed = cls >= 6;
    const col = cls === 8
      ? [0.76, 0.74, 0.70] // 돌계단
      : isPed
        ? [0.70, 0.66, 0.60] // 보행 산책로 포석
        : [0.23, 0.25, 0.28]; // 교내 아스팔트 차도
    const lift = isPed ? 0.08 : 0.11;
    const [w0x, w0z] = toWorld(0, 0);
    const [w1x, w1z] = toWorld(1, 1);
    const scX = (w1x - w0x) || 1, scZ = (w1z - w0z) || 1;
    const toLocalDelta = (wx, wz) => [wx / scX, wz / scZ];

    for (let i = 2; i + 3 < r.length; i += 2) {
      const [ax, az] = toWorld(r[i], r[i + 1]);
      const [bx, bz] = toWorld(r[i + 2], r[i + 3]);
      const dx = bx - ax, dz = bz - az;
      const len = Math.hypot(dx, dz);
      if (len < 0.25) continue;
      // 긴 세그먼트는 5m 단위로 쪼개 경사 지형 밀착 + 좌우 연석 횡단 경사 개별 샘플링
      const steps = Math.max(1, Math.ceil(len / 5));
      const nx = (-dz / len) * hw, nz = (dx / len) * hw;
      const [lnx, lnz] = toLocalDelta(nx, nz);
      for (let s = 0; s < steps; s++) {
        const t0 = s / steps, t1 = (s + 1) / steps;
        const x0 = ax + dx * t0, z0 = az + dz * t0;
        const x1 = ax + dx * t1, z1 = az + dz * t1;
        const lx0 = r[i] + (r[i + 2] - r[i]) * t0, lz0 = r[i + 1] + (r[i + 3] - r[i + 1]) * t0;
        const lx1 = r[i] + (r[i + 2] - r[i]) * t1, lz1 = r[i + 1] + (r[i + 3] - r[i + 1]) * t1;
        const y0L = sampleY(x0 - nx, z0 - nz, lx0 - lnx, lz0 - lnz) + lift;
        const y0R = sampleY(x0 + nx, z0 + nz, lx0 + lnx, lz0 + lnz) + lift;
        const y1L = sampleY(x1 - nx, z1 - nz, lx1 - lnx, lz1 - lnz) + lift;
        const y1R = sampleY(x1 + nx, z1 + nz, lx1 + lnx, lz1 + lnz) + lift;
        gCol.pushQuad(
          x0 - nx, y0L, z0 - nz,
          x0 + nx, y0R, z0 + nz,
          x1 + nx, y1R, z1 + nz,
          x1 - nx, y1L, z1 - nz,
          col[0], col[1], col[2]
        );
      }
    }
  }
}

function buildProceduralCampus(doc, worldOrigin) {
  const assets = getSharedCampusAssets();
  const [lon0, lat0] = doc.origin;
  const localKx = 111320 * Math.cos((lat0 * Math.PI) / 180);
  const ox = (lon0 - worldOrigin.lon) * worldOrigin.kx;
  const oz = -(lat0 - worldOrigin.lat) * worldOrigin.kz;
  const sx = localKx / worldOrigin.kx;
  const sz = LOCAL_KZ / worldOrigin.kz;

  const toWorld = (dx, dz) => [ox + dx * sx, oz + dz * sz];

  const demB = bounds();
  const insideWorldDem =
    ox > demB.x0 + 120 && ox < demB.x1 - 120 &&
    oz > demB.z0 + 120 && oz < demB.z1 - 120;

  const sampleHm = (dx, dz) => doc.hm?.v ? sampleHmGrid(doc.hm, dx, dz) : 45;

  const sampleY = (wx, wz, dx, dz) => {
    if (insideWorldDem) return heightAt(wx, wz);
    const lx = dx !== undefined ? dx : (wx - ox) / sx;
    const lz = dz !== undefined ? dz : (wz - oz) / sz;
    return sampleHm(lx, lz);
  };

  const bCol = new GeoCollector(true);
  const gCol = new GeoCollector(false);
  const disposables = [];
  const footprints = [];
  const group = new THREE.Group();
  group.name = `campus-procedural-${doc.id}`;

  // 1) 캠퍼스 건물 전체 (단일 BufferGeometry = 1 Draw Call)
  const treeSpots = [];
  for (let bi = 0; bi < (doc.buildings || []).length; bi++) {
    const b = doc.buildings[bi];
    const p = b.p;
    const n = p.length >> 1;
    if (n < 3) continue;
    const wPts = new Float32Array(p.length);
    let cx = 0, cz = 0, minY = Infinity, maxY = -Infinity;
    let bx0 = Infinity, bz0 = Infinity, bx1 = -Infinity, bz1 = -Infinity;
    for (let i = 0; i < n; i++) {
      const [wx, wz] = toWorld(p[i * 2], p[i * 2 + 1]);
      wPts[i * 2] = wx; wPts[i * 2 + 1] = wz;
      cx += wx; cz += wz;
      if (wx < bx0) bx0 = wx; if (wx > bx1) bx1 = wx;
      if (wz < bz0) bz0 = wz; if (wz > bz1) bz1 = wz;
      const py = sampleY(wx, wz, p[i * 2], p[i * 2 + 1]);
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    cx /= n; cz /= n;
    const centerY = sampleY(cx, cz);
    // 경사면 건물은 중심~최고점 중간에 기준면을 두고 -4.5m 플린스로 자연스럽게 접지
    const yBase = Math.min(maxY, centerY * 0.65 + minY * 0.35 + 0.4);
    addExtrudedBuilding(bCol, wPts, yBase, minY, b.h, b.s || 'modern');
    footprints.push({ pts: wPts, x0: bx0, z0: bz0, x1: bx1, z1: bz1, top: yBase + b.h + 1, name: b.n || '', _zoneId: doc.id });

    if (bi % 3 === 0 && treeSpots.length < 180) {
      const [wx0, wz0] = [wPts[0], wPts[1]];
      const dx = wx0 - cx, dz = wz0 - cz, d = Math.hypot(dx, dz) || 1;
      const tx = wx0 + (dx / d) * 4.8, tz = wz0 + (dz / d) * 4.8;
      treeSpots.push([tx, sampleY(tx, tz), tz, 0.85 + (bi % 5) * 0.1]);
    }
  }

  // 2) 캠퍼스 정문 · 기념조형물 (동일 건물 메시 버퍼에 병합 + 명판 1개)
  let mainPlateSpec = null;
  for (const m of doc.monuments || []) {
    const [wx, wz] = toWorld(m.x, m.z);
    const y0 = sampleY(wx, wz, m.x, m.z);
    const plate = addMonument(bCol, m, wx, wz, y0, doc.colors);
    if (plate && !mainPlateSpec) mainPlateSpec = plate;
  }

  // 3) 캠퍼스 도로 · 산책로 · 광장 · 자하연/붕어방 연못 (단일 BufferGeometry = 1 Draw Call)
  addCampusGround(gCol, doc, toWorld, sampleY, !insideWorldDem);

  // 수변·광장 둘레 조경수 추가
  for (const a of doc.areas || []) {
    if ((a.t === 'water' || a.t === 'square' || a.t === 'grass') && a.p.length >= 6 && treeSpots.length < 220) {
      for (let i = 0; i < a.p.length; i += 6) {
        const [wx, wz] = toWorld(a.p[i], a.p[i + 1]);
        treeSpots.push([wx, sampleY(wx, wz, a.p[i], a.p[i + 1]), wz, 0.95]);
        if (treeSpots.length >= 220) break;
      }
    }
  }

  const bGeo = bCol.toGeometry();
  if (bGeo) {
    const bMesh = new THREE.Mesh(bGeo, assets.bldgMat);
    bMesh.receiveShadow = true;
    bMesh.castShadow = false;
    group.add(bMesh);
    disposables.push(bGeo);
  }

  const gGeo = gCol.toGeometry();
  if (gGeo) {
    const gMesh = new THREE.Mesh(gGeo, assets.groundMat);
    gMesh.receiveShadow = true;
    group.add(gMesh);
    disposables.push(gGeo);
  }

  if (treeSpots.length > 0) {
    const inst = new THREE.InstancedMesh(assets.treeGeo, assets.treeMat, treeSpots.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < treeSpots.length; i++) {
      const [tx, ty, tz, sc] = treeSpots[i];
      dummy.position.set(tx, ty, tz);
      dummy.rotation.set(0, (i * 1.7) % (Math.PI * 2), 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.castShadow = false;
    inst.receiveShadow = true;
    group.add(inst);
    disposables.push({ dispose: () => inst.dispose() });
  }

  if (mainPlateSpec) {
    const plate = makeGatePlateMesh(mainPlateSpec, doc.colors?.main || '#14386b');
    group.add(plate.mesh);
    disposables.push(plate.geo, plate.mat, plate.tex);
  }

  return {
    node: group,
    footprints,
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

const sampleHmGrid = (hm, lx, lz) => {
  const [x0, z0, x1, z1] = hm.bounds, n = hm.n;
  const fx = Math.max(0, Math.min(1, (lx - x0) / ((x1 - x0) || 1))) * (n - 1);
  const fz = Math.max(0, Math.min(1, (lz - z0) / ((z1 - z0) || 1))) * (n - 1);
  const ix0 = Math.floor(fx), ix1 = Math.min(n - 1, ix0 + 1), u = fx - ix0;
  const iz0 = Math.floor(fz), iz1 = Math.min(n - 1, iz0 + 1), v = fz - iz0;
  const a = hm.v[iz0 * n + ix0], b = hm.v[iz0 * n + ix1], c = hm.v[iz1 * n + ix0], d = hm.v[iz1 * n + ix1];
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
};

// ── 메인 구역 매니저 ───────────────────────────────────────────
export function createZoneManager(scene, zones, onStatus, opts = {}) {
  let gltfLoaderPromise = null;
  const getGltfLoader = () => gltfLoaderPromise || (gltfLoaderPromise =
    import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader()));
  const procRoot = new THREE.Group();
  procRoot.name = 'seoul-campus-zones';
  scene.add(procRoot);

  let worldOrigin = opts.origin || null;
  let lastFogHex = -1;
  const lastFogColor = new THREE.Color(-1, -1, -1);
  let lastCutaway = false;
  let cachedDemB = null;
  const getDemBounds = () => {
    if (cachedDemB) return cachedDemB;
    try { cachedDemB = bounds(); } catch { return null; }
    return cachedDemB;
  };

  function makeEntry(z) {
    const root = new THREE.Group();
    root.name = 'zone-' + z.id;
    root.position.set(z.ox || 0, z.dy || 0, z.oz || 0);
    root.scale.set(z.sx || 1, 1, z.sz || 1);
    scene.add(root);

    let cx = z.ox || 0, cz = z.oz || 0;
    const poly = z.poly || [];
    if (poly.length >= 2) {
      cx = 0; cz = 0;
      for (let i = 0; i < poly.length; i += 2) { cx += poly[i]; cz += poly[i + 1]; }
      cx /= poly.length / 2; cz /= poly.length / 2;
    } else if (Array.isArray(z.origin) && worldOrigin) {
      cx = (z.origin[0] - worldOrigin.lon) * worldOrigin.kx;
      cz = -(z.origin[1] - worldOrigin.lat) * worldOrigin.kz;
    }

    return {
      cfg: z,
      root,
      center: new THREE.Vector3(cx, 0, cz),
      radius: z.loadRadius || 2600,
      unloadRadius: z.unloadRadius || Math.max(3400, (z.loadRadius || 2600) + 800),
      started: false,
      active: false,
      loaded: 0,
      procBuilt: null,
      docCache: null,
      tx: null,
      loadingPromise: null,
    };
  }

  const entries = (zones || []).map(makeEntry);

  function syncEntryTransform(e) {
    if (!e.docCache?.origin || !worldOrigin) return;
    const [lon0, lat0] = e.docCache.origin;
    const localKx = 111320 * Math.cos((lat0 * Math.PI) / 180);
    const ox = (lon0 - worldOrigin.lon) * worldOrigin.kx;
    const oz = -(lat0 - worldOrigin.lat) * worldOrigin.kz;
    const sx = localKx / worldOrigin.kx;
    const sz = LOCAL_KZ / worldOrigin.kz;
    const hb = e.docCache.hm?.bounds;
    const hmWorld = hb ? [
      ox + hb[0] * sx, oz + hb[1] * sz,
      ox + hb[2] * sx, oz + hb[3] * sz,
    ] : null;
    e.tx = { ox, oz, sx, sz, hmWorld };
  }

  function removeZoneFootprints(id) {
    const extra = opts.coll?.extra;
    if (!extra) return;
    for (let i = extra.length - 1; i >= 0; i--) {
      if (extra[i]._zoneId === id) extra.splice(i, 1);
    }
  }

  let readyDone = false;
  // manifest.origin 및 서울 4대 캠퍼스(SNU·과기대·시립대·한체대) 레지스트리 비동기 자동 동기화
  const readyPromise = (async () => {
    try {
      if (!worldOrigin) {
        const mRes = await fetch(assetUrl('chunks/manifest.json'));
        if (mRes.ok) {
          const m = await mRes.json();
          if (m?.origin) worldOrigin = m.origin;
        }
      }
      if (!worldOrigin) {
        worldOrigin = { lat: 37.5665, lon: 126.9780, kx: 111320 * Math.cos((37.5665 * Math.PI) / 180), kz: 110950 };
      }

      const idxRes = await fetch(assetUrl('zones/index.json'));
      if (idxRes.ok) {
        const idx = await idxRes.json();
        for (const z of idx.zones || []) {
          let ex = entries.find(e => e.cfg.id === z.id);
          if (!ex) {
            ex = makeEntry(z);
            entries.push(ex);
          } else {
            ex.cfg.gu = ex.cfg.gu || z.gu;
            ex.cfg.dataFile = ex.cfg.dataFile || z.dataFile;
            ex.cfg.origin = ex.cfg.origin || z.origin;
            if (z.loadRadius) ex.radius = Math.max(ex.radius, z.loadRadius);
            ex.unloadRadius = Math.max(ex.unloadRadius, z.unloadRadius || ex.radius + 900);
          }
          if (Array.isArray(ex.cfg.origin) && (!ex.cfg.poly || !ex.cfg.poly.length)) {
            ex.center.set(
              (ex.cfg.origin[0] - worldOrigin.lon) * worldOrigin.kx,
              0,
              -(ex.cfg.origin[1] - worldOrigin.lat) * worldOrigin.kz
            );
          }
          if (ex.docCache) syncEntryTransform(ex);
        }
      }
    } catch { /* 오프라인/테스트 환경 안전 무시 */ }
    readyDone = true;
  })();

  function attachProceduralZone(e) {
    if (!e.started || !e.docCache || e.procBuilt) return;
    syncEntryTransform(e);
    const built = buildProceduralCampus(e.docCache, worldOrigin);
    e.procBuilt = built;
    procRoot.add(built.node);
    if (opts.coll && built.footprints.length && !(e.cfg.b && e.cfg.b.length)) {
      removeZoneFootprints(e.cfg.id);
      opts.coll.addExtra(built.footprints);
    }
    e.active = true;
    e.loaded = 1;
    onStatus?.(e.cfg, 1, 1);
  }

  function loadZone(e) {
    if (e.loadingPromise) return e.loadingPromise;
    e.started = true;
    const files = e.cfg.files || [];
    if (files.length > 0) {
      e.loadingPromise = (async () => {
        try {
          onStatus?.(e.cfg, 0, files.length);
          const loader = await getGltfLoader();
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
            } catch (err) {
              console.warn('zone', e.cfg.id, f, err);
            }
            onStatus?.(e.cfg, ++e.loaded, files.length);
          }
          if (e.started) e.active = true;
        } finally {
          e.loadingPromise = null;
        }
      })();
      return e.loadingPromise;
    }

    // 이미 메타/문서가 캐시된 재방문 시 동기 즉시 조립 (스트리밍·테스트 결정성 보장)
    if (readyDone && e.docCache) {
      onStatus?.(e.cfg, 0, 1);
      attachProceduralZone(e);
      return Promise.resolve(e);
    }

    // 프로시저럴 캠퍼스 JSON 빌드 (단 3~4 Draw Calls!)
    e.loadingPromise = (async () => {
      try {
        if (!readyDone) await readyPromise;
        if (!e.started) return;
        const dataPath = e.cfg.dataFile || `zones/${e.cfg.id}.json`;
        onStatus?.(e.cfg, 0, 1);
        if (!e.docCache) {
          const res = await fetch(assetUrl(dataPath));
          if (!res.ok) { e.started = false; return; }
          e.docCache = await res.json();
          syncEntryTransform(e);
        }
        if (!e.started) return; // 로드 도중 원거리 이탈 시 취소
        attachProceduralZone(e);
      } catch (err) {
        console.warn('campus zone build failed:', e.cfg.id, err);
        e.started = false;
      } finally {
        e.loadingPromise = null;
      }
      return e;
    })();
    return e.loadingPromise;
  }

  function unloadZone(e) {
    if (e.procBuilt) {
      procRoot.remove(e.procBuilt.node);
      e.procBuilt.dispose();
      e.procBuilt = null;
    }
    if (e.root.children.length) {
      disposeObject3D(e.root);
      e.root.clear();
    }
    if (!(e.cfg.b && e.cfg.b.length)) {
      removeZoneFootprints(e.cfg.id);
    }
    e.active = false;
    e.started = false;
    e.loaded = 0;
  }

  function setCutaway(on) {
    lastCutaway = !!on;
    if (!sharedCampusAssets) return;
    const m = sharedCampusAssets.bldgMat;
    if (m.transparent !== lastCutaway) {
      m.transparent = lastCutaway;
      m.opacity = lastCutaway ? 0.36 : 1.0;
      m.depthWrite = !lastCutaway;
      m.needsUpdate = true;
    }
  }

  function syncLightingFromScene() {
    if (!sharedCampusAssets) return;
    if (opts.isCutaway) {
      const cut = !!opts.isCutaway();
      if (cut !== lastCutaway) setCutaway(cut);
    }
    const color = scene.fog?.color;
    if (!color || lastFogColor.equals(color)) return;
    lastFogColor.copy(color);
    const hex = color.getHex();
    if (hex === lastFogHex) return;
    lastFogHex = hex;
    // environment.js 시간대 프리셋 연동 (야경 0x0b1220 / 노을 0xd49c7a / 아침 0xc7d2de / 정오 0xb7c7d6)
    const glow = hex === 0x0b1220 ? 0.95 : hex === 0xd49c7a ? 0.38 : hex === 0xc7d2de ? 0.06 : 0.0;
    sharedCampusAssets.bldgMat.emissiveIntensity = glow;
  }

  function zoneHeightAt(wx, wz) {
    const demB = getDemBounds();
    if (demB && wx > demB.x0 + 120 && wx < demB.x1 - 120 && wz > demB.z0 + 120 && wz < demB.z1 - 120) {
      return null;
    }
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const hm = e.docCache?.hm;
      const txObj = e.tx;
      if (!hm || !hm.v || !txObj?.hmWorld) continue;
      const [wx0, wz0, wx1, wz1] = txObj.hmWorld;
      if (wx < wx0 || wx > wx1 || wz < wz0 || wz > wz1) continue;
      const lx = (wx - txObj.ox) / txObj.sx;
      const lz = (wz - txObj.oz) / txObj.sz;
      return sampleHmGrid(hm, lx, lz);
    }
    return null;
  }

  function contains(wx, wz) {
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const hw = e.tx?.hmWorld;
      if (hw && wx >= hw[0] + 5 && wx <= hw[2] - 5 && wz >= hw[1] + 5 && wz <= hw[3] - 5) return true;
      const dx = wx - e.center.x, dz = wz - e.center.z;
      if (dx * dx + dz * dz <= e.radius * e.radius) return true;
    }
    return false;
  }

  function clamp(p) {
    const demB = getDemBounds();
    if (demB && p.x >= demB.x0 + 5 && p.x <= demB.x1 - 5 && p.z >= demB.z0 + 5 && p.z <= demB.z1 - 5) {
      return false;
    }
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const dx = p.x - e.center.x, dz = p.z - e.center.z;
      if (dx * dx + dz * dz <= e.radius * e.radius) {
        const hw = e.tx?.hmWorld;
        if (hw) {
          p.x = Math.min(hw[2] - 8, Math.max(hw[0] + 8, p.x));
          p.z = Math.min(hw[3] - 8, Math.max(hw[1] + 8, p.z));
        }
        return true;
      }
    }
    return false;
  }

  function activeAt(wx, wz) {
    let best = null, bd = Infinity;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const d = Math.hypot(wx - e.center.x, wz - e.center.z);
      if (d <= e.radius && d < bd) {
        bd = d;
        best = e.cfg;
      }
    }
    return best;
  }

  async function ensureAt(wx, wz) {
    await readyPromise;
    const tasks = [];
    for (const e of entries) {
      const d = Math.hypot(wx - e.center.x, wz - e.center.z);
      if (d < e.radius && !e.active) tasks.push(loadZone(e));
    }
    if (tasks.length) await Promise.all(tasks);
    return activeAt(wx, wz);
  }

  return {
    entries,
    ready: readyPromise,
    sharedAssets: getSharedCampusAssets,
    heightAt: zoneHeightAt,
    contains,
    clamp,
    activeAt,
    ensureAt,
    update(pos) {
      syncLightingFromScene();
      for (let i = 0; i < entries.length; i++) {
        const e = entries[i];
        const dx = pos.x - e.center.x, dz = pos.z - e.center.z;
        const distanceSquared = dx * dx + dz * dz;
        if (!e.started && distanceSquared < e.radius * e.radius) {
          loadZone(e);
        } else if ((e.active || e.started) && distanceSquared > e.unloadRadius * e.unloadRadius) {
          unloadZone(e);
        }
      }
    },
    setTod(preset) {
      if (!sharedCampusAssets || !preset) return;
      sharedCampusAssets.bldgMat.emissiveIntensity = preset.wallGlow ?? 0;
    },
    setCutaway,
    get(id) { return entries.find(e => e.cfg.id === id); },
    dispose() {
      for (const e of entries) {
        unloadZone(e);
        scene.remove(e.root);
      }
      scene.remove(procRoot);
    },
  };
}
