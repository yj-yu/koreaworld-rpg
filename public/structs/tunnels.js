// 터널,지하차도 (Vite 번들 밖 모듈, src/lazy-entry.js가 URL로 부른다)
// 데이터: public/data/road-structures.bin (scripts/build-road-structures.mjs)
//   type 2 산악 터널, type 4 지하차도 덮인 구간 (전체 경로, y = 노면), type 3 지하차도 진입로(판 노면 높이), type 5 지형 구멍 자리
//   끝의 이름 부록: Overture 구간 이름 규칙에 실린 실제 터널,지하차도 이름 (없는 곳은 이름판 없음)
// 하는 일
// 1) 통과: 입구로 들어가면 그 터널 안에 있는 동안 땅 높이를 터널 노면으로 (워커가 터널 속을 그린다), 끝이나 옆으로 벗어나면 풀림
// 2) 진입로: 판 자리의 땅 높이를 노면 높이로 (streamer.setHeightHook), 가까운 진입로 위 지형은 셰이더에서 구멍 (streamer.holes, 16개)
// 3) 이름판: 가까운 입구 6곳에 이름판(캔버스 글자)
const { hypot, sin, cos, atan2, abs, min, max, floor } = Math;
const CELL = 32, NH = 16;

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
  const plates = [];
  fetch(assetUrl('data/road-structures.bin')).then(r => r.ok ? r.arrayBuffer() : null).then(b => {
    if (!b) return;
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
    for (const { t, w, P, Y, nm } of items) {
      if (t == 2 || t == 4) {
        const A = mkP(P[0], P[1], w, Y[0], t), B = mkP(P.at(-1), P.at(-2), w, Y.at(-1), t);
        A.o = B; B.o = A; A.nm = B.nm = nm; L.push(A, B);
        tunnels.push(A.tu = B.tu = { P, Y, w: t == 2 ? w + 1.2 : w + .5, nm, t });
      } else if (t == 3) { ramps.push({ P, Y, w }); addRamp(P, Y, w); }
      else if (t == 5) addRamp(P, null, w - .6, 1);
    }
    streamer.setHeightHook?.(hook);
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
  // 진입로 안에 놓인 소품(가로등, 볼라드, 가로수 덮개 등) 숨기기: 인스턴스 위치가 진입로 노면 안이면 크기 0
  // 행렬이 바뀐 메시만 다시 보고, 매 프레임 움직이는 메시(차량, 보행자: 0.4 초 사이 버전이 여러 번 오름)는 멈출 때까지 건너뛴다
  const seen = new WeakMap();
  // 인스턴스 메시 목록은 0.4 초마다 새로 모으고, 버전 확인은 매 프레임 (소품이 다시 놓인 그 프레임에 숨김)
  let ims = [];
  function hideProps(full) {
    if (!scene || !grid.size && !inT) return;
    if (full) { ims = []; scene.traverse(o => { if (o.isInstancedMesh) ims.push(o); }); }
    for (const o of ims) {
      // 바뀌지 않았으면 그대로, 많이 바뀌는 중이면 멈출 때까지 기다렸다가 본다
      const im = o.instanceMatrix, last = seen.get(o) ?? [-9, 0];
      if (im.version === last[0] && !last[1]) continue;
      if (im.version - last[0] > 3 && last[0] >= 0) { seen.set(o, [im.version, 1]); continue; }
      if (last[1] && !full) continue;
      seen.set(o, [im.version, 0]);
      const a = im.array, e = o.matrixWorld.elements;
      let n = 0;
      for (let i = 0; i < o.count; i++) {
        const k = i * 16, x = a[k + 12], y = a[k + 13], z = a[k + 14], wx = e[0] * x + e[4] * y + e[8] * z + e[12], wz = e[2] * x + e[6] * y + e[10] * z + e[14];
        if (!a[k] && !a[k + 1] && !a[k + 2]) continue;
        if (rampY(wx, wz, Infinity) < Infinity || (inT && segY(inT.G, wx, wz) != null)) { for (let j = 0; j < 11; j++) a[k + j] = 0; n++; }
      }
      if (n) { im.needsUpdate = true; seen.set(o, [im.version, 0]); }
    }
  }
  let cd = 0, tHole = 0;
  const holes = streamer.holes;
  const api = {
    portals: L, ramps, tunnels, rampY, hook, hideProps, get inside() { return inT; },
    update(dt, P) {
      // 가까운 진입로 지형 구멍과 이름판 (0.4 초마다)
      if ((tHole -= dt) <= 0) {
        tHole = .4;
        if (holes && pieces.length) {
          const near = pieces.map(p => [hypot(p.x - P.x, p.z - P.z), p]).filter(a => a[0] < 900).sort((a, b) => a[0] - b[0]).slice(0, NH);
          holes.fill(0);
          near.forEach(([, p], i) => holes.set([p.x, p.z, p.ux, p.uz, p.hl, p.hw, 0, 0], i * 8));
        }
        hideProps(1);
        if (THREE && scene) {
          const want = L.filter(a => a.nm && hypot(a.x - P.x, a.z - P.z) < 450).sort((a, b) => hypot(a.x - P.x, a.z - P.z) - hypot(b.x - P.x, b.z - P.z)).slice(0, 6);
          for (let i = plates.length; i--;) if (!want.includes(plates[i].a)) {
            const m = plates[i].m; scene.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); plates.splice(i, 1);
          }
          for (const a of want) if (!plates.some(p => p.a === a)) { const m = mkPlate(a); scene.add(m); plates.push({ a, m }); }
        }
      }
      hideProps();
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
        if (!cd) toast?.(a.nm || (a.t == 4 ? '지하차도' : '터널'));
        cd = 1;
        return;
      }
      cd = 0;
    },
  };
  if (typeof window != 'undefined' && window.__game) window.__game.tunnels = api; // 콘솔,점검용
  return api;
}
