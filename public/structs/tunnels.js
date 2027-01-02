import { parkingB1 } from './parking-b1.js';
import { decodeRoadStructures } from '../lib/road-structures.js';
import { insidePoint, portalRamp } from './tunnel-ends.js';
import { mangwon, mangwonPath } from './mangwon.js';
import { hypot } from '../lib/hyp.js';
import { createTunnelDetail, tunnelName } from './tunnel-detail.js';
import { boreFloor } from './korea-tunnels.js';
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

export function createTunnels({ assetUrl, st, streamer, surfaceAt, traffic, teleport, velVec, toast, THREE, scene }) {
  const L = [], ramps = [], tunnels = [], grid = new Map(), pieces = [];
  const parking=parkingB1({THREE,scene,streamer,st},pieces);
  let inT = null, approaching = null, outN = 0, cameBy = null; // cameBy: 차로 들어온 끝 [x, z], 지금 안에 있는 터널 {P, Y, w, G(격자)}
  const mkP = (p, q, w, y, t) => { const dx = q[0] - p[0], dz = q[1] - p[1], l = hypot(dx, dz) || 1; return { x: p[0], z: p[1], y, ux: dx / l, uz: dz / l, w, hw: w * .5 + .8, t }; };
  const key = (i, j) => i * 65536 + j;
  // Which 256 m squares hold a ramp. The map wraps every 65 km, so a mark may stand for another place, but no ramp is ever missed.
  const coarse = new Uint8Array(65536), at256 = (x, z) => (floor(x / 256) & 255) << 8 | floor(z / 256) & 255;
  // 진입로 선분을 32 m 격자에 [ax, az, bx, bz, ya, yb, 반폭]
  const toGrid = (G, P, Y, hw, own) => {
    for (let i = 1; i < P.length; i++) {
      const s = [P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], Y[i - 1], Y[i], hw, own];
      for (let a = floor((min(s[0], s[2]) - hw) / CELL); a <= floor((max(s[0], s[2]) + hw) / CELL); a++)
        for (let b = floor((min(s[1], s[3]) - hw) / CELL); b <= floor((max(s[1], s[3]) + hw) / CELL); b++) {
          if (G === grid) coarse[at256(a * CELL, b * CELL)] = 1;
          const k = key(a, b); (G.get(k) || G.set(k, []).get(k)).push(s);
        }
    }
    return G;
  };
  const addRamp = (P, Y, w, holeOnly, own) => {
    if (!holeOnly) toGrid(grid, P, Y, w * .5 + .25, own);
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
    b = decodeRoadStructures(b);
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
      const { t, w, P, Y } = items[k], nm = items[k].nm || (t == 2 ? tunnelName(P) : undefined);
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
        const end = (p, q, y) => { const r = t == 2 && portalRamp(items, p, q); return r ? Object.assign(mkP(r.P[0], [2 * r.P[0][0] - r.P[1][0], 2 * r.P[0][1] - r.P[1][1]], w, r.Y[0], t), { op: true }) : mkP(p, q, w, y, t); };
        const A = end(P[0], insidePoint(P, false), Y[0]), B = end(P.at(-1), insidePoint(P, true), Y.at(-1));
        A.o = B; B.o = A; A.nm = B.nm = nm; L.push(A, B);
        tunnels.push(A.tu = B.tu = { P, Y, w: t == 2 ? w + 1.2 : w + .5, w0: w, nm, t });
      } else if (t == 3) { ramps.push({ P, Y, w }); addRamp(P, Y, w); }
      else if (t == 5) addRamp(P, null, w - .6, 1);
      else if (t == 7 && nm) tolls.push({ x: (P[0][0] + P[1][0]) / 2, z: (P[0][1] + P[1][1]) / 2, y: min(Y[0], Y[1]), P, d: w, nm, toll: 1 });
    }
    items.length = 0; // the hooks below keep this scope, not the 3,000 outlines in it
    recut = true; // A local opening may have been drawn before this data arrived.
    streamer.setHeightHook?.(hook);
    // 지상의 건물 바닥은 터널 노면까지 내려오지 않는다. 지상과 터널을 같은 좌표에서 구분한다.
    if (streamer.collider) streamer.collider.onTunnelFloor = (x, z, y) => {
      if (parking.inside(x,y,z)) return true;
      if (!inT || inT.t === 8) return false;
      const floor = segY(inT.G, x, z);
      return floor != null && y >= floor - 1 && y <= floor + 2 && streamer.terrainHeightAt?.(x, z) > floor + 2.5;
    };
    // 교통 그래프의 터널 차로(scripts/add-tunnel-map-roads.mjs가 mapRoads에 이은 길)에 터널 노면을 단다: 폭 .25 표시 간선 중 점 하나라도 터널 발자국 안 (발자국 밖은 null이라 땅 위 높이)
    const E = traffic?.graph?.edges;
    // only edges marked as tunnel lanes (width .25 mark, two or more points) can match: list them once instead of scanning every edge per tunnel
    const EC = E ? E.filter(e => (e.pts.length >> 1) >= 2 && e.w % 1 == .25) : [];
    if (E) for (const tu of tunnels) {
      if (tu.t == 8) continue;
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
      for (const [x, z] of tu.P) { x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); }
      x0 -= 20; z0 -= 20; x1 += 20; z1 += 20;
      for (const e of EC) {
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
    let best = null, bd = 1e9, prev = null;
    for (const s of segs) {
      const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz, t = l2 ? ((x - s[0]) * dx + (z - s[1]) * dz) / l2 : 0;
      if (t < -.02 || t > 1.02) continue;
      const tc = min(1, max(0, t)), d = hypot(x - s[0] - dx * tc, z - s[1] - dz * tc);
      if (d >= s[6]) continue;
      // 증산지하차도처럼 폭이 같은 두 램프가 반대 방향으로 포개진 구간은
      // 중심선 반올림 차이로 위아래를 오가지 않도록 더 깊게 파인 노면을 잇는다.
      if (G === grid && prev && s[6] === prev[6] && abs(d - bd) < .35) {
        const ux = prev[2] - prev[0], uz = prev[3] - prev[1], dot = dx * ux + dz * uz;
        if (dot < 0 && dot * dot > .999 * l2 * (ux * ux + uz * uz)) {
          best = min(best, s[4] + (s[5] - s[4]) * tc);
          continue;
        }
      }
      if (d < bd) { bd = d; best = s[4] + (s[5] - s[4]) * tc; prev = s; }
    }
    return best;
  }
  // 판 자리면 노면 높이(땅보다 낮을 때만), 아니면 땅 높이 그대로
  function rampY(x, z, h) { const y = segY(grid, x, z); return y != null && y < h ? y : h; }
  // streamer.heightAt 고리: 터널 안이면 그 터널 노면(옆으로 2.5 m 여유, 카메라도 터널 안에 머물게), 아니면 진입로
  function hook(x, z, h) {
    if(parking.active) return parking.floor(x,z) ?? h;
    if (inT) { const y = segY(inT.G, x, z); if (y != null) return y; }
    // 차량 물리가 update보다 먼저 돈다. 입구 직전 프레임에 차가 노면에 있었으면
    // 앞바퀴와 차체가 입구를 넘는 순간부터 다음 구간의 높이를 사용한다.
    const a = approaching;
    if (a && st.mode === 'drive') {
      const dx = x - a.x, dz = z - a.z, s = dx * a.ux + dz * a.uz;
      if (s >= 0 && s <= 10 && abs(dz * a.ux - dx * a.uz) <= a.hw) {
        const y = segY(a.tu.G, x, z);
        if (y != null) return y;
      }
    }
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
    const mw=mangwon(a.tu.P[0]);
    if (mw) {
      c.width=920;
      g.fillStyle='#f7f6ed';
      g.fillRect(0,10,339,108);
      g.font='bold 57px sans-serif';
      g.fillStyle='#243944';
      g.fillText(a.nm,25,84,292);
      g.beginPath();
      g.arc(848,64,54,0,Math.PI*2);
      g.fillStyle='#fffcf0';
      g.fill();
      g.strokeStyle='#c72121';
      g.lineWidth=12;
      g.stroke();
      g.font='bold 42px sans-serif';
      g.fillStyle='#16181d';
      g.fillText('3.0m',807,79,82);
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const h = mw ? .58 : a.t == 2 && !a.op ? 1.8 : 1.3, wd = h * c.width / c.height;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(wd, h), new THREE.MeshStandardMaterial({ map: tex, roughness: .55, metalness: .1, alphaTest:mw ? .4 : 0 }));
    // 입구 앞면 (산악 터널: 상부 면벽, 지하차도: 덮개 앞면) 중앙, 바깥을 본다
    const tun = a.t == 2, off = mw ? .82 : tun ? 1.36 : .9;
    // over the arch, clear of its keystone; an open cutting has less face above the opening
    const gy = streamer.terrainHeightAt?.(a.x, a.z) ?? a.y + 6, y = a.y + (mw ? 4.15 : tun && !a.op ? 8.6 : max(tun ? 3 : 5.9, min(tun ? 6.1 : 4.9, gy - a.y - .7) + (tun ? 1.8 : 1.2)));
    const c2 = (a.wide || 0) / 2; // a face shared by two close bores
    m.position.set(a.x - a.ux * off - a.uz * c2, y, a.z - a.uz * off + a.ux * c2);
    if (mw) {
      const p=a.tu.P[a.x===a.tu.P[0][0] ? 1 : 2];
      m.position.set(p[0]-.63*a.ux,y,p[1]-.63*a.uz);
    }
    m.rotation.y = atan2(-a.ux, -a.uz);
    m.userData.ownMat = true;
    return m;
  }
  // The two bores of one road carry the same name: both boards in one mesh, one draw. The bore with the lower number leads.
  function onePlate(want) {
    const lead = a => a.tu?.kr == null ? null : want.find(b => b.tu?.kr < a.tu.kr && b.nm === a.nm && b.ux * a.ux + b.uz * a.uz > .8 && hypot(b.x - a.x, b.z - a.z) < 90);
    return want.filter(a => { const b = lead(a); if (b) b.twin = a; return !b; });
  }
  function mkPlates(a) {
    const m = mkPlate(a), b = a.twin; if (!b) return m;
    const o = mkPlate(b); m.updateMatrix(); o.updateMatrix();
    o.geometry.applyMatrix4(m.matrix.clone().invert().multiply(o.matrix));
    const G = new THREE.BufferGeometry(), A = m.geometry, B = o.geometry;
    for (const k of ['position', 'normal', 'uv']) G.setAttribute(k, new THREE.Float32BufferAttribute([...A.attributes[k].array, ...B.attributes[k].array], A.attributes[k].itemSize));
    G.setIndex([...A.index.array, ...Array.from(B.index.array, i => i + 4)]);
    A.dispose(); B.dispose(); o.material.map.dispose(); o.material.dispose(); m.geometry = G;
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
  const seen = new WeakMap(); // mesh -> { o, v: version last looked at, b: 1 while it keeps changing }, kept across the list rebuilds
  // 인스턴스 메시 목록은 0.4 초마다 새로 모으고, 버전 확인은 매 프레임 (소품이 다시 놓인 그 프레임에 숨김)
  // 한 프레임에 4 ms까지만 보고, 다 못 보면 다음 프레임에 이어서 본다(빠르게 날 때 소품이 한꺼번에 다시 놓이면 수십 ms 걸렸다)
  let ims = [], hi = 0, cur = null;
  function hideProps(full) {
    if (!scene || !grid.size && !inT) return;
    // The far skyline is already masked by near tiles. Its packed draw
    // slots move with the view and must not receive persistent prop edits.
    if (full) {
      ims = []; scene.traverse(o => {
        if (!o.isInstancedMesh || o.name === 'seoul-skyline' || /^(railway|regional-trains)/.test(o.name)) return; // track and trains belong in a cutting
        let r = seen.get(o); if (!r) seen.set(o, r = { o, v: -9, b: 0 });
        ims.push(r);
      });
    }
    const t0 = performance.now();
    // 인스턴스가 많은 메시(원거리 상자 2만여 개 등) 하나를 한 번에 훑으면 17 ms까지 걸려, 64개마다 시간을 보고 넘으면 다음 호출에서 이어 간다
    const scan = (r, i, v) => {
      const o = r.o, im = o.instanceMatrix, a = im.array, e = o.matrixWorld.elements;
      for (; i < o.count; i++) {
        if ((i & 63) === 63 && performance.now() - t0 > 4) { cur = { r, i, v }; return false; }
        const k = i * 16, x = a[k + 12], y = a[k + 13], z = a[k + 14], wx = e[0] * x + e[4] * y + e[8] * z + e[12], wz = e[2] * x + e[6] * y + e[10] * z + e[14];
        if (!inT && !coarse[at256(wx, wz)]) continue; // no ramp within 256 m: most of the country
        if (!a[k] && !a[k + 1] && !a[k + 2]) continue;
        if (segY(grid, wx, wz) != null || (inT && segY(inT.G, wx, wz) != null)) { for (let j = 0; j < 11; j++) a[k + j] = 0; if (im.version === v) im.needsUpdate = true, v++; else im.needsUpdate = true; }
      }
      cur = null; r.v = v; r.b = 0; return true;
    };
    if (cur && !scan(cur.r, cur.i, cur.v)) return;
    for (let c = 0; c < ims.length && ((c & 15) || performance.now() - t0 < 4); c++) {
      const r = ims[hi = (hi + 1) % ims.length];
      // 바뀌지 않았으면 그대로, 많이 바뀌는 중이면 멈출 때까지 기다렸다가 본다
      const ver = r.o.instanceMatrix.version, lv = r.v;
      if (ver === lv && !r.b) continue;
      const few = r.o.instanceMatrix.moved; // 손이나 차에 밀려 몇 개만 움직였으면 다시 훑지 않는다 (app-ext/prop-levels.js touch)
      if (few?.to === ver && few.from <= lv && !r.b) { r.v = ver; continue; }
      if (ver - lv > 3 && lv >= 0) { r.v = ver; r.b = 1; continue; }
      if (r.b && !full) continue;
      r.v = ver; r.b = 0;
      if (!scan(r, 0, ver)) return;
    }
  }
  // Hand-fitted mouths in road-structs.js keep their own walls: Mangwon, Jamsu, the paired Umyeon north ends
  const at = (p, x, z) => abs(p[0] - x) < .3 && abs(p[1] - z) < .3;
  const special = a => mangwon(a.tu.P[0]) || at(a.tu.P[0], 1864.8, 6372.3) ? Infinity : a.tu.P.some(p => at(p, 3019.2, 9305.9) || at(p, 3011.2, 9308.9)) && a.z < 9600 ? 130 : 0;
  const detail = THREE && scene ? createTunnelDetail({ THREE, scene, streamer }) : null;
  // The portals that can matter around Q. Picked again every 60 m, in the order of L.
  let close = [], cx = Infinity, cz = Infinity, cn = -1;
  const portalsBy = Q => {
    if (cn !== L.length || !(abs(Q.x - cx) < 60 && abs(Q.z - cz) < 60)) {
      cx = Q.x; cz = Q.z; cn = L.length;
      close = L.filter(a => abs(a.x - cx) < 70 + a.hw && abs(a.z - cz) < 70 + a.hw);
    }
    return close;
  };
  // Tunnels outside Seoul (korea-tunnels.js): the ones around the player join the same lists as those of Seoul, so entering,
  // the camera, lamps, lining and name plates all work the same. The floor follows the ground drawn at each mouth, as in
  // the chunk worker, and is set again when a finer terrain tile lands there.
  // The hillside is one sheet over the mouth. As long as it is lower than the vault it would stand in the lanes: that much of
  // it is opened, the same holes as over the ramps of Seoul. The made earth over the vault (road-structs.js) covers them.
  let recut = false; // the holes changed since the last mask
  const region = new Map(), REACH = 1100, VAULT = 7.2, OPEN = 60;
  const mouthCut = (tu, end, drawn) => {
    const n = tu.P.length, at = i => end ? n - 1 - i : i, line = [];
    let left = OPEN;
    for (let i = 1; i < n && left > 0; i++) {
      const a = tu.P[at(i - 1)], b = tu.P[at(i)], ya = tu.Y[at(i - 1)], yb = tu.Y[at(i)], l = hypot(b[0] - a[0], b[1] - a[1]), k = max(1, Math.ceil(l / 4));
      for (let j = 1; j <= k && left > 0; j++) {
        const x = a[0] + (b[0] - a[0]) * j / k, z = a[1] + (b[1] - a[1]) * j / k, g = drawn(x, z);
        if (!line.length) line.push([a[0] + (x - a[0]) * .3, a[1] + (z - a[1]) * .3]); // behind the sill
        line.push([x, z]); left -= l / k;
        if (g == null || g - ya - (yb - ya) * j / k > VAULT) left = 0;
      }
    }
    return line;
  };
  const openMouths = (e, drawn) => {
    const cuts = [0, 1].map(end => drawn(...e.tu.P.at(end ? -1 : 0)) == null ? [] : mouthCut(e.tu, end, drawn)), len = cuts.map(c => c.length).join();
    if (e.cut === len) return;
    e.cut = len; closeMouths(e);
    const from = pieces.length;
    for (const c of cuts) if (c.length > 1) addRamp(c, null, e.tu.w, 1);
    e.holes = pieces.slice(from); recut = true;
  };
  const closeMouths = e => { for (const p of e.holes || []) { const i = pieces.indexOf(p); if (i >= 0) pieces.splice(i, 1); } if (e.holes?.length) recut = true; e.holes = null; };
  function followRegion(P) {
    const near = streamer.korea?.tunnelsNear?.(P.x, P.z, REACH) || [];
    if (!near.length && !region.size || detail && !detail.ready) return;
    const drawn = (x, z) => streamer.groundReady?.(x, z) ? streamer.terrainHeightAt(x, z) : null;
    let changed = false;
    for (const [id, e] of region) if (e.tu !== inT && !near.includes(e.t)) {
      region.delete(id); changed = true; closeMouths(e);
      tunnels.splice(tunnels.indexOf(e.tu), 1); for (const a of e.ends) L.splice(L.indexOf(a), 1);
    }
    for (const t of near) {
      const e = region.get(t.id), ga = drawn(...t.P[0]), gb = drawn(...t.P.at(-1)), sig = [ga ?? t.ya, gb ?? t.yb];
      if (e && abs(e.sig[0] - sig[0]) < .05 && abs(e.sig[1] - sig[1]) < .05) { openMouths(e, drawn); continue; }
      const [Q, Y] = boreFloor(t, t.ya, t.yb, drawn);
      if (e) { // same line, new grade
        e.sig = sig; e.tu.Y = Y; e.tu.G = e.tu === inT ? toGrid(new Map(), e.tu.P, Y, e.tu.w * .5 + 2.5) : null;
        e.ends[0].y = Y[0]; e.ends[1].y = Y.at(-1); detail?.relevel(); e.cut = null; openMouths(e, drawn);
        continue;
      }
      const tu = { P: Q, Y, w: t.w + 1.2, w0: t.w, nm: t.nm, t: 2, kr: t.id }, A = mkP(Q[0], insidePoint(Q, false), t.w, Y[0], 2), B = mkP(Q.at(-1), insidePoint(Q, true), t.w, Y.at(-1), 2);
      A.o = B; B.o = A; A.nm = B.nm = t.nm; A.tu = B.tu = tu;
      const fresh = { t, tu, ends: [A, B], sig };
      tunnels.push(tu); L.push(A, B); region.set(t.id, fresh); changed = true; openMouths(fresh, drawn);
    }
    if (changed) { cn = -1; const all = [...region.values()]; detail?.add(all.flatMap(e => e.ends), all.map(e => e.tu)); }
  }
  // Railway tunnels outside Seoul (rail-bores/openings.js), entered on foot like an underpass. The ground in front of the
  // hill is taken away down to the floor. The list is given whole each time, the one the player is in stays as it is.
  const rails = new Map();
  function setRailBores(list) {
    const want = new Map(list.map(b => [b.id, b]));
    for (const [id, e] of rails) {
      const b = want.get(id);
      if (e.tu === inT || b?.sig === e.sig) {
        // around the player nothing is taken apart, but the floor takes the new grade once the far mouth is known
        if (b && b.sig !== e.sig && b.Y.length === e.tu.Y.length) { e.tu.Y = b.Y; e.tu.G = toGrid(new Map(), b.P, b.Y, b.w * .5 + 2.5); e.ends[0].y = b.Y[0]; e.ends[1].y = b.Y.at(-1); }
        want.delete(id); continue;
      }
      rails.delete(id); closeMouths(e);
      for (const [k, segs] of grid) { const left = segs.filter(s => s[7] !== e.tu); if (left.length < segs.length) left.length ? grid.set(k, left) : grid.delete(k); }
      tunnels.splice(tunnels.indexOf(e.tu), 1); for (const a of e.ends) L.splice(L.indexOf(a), 1);
      cn = -1;
    }
    for (const b of want.values()) {
      const tu = { P: b.P, Y: b.Y, w: b.w, nm: b.nm, t: 8, rail: 1, bare: true }, n = b.P.length - 1;
      const ends = [[0, 1], [n, n - 1]].map(([i, j]) => Object.assign(mkP(b.P[i], b.P[j], b.w, b.Y[i], 8), { tu, nm: b.nm, plain: true }));
      ends[0].o = ends[1]; ends[1].o = ends[0];
      const from = pieces.length;
      for (const [P, Y, w] of b.cuts) if (P.length > 1) addRamp(P, Y, w, 0, tu);
      rails.set(b.id, { tu, ends, sig: b.sig, holes: pieces.slice(from) });
      tunnels.push(tu); L.push(...ends); recut = true; cn = -1;
    }
  }
  // The lining is drawn, not solid: on foot the player is kept between the walls.
  function keepInside(P) {
    let best = Infinity, q = null;
    for (let i = 1; i < inT.P.length; i++) {
      const a = inT.P[i - 1], b = inT.P[i], dx = b[0] - a[0], dz = b[1] - a[1], u = max(0, min(1, ((P.x - a[0]) * dx + (P.z - a[1]) * dz) / (dx * dx + dz * dz || 1))), d = hypot(P.x - a[0] - dx * u, P.z - a[1] - dz * u);
      if (d < best) { best = d; q = [a[0] + dx * u, a[1] + dz * u]; }
    }
    const room = inT.w / 2 - .4;
    if (best > room && best < room + 2) { P.x = q[0] + (P.x - q[0]) * room / best; P.z = q[1] + (P.z - q[1]) * room / best; }
  }
  let cd = 0, tHole = 0, trip, firstMask = true, pend = [];
  const holes = streamer.holes, near = [];
  // 추적 카메라가 낮은 갱문을 관통하지 않도록 타깃부터 눈까지 검사한다.
  // 차가 출구를 지난 뒤에도 카메라가 나올 때까지 같은 터널을 추적한다.
  const pair = new Float64Array(4);
  let chase = null;
  function fitCamera(eye, target, sampleTerrainPair) {
    if (parking.camera(eye,target)) return;
    if (inT) chase = inT.t === 8 ? null : inT;
    if (!chase) {
      // 입구에서 한 프레임 만에 시점이 낮아지지 않게 진입 직전 8 m 동안 미리 내린다.
      if (approaching) {
        const a = approaching;
        const u = min(1, max(0, ((a.x - target.x) * a.ux + (a.z - target.z) * a.uz) / 8));
        pair[0] = eye.x; pair[1] = eye.z; pair[2] = a.x; pair[3] = a.z;
        sampleTerrainPair(pair);
        const floor = hook(eye.x, eye.z, pair[0]) + .8;
        const goal = max(floor, target.y + .25, min(a.y + 4.4, pair[1] - 1.2));
        eye.y -= max(0, eye.y - goal) * (1 - u * u * (3 - 2 * u));
      }
      return;
    }
    const { G, t } = chase;
    // The collision grid includes padding for a car. An orbiting camera in
    // that margin can see the mountainside through the tunnel wall.
    if(inT && t === 2 && chase.w0){
      const segs=G.get(key(floor(eye.x/CELL),floor(eye.z/CELL)));
      let best=Infinity,cx,cz;
      if(segs)for(const s of segs){
        const u=s[2]-s[0],v=s[3]-s[1],len=u*u+v*v;
        if(!len)continue;
        const f=((eye.x-s[0])*u+(eye.z-s[1])*v)/len;
        if(f<0||f>1)continue;
        const x=s[0]+f*u,z=s[1]+f*v,d=hypot(x-eye.x,z-eye.z);
        if(d<best){best=d;cx=x;cz=z;}
      }
      const reach=max(.7,chase.w0*.5-.74);
      if(best>reach&&best<Infinity){
        eye.x=cx+(eye.x-cx)*reach/best;
        eye.z=cz+(eye.z-cz)*reach/best;
      }
    }
    const endY = segY(G, eye.x, eye.z);
    if (!inT && (endY == null || abs(target.y - endY) > 6)) { chase = null; return; }
    let cap = eye.y;
    const dx = (eye.x - target.x) / 8, dz = (eye.z - target.z) / 8;
    for (let i = 1; i <= 8; i += 2) {
      const x = target.x + dx * i, z = target.z + dz * i;
      pair[0] = x; pair[1] = z; pair[2] = x + dx; pair[3] = z + dz;
      sampleTerrainPair(pair);
      for (let j = 0; j < 2; j++) {
        const y = segY(G, x + dx * j, z + dz * j);
        if (y == null) continue;
        // road-structs.js tube()의 천장과 등기구 여유
        let ceiling = y + min(t === 2 ? 6.1 : 4.9, max(2.9, pair[j] - y - .7)) - .5;
        if (mangwon(chase.P[0])) ceiling = Math.min(ceiling,y+2.66);
        // 열린 진입로 위에 별도의 지상 도로가 걸쳐 있는 낮은 입구도 있다.
        if (pair[j] < ceiling + .1)
          ceiling = max(y + 1.55, pair[j] - .1);
        cap = min(cap, target.y + (ceiling - target.y) * 8 / (i + j));
      }
    }
    eye.y = min(eye.y, max(cap, target.y, (endY ?? rampY(eye.x, eye.z, pair[1])) + 1.05));
  }
  // 차로 한쪽 끝에서 들어와 다른 쪽 끝으로 나오면 그 터널을 지난 것 (남산 1, 3호 혼잡통행료). 옆으로 벗어나거나 순간이동하면 아님
  const endNear = (P, Q) => [P[0], P.at(-1)].find(p => hypot(p[0] - Q.x, p[1] - Q.z) < 40);
  function passed(tu, Q) {
    const to = cameBy && tu.t === 2 && tu.nm && st.mode === 'drive' && endNear(tu.P, Q);
    if (to && to !== cameBy) { const from = cameBy; import('../traffic-ext/congestion-toll.js').then(m => m.passTunnel(tu.nm, from, to)).catch(() => {}); }
  }
  const api = {
    fitCamera, setRailBores,
    // The active height hook reports the pavement, even below a mountain.
    // Use the actual bore here, including the first metres below the portal.
    coveredAt(x,y,z) {
      if(parking.inside(x,y,z))return true;
      if (!inT) return false;
      const h=segY(inT.G,x,z);
      return h!=null && abs(y-h)<1.1 && (inT.t!==8 || streamer.terrainHeightAt?.(x,z)>h+3.3);
    },
    portals: L, ramps, tunnels, tolls, gantries: gants, get junctions() { return GJ; }, rampY, hook, hideProps, get inside() { return inT; }, detail,
    update(dt, P) {
      if (parking.update(st.mode === 'drive' ? st.car.pos : P)) recut = true;
      // 지형은 자료 도착과 순간이동 직후에도 갱신한다. 소품과 표지판은 기존 주기 유지.
      const full = (tHole -= dt) <= 0;
      if (holes && (pieces.length || recut) && (firstMask || recut || full || trip !== st.tpFrom)) {
        firstMask = recut = false; trip = st.tpFrom;
        near.length = 0;
        for (const p of pieces) {
          const dx = p.x - P.x, dz = p.z - P.z, d = dx * dx + dz * dz;
          if (d < 900 * 900) { p.d = d; near.push(p); }
        }
        near.sort((a, b) => a.d - b.d);
        holes.fill(0);
        for (let i = 0; i < near.length && i < NH; i++) {
          const p = near[i], j = i * 8;
          holes[j] = p.x; holes[j+1] = p.z; holes[j+2] = p.ux; holes[j+3] = p.uz;
          holes[j+4] = p.hl; holes[j+5] = p.hw;
        }
      }
      if (full) {
        tHole = .4;
        followRegion(st.mode === 'drive' ? st.car.pos : P);
        if (THREE && scene) {
          let want = [...L, ...tolls].filter(a => a.nm && a.t != 8 && (!detail || detail.ready) && (a.face !== false || !a.mate) && hypot(a.x - P.x, a.z - P.z) < 450).sort((a, b) => hypot(a.x - P.x, a.z - P.z) - hypot(b.x - P.x, b.z - P.z)).slice(0, 6);
          want = onePlate(want);
          for (let i = plates.length; i--;) if (!want.includes(plates[i].a)) {
            const m = plates[i].m; scene.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); plates.splice(i, 1);
          }
          // 캔버스 글자판은 한 프레임에 하나씩 만든다(한 번에 여러 장 그리면 끊김). 만들 것은 pend에 모으고 아래에서 하나씩
          pend = [];
          for (const a of want) if (!plates.some(p => p.a === a)) pend.push(() => { if (plates.some(p => p.a === a)) return; const m = a.toll ? mkToll(a) : mkPlates(a); scene.add(m); plates.push({ a, m }); });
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
      approaching = null;
      if (L.length) detail?.update(dt, st.mode === 'drive' ? st.car.pos : P, inT, L, tunnels, special);
      if (st.mode === 'fly' || traffic?.riding) return void (inT = null);
      const Q = st.mode === 'drive' ? st.car.pos : P;
      if (inT) {
        if (inT.rail && st.mode !== 'drive') keepInside(Q);
        // 끝이나 옆으로 벗어나면 (두 번 잇달아) 터널 밖
        if (segY(inT.G, Q.x, Q.z) == null && ++outN > 1) { passed(inT, Q); inT = null; }
        else if (segY(inT.G, Q.x, Q.z) != null) outN = 0;
        return;
      }
      // 나란한 터널은 입구 범위가 겹친다. 첫 번째가 아니라 차가 따라온 축을 고른다.
      let nearest = Infinity, choice = null, progress = 0;
      for (const a of portalsBy(Q)) {
        const dx = Q.x - a.x, dz = Q.z - a.z, s = dx * a.ux + dz * a.uz;
        if (s < -8 || s > 8 || Q.y > a.y + 3) continue;
        if (s < .2 && (st.mode !== 'drive' || a.t === 8 || Q.y < a.y - 3)) continue;
        const lateral = abs(dz * a.ux - dx * a.uz);
        if (lateral > a.hw) continue;
        if (a.t===8 && st.mode==='drive' && mangwonPath(a.tu.P[0])) continue;
        const score = lateral * lateral + .01 * s * s;
        if (score < nearest) { choice = a; nearest = score; progress = s; }
      }
      if (choice) {
        const a = choice, tu = a.tu;
        tu.G ||= toGrid(new Map(), tu.P, tu.Y, tu.w * .5 + 2.5);
        if (progress < .2) { approaching = a; cd = 0; return; }
        inT = tu; outN = 0; cameBy = st.mode === 'drive' ? endNear(tu.P, Q) : null;
        if (!cd) toast?.(a.nm || (a.tu.rail ? '철도 터널' : a.t == 8 ? '지하보도' : a.t == 4 ? '지하차도' : '터널'), 'tip');
        cd = 1;
        return;
      }
      cd = 0;
    },
  };
  if (typeof window != 'undefined' && window.__game) window.__game.tunnels = api; // 콘솔,점검용
  return api;
}
