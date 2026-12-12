import { hypot } from '../lib/hyp.js';
// 터널,지하차도 (Vite 번들 밖 모듈, src/lazy-entry.js가 URL로 부른다)
// 데이터: public/data/road-structures.bin (scripts/build-road-structures.mjs)
//   type 2 산악 터널, type 4 지하차도 덮인 구간 (전체 경로, y = 노면), type 3 지하차도 진입로(판 노면 높이), type 5 지형 구멍 자리
//   끝의 이름 부록: Overture 구간 이름 규칙에 실린 실제 터널,지하차도 이름 (없는 곳은 이름판 없음)
// 하는 일
// 1) 통과: 입구로 들어가면 그 터널 안에 있는 동안 땅 높이를 터널 노면으로 (워커가 터널 속을 그린다), 끝이나 옆으로 벗어나면 풀림
// 2) 진입로: 판 자리의 땅 높이를 노면 높이로 (streamer.setHeightHook), 가까운 진입로 위 지형은 셰이더에서 구멍 (streamer.holes, 16개)
// 3) 이름판: 가까운 입구 6곳에 이름판(캔버스 글자)
// 4) 나들목,분기점 표지 문형: public/data/junction-gantries.json (OSM motorway_junction 실제 이름, 고속도로 차도를 가로지름), 가까운 5곳만
const { sin, cos, atan2, abs, min, max, floor } = Math;
const CELL = 32, NH = 16;

// 'RST2'(빌드가 dist에서 바꿈, scripts/pack-chunks-v2.mjs): 항목 머리 4바이트를 바이트 자리끼리, 점은 앞 점과의 차이(zigzag LEB128). 'RSTR' 배치로 되돌린다
const rst1 = ab => {
  const dv = new DataView(ab), s = new Uint8Array(ab);
  if (ab.byteLength < 12 || dv.getUint32(0, true) !== 0x32545352) return ab;
  const n = dv.getUint32(4, true), tl = dv.getUint32(8 + 4 * n, true); let np = 0;
  for (let i = 0; i < n; i++) np += s[8 + 2 * n + i] | s[8 + 3 * n + i] << 8;
  const out = new DataView(new ArrayBuffer(8 + 4 * n + 10 * np + tl)), u = new Uint8Array(out.buffer);
  out.setUint32(0, 0x52545352, true); out.setUint32(4, n, true);
  let o = 8, q = 12 + 4 * n + tl, px = 0, pz = 0, py = 0;
  const rd = () => { let v = 0, m = 1, b; do { b = s[q++]; v += (b & 127) * m; m *= 128; } while (b & 128); return v % 2 ? -(v + 1) / 2 : v / 2; };
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 4; k++) u[o + k] = s[8 + k * n + i];
    const m = u[o + 2] | u[o + 3] << 8; o += 4;
    let x = px, z = pz, y = py;
    for (let k = 0; k < m; k++, o += 10) { x += rd(); z += rd(); y += rd(); out.setInt32(o, x, true); out.setInt32(o + 4, z, true); out.setInt16(o + 8, y, true); if (!k) { px = x; pz = z; py = y; } }
  }
  u.set(s.subarray(12 + 4 * n, 12 + 4 * n + tl), o);
  return out.buffer;
};

export function createTunnels({ assetUrl, st, streamer, surfaceAt, traffic, teleport, velVec, toast, THREE, scene }) {
  const L = [], ramps = [], tunnels = [], grid = new Map(), pieces = [];
  let inT = null, outN = 0; // 지금 안에 있는 터널 {P, Y, w, G(격자)}
  const mkP = (p, q, w, y, t) => { const dx = q[0] - p[0], dz = q[1] - p[1], l = hypot(dx, dz) || 1; return { x: p[0], z: p[1], y, ux: dx / l, uz: dz / l, w, hw: w * .5 + .8, t }; };
  const key = (i, j) => i * 65536 + j;
  // 진입로 선분을 32 m 격자에 [ax, az, bx, bz, ya, yb, 반폭]
  const toGrid = (G, P, Y, hw) => {
    for (let i = 1; i < P.length; i++) {
      const s = [P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], Y[i - 1], Y[i], hw];
      for (let a = floor((min(s[0], s[2]) - hw) / CELL); a <= floor((max(s[0], s[2]) + hw) / CELL); a++)
        for (let b = floor((min(s[1], s[3]) - hw) / CELL); b <= floor((max(s[1], s[3]) + hw) / CELL); b++) {
          const k = key(a, b); (G.get(k) || G.set(k, []).get(k)).push(s);
        }
    }
    return G;
  };
  const addRamp = (P, Y, w, holeOnly) => {
    if (!holeOnly) toGrid(grid, P, Y, w * .5 + .25);
    // 지형 구멍 조각: 24 m 이하로 잘라 회전 상자 [중심x, 중심z, ux, uz], [반길이, 반폭]
    let acc = [P[0]], l = 0;
    const flush = () => {
      if (acc.length < 2) return;
      const a = acc[0], b = acc.at(-1), dx = b[0] - a[0], dz = b[1] - a[1], d = hypot(dx, dz) || 1;
      pieces.push({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, ux: dx / d, uz: dz / d, hl: d / 2 + .6, hw: w * .5 + .3 });
    };
    for (let i = 1; i < P.length; i++) {
      l += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); acc.push(P[i]);
      if (l > 24) { flush(); acc = [P[i]]; l = 0; }
    }
    flush();
  };
  const plates = [], gants = [], tolls = [];
  let GJ = [], frameMat = null;
  fetch(assetUrl('data/junction-gantries.json')).then(r => r.ok ? r.json() : []).then(a => { GJ = a; }).catch(() => {});
  fetch(assetUrl('data/road-structures.bin')).then(r => r.ok ? r.arrayBuffer() : null).then(b => {
    if (!b) return;
    b = rst1(b);
    const dv = new DataView(b), items = [];
    let o = 8;
    for (let k = 0, n = dv.getUint32(4, true); k < n; k++) {
      const t = dv.getUint8(o), w = dv.getUint8(o + 1) / 10, m = dv.getUint16(o + 2, true), P = [], Y = [];
      o += 4;
      for (let i = 0; i < m; i++, o += 10) { P.push([dv.getInt32(o, true) / 10, dv.getInt32(o + 4, true) / 10]); Y.push(dv.getInt16(o + 8, true) / 10); }
      items.push({ t, w, P, Y });
    }
    if (o + 2 <= b.byteLength) {
      const td = new TextDecoder();
      for (let k = 0, n = dv.getUint16(o, true), p = o + 2; k < n; k++) {
        const i = dv.getUint16(p, true), len = dv.getUint8(p + 2);
        if (items[i]) items[i].nm = td.decode(new Uint8Array(b, p + 3, len));
        p += 3 + len;
      }
    }
    for (let k = 0; k < items.length; k++) {
      const { t, w, P, Y, nm } = items[k];
      // 보행 지하보도: type 8 경로 + 바로 뒤 type 9 (덮인 구간 양 끝). 덮인 구간은 터널처럼 입구로 들어가고, 바깥 계단,경사로는 땅 높이 고리
      if (t == 8) {
        const c = items[k + 1]?.t == 9 ? items[k + 1] : null, d = [0];
        for (let i = 1; i < P.length; i++) d.push(d[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
        const proj = q => { let bs = 0, bd = 1e9; for (let i = 1; i < P.length; i++) { const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], l2 = dx * dx + dz * dz || 1, u = max(0, min(1, ((q[0] - P[i - 1][0]) * dx + (q[1] - P[i - 1][1]) * dz) / l2)), e = hypot(q[0] - P[i - 1][0] - dx * u, q[1] - P[i - 1][1] - dz * u); if (e < bd) { bd = e; bs = d[i - 1] + (d[i] - d[i - 1]) * u; } } return bs; };
        const sub = (a, b) => { const Q = [], Z = []; const at = s => { let i = 1; while (i < d.length - 1 && d[i] < s) i++; const u = (s - d[i - 1]) / (d[i] - d[i - 1] || 1); return [[P[i - 1][0] + (P[i][0] - P[i - 1][0]) * u, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u], Y[i - 1] + (Y[i] - Y[i - 1]) * u]; };
          const pa = at(a); Q.push(pa[0]); Z.push(pa[1]); for (let i = 0; i < P.length; i++) if (d[i] > a && d[i] < b) { Q.push(P[i]); Z.push(Y[i]); } const pb = at(b); Q.push(pb[0]); Z.push(pb[1]); return [Q, Z]; };
        const sa = c ? proj(c.P[0]) : d.at(-1), sb = c ? proj(c.P[1]) : d.at(-1);
        if (sa > .5) { const [Q, Z] = sub(0, sa + 1); ramps.push({ P: Q, Y: Z, w }); toGrid(grid, Q, Z, w * .5 + .25); }
        if (c && sb < d.at(-1) - .5) { const [Q, Z] = sub(sb - 1, d.at(-1)); ramps.push({ P: Q, Y: Z, w }); toGrid(grid, Q, Z, w * .5 + .25); }
        if (c && sb - sa > 2) {
          const [Q, Z] = sub(sa, sb), A = mkP(Q[0], Q[1], w, Z[0], 8), B = mkP(Q.at(-1), Q.at(-2), w, Z.at(-1), 8);
          A.o = B; B.o = A; A.nm = B.nm = nm; L.push(A, B);
          tunnels.push(A.tu = B.tu = { P: Q, Y: Z, w: w + .4, nm, t: 8 });
        }
        continue;
      }
      if (t == 2 || t == 4) {
        // 평지 입구의 산악 터널: 열린 진입로(type 3, 땅쪽 끝 = 터널 끝점)가 붙으면 입구는 진입로 안쪽 끝 (scripts/fix-tunnel-cover.mjs)
        const end = (p, q, y) => { const r = t == 2 && items.find(r => r.t == 3 && r.P.at(-1)[0] == p[0] && r.P.at(-1)[1] == p[1]); return r ? mkP(r.P[0], [2 * r.P[0][0] - r.P[1][0], 2 * r.P[0][1] - r.P[1][1]], w, r.Y[0], t) : mkP(p, q, w, y, t); };
        const A = end(P[0], P[1], Y[0]), B = end(P.at(-1), P.at(-2), Y.at(-1));
        A.o = B; B.o = A; A.nm = B.nm = nm; L.push(A, B);
        tunnels.push(A.tu = B.tu = { P, Y, w: t == 2 ? w + 1.2 : w + .5, nm, t });
      } else if (t == 3) { ramps.push({ P, Y, w }); addRamp(P, Y, w); }
      else if (t == 5) addRamp(P, null, w - .6, 1);
      else if (t == 7 && nm) tolls.push({ x: (P[0][0] + P[1][0]) / 2, z: (P[0][1] + P[1][1]) / 2, y: min(Y[0], Y[1]), P, d: w, nm, toll: 1 });
    }
    streamer.setHeightHook?.(hook);
    // 교통 그래프의 터널 차로(scripts/add-tunnel-map-roads.mjs가 mapRoads에 이은 길)에 터널 노면을 단다: 폭 .25 표시 간선 중 점 하나라도 터널 발자국 안 (발자국 밖은 null이라 땅 위 높이)
    const E = traffic?.graph?.edges;
    if (E) for (const tu of tunnels) {
      if (tu.t == 8) continue;
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
      for (const [x, z] of tu.P) { x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); }
      x0 -= 20; z0 -= 20; x1 += 20; z1 += 20;
      for (const e of E) {
        const p = e.pts, n = p.length >> 1, m = (n >> 1) * 2;
        if (n < 2 || e.tun || e.w % 1 != .25 || !(p[m] > x0 && p[m] < x1 && p[m + 1] > z0 && p[m + 1] < z1)) continue;
        tu.G ||= toGrid(new Map(), tu.P, tu.Y, tu.w * .5 + 2.5);
        let hit = 0;
        for (let i = 1; i < n && !hit; i++) { const ax = p[i * 2 - 2], az = p[i * 2 - 1], bx = p[i * 2], bz = p[i * 2 + 1], k = Math.ceil(hypot(bx - ax, bz - az) / 4); for (let j = 0; j <= k; j++) if (segY(tu.G, ax + (bx - ax) * j / k, az + (bz - az) * j / k) != null) { hit++; break; } }
        if (hit >= 1) { const G = tu.G; e.tun = (x, z) => segY(G, x, z); }
      }
    }
  }).catch(() => {});

  // 격자 G에서 (x, z)가 드는 선분의 노면 높이 (반폭 안), 없으면 null
  function segY(G, x, z) {
    const segs = G.get(key(floor(x / CELL), floor(z / CELL)));
    if (!segs) return null;
    let best = null, bd = 1e9;
    for (const s of segs) {
      const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz, t = l2 ? ((x - s[0]) * dx + (z - s[1]) * dz) / l2 : 0;
      if (t < -.02 || t > 1.02) continue;
      const tc = min(1, max(0, t)), d = hypot(x - s[0] - dx * tc, z - s[1] - dz * tc);
      if (d < s[6] && d < bd) { bd = d; best = s[4] + (s[5] - s[4]) * tc; }
    }
    return best;
  }
  // 판 자리면 노면 높이(땅보다 낮을 때만), 아니면 땅 높이 그대로
  function rampY(x, z, h) { const y = segY(grid, x, z); return y != null && y < h ? y : h; }
  // streamer.heightAt 고리: 터널 안이면 그 터널 노면(옆으로 2.5 m 여유, 카메라도 터널 안에 머물게), 아니면 진입로
  function hook(x, z, h) {
    if (inT) { const y = segY(inT.G, x, z); if (y != null) return y; }
    return grid.size ? rampY(x, z, h) : h;
  }
  // 이름판: 캔버스 글자 (짙은 남색 바탕, 흰 글자)
  function mkPlate(a) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), n = [...a.nm].length;
    c.width = 64 + n * 96; c.height = 128;
    g.fillStyle = '#16324f'; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = '#e8edf2'; g.lineWidth = 6; g.strokeRect(9, 9, c.width - 18, c.height - 18);
    g.fillStyle = '#f4f6f8'; g.font = 'bold 82px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(a.nm, c.width / 2, c.height / 2 + 4);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const h = a.t == 2 ? 1.8 : 1.4, wd = h * c.width / c.height;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(wd, h), new THREE.MeshStandardMaterial({ map: tex, roughness: .55, metalness: .1 }));
    // 입구 앞면 (산악 터널: 상부 면벽, 지하차도: 덮개 앞면) 중앙, 바깥을 본다
    const tun = a.t == 2, off = tun ? 1.06 : .82, y = a.y + (tun ? 8.2 : 5.9);
    m.position.set(a.x - a.ux * off, y, a.z - a.uz * off);
    m.rotation.y = atan2(-a.ux, -a.uz);
    m.userData.ownMat = true;
    return m;
  }
  // 요금소 지붕 앞뒤 면 이름 (흰 바탕, 남색 글자)
  function mkToll(a) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), n = [...a.nm].length;
    c.width = min(2048, 80 + n * 110); c.height = 128;
    g.fillStyle = '#eef1f2'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#123a6b'; g.font = 'bold 96px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(a.nm, c.width / 2, c.height / 2 + 4, c.width - 30);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const [p, q] = a.P, W = hypot(q[0] - p[0], q[1] - p[1]), nx = (q[0] - p[0]) / W, nz = (q[1] - p[1]) / W, ux = nz, uz = -nx;
    const h = .85, wd = min(W * .8, h * c.width / c.height), f = new THREE.PlaneGeometry(wd, h), b = f.clone();
    f.rotateY(atan2(ux, uz)); f.translate(ux * (a.d / 2 + .06), 0, uz * (a.d / 2 + .06));
    b.rotateY(atan2(-ux, -uz)); b.translate(-ux * (a.d / 2 + .06), 0, -uz * (a.d / 2 + .06));
    const G = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) G.setAttribute(k, new THREE.Float32BufferAttribute([...f.toNonIndexed().attributes[k].array, ...b.toNonIndexed().attributes[k].array], k == 'uv' ? 2 : 3));
    f.dispose(); b.dispose();
    const m = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ map: tex, roughness: .5, metalness: .05 }));
    m.position.set(a.x, a.y + 6.78, a.z); m.userData.ownMat = true;
    return m;
  }
  // 상자 여러 개를 한 지오메트리로 [sx, sy, sz, x, y, z, z축 회전]
  function boxes(list) {
    const pos = [], nor = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    for (const [sx, sy, sz, x, y, z, rz = 0] of list) {
      const g = new THREE.BoxGeometry(sx, sy, sz).toNonIndexed();
      g.applyMatrix4(m.compose(v.set(x, y, z), q.setFromEuler(e.set(0, 0, rz)), one));
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); g.dispose();
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return G;
  }
  // 표지 문형: 차도 양쪽 강관 기둥 두 개씩, 트러스 보 (밑 7 m), 양면 녹색 안내판 (흰 글자 이름). 높이,구조는 국내 문형식 도로표지 형태를 본뜬 추정치
  function mkGantry(g) {
    const [nm, x, z, ux, uz, w, y0] = g;
    let y = y0;
    if (y == null) { const d = streamer.deckHeightAt?.(x, z); if (!(d > -1e4)) return null; y = d; }
    const S = min(w * .5 + 1.3, 16), B = [];
    for (const sx of [-S, S]) {
      B.push([1.3, .5, 1.9, sx, .25, 0]);
      for (const sz of [-.55, .55]) B.push([.42, 8.9, .42, sx, 4.45, sz]);
      for (const hy of [2, 4, 6]) B.push([.12, .12, 1.1, sx, hy, 0]);
    }
    for (const cy of [7.1, 8.5]) for (const cz of [-.55, .55]) B.push([2 * S + .5, .2, .2, 0, cy, cz]);
    const n = max(2, Math.round(2 * S / 2.2)), pw = 2 * S / n, dl = hypot(pw, 1.4), ang = atan2(1.4, pw);
    for (let i = 0; i <= n; i++) {
      const px = -S + i * pw;
      for (const cz of [-.55, .55]) B.push([.12, 1.4, .12, px, 7.8, cz]);
      for (const cy of [7.1, 8.5]) B.push([.1, .1, 1.1, px, cy, 0]);
      if (i < n) for (const cz of [-.55, .55]) B.push([dl, .09, .09, px + pw / 2, 7.8, cz, i % 2 ? ang : -ang]);
    }
    frameMat ||= new THREE.MeshStandardMaterial({ color: 0x9ea6ab, metalness: .55, roughness: .45 });
    const grp = new THREE.Group(), fr = new THREE.Mesh(boxes(B), frameMat);
    // 안내판 캔버스: 녹색 바탕, 흰 테두리, 흰 이름
    const c = document.createElement('canvas'), gx = c.getContext('2d'), nc = [...nm].length;
    c.width = min(2048, 120 + nc * 150); c.height = 256;
    gx.fillStyle = '#0a6a3c'; gx.fillRect(0, 0, c.width, c.height);
    gx.strokeStyle = '#f2f5f3'; gx.lineWidth = 8; gx.strokeRect(14, 14, c.width - 28, c.height - 28);
    gx.fillStyle = '#f7f9f8'; gx.font = 'bold 132px sans-serif'; gx.textAlign = 'center'; gx.textBaseline = 'middle';
    gx.fillText(nm, c.width / 2, c.height / 2 + 6, c.width - 60);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const bh = 2.7, bw = min(2 * S - .6, bh * c.width / c.height), pg = new THREE.PlaneGeometry(bw, bh), bk = pg.clone();
    pg.translate(0, 7.8, .78); bk.rotateY(Math.PI); bk.translate(0, 7.8, -.78);
    const bg = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) bg.setAttribute(k, new THREE.Float32BufferAttribute([...pg.toNonIndexed().attributes[k].array, ...bk.toNonIndexed().attributes[k].array], k == 'uv' ? 2 : 3));
    pg.dispose(); bk.dispose();
    const bd = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: .12, roughness: .5, metalness: .05 }));
    bd.userData.ownMat = true;
    grp.add(fr, bd);
    grp.position.set(x, y, z); grp.rotation.y = atan2(ux, uz);
    grp.userData.gantry = nm;
    return grp;
  }
  // 진입로 안에 놓인 소품(가로등, 볼라드, 가로수 덮개 등) 숨기기: 인스턴스 위치가 진입로 노면 안이면 크기 0
  // 행렬이 바뀐 메시만 다시 보고, 매 프레임 움직이는 메시(차량, 보행자: 0.4 초 사이 버전이 여러 번 오름)는 멈출 때까지 건너뛴다
  const seen = new WeakMap();
  // 인스턴스 메시 목록은 0.4 초마다 새로 모으고, 버전 확인은 매 프레임 (소품이 다시 놓인 그 프레임에 숨김)
  // 한 프레임에 4 ms까지만 보고, 다 못 보면 다음 프레임에 이어서 본다(빠르게 날 때 소품이 한꺼번에 다시 놓이면 수십 ms 걸렸다)
  let ims = [], hi = 0;
  let cur = null;
  function hideProps(full) {
    if (!scene || !grid.size && !inT) return;
    if (full) { ims = []; scene.traverse(o => { if (o.isInstancedMesh) ims.push(o); }); }
    const t0 = performance.now();
    // 인스턴스가 많은 메시(원거리 상자 2만여 개 등) 하나를 한 번에 훑으면 17 ms까지 걸려, 64개마다 시간을 보고 넘으면 다음 호출에서 이어 간다
    const scan = (o, i, v) => {
      const im = o.instanceMatrix, a = im.array, e = o.matrixWorld.elements;
      for (; i < o.count; i++) {
        if ((i & 63) === 63 && performance.now() - t0 > 4) { cur = { o, i, v }; return false; }
        const k = i * 16, x = a[k + 12], y = a[k + 13], z = a[k + 14], wx = e[0] * x + e[4] * y + e[8] * z + e[12], wz = e[2] * x + e[6] * y + e[10] * z + e[14];
        if (!a[k] && !a[k + 1] && !a[k + 2]) continue;
        if (rampY(wx, wz, Infinity) < Infinity || (inT && segY(inT.G, wx, wz) != null)) { for (let j = 0; j < 11; j++) a[k + j] = 0; if (im.version === v) im.needsUpdate = true, v++; else im.needsUpdate = true; }
      }
      cur = null; seen.set(o, [v, 0]); return true;
    };
    if (cur && !scan(cur.o, cur.i, cur.v)) return;
    for (let c = 0; c < ims.length && performance.now() - t0 < 4; c++) {
      const o = ims[hi = (hi + 1) % ims.length];
      // 바뀌지 않았으면 그대로, 많이 바뀌는 중이면 멈출 때까지 기다렸다가 본다
      const im = o.instanceMatrix, last = seen.get(o) ?? [-9, 0];
      if (im.version === last[0] && !last[1]) continue;
      if (im.version - last[0] > 3 && last[0] >= 0) { seen.set(o, [im.version, 1]); continue; }
      if (last[1] && !full) continue;
      seen.set(o, [im.version, 0]);
      if (!scan(o, 0, im.version)) return;
    }
  }
  let cd = 0, tHole = 0, pend = [];
  const holes = streamer.holes;
  const api = {
    portals: L, ramps, tunnels, tolls, gantries: gants, get junctions() { return GJ; }, rampY, hook, hideProps, get inside() { return inT; },
    update(dt, P) {
      // 가까운 진입로 지형 구멍과 이름판 (0.4 초마다)
      let full = 0;
      if ((tHole -= dt) <= 0) {
        tHole = .4; full = 1;
        if (holes && pieces.length) {
          const near = pieces.map(p => [hypot(p.x - P.x, p.z - P.z), p]).filter(a => a[0] < 900).sort((a, b) => a[0] - b[0]).slice(0, NH);
          holes.fill(0);
          near.forEach(([, p], i) => holes.set([p.x, p.z, p.ux, p.uz, p.hl, p.hw, 0, 0], i * 8));
        }
        if (THREE && scene) {
          const want = [...L, ...tolls].filter(a => a.nm && a.t != 8 && hypot(a.x - P.x, a.z - P.z) < 450).sort((a, b) => hypot(a.x - P.x, a.z - P.z) - hypot(b.x - P.x, b.z - P.z)).slice(0, 6);
          for (let i = plates.length; i--;) if (!want.includes(plates[i].a)) {
            const m = plates[i].m; scene.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); plates.splice(i, 1);
          }
          // 캔버스 글자판은 한 프레임에 하나씩 만든다(한 번에 여러 장 그리면 끊김). 만들 것은 pend에 모으고 아래에서 하나씩
          pend = [];
          for (const a of want) if (!plates.some(p => p.a === a)) pend.push(() => { if (plates.some(p => p.a === a)) return; const m = a.toll ? mkToll(a) : mkPlate(a); scene.add(m); plates.push({ a, m }); });
          const gw = GJ.filter(g => hypot(g[1] - P.x, g[2] - P.z) < 600).sort((a, b) => hypot(a[1] - P.x, a[2] - P.z) - hypot(b[1] - P.x, b[2] - P.z)).slice(0, 5);
          for (let i = gants.length; i--;) if (!gw.includes(gants[i].g)) {
            const m = gants[i].m; scene.remove(m); m.children[0].geometry.dispose(); const b = m.children[1]; b.geometry.dispose(); b.material.map.dispose(); b.material.dispose(); gants.splice(i, 1);
          }
          for (const g of gw) if (!gants.some(q => q.g === g)) pend.push(() => { if (gants.some(q => q.g === g)) return; const m = mkGantry(g); if (m) { scene.add(m); gants.push({ g, m }); } });
        }
      }
      if (pend.length) pend.shift()();
      // 한 프레임에 한 번만(0.4 초마다는 목록을 새로 모으는 full), 4 ms 예산을 두 번 쓰지 않게
      hideProps(full);
      if (st.mode === 'fly' || traffic?.riding) return void (inT = null);
      const Q = st.mode === 'drive' ? st.car.pos : P;
      if (inT) {
        // 끝이나 옆으로 벗어나면 (두 번 잇달아) 터널 밖
        if (segY(inT.G, Q.x, Q.z) == null && ++outN > 1) { inT = null; }
        else if (segY(inT.G, Q.x, Q.z) != null) outN = 0;
        return;
      }
      for (const a of L) {
        const dx = Q.x - a.x, dz = Q.z - a.z, s = dx * a.ux + dz * a.uz;
        if (s < .2 || s > 8 || abs(dz * a.ux - dx * a.uz) > a.hw || Q.y > a.y + 3) continue;
        const tu = a.tu;
        tu.G ||= toGrid(new Map(), tu.P, tu.Y, tu.w * .5 + 2.5);
        inT = tu; outN = 0;
        if (!cd) toast?.(a.nm || (a.t == 8 ? '지하보도' : a.t == 4 ? '지하차도' : '터널'));
        cd = 1;
        return;
      }
      cd = 0;
    },
  };
  if (typeof window != 'undefined' && window.__game) window.__game.tunnels = api; // 콘솔,점검용
  return api;
}
