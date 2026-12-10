// 관악구 세계: 지형, 건물, 길, 나무, 충돌
import * as THREE from 'three';

export const CHUNK = 500;
let G, HT, CV; // 격자 정보, 높이(m), 땅 종류

export async function loadData(onProgress) {
  const [w, hb, cb] = await Promise.all([
    fetch('data/world.json').then(r => r.json()).then(v => (onProgress(0.4), v)),
    fetch('data/height.bin').then(r => r.arrayBuffer()).then(v => (onProgress(0.2), v)),
    fetch('data/cover.bin').then(r => r.arrayBuffer()),
  ]);
  G = w.grid;
  const h16 = new Int16Array(hb);
  HT = new Float32Array(h16.length);
  for (let i = 0; i < h16.length; i++) HT[i] = h16[i] / 10;
  CV = new Uint8Array(cb);
  return w;
}

// 지형 메쉬와 똑같은 삼각형으로 높이 읽기 (길,사람이 땅을 뚫지 않게)
export function heightAt(x, z) {
  let fx = (x - G.x0) / G.cell, fz = (z - G.z0) / G.cell;
  fx = Math.min(Math.max(fx, 0), G.nx - 1.0001); fz = Math.min(Math.max(fz, 0), G.nz - 1.0001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = G.nx;
  const ha = HT[j * n + i], hb = HT[j * n + i + 1], hc = HT[(j + 1) * n + i], hd = HT[(j + 1) * n + i + 1];
  return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
}
export function coverAt(x, z) {
  const i = Math.round((x - G.x0) / G.cell), j = Math.round((z - G.z0) / G.cell);
  return i < 0 || j < 0 || i >= G.nx || j >= G.nz ? 0 : CV[j * G.nx + i];
}
export const bounds = () => ({ x0: G.x0, z0: G.z0, x1: G.x0 + (G.nx - 1) * G.cell, z1: G.z0 + (G.nz - 1) * G.cell });

// 결정적 난수
export function rnd(a, b) {
  let h = Math.imul((a * 73856093) ^ (b * 19349663), 2654435761); h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// ── 지형 ─────────────────────────────────────────────
const COVER_COL = [
  [0.25, 0.245, 0.23], // 기본 도시 지면 (콘크리트,마당)
  [0.25, 0.36, 0.20], // 숲
  [0.40, 0.55, 0.30], // 공원,잔디
  [0.30, 0.46, 0.58], // 물
  [0.62, 0.48, 0.36], // 운동장 흙
  [0.33, 0.44, 0.27], // 캠퍼스
  [0.30, 0.295, 0.28], // 바위
  [0.32, 0.43, 0.26], // 서울대 (gwanak-rpg 에셋 자리)
];
export function buildTerrain(scene) {
  const S = 64; // 덩어리당 칸
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  const group = new THREE.Group();
  const n = G.nx;
  for (let cj = 0; cj < G.nz - 1; cj += S) for (let ci = 0; ci < G.nx - 1; ci += S) {
    const w = Math.min(S, G.nx - 1 - ci), h = Math.min(S, G.nz - 1 - cj);
    const pos = new Float32Array((w + 1) * (h + 1) * 3), col = new Float32Array((w + 1) * (h + 1) * 3);
    let k = 0;
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++, k++) {
      const gi = ci + i, gj = cj + j, y = HT[gj * n + gi];
      pos[k * 3] = G.x0 + gi * G.cell; pos[k * 3 + 1] = y; pos[k * 3 + 2] = G.z0 + gj * G.cell;
      const c = COVER_COL[CV[gj * n + gi]] || COVER_COL[0];
      // 비탈,높이로 색 섞기 (높은 바위 능선은 밝게)
      const sx = HT[gj * n + Math.min(gi + 1, n - 1)] - HT[gj * n + Math.max(gi - 1, 0)];
      const sz = HT[Math.min(gj + 1, G.nz - 1) * n + gi] - HT[Math.max(gj - 1, 0) * n + gi];
      const slope = Math.hypot(sx, sz) / (2 * G.cell);
      const rock = CV[gj * n + gi] === 1 ? Math.max(0, Math.min(1, (slope - 0.55) * 2.2 + (y - 450) / 300)) : 0;
      const jit = 0.92 + rnd(gi, gj) * 0.16;
      for (let q = 0; q < 3; q++) col[k * 3 + q] = (c[q] * (1 - rock) + 0.58 * rock) * jit;
    }
    const idx = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const a = j * (w + 1) + i, b = a + 1, c = a + w + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    group.add(m);
  }
  scene.add(group);
  return group;
}

// ── 공통: 삼각형을 바라는 면 방향에 맞춰 넣는 도우미 ──
class GeoBuf {
  constructor() { this.p = []; this.n = []; this.c = []; this.uv = []; this.i = []; }
  v(x, y, z, nx, ny, nz, r, g, b, u, w) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(r, g, b); this.uv.push(u, w); return this.p.length / 3 - 1; }
  tri(a, b, c, nx, ny, nz) {
    const P = this.p;
    const ax = P[b * 3] - P[a * 3], ay = P[b * 3 + 1] - P[a * 3 + 1], az = P[b * 3 + 2] - P[a * 3 + 2];
    const bx = P[c * 3] - P[a * 3], by = P[c * 3 + 1] - P[a * 3 + 1], bz = P[c * 3 + 2] - P[a * 3 + 2];
    const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
    if (cx * nx + cy * ny + cz * nz < 0) this.i.push(a, c, b); else this.i.push(a, b, c);
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return new THREE.Mesh(g, mat);
  }
}
const chunkKey = (x, z) => Math.floor(x / CHUNK) + ',' + Math.floor(z / CHUNK);

// ── 건물 ─────────────────────────────────────────────
function windowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128);
  // 한 칸 = 한 층 × 한 칸 너비. 아래쪽 띠는 벽.
  const grd = g.createLinearGradient(0, 30, 0, 96);
  grd.addColorStop(0, '#5d7286'); grd.addColorStop(1, '#3a4856');
  g.fillStyle = grd; g.fillRect(22, 30, 84, 62);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(22, 30, 84, 8);
  g.fillStyle = '#e6e6e6'; g.fillRect(62, 30, 4, 62); // 창살
  g.fillStyle = '#d0d0d0'; g.fillRect(16, 92, 96, 6);  // 창턱
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
// 유리 커튼월: 칸마다 가는 세로 멀리언, 층마다 스팬드럴 띠 (거리뷰: 서울대입구역,신림역 사거리의 업무,상가 고층)
function glassTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 128, 128);
  grd.addColorStop(0, '#c9dbe8'); grd.addColorStop(0.5, '#8fa9bf'); grd.addColorStop(1, '#b4c8d8');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, 0, 128, 10);
  g.fillStyle = '#e8edf0'; g.fillRect(0, 0, 3, 128); g.fillRect(125, 0, 3, 128); // 멀리언
  g.fillStyle = '#6d7f8e'; g.fillRect(0, 108, 128, 20);  // 스팬드럴
  g.fillStyle = '#dfe5ea'; g.fillRect(0, 106, 128, 3);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
// 1층 상가: 위 간판 띠(꼭짓점 색으로 물든다), 아래 큰 유리와 문
function shopTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#3b4148'; g.fillRect(0, 0, 128, 128);          // 틀
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 34);           // 간판 띠
  g.fillStyle = 'rgba(0,0,0,.55)'; for (let i = 0; i < 4; i++) g.fillRect(18 + i * 24, 10, 16, 14); // 글자 자리
  const grd = g.createLinearGradient(0, 40, 0, 124);
  grd.addColorStop(0, '#2a3a48'); grd.addColorStop(1, '#55697a');
  g.fillStyle = grd; g.fillRect(6, 40, 116, 84);                // 진열창
  g.fillStyle = 'rgba(255,236,200,.35)'; g.fillRect(6, 40, 116, 30); // 실내 불빛
  g.fillStyle = '#3b4148'; g.fillRect(62, 40, 4, 84);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const GLASS = [[0.62, 0.74, 0.86], [0.55, 0.70, 0.74], [0.50, 0.54, 0.60], [0.78, 0.82, 0.86], [0.42, 0.56, 0.72]];
const SIGN = [[0.85, 0.18, 0.16], [0.16, 0.38, 0.78], [0.12, 0.58, 0.32], [0.95, 0.72, 0.10], [0.95, 0.93, 0.86], [0.92, 0.92, 0.92], [0.32, 0.33, 0.36]]; // [BLDG-A5ac] 워커 SIGN(B27)과 같게 — buildBuildings는 현재 미사용(import 없음)
const SHOP_H = 4.2;
// 종류별 벽 색 후보 (sRGB 0–1)
const WALL = {
  0: [[0.82, 0.80, 0.76], [0.74, 0.70, 0.64], [0.86, 0.84, 0.80]],
  1: [[0.93, 0.92, 0.88], [0.88, 0.87, 0.84], [0.90, 0.86, 0.80], [0.84, 0.86, 0.88]],
  2: [[0.62, 0.38, 0.30], [0.72, 0.52, 0.40], [0.80, 0.74, 0.64], [0.86, 0.83, 0.77], [0.56, 0.42, 0.36], [0.76, 0.66, 0.56]],
  3: [[0.70, 0.74, 0.78], [0.80, 0.80, 0.80], [0.60, 0.66, 0.72], [0.86, 0.82, 0.74]],
  4: [[0.64, 0.42, 0.34], [0.78, 0.76, 0.72], [0.70, 0.66, 0.60]],
  5: [[0.86, 0.84, 0.80], [0.66, 0.44, 0.36]],
  6: [[0.62, 0.66, 0.70], [0.72, 0.70, 0.64]],
  7: [[0.84, 0.82, 0.78], [0.74, 0.76, 0.78]],
};
const ROOF = [[0.52, 0.52, 0.52], [0.36, 0.52, 0.42], [0.42, 0.58, 0.48], [0.60, 0.58, 0.55]];
const lin = c => c.map(v => Math.pow(v, 2.2));

export function buildBuildings(scene, world) {
  const tex = windowTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.88, metalness: 0.02 });
  const gmat = new THREE.MeshStandardMaterial({ map: glassTexture(), vertexColors: true, roughness: 0.3, metalness: 0.08, emissive: 0x0b1620 });
  const smat = new THREE.MeshStandardMaterial({ map: shopTexture(), vertexColors: true, roughness: 0.6, metalness: 0.05 });
  const chunks = new Map(), gchunks = new Map(), schunks = new Map();
  const buf = (m, key) => { let B = m.get(key); if (!B) m.set(key, B = new GeoBuf()); return B; };
  // 차도(동네길 이상)를 마주 보는 벽에 1층 상가를 단다
  const street = roadIndex(world.r.filter(a => a[0] <= 4).map(a => { const pts = []; for (let i = 3; i + 1 < a.length; i += 2) pts.push([a[i], a[i + 1]]); return { c: a[0], w: a[1], pts }; }));
  const coll = []; // 충돌: {pts:Float32Array, x0,z0,x1,z1, s}
  const names = new Map(world.bn);
  const all = [...world.b.map((a, i) => [a, false, i]), ...world.f.map(a => [a, true, -1])];
  for (const [a, isFill] of all) {
    const h = a[0], k = a[1], n = (a.length - 2) / 2;
    const xs = new Float32Array(n), zs = new Float32Array(n), gs = new Float32Array(n);
    let gmin = Infinity, gmax = -Infinity, gsum = 0, cx = 0, cz = 0, s = 0;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i++) {
      xs[i] = a[2 + i * 2]; zs[i] = a[3 + i * 2];
      gs[i] = heightAt(xs[i], zs[i]);
      gmin = Math.min(gmin, gs[i]); gmax = Math.max(gmax, gs[i]); gsum += gs[i]; cx += xs[i]; cz += zs[i];
      x0 = Math.min(x0, xs[i]); x1 = Math.max(x1, xs[i]); z0 = Math.min(z0, zs[i]); z1 = Math.max(z1, zs[i]);
    }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += xs[i] * zs[j] - xs[j] * zs[i]; }
    cx /= n; cz /= n;
    const gc = heightAt(cx, cz);
    const base = gmin - 1.2, top = Math.max(Math.min(gsum / n, gc) + h, gmax + 2.6);
    const r = rnd(Math.round(cx * 3), Math.round(cz * 3)), r2 = rnd(Math.round(cz * 5), Math.round(cx * 2));
    // 겉모습: 업무,상가 고층과 아파트 아닌 40 m 넘는 건물은 대개 유리 커튼월
    const glass = !isFill && ((k === 3 && h >= 20 && r2 < 0.75) || (k !== 1 && k !== 2 && h >= 40 && r2 < 0.6) || (k === 7 && h >= 20 && r2 < 0.3));
    const pal = glass ? GLASS : (WALL[k] || WALL[0]);
    const wc = lin(pal[Math.floor(r * pal.length)]);
    const rc = lin(k === 2 && r > 0.35 ? ROOF[1 + Math.floor(rnd(Math.round(cz), 7) * 2)] : ROOF[r > 0.7 ? 3 : 0]);
    const key = chunkKey(cx, cz);
    const B = buf(chunks, key), W = glass ? buf(gchunks, key) : B;
    const bay = glass ? 1.6 : k === 1 ? 3.0 : k === 3 ? 3.6 : 3.3, floor = glass ? 3.8 : k === 4 || k === 7 ? 3.6 : k === 1 ? 2.9 : 3.1;
    const shopOK = h >= 6.5 && k !== 1 && k !== 4 && k !== 5 && k !== 6;
    // 벽
    let per = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, dx = xs[j] - xs[i], dz = zs[j] - zs[i], L = Math.hypot(dx, dz);
      if (L < 0.05) continue;
      let nx = dz / L, nz = -dx / L; if (s < 0) { nx = -nx; nz = -nz; }
      const shade = 0.9 + 0.1 * Math.abs(nx);
      const r0 = wc[0] * shade, g0 = wc[1] * shade, b0 = wc[2] * shade;
      // 창 줄이 칸에 맞게 u를 정수 칸으로 둥글게
      const bays = Math.max(1, Math.round(L / bay)), u0 = Math.round(per), u1 = u0 + bays;
      const mx = (xs[i] + xs[j]) / 2, mz = (zs[i] + zs[j]) / 2;
      const shop = shopOK && L >= 3 && (street(mx + nx * 4, mz + nz * 4, 2) || street(mx + nx * 10, mz + nz * 10, 2) || street(mx + nx * 16, mz + nz * 16, 1));
      let lo = base;
      if (shop) {
        const S = buf(schunks, key), sc = lin(SIGN[Math.floor(rnd(Math.round(mx), Math.round(mz)) * SIGN.length)]);
        const st = gc + SHOP_H, sb = Math.max(1, Math.round(L / 4.5)), vb = (base - st) / SHOP_H + 1;
        const A = S.v(xs[i], base, zs[i], nx, 0, nz, sc[0], sc[1], sc[2], 0, vb), Bv = S.v(xs[j], base, zs[j], nx, 0, nz, sc[0], sc[1], sc[2], sb, vb);
        const Cv = S.v(xs[j], st, zs[j], nx, 0, nz, sc[0], sc[1], sc[2], sb, 1), D = S.v(xs[i], st, zs[i], nx, 0, nz, sc[0], sc[1], sc[2], 0, 1);
        S.tri(A, Bv, Cv, nx, 0, nz); S.tri(A, Cv, D, nx, 0, nz);
        lo = st;
      }
      const vb = (lo - gc) / floor, vt = (top - gc) / floor;
      const A = W.v(xs[i], lo, zs[i], nx, 0, nz, r0, g0, b0, u0, vb);
      const Bv = W.v(xs[j], lo, zs[j], nx, 0, nz, r0, g0, b0, u1, vb);
      const Cv = W.v(xs[j], top, zs[j], nx, 0, nz, r0, g0, b0, u1, vt);
      const D = W.v(xs[i], top, zs[i], nx, 0, nz, r0, g0, b0, u0, vt);
      W.tri(A, Bv, Cv, nx, 0, nz); W.tri(A, Cv, D, nx, 0, nz);
      per += bays;
    }
    // 지붕 (창 무늬 없는 벽 자리 uv)
    const contour = []; for (let i = 0; i < n; i++) contour.push(new THREE.Vector2(xs[i], zs[i]));
    const tris = THREE.ShapeUtils.triangulateShape(contour, []);
    const o = B.p.length / 3;
    for (let i = 0; i < n; i++) B.v(xs[i], top, zs[i], 0, 1, 0, rc[0], rc[1], rc[2], 0.06, 0.06);
    for (const t of tris) B.tri(o + t[0], o + t[1], o + t[2], 0, 1, 0);
    // 옥상 난간 느낌: 큰 건물은 옥탑 하나
    if (!isFill && (x1 - x0) * (z1 - z0) > 250 && h > 12 && n >= 4) {
      const w = Math.min(x1 - x0, z1 - z0) * 0.22, hh = 3;
      box(B, cx, top, cz, w, hh, w, wc);
    }
    const pts = new Float32Array(n * 2); for (let i = 0; i < n; i++) { pts[i * 2] = xs[i]; pts[i * 2 + 1] = zs[i]; }
    coll.push({ pts, x0, z0, x1, z1, top, name: '' });
  }
  world.b.forEach((_, i) => { const nm = names.get(i); if (nm) coll[i].name = nm; });
  const group = new THREE.Group();
  for (const B of chunks.values()) { const m = B.mesh(mat); m.castShadow = m.receiveShadow = true; group.add(m); }
  for (const B of gchunks.values()) { const m = B.mesh(gmat); m.castShadow = m.receiveShadow = true; group.add(m); }
  for (const B of schunks.values()) { const m = B.mesh(smat); m.receiveShadow = true; m.userData.far = 1200; group.add(m); }
  scene.add(group);
  return { group, coll };
}
function box(B, cx, y, cz, w, h, d, c) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, y1 = y + h;
  const F = [[[x0, z1], [x1, z1], 0, 1], [[x1, z1], [x1, z0], 1, 0], [[x1, z0], [x0, z0], 0, -1], [[x0, z0], [x0, z1], -1, 0]];
  for (const [[ax, az], [bx, bz], nx, nz] of F) {
    const a = B.v(ax, y, az, nx, 0, nz, c[0], c[1], c[2], 0.06, 0.06), b = B.v(bx, y, bz, nx, 0, nz, c[0], c[1], c[2], 0.06, 0.06);
    const e = B.v(bx, y1, bz, nx, 0, nz, c[0], c[1], c[2], 0.06, 0.06), f = B.v(ax, y1, az, nx, 0, nz, c[0], c[1], c[2], 0.06, 0.06);
    B.tri(a, b, e, nx, 0, nz); B.tri(a, e, f, nx, 0, nz);
  }
  const g = c.map(v => v * 0.8);
  const a = B.v(x0, y1, z0, 0, 1, 0, ...g, 0.06, 0.06), b = B.v(x1, y1, z0, 0, 1, 0, ...g, 0.06, 0.06), e = B.v(x1, y1, z1, 0, 1, 0, ...g, 0.06, 0.06), f = B.v(x0, y1, z1, 0, 1, 0, ...g, 0.06, 0.06);
  B.tri(a, b, e, 0, 1, 0); B.tri(a, e, f, 0, 1, 0);
}

// ── 길 ───────────────────────────────────────────────
// 등급: 0 간선 1 주 2 보조 3 tertiary 4 동네길 5 골목 6 보행로 7 등산로 8 하천
const ROAD_COL = [[0.36, 0.37, 0.39], [0.38, 0.39, 0.41], [0.40, 0.41, 0.43], [0.43, 0.44, 0.46], [0.48, 0.48, 0.49], [0.52, 0.51, 0.50], [0.62, 0.58, 0.54], [0.55, 0.45, 0.33], [0.22, 0.38, 0.48]];
const ROAD_Y = [0.34, 0.32, 0.30, 0.28, 0.24, 0.22, 0.16, 0.14, 0.12];
export function buildRoads(scene, world) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const water = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const lineMat = new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  const chunks = new Map(), wchunks = new Map(), lchunks = new Map();
  const segs = []; // 미니맵,차 길 찾기용
  // 교차로: 차도(동네길 이상) 두 개 넘게 만나는 점. 횡단보도를 긋고, 보도는 교차로 안에서 끊는다
  const ways = [];
  for (const a of world.r) { const pts = []; for (let i = 3; i + 1 < a.length; i += 2) pts.push([a[i], a[i + 1]]); ways.push({ c: a[0], w: a[1], bridge: a[2] & 1, oneway: !!(a[2] & 2), pts }); }
  const nk = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2);
  const node = new Map();
  ways.forEach((r, wi) => { if (r.c > 4) return; r.pts.forEach((p, i) => { const k = nk(p[0], p[1]); let o = node.get(k); if (!o) node.set(k, o = { x: p[0], z: p[1], arms: [] }); o.arms.push({ wi, i }); }); });
  const junctions = [];
  for (const o of node.values()) {
    let deg = 0; for (const { wi, i } of o.arms) deg += (i > 0) + (i < ways[wi].pts.length - 1);
    if (deg < 3) continue;
    o.R = 0; for (const { wi } of o.arms) o.R = Math.max(o.R, ways[wi].w / 2);
    junctions.push(o);
  }
  const jgrid = new Map(), JG = 40;
  for (const j of junctions) { const k = Math.floor(j.x / JG) * 100003 + Math.floor(j.z / JG); (jgrid.get(k) || jgrid.set(k, []).get(k)).push(j); }
  const nearJ = (x, z) => { const gi = Math.floor(x / JG), gj = Math.floor(z / JG); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of jgrid.get((gi + a) * 100003 + gj + b) || []) if (Math.hypot(j.x - x, j.z - z) < j.R + 4) return true; return false; };
  const SIDE = lin([0.66, 0.63, 0.60]), WHITE = [0.86, 0.86, 0.86], BUSRED = lin([0.62, 0.22, 0.20]);
  // 중앙 버스 전용 차로: OSM에 표시가 없어 거리뷰로 확인한 길만 (관악로, 서울대입구역 로드뷰 2025-06)
  const BUS_ROADS = new Set(['관악로']);
  const rname = new Map(world.rn || []);
  ways.forEach((r, wi) => {
    const c = r.c, w = r.w, pts = r.pts, n = pts.length;
    // 촘촘히 (6 m → 차선 점선을 위해 3 m)
    const P = [pts[0]];
    for (let i = 1; i < n; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.ceil(L / 3));
      for (let k = 1; k <= m; k++) P.push([ax + (bx - ax) * k / m, az + (bz - az) * k / m]);
    }
    if (P.length < 2) return;
    segs.push({ c, w, pts });
    const mid = P[Math.floor(P.length / 2)];
    const map = c === 8 ? wchunks : chunks, key = chunkKey(mid[0], mid[1]);
    let B = map.get(key); if (!B) map.set(key, B = new GeoBuf());
    ribbon(B, P, w, ROAD_Y[c], lin(ROAD_COL[c]), 0);
    if (c > 4 || r.bridge) return;
    let L = lchunks.get(key); if (!L) lchunks.set(key, L = new GeoBuf());
    // 보도: 차도(동네길 이상) 양옆, 교차로 안에서는 끊는다 (거리뷰: 서울대입구역,신림역 큰길은 3~5 m 보도)
    const sw = c <= 1 ? 4 : c <= 3 ? 3 : 1.8;
    const runs = []; let run = [];
    for (const p of P) { if (nearJ(p[0], p[1])) { if (run.length > 1) runs.push(run); run = []; } else run.push(p); }
    if (run.length > 1) runs.push(run);
    for (const q of runs) { ribbon(B, q, sw, ROAD_Y[c] + 0.12, SIDE, w / 2 + sw / 2); ribbon(B, q, sw, ROAD_Y[c] + 0.12, SIDE, -(w / 2 + sw / 2)); }
    if (c <= 3 && w >= 9) {
      // 가운데 노란 겹선, 가장자리 흰 선, 차로 사이 흰 점선
      // 붉은 중앙 버스 차로: 양방향 길은 가운데 선 양옆, 방향별로 나뉜 길은 왼쪽(안쪽) 차로
      if (BUS_ROADS.has(rname.get(wi))) for (const q of runs) {
        if (r.oneway) ribbon(L, q, 3.1, ROAD_Y[c] + 0.02, BUSRED, -(w / 2 - 2.2));
        else if (w >= 14) { ribbon(L, q, 3.1, ROAD_Y[c] + 0.02, BUSRED, 1.85); ribbon(L, q, 3.1, ROAD_Y[c] + 0.02, BUSRED, -1.85); }
      }
      for (const q of runs) { // 교차로 안에서는 선을 끊는다. 중앙선은 양방향 길에만
        if (!r.oneway) {
          ribbon(L, q, 0.15, ROAD_Y[c] + 0.03, [0.85, 0.62, 0.05], 0.15);
          ribbon(L, q, 0.15, ROAD_Y[c] + 0.03, [0.85, 0.62, 0.05], -0.15);
        }
        ribbon(L, q, 0.18, ROAD_Y[c] + 0.03, WHITE, w / 2 - 0.6);
        ribbon(L, q, 0.18, ROAD_Y[c] + 0.03, WHITE, -(w / 2 - 0.6));
      }
      // 차로 점선: 양방향은 가운데에서 바깥으로, 일방통행은 왼쪽 가장자리부터
      const offs = [];
      if (r.oneway) { const nl = Math.max(1, Math.round((w - 1.2) / 3.2)), lw = (w - 1.2) / nl; for (let l = 1; l < nl; l++) offs.push(-(w / 2 - 0.6) + l * lw); }
      else { const lanes = Math.max(1, Math.floor((w / 2 - 0.6) / 3.2)); for (let l = 1; l < lanes; l++) offs.push(l * 3.2, -l * 3.2); }
      for (const o of offs) for (let i = 0; i + 1 < P.length; i += 2) if (!nearJ(P[i][0], P[i][1])) ribbon(L, [P[i], P[i + 1]], 0.15, ROAD_Y[c] + 0.03, WHITE, o);
    }
  });
  // 횡단보도: 교차로에서 나가는 차도마다, 교차로 가장자리 바로 바깥에 얼룩말 줄
  for (const j of junctions) {
    for (const { wi, i } of j.arms) {
      const r = ways[wi]; if (r.w < 6 || r.bridge) continue;
      for (const dir of [-1, 1]) {
        const k = i + dir; if (k < 0 || k >= r.pts.length) continue;
        let dx = r.pts[k][0] - j.x, dz = r.pts[k][1] - j.z; const len = Math.hypot(dx, dz); if (len < j.R + 6) continue;
        dx /= len; dz /= len; const nx = -dz, nz = dx, at = j.R + 3.5;
        const qx = j.x + dx * at, qz = j.z + dz * at, key = chunkKey(qx, qz);
        let L = lchunks.get(key); if (!L) lchunks.set(key, L = new GeoBuf());
        for (let o = -r.w / 2 + 0.6; o <= r.w / 2 - 0.6; o += 1.0) {
          const cx = qx + nx * o, cz = qz + nz * o;
          ribbon(L, [[cx - dx * 1.5, cz - dz * 1.5], [cx + dx * 1.5, cz + dz * 1.5]], 0.5, ROAD_Y[r.c] + 0.04, WHITE, 0);
        }
        // 정지선: 횡단보도 바로 바깥, 교차로로 들어오는 쪽 절반 (오른쪽 통행)
        const sx = j.x + dx * (at + 2.8), sz = j.z + dz * (at + 2.8), e = r.w / 2 - 0.3;
        // 일방통행은 교차로로 들어오는 쪽(점 순서상 앞쪽 팔)에만 온 폭으로
        if (r.oneway) { if (dir < 0) ribbon(L, [[sx + nx * e, sz + nz * e], [sx - nx * e, sz - nz * e]], 0.45, ROAD_Y[r.c] + 0.04, WHITE, 0); }
        else if (r.w >= 9) ribbon(L, [[sx - nx * 0.3, sz - nz * 0.3], [sx - nx * e, sz - nz * e]], 0.45, ROAD_Y[r.c] + 0.04, WHITE, 0);
      }
    }
  }
  const group = new THREE.Group();
  for (const B of chunks.values()) { const m = B.mesh(mat); m.receiveShadow = true; group.add(m); }
  for (const B of wchunks.values()) { const m = B.mesh(water); group.add(m); }
  for (const B of lchunks.values()) { const m = B.mesh(lineMat); m.userData.far = 900; group.add(m); }
  scene.add(group);
  return { group, segs };
}
function ribbon(B, P, w, dy, col, off) {
  const n = P.length, hw = w / 2;
  let prev = -1;
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const nx = -dz, nz = dx;
    const lx = P[i][0] + nx * (off + hw), lz = P[i][1] + nz * (off + hw), rx = P[i][0] + nx * (off - hw), rz = P[i][1] + nz * (off - hw);
    const l = B.v(lx, heightAt(lx, lz) + dy, lz, 0, 1, 0, col[0], col[1], col[2], 0.06, 0.06);
    const r = B.v(rx, heightAt(rx, rz) + dy, rz, 0, 1, 0, col[0], col[1], col[2], 0.06, 0.06);
    // 가운데 높이가 양 끝보다 낮으면 (볼록한 땅) 살짝 띄움
    const cy = heightAt(P[i][0], P[i][1]) + dy;
    const P3 = B.p; const my = (P3[l * 3 + 1] + P3[r * 3 + 1]) / 2;
    if (cy > my) { P3[l * 3 + 1] += cy - my; P3[r * 3 + 1] += cy - my; }
    if (prev >= 0) { B.tri(prev, prev + 1, l, 0, 1, 0); B.tri(prev + 1, r, l, 0, 1, 0); }
    prev = l;
  }
}

// ── 나무 ─────────────────────────────────────────────
// 길 찾기 격자: 나무,소품이 차도 위에 서지 않게
export function roadIndex(segs) {
  const G = 25, grid = new Map();
  for (const s of segs) {
    if (s.c > 5) continue;
    for (let i = 0; i + 1 < s.pts.length; i++) {
      const [ax, az] = s.pts[i], [bx, bz] = s.pts[i + 1], hw = s.w / 2;
      for (let gi = Math.floor((Math.min(ax, bx) - hw) / G); gi <= Math.floor((Math.max(ax, bx) + hw) / G); gi++)
        for (let gj = Math.floor((Math.min(az, bz) - hw) / G); gj <= Math.floor((Math.max(az, bz) + hw) / G); gj++) {
          const k = gi * 100003 + gj; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push([ax, az, bx, bz, hw]);
        }
    }
  }
  return (x, z, pad = 0) => {
    for (const [ax, az, bx, bz, hw] of grid.get(Math.floor(x / G) * 100003 + Math.floor(z / G)) || []) {
      const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; let t = L ? ((x - ax) * dx + (z - az) * dz) / L : 0; t = Math.max(0, Math.min(1, t));
      if (Math.hypot(x - ax - t * dx, z - az - t * dz) < hw + pad) return true;
    }
    return false;
  };
}

export function buildTrees(scene, coll, onRoad) {
  const cone = new THREE.ConeGeometry(1, 1, 7, 1); cone.translate(0, 0.5, 0);
  const blob = new THREE.IcosahedronGeometry(1, 0); blob.translate(0, 0.9, 0);
  const trunk = new THREE.CylinderGeometry(0.12, 0.16, 1, 5); trunk.translate(0, 0.5, 0);
  const mats = [new THREE.MeshStandardMaterial({ color: 0x2f4a26, roughness: 1, flatShading: true }), new THREE.MeshStandardMaterial({ color: 0x3f5f2c, roughness: 1, flatShading: true })];
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 1 });
  const per = new Map();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) {
    const cv = CV[j * G.nx + i];
    const r = rnd(i, j);
    if (!(cv === 1 && r < 0.36 || cv === 2 && r < 0.12 || cv === 5 && r < 0.05)) continue;
    const x = G.x0 + i * G.cell + (rnd(j, i) - 0.5) * 9, z = G.z0 + j * G.cell + (rnd(i + 7, j) - 0.5) * 9;
    if (coll && coll.push({ x, z }, 1.5) || onRoad && onRoad(x, z, 1.2)) continue; // 건물 안,차도 위엔 심지 않는다
    const y = heightAt(x, z);
    if (y > 560 && rnd(i, j + 3) < 0.6) continue; // 정상 바위
    const kind = cv === 1 ? (rnd(i + 1, j) < 0.6 ? 0 : 1) : 1;
    const hgt = cv === 1 ? 9 + rnd(i, j + 1) * 8 : 5 + rnd(i, j + 1) * 5;
    const key = chunkKey(x, z) + ':' + kind;
    let a = per.get(key); if (!a) per.set(key, a = []);
    a.push(x, y - 0.6, z, hgt, kind ? hgt * 0.5 : hgt * 0.36, rnd(i + 2, j) * 6.28);
  }
  const group = new THREE.Group();
  for (const [key, a] of per) {
    const kind = +key.split(':')[1], n = a.length / 6;
    const im = new THREE.InstancedMesh(kind ? blob : cone, mats[kind], n);
    const it = new THREE.InstancedMesh(trunk, trunkMat, n);
    for (let k = 0; k < n; k++) {
      const [x, y, z, h, rad, rot] = a.slice(k * 6, k * 6 + 6);
      q.setFromAxisAngle(up, rot);
      p.set(x, y + h * 0.25, z); s.set(rad, kind ? h * 0.42 : h * 0.8, rad); m4.compose(p, q, s); im.setMatrixAt(k, m4);
      p.set(x, y, z); s.set(1.6, h * 0.35, 1.6); m4.compose(p, q, s); it.setMatrixAt(k, m4);
    }
    im.computeBoundingSphere(); it.computeBoundingSphere();
    im.receiveShadow = true;
    it.userData.far = im.userData.far = 1800;
    group.add(im, it);
  }
  scene.add(group);
  return group;
}

// ── 충돌 (건물 바닥 다각형 vs 원) ──────────────────────
export class Collider {
  constructor(coll) {
    this.list = coll; this.cell = 25; this.grid = new Map();
    coll.forEach((b, idx) => {
      for (let i = Math.floor(b.x0 / 25); i <= Math.floor(b.x1 / 25); i++) for (let j = Math.floor(b.z0 / 25); j <= Math.floor(b.z1 / 25); j++) {
        const k = i * 100003 + j; let a = this.grid.get(k); if (!a) this.grid.set(k, a = []); a.push(idx);
      }
    });
  }
  near(x, z) { return this.grid.get(Math.floor(x / 25) * 100003 + Math.floor(z / 25)) || []; }
  // p = {x, z}을 밀어낸다. y가 건물 지붕보다 높으면 무시. 부딪혔으면 밀어낸 방향 반환
  push(p, r, y = -Infinity) {
    let hit = null;
    for (let it = 0; it < 3; it++) {
      let moved = false;
      const seen = new Set();
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        for (const idx of this.near(p.x + di * r, p.z + dj * r)) {
          if (seen.has(idx)) continue; seen.add(idx);
          const b = this.list[idx];
          if (p.x < b.x0 - r || p.x > b.x1 + r || p.z < b.z0 - r || p.z > b.z1 + r || y > b.top) continue;
          const P = b.pts, n = P.length / 2;
          let inside = false, best = Infinity, qx = 0, qz = 0;
          for (let i = 0, j = n - 1; i < n; j = i++) {
            const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
            if ((zi > p.z) !== (zj > p.z) && p.x < (xj - xi) * (p.z - zi) / (zj - zi) + xi) inside = !inside;
            const dx = xj - xi, dz = zj - zi, L = dx * dx + dz * dz;
            let t = L ? ((p.x - xi) * dx + (p.z - zi) * dz) / L : 0; t = Math.max(0, Math.min(1, t));
            const cx = xi + t * dx, cz = zi + t * dz, d = (p.x - cx) ** 2 + (p.z - cz) ** 2;
            if (d < best) { best = d; qx = cx; qz = cz; }
          }
          best = Math.sqrt(best);
          if (inside || best < r) {
            let nx = p.x - qx, nz = p.z - qz; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L;
            if (inside) { nx = -nx; nz = -nz; }
            p.x = qx + nx * (r + 0.01); p.z = qz + nz * (r + 0.01);
            hit = { nx, nz, b }; moved = true;
          }
        }
      }
      if (!moved) break;
    }
    return hit;
  }
}

export function pointInPoly(x, z, flat) {
  let c = false; const n = flat.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = flat[i * 2], zi = flat[i * 2 + 1], xj = flat[j * 2], zj = flat[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}
