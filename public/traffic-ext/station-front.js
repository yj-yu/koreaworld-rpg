// 소방서 차고 앞면 (번들 밖 모듈, dispatch.js가 부른다): 플레이어 가까이 있는 실제 소방서와 119안전센터 자리의 건물 벽에
// 빨간 셔터 두 칸(좁은 벽은 한 칸)과 이름 간판을 붙인다. 소방차가 드나들 때 셔터가 올라간다.
// 자리와 이름은 실제(data/seoul-bases.json, 서울 밖은 data/bases), 건물 어느 벽이 차고인지와 생김새는 추정한 일반형이다(estimated). 휘장과 로고는 넣지 않는다.
// Draw call: 앞면 하나에 1. 한꺼번에 SHOW곳까지만 세운다.
//   const F = createStationFronts({ THREE, scene, coll, ground, night }, { bases: () => [...], front: base => [[길, s, d], ...], at: (길, s) => [x, z] })
//   F.frame(dt, px, pz)          F.gate(base) -> null | { x, z, nx, nz, open, want }   x, z: 문 앞 벽 자리, nx nz: 벽에서 길 쪽, open 0 ~ 1, want를 now + 초로 적으면 연다
//   siteOf(base, spots, hits, wall) -> 벽 자리 고르기 (시험에서 따로 부른다)
const { min, max, abs, hypot, floor, atan2 } = Math;
const SHOW = 2, NEAR = 520, GONE = 600;  // 세우는 수, 세우는 거리와 치우는 거리(m)
const BAY = 4.2, POST = .5, HIGH = 4.1, TOP = 5.5, OUT = 1.5, SINK = 1; // 문 너비, 기둥, 문 높이, 앞면 높이, 벽에서 나온 깊이, 땅 밑으로 내린 깊이(m)
const widthOf = n => n * BAY + (n + 1) * POST;

/** 소방서 자리 가까운 벽 가운데 길을 보는 벽 하나. spots: 길 자리 [x, z][], wall(x, z) -> 그 점이 든 건물의 pts | null, hits(x, z, r) -> 건물에 닿나 */
export function siteOf(b, spots, hits, wall) {
  const seen = new Set(), polys = []; let best = null;
  for (let r = 0; r <= 21; r += 3) for (let k = 0, n = r ? r * 2 : 1; k < n; k++) {
    const a = k / n * Math.PI * 2, P = wall(b.x + Math.cos(a) * r, b.z + Math.sin(a) * r);
    if (P && !seen.has(P)) { seen.add(P); polys.push([P, r]); }
  }
  for (const [P, off] of polys) for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) {
    const ax = P[j * 2], az = P[j * 2 + 1], ex = P[i * 2] - ax, ez = P[i * 2 + 1] - az, L = hypot(ex, ez), bays = L > widthOf(2) + .3 ? 2 : 1, w = widthOf(bays);
    if (L < w + .2) continue;
    const ux = ex / L, uz = ez / L;
    for (const [rx, rz] of spots) {
      const s = min(L - w / 2 - .1, max(w / 2 + .1, (rx - ax) * ux + (rz - az) * uz)), x = ax + ux * s, z = az + uz * s;
      let nx = -uz, nz = ux; if ((rx - x) * nx + (rz - z) * nz < 0) { nx = -nx; nz = -nz; }
      const d = hypot(rx - x, rz - z), face = ((rx - x) * nx + (rz - z) * nz) / d;
      if (d < 6 || d > 38 || face < .7) continue;
      const cost = off * 1.5 + d * .6 + (1 - face) * 20 - bays * 3;
      if (best && cost >= best.cost) continue;
      // 문 앞이 트여 있어야 한다: 앞면 전체의 바로 앞과, 길까지 차 한 대 너비
      let clear = !hits(x + nx * 2.2 + ux * (w / 2 - 1), z + nz * 2.2 + uz * (w / 2 - 1), 1.2) && !hits(x + nx * 2.2 - ux * (w / 2 - 1), z + nz * 2.2 - uz * (w / 2 - 1), 1.2);
      for (let t = 2; clear && t < d; t += 1.5) clear = !hits(x + (rx - x) * t / d, z + (rz - z) * t / d, 1.5);
      if (clear) best = { cost, x, z, nx, nz, bays, w, d };
    }
  }
  return best;
}

/** 앞면 모양: 벽 가운데가 원점, +z 길 쪽. 문 꼭짓점은 doors에 [칸, 처음 높이]로 적어 두고 높이만 바꾼다 */
export function frontShape(bays) {
  const p = [], q = [], c = [], t = [], idx = [], doors = [], W = widthOf(bays);
  const WALL = [.72, .71, .68], TRIM = [.5, .5, .49], RED = [.46, .035, .025], DARK = [.022, .024, .027], GLASS = [.05, .07, .09];
  const quad = (v, n, col, uv = null, bay = -1) => { const o = p.length / 3; v.forEach((a, i) => { p.push(...a); q.push(...n); c.push(...col); t.push(...(uv ? uv[i] : [.002, .004])); if (bay >= 0) doors.push([o + i, bay, a[1]]); }); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const face = (x0, x1, y0, y1, z, col, uv, bay) => quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, 1], col, uv, bay);
  const box = (x0, x1, y0, y1, z0, z1, col) => {
    face(x0, x1, y0, y1, z1, col);
    quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], col); quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], col);
    quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], col); quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], col);
  };
  for (let i = 0; i <= bays; i++) { const x = -W / 2 + i * (BAY + POST); box(x, x + POST, -SINK, HIGH, 0, OUT, WALL); box(x - .02, x + POST + .02, -SINK, .7, 0, OUT + .03, TRIM); }
  box(-W / 2, W / 2, HIGH, TOP, 0, OUT, WALL);
  box(-W / 2 - .06, W / 2 + .06, TOP, TOP + .14, 0, OUT + .08, TRIM); box(-W / 2, W / 2, HIGH, HIGH + .16, OUT, OUT + .04, RED);
  const sw = min(W - .6, 8.4), sh = sw / 8; // 간판 그림은 8:1
  face(-sw / 2, sw / 2, HIGH + .23, HIGH + .23 + sh, OUT + .03, [1, 1, 1], [[0, .125], [1, .125], [1, 1], [0, 1]]);
  for (let i = 0; i < bays; i++) {
    const x0 = -W / 2 + POST + i * (BAY + POST), x1 = x0 + BAY, n = 14, h = (HIGH + .5) / n;
    face(x0, x1, -SINK, HIGH, OUT - .36, DARK); // 안은 어둡게. 뒤에 남는 가게 앞 차양과 화분을 가린다
    for (let k = 0; k < n; k++) { // 셔터: 가로 살마다 밝은 면과 어두운 홈
      const y = -.5 + k * h, col = k === 8 ? GLASS : RED;
      face(x0, x1, y, y + h * .86, OUT - .2, col, null, i); face(x0, x1, y + h * .86, y + h, OUT - .22, col.map(v => v * .45), null, i);
    }
  }
  return { p, q, c, t, idx, doors, W };
}

export function createStationFronts({ THREE, scene, coll, ground, night }, { bases, front, at }) {
  const shown = new Map(), keep = globalThis.__koopGates = { spots: [], version: 0 }, none = new Map(), probe = { x: 0, z: 0 }; let wait = 0, clock = 0;
  const hits = (x, z, r) => { probe.x = x; probe.z = z; return coll.hits(probe, r, null); };
  const wall = (x, z) => { probe.x = x; probe.z = z; if (!coll.hits(probe, .05, null)) return null; return coll.push(probe, .05)?.b?.pts || null; };
  function sign(name) {
    const make = lit => {
      const cv = document.createElement('canvas'); cv.width = 768; cv.height = 110; const g = cv.getContext('2d'); g.scale(.75, .75);
      g.fillStyle = lit ? '#000' : '#fff'; g.fillRect(0, 0, 1024, 147); // 맨 아랫줄은 간판이 아닌 면이 읽는 흰 칸
      g.fillStyle = lit ? '#b9b2a2' : '#f4f3ee'; g.fillRect(0, 0, 1024, 128);
      const m = /^(.*?)(119)(.*)$/.exec(name), parts = m ? [[m[1], '#22252b'], [m[2], '#d2261c'], [m[3], '#22252b']] : [[name, '#22252b']];
      let size = 92; const wide = () => { g.font = `800 ${size}px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif`; return parts.reduce((a, [s]) => a + g.measureText(s).width, 0); };
      while (wide() > 960 && size > 40) size -= 4;
      let x = 512 - wide() / 2; g.textBaseline = 'middle';
      for (const [s, col] of parts) { g.fillStyle = lit && col === '#22252b' ? '#000' : col; // 밤에는 판이 안에서 빛나고 글자는 어둡게 남는다
        g.fillText(s, x, 68); x += g.measureText(s).width; }
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
    };
    return [make(false), make(true)];
  }
  function build(b, S) {
    const G = frontShape(S.bays), geo = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
    geo.setAttribute('position', F(G.p, 3)); geo.setAttribute('normal', F(G.q, 3)); geo.setAttribute('color', F(G.c, 3)); geo.setAttribute('uv', F(G.t, 2)); geo.setIndex(G.idx);
    const [map, glow] = sign(b.name), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: 0, map, emissive: 0xffffff, emissiveMap: glow, emissiveIntensity: 0 });
    const mesh = new THREE.Mesh(geo, mat), y = ground(S.x + S.nx * 1.5, S.z + S.nz * 1.5);
    mesh.name = 'station-front'; mesh.position.set(S.x, y, S.z); mesh.rotation.y = atan2(S.nx, S.nz); mesh.receiveShadow = true; scene.add(mesh);
    // 차는 길에서 가까운 칸 하나로 드나든다
    const bay = S.bays - 1, off = -G.W / 2 + POST + BAY / 2 + bay * (BAY + POST);
    const solid = body(S, y); coll.addExtra?.(solid);
    shown.set(b, { b, S, mesh, doors: G.doors.filter(d => d[1] === bay), gate: { x: S.x + S.nz * off, z: S.z - S.nx * off, nx: S.nx, nz: S.nz, open: 0, want: 0 }, was: 0, drop() { coll.removeExtra?.(solid); scene.remove(mesh); geo.dispose(); mat.dispose(); map.dispose(); glow.dispose(); } });
  }
  // 차가 드나드는 앞마당에는 울타리, 볼라드, 거치대를 놓지 않는다 (src/props/prop-kit.js facilityAvoid)
  function keepClear() {
    keep.spots = []; keep.version++;
    for (const { S } of shown.values()) for (let t = OUT; t < S.d + 1; t += 1.5) for (let s = -S.w / 2 - 1; s <= S.w / 2 + 1; s += 1.5) keep.spots.push({ x: S.x + S.nx * t + S.nz * s, z: S.z + S.nz * t - S.nx * s, r: 1.2 });
  }
  function body(S, y) {
    const h = S.w / 2, pts = [[-h, 0], [h, 0], [h, OUT], [-h, OUT]].flatMap(([s, t]) => [S.x + S.nx * t + S.nz * s, S.z + S.nz * t - S.nx * s]), X = pts.filter((_, i) => !(i & 1)), Z = pts.filter((_, i) => i & 1);
    return [{ pts, x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), top: y + TOP }];
  }
  function look(px, pz) {
    for (const [b, f] of shown) if (hypot(b.x - px, b.z - pz) > GONE) { f.drop(); shown.delete(b); keepClear(); }
    // In fast low flight (globalThis.__koopRush, over 90 m/s) no new front is built: one build held a frame 56 ms at 1000 km/h, for a door seen for a moment.
    if (shown.size >= SHOW || globalThis.__koopRush) return;
    let pick = null, bd = NEAR;
    for (const b of bases()) { const d = hypot(b.x - px, b.z - pz); if (d < bd && !shown.has(b) && !(none.get(b) > clock)) { bd = d; pick = b; } }
    if (!pick) return;
    const spots = front(pick).filter(f => f[2] < 48).map(f => at(f[0], f[1])), S = spots.length && siteOf(pick, spots, hits, wall);
    if (S) { build(pick, S); keepClear(); } else none.set(pick, clock + 8); // 건물이나 길(서울 밖은 늦게 온다)이 아직 안 왔을 수 있다
  }
  return {
    shown, gate: b => shown.get(b)?.gate || null,
    frame(dt, now, px, pz) {
      clock = now;
      if ((wait -= dt) < 0) { wait = .6; look(px, pz); }
      for (const f of shown.values()) {
        const g = f.gate; f.mesh.material.emissiveIntensity = (night?.() || 0) * .9;
        g.open = min(1, max(0, g.open + (g.want > now ? dt / 1.8 : -dt / 2.6)));
        if (g.open === f.was) continue; f.was = g.open;
        const P = f.mesh.geometry.attributes.position; for (const [i, , y] of f.doors) P.array[i * 3 + 1] = min(HIGH, max(y, -.5 + g.open * (HIGH + .4))); P.needsUpdate = true;
      }
    },
    dispose() { for (const f of shown.values()) f.drop(); shown.clear(); keepClear(); },
  };
}
