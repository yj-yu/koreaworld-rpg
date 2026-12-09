// 실제 상가정보 + 서울시 옥외광고물 조례 기반 외벽 밀착 3D 간판 아틀라스 렌더러
// - Zero-Float: 1층 shop 외벽 또는 건물(blds) 외벽에 100% 밀착 (back -0.02m, front +0.16m)
// - Solid 3D Signbox: 정면 1면 + 알루미늄 케이싱 4면(20정점/30인덱스, 청크당 1 Draw Call)
// - 서울시 기준 폴백: 미커버 상가 외벽에 결정론적 1층 가로형 간판 자동 부착
import * as THREE from './three-ns.js';

const { min: Mmin, max: Mmax, floor: Mfl, round: Mrd, hypot: Mhy, abs: Mabs } = Math;

// 서울시 옥외광고물 가이드라인 저채도,고대비 팔레트 + 업종 매핑 + 생활 상권 폴백
const BG = ['#232830', '#4a2e1f', '#6d2626', '#1d3150', '#2c4257', '#1c4a38', '#f1ede4'];
const CAT = ['012', '345', '65', '34', '04', '01'];
const FALLBACK = '0커피로스터스|0베이커리|2온누리약국|1안경원|0분식|0한식당|0김밥,국수|4헤어살롱|4클린세탁|4공인중개사|2치과의원|1편의점|3동네서점|2한의원'.split('|');

const COLS = 4, CW = 256, CH = 64, MAX_N = 36, VPS = 20, IPS = 30;
const clamp = (v, a, b) => Mmax(a, Mmin(b, v));
const hash2 = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Mfl(s); };
const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const cleanName = s => {
  s = String(s || '').replace(/_/g, ' ').split('(')[0].trim();
  if (s.charCodeAt(0) > 127) s = s.replace(/\s+[^가-힣\d,&].*/, '');
  const sp = s.length > 11 ? s.lastIndexOf(' ', 11) : -1;
  return (sp > 3 ? s.slice(0, sp) : s.slice(0, 11)).trim();
};

// 면 튜플: [0:ax, 1:az, 2:y0, 3:st, 4:yT, 5:eT, 6:nx, 7:nz, 8:ux, 9:uz, 10:L, 11:own, 12:isShop, 13:occ1, 14:occ2]
export function planChunkSigns(shops, ctx) {
  const gBlds = ctx?.blds?.filter(b => b && !b.tank && !b.ledge && b.bx === undefined && b.pts?.length >= 6 && b.k !== undefined);
  const pip = ctx?.pip;
  if (!gBlds?.length || !pip) return [];

  const maxN = ctx.maxSigns || MAX_N, H = ctx.heightAt, grid = new Map(), fGrid = new Map(), shopByB = new Map();
  const real = (shops || []).map(s => [s[0], s[1], s[2] || 0, s[3] ?? 5, cleanName(s[4])]).filter(s => s[4]);
  const putG = (m, k, v) => { let a = m.get(k); if (!a) m.set(k, a = []); a.push(v); };
  for (const b of gBlds) for (let gx = b.x0 >> 5, gx1 = b.x1 >> 5; gx <= gx1; gx++) for (let gz = b.z0 >> 5, gz1 = b.z1 >> 5; gz <= gz1; gz++) putG(grid, gx * 65536 + gz, b);
  const hitB = (x, z, excl = null, minT = -1e9) => {
    const a = grid.get((x >> 5) * 65536 + (z >> 5));
    return a && a.find(b => b !== excl && b.top > minT && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pip(x, z, b.pts));
  };

  const faces = [];
  const pushF = (ax, az, bx, bz, y0, st, nx, nz, own, isShop) => {
    const dx = bx - ax, dz = bz - az, L = Mhy(dx, dz), eT = own.top - (own.ridge ? own.ridge[4] : 0), yT = Mmin(st - .08, eT - .45);
    if (eT >= st - .1 && yT - y0 >= (isShop ? 1.6 : 2.4)) {
      const f = [ax, az, y0, st, yT, eT, nx, nz, dx / L, dz / L, L, own, isShop, [], []];
      faces.push(f);
      if (real.length) putG(fGrid, (((ax + bx) * .5) >> 5) * 65536 + (((az + bz) * .5) >> 5), f);
      if (isShop) putG(shopByB, own, f);
    }
  };

  // 1) 1층 상가(shop) 메시 외벽 추출
  const posA = ctx.shop?.pos || ctx.shop?.attributes?.position?.array, nrmA = ctx.shop?.norm || ctx.shop?.attributes?.normal?.array;
  if (posA && nrmA) {
    for (let v = 0, vc = (posA.length / 3) | 0; v + 3 < vc; v += 4) {
      const a = v * 3, ax = posA[a], y0 = posA[a + 1], az = posA[a + 2], bx = posA[a + 3], bz = posA[a + 5], st = posA[(v + 3) * 3 + 1], nl = Mhy(nrmA[a], nrmA[a + 2]);
      if (Mhy(bx - ax, bz - az) < 2.6 || nl < .5 || st - y0 < 1.8) continue;
      const nx = nrmA[a] / nl, nz = nrmA[a + 2] / nl, mx = (ax + bx) * .5, mz = (az + bz) * .5;
      const own = hitB(mx - nx * .3, mz - nz * .3) || hitB(mx - nx * .14, mz - nz * .14);
      if (own && own.k !== 7 && !own.gw && own.top >= st - .1) pushF(ax, az, bx, bz, y0, st, nx, nz, own, 1);
    }
  }
  const shopN = faces.length;

  // 2) 실제 상가 주변(17m) 건물(k∈{0,3,4,5,6}) 보조 외벽 추출
  if (real.length) {
    const nearB = new Set();
    for (const s of real) for (let gx = (s[0] - 17) >> 5, gx1 = (s[0] + 17) >> 5; gx <= gx1; gx++) for (let gz = (s[1] - 17) >> 5, gz1 = (s[1] + 17) >> 5; gz <= gz1; gz++) {
      const a = grid.get(gx * 65536 + gz);
      if (a) for (const b of a) if (!b.gw && b.k !== 1 && b.k !== 2 && b.k !== 7 && s[0] >= b.x0 - 17 && s[0] <= b.x1 + 17 && s[1] >= b.z0 - 17 && s[1] <= b.z1 + 17) nearB.add(b);
    }
    for (const b of nearB) {
      const eT = b.top - (b.ridge ? b.ridge[4] : 0), pts = b.pts, n = pts.length >> 1, sf = shopByB.get(b);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = pts[i * 2], az = pts[i * 2 + 1], bx = pts[j * 2], bz = pts[j * 2 + 1], L = Mhy(bx - ax, bz - az);
        if (L < 3.2) continue;
        let nx = (bz - az) / L, nz = (ax - bx) / L;
        const mx = (ax + bx) * .5, mz = (az + bz) * .5;
        if (pip(mx + nx * .35, mz + nz * .35, pts)) { nx = -nx; nz = -nz; }
        if (pip(mx + nx * .35, mz + nz * .35, pts) || !pip(mx - nx * .2, mz - nz * .2, pts) || sf?.some(f => Mabs(f[0] - ax) < .5 && Mabs(f[1] - az) < .5)) continue;
        const y0 = H ? H(mx, mz) : 0, st = Mmin(y0 + 4.2, eT - .55);
        if (eT >= y0 + 4.2 && !hitB(mx + nx * .35, mz + nz * .35, b, st - .88)) pushF(ax, az, bx, bz, y0, st, nx, nz, b, 0);
      }
    }
  }
  if (!faces.length) return [];

  const tryPlace = (f, tP, hwR, h, fl, pad) => {
    const L = f[10], hw = Mmin(hwR, L * .42, L * .5 - pad), yT = fl < 2 ? f[4] : f[3] + 2.35 + h, yB = yT - h, occ = f[fl + 12], lo = pad + hw, hi = L - lo;
    if (hw < .95 || lo > hi + 1e-4 || (fl < 2 ? yB < f[2] + 1.8 : f[5] < yT + .65)) return 0;
    const t0 = clamp(tP, lo, hi), ts = [t0];
    for (const [a, b] of occ) ts.push(a - .35 - hw, b + .35 + hw);
    ts.sort((a, b) => Mabs(a - t0) - Mabs(b - t0));
    for (const t of ts) {
      const s0 = t - hw, s1 = t + hw;
      if (t >= lo - 1e-4 && t <= hi + 1e-4 && !occ.some(([a, b]) => s0 < b + .35 && s1 > a - .35) && [s0, t, s1].every(s => {
        const x = f[0] + f[8] * s, z = f[1] + f[9] * s;
        return pip(x - f[6] * .18, z - f[7] * .18, f[11].pts) && !hitB(x + f[6] * .25, z + f[7] * .25, f[11], yB);
      })) return occ.push([s0, s1]), [f, t, hw, h, yB, yT, fl];
    }
  };

  const placed = [];

  // 3) 실제 상가 우선 스냅 (16m 내 외벽 없으면 폐기 → 공중부양 0%)
  for (let i = 0; i < real.length && placed.length < maxN; i++) {
    const [sx, sz, yawInt, cat, name] = real[i], yaw = yawInt * .01, dnx = Math.sin(yaw), dnz = Math.cos(yaw), scored = [];
    const gx0 = sx >> 5, gz0 = sz >> 5;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const cand = fGrid.get((gx0 + dx) * 65536 + (gz0 + dz));
      if (!cand) continue;
      for (const f of cand) {
        const r = f[10] * .5 + 16;
        if (Mabs(sx - f[0] - f[8] * f[10] * .5) > r || Mabs(sz - f[1] - f[9] * f[10] * .5) > r) continue;
        const tC = clamp((sx - f[0]) * f[8] + (sz - f[1]) * f[9], 0, f[10]), d = Mhy(sx - f[0] - f[8] * tC, sz - f[1] - f[9] * tC);
        if (d <= 16) scored.push([d - f[12] * 2.5 - (f[6] * dnx + f[7] * dnz) * 1.8, f, tC]);
      }
    }
    if (!scored.length) continue;
    scored.sort((a, b) => a[0] - b[0]);
    const hwR = clamp(name.length * .2 + .55, 1.1, 2.4);
    let sl = 0;
    for (let k = 0; k < Mmin(6, scored.length) && !sl; k++) sl = tryPlace(scored[k][1], scored[k][2], hwR, .76, 1, .3) || (k < 2 && scored[k][1][12] && tryPlace(scored[k][1], scored[k][2], hwR, .72, 2, .3));
    if (sl ||= tryPlace(scored[0][1], scored[0][2], hwR, .72, 2, .3)) placed.push([...sl, cat, name, 1]);
  }

  // 4) 서울시 옥외광고물 조례 기준 1층 가로형 간판 자동 부착 (미커버 상가 shop 외벽)
  if (placed.length < maxN && shopN > 0) {
    for (const f of faces.slice(0, shopN).filter(f => f[10] >= 4.2 && f[5] >= f[2] + 4.5 && !f[13].length).sort((a, b) => hash2(a[0], a[1]) - hash2(b[0], b[1]))) {
      if (placed.length >= maxN) break;
      const hv = hash2(f[0] * 1.37 + f[8], f[1] * 2.13 + f[9]), raw = FALLBACK[Mfl(hv * FALLBACK.length)];
      const cat = raw.charCodeAt(0) - 48, name = raw.slice(1), bays = Mmax(1, Mrd(f[10] / 4.5)), bayW = f[10] / bays, wMax = Mmin(3.8, bayW * .75, f[10] - .8);
      if (wMax < 2) continue;
      const sl = tryPlace(f, ((Mfl(hv * 97) % bays) + .5) * bayW, clamp(Mmax(2.2, name.length * .36 + .85), 2, wMax) * .5, .72 + Mfl(hv * 7) * .01, 1, .4);
      if (sl) placed.push([...sl, cat, name, 0]);
    }
  }
  return placed;
}

function drawAndBake(g, it, idx, W, H, pos, norm, uv, indices) {
  const [f, t, hw, , yB, yT, , cat, name, isR] = it, ox = (idx % COLS) * CW, oy = ((idx / COLS) | 0) * CH;
  const cg = CAT[cat] || CAT[5], bg = BG[+cg[hashStr(name + (isR ? '' : '|')) % cg.length]], lt = bg === '#f1ede4';
  const r = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(ox + x, oy + y, w, h); };

  r('#fff2', 3, 3, 250, 58);
  r(bg, 4, 4, 248, 56);
  r(cat === 2 ? '#10b981' : cat ? '#7aa2c8' : '#d4a359', 14, 54, 228, 3);
  if (cat === 2) { g.fillRect(ox + 16, oy + 26, 20, 7); g.fillRect(ox + 22.5, oy + 19.5, 7, 20); }
  const tx = ox + (cat === 2 ? 143 : 128), mw = cat === 2 ? 202 : 228;
  g.font = `700 ${name.length <= 4 ? 27 : name.length <= 7 ? 24 : 20}px "Noto Sans KR",sans-serif`;
  if (!lt) { g.fillStyle = '#0005'; g.fillText(name, tx + 1, oy + 31, mw); }
  g.fillStyle = lt ? '#165a40' : '#f6f4ee'; g.fillText(name, tx, oy + 30, mw);

  // 3D 외벽 밀착 간판 박스 (5면: 정면 + 상/하/좌/우 알루미늄 케이싱; 케이싱 UV는 기본 0,0 = #12151a)
  const cx = f[0] + f[8] * t, cz = f[1] + f[9] * t, nx = f[6], nz = f[7], rx = nz, rz = -nx;
  const V = [.16, -.02].flatMap(d => {
    const a = cx + nx * d, b = cz + nz * d;
    return [a - rx * hw, yB, b - rz * hw, a + rx * hw, yB, b + rz * hw, a + rx * hw, yT, b + rz * hw, a - rx * hw, yT, b - rz * hw];
  });
  const u0 = (ox + 3) / W, u1 = (ox + 253) / W, v0 = (oy + 61) / H, v1 = (oy + 3) / H;
  const F = [[0, 1, 2, 3, nx, 0, nz], [3, 2, 6, 7, 0, 1, 0], [4, 5, 1, 0, 0, -1, 0], [1, 5, 6, 2, rx, 0, rz], [4, 0, 3, 7, -rx, 0, -rz]];
  for (let fi = 0, vp = idx * VPS, io = idx * IPS; fi < 5; fi++, vp += 4, io += 6) {
    const q = F[fi], p = vp * 3;
    for (let k = 0; k < 4; k++) {
      const vi = q[k] * 3, pk = p + k * 3;
      pos[pk] = V[vi]; pos[pk + 1] = V[vi + 1]; pos[pk + 2] = V[vi + 2];
      norm[pk] = q[4]; norm[pk + 1] = q[5]; norm[pk + 2] = q[6];
    }
    if (!fi) { const u = vp * 2; uv[u] = uv[u + 6] = u0; uv[u + 2] = uv[u + 4] = u1; uv[u + 1] = uv[u + 3] = v0; uv[u + 5] = uv[u + 7] = v1; }
    indices[io] = vp; indices[io + 1] = vp + 1; indices[io + 2] = vp + 2;
    indices[io + 3] = vp; indices[io + 4] = vp + 2; indices[io + 5] = vp + 3;
  }
}

export function createSignChunkTask(shops, heightAt, em = .08, ctx = null) {
  if (!ctx?.blds?.length || !ctx?.pip) return null;
  let items = null, n = 0, W = COLS * CW, H = CH, canvas = null, g = null, pos = null, norm = null, uv = null, indices = null, cursor = 0, mesh = null, disposed = false;

  return {
    get total() { return n; },
    get done() { return !!mesh || disposed; },
    step(deadlineMs, maxPerStep = 3, getEm = null) {
      if (disposed || mesh) return mesh;
      if (!items) {
        items = planChunkSigns(shops, { ...ctx, heightAt });
        n = items.length;
        if (!n) { disposed = true; return null; }
        H = Mmax(1, Math.ceil(n / COLS)) * CH;
        if (performance.now() >= deadlineMs) return null;
      }
      if (!canvas) {
        canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
        g = canvas.getContext('2d', { alpha: false });
        g.fillStyle = '#12151a'; g.fillRect(0, 0, W, H);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        pos = new Float32Array(n * VPS * 3); norm = new Float32Array(n * VPS * 3);
        uv = new Float32Array(n * VPS * 2); indices = new Uint16Array(n * IPS);
        return null;
      }
      let drawn = 0;
      while (cursor < n && drawn < maxPerStep) {
        if (drawn > 0 && performance.now() >= deadlineMs) break;
        drawAndBake(g, items[cursor], cursor, W, H, pos, norm, uv, indices);
        cursor++; drawn++;
      }
      if (cursor >= n && !mesh) {
        if (drawn > 0) return null;
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = tex.generateMipmaps = false;
        tex.minFilter = tex.magFilter = THREE.LinearFilter;
        const geo = new THREE.BufferGeometry();
        for (const [k, a, s] of [['position', pos, 3], ['normal', norm, 3], ['uv', uv, 2]]) geo.setAttribute(k, new THREE.BufferAttribute(a, s));
        geo.setIndex(new THREE.BufferAttribute(indices, 1));
        geo.computeBoundingSphere();
        mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
          map: tex, emissiveMap: tex, emissive: new THREE.Color(0xd8dde4),
          emissiveIntensity: typeof getEm === 'function' ? getEm() : em, roughness: .42, metalness: .08, side: THREE.FrontSide,
        }));
        mesh.userData.ownMat = mesh.userData.isSign = true;
        mesh.castShadow = mesh.receiveShadow = false;
        canvas = g = null;
        return mesh;
      }
      return null;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (canvas) canvas.width = canvas.height = 0;
      canvas = g = pos = norm = uv = indices = items = null;
    },
  };
}

export function buildSignChunkMesh(shops, heightAt, em = .08, ctx = null) {
  const t = createSignChunkTask(shops, heightAt, em, ctx);
  if (!t) return null;
  let m = null;
  while (!t.done) m = t.step(Infinity, MAX_N);
  return m;
}
