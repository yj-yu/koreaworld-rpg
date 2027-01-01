// Walls, walkways, bed and water of the Cheonggyecheon channel as meshes (청계천 석축, 산책로, 바닥, 수면).
// Out of the game bundle: src/cheonggyecheon.js owns the levels and hands them over (cgcShape). Up close public/props-ext/cheonggye-stream.js dresses it.
const { max: Mx, min: Mn, abs: Ma } = Math;

// 색의 넷째 값은 표면 종류 / 12: 0 바깥 포장, 1 갓돌, 2 석축, 3 산책로, 4 둔덕, 5 바닥, 6 바위, 7 금속, 8 다듬은 돌. 석축의 빨강은 벽 높이 / 10, 초록은 좌안(북쪽)이면 1
const COL = { apron: [.3, .295, .28, 0], cap: [.45, .44, .42, 1], wall: [.4, .385, .36, 2], walk: [.36, .345, .32, 3], bank: [.16, .13, .08, 4], bed: [.1, .115, .11, 5] };
export default function build(THREE, C, parent, waterMat, night, time) {
  const { D, SILL, KERB, BED, bank: bk, edgeY, frame: nrm } = C, S = D.s, N = S.length, SEG = D.at ? 900 : 600, // the tributary is one part
     st = D.step, dep = D.depth, at0 = D.at || 0, wide = (i, q) => C.walk ? C.walk(i * st, q) : D.walk, green = (i, q) => D.gw ? C.sward(i * st, q) : 0, grp = new THREE.Group(); grp.name = at0 ? 'seongbukcheon' : 'cheonggyecheon';
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const flow = new THREE.MeshStandardMaterial({ color: 0x24332c, roughness: .1 });
  // 곧은 곳은 최대 20 m까지 한 칸으로 잇는다: 사이 표본이 모두 이은 선에서 가까울 때만(중심선과 폭 5 cm, 땅 12 cm)
  const val = (i, k) => k < 5 ? S[i][k] : edgeY(i, k > 7 ? -1 : 1, [0, 1, 3][(k - 5) % 3]), near = (a, b) => { for (let i = a + 1; i < b; i++) for (let k = 0; k < 11; k++) if (Ma(val(i, k) - val(a, k) - (val(b, k) - val(a, k)) * (i - a) / (b - a)) > (k < 5 || k % 3 != 1 ? .05 : .12) * (D.at ? 1.7 : 1)) return false; return true; };
  const stops = [SILL / st, SEG, 2 * SEG, ...[...(D.mouth || []), ...C.gaps, ...(D.at ? D.street.open.flat() : [])].flatMap(([a, b]) => [Math.floor(a / st), Mn(N - 1, Math.ceil(b / st))])].sort((a, b) => a - b), keep = [0]; for (let i = 0; i < N - 1;) { let b = Mn(N - 1, i + 4); const stop = stops.find(v => v > i && v < b); if (stop) b = stop; while (b > i + 1 && !near(i, b)) b--; keep.push(i = b); }
  const part = (I, strips, m, name, order) => {
    const n = I.length, ends = strips.flatMap(f => (f.holes || []).flatMap(([a, b]) => [[Math.floor(a / st), a / st], [b / st, Math.ceil(b / st)]]).filter(([u, v]) => v - u > .01 && v <= N - 1 && Math.floor(u) >= I[0] && Math.floor(u) < I[n - 1]).map(e => [f, ...e])), size = n * strips.length + ends.length * 2; // the wall goes on to the very corner of the mouth, between two samples
    const pos = new Float32Array(size * 6), uv = new Float32Array(size * 4), col = new Uint8Array(size * 8), idx = []; let o = 0;
    const put = (s, [off, y, v, c], [x, z], [nx, nz]) => { pos.set([x + nx * off, y, z + nz * off], o * 3); uv.set([at0 + s * st, v], o * 2); col.set([c[0] * 255, c[1] * 255, c[2] * 255, c[3] * 20], o * 4); o++; };
    for (const f of strips) {
      for (let k = 0; k < n; k++) for (const q of f(I[k])) put(I[k], q, S[I[k]], nrm(I[k]));
      for (let k = 0, a = o - n * 2; k < n - 1; k++, a += 2) if (!f.open?.(I[k])) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const own = idx.length; for (const [f, u, v] of ends) { const a = o; for (const s of [u, v]) { const i = Mn(N - 2, Math.floor(s)), t = s - i, L = (p, q) => p.map((e, k) => e + (q[k] - e) * t), A = f(i), E = f(i + 1); for (const k of [0, 1]) put(s, [...L(A[k].slice(0, 3), E[k]), L(A[k][3], E[k][3])], L(S[i].slice(0, 2), S[i + 1]), L(nrm(i), nrm(i + 1))); } idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.setIndex(idx);
    g.computeVertexNormals(); { const f = g.attributes.normal, b = new Int8Array(f.count * 4); for (let k = 0; k < f.count; k++) for (let c = 0; c < 3; c++) b[k * 4 + c] = f.array[k * 3 + c] * 127; g.setAttribute('normal', new THREE.BufferAttribute(b, 4, true)); } g.computeBoundingSphere(); if (m === waterMat) { g.deleteAttribute('uv'); g.deleteAttribute('color'); } // 호수 셰이더는 uv를 물가 깊이로 읽는다
    const mesh = new THREE.Mesh(g, m); mesh.name = name; mesh.renderOrder = order; mesh.receiveShadow = true; mesh.userData.reach = 5000; if (at0) mesh.userData.lay = { n, I, strips: strips.map(f => ({ open: f.open && I.map(k => f.open(k)) })), ends: idx.slice(own) }; grp.add(mesh); // brook-mesh.js picks its own triangles
  };
  const base = i => S[i][4] - dep, strips = [], wet = [], tint = (c, r, g) => [r, g, c[2], c[3]];
  for (const sg of [1, -1]) {
    const c = sg > 0 ? 2 : 3, w = bk[c - 2], wk = i => wide(i, c - 2), gw = i => wk(i) + green(i, c - 2), hw = i => S[i][c], top = i => edgeY(i, sg), two = (a, b) => sg > 0 ? [a, b] : [b, a]; // 감김 방향 맞춤: 바깥에서 안쪽으로
    const mouth = (D.mouth || []).filter(m => m[2] === sg), under = D.at ? D.street.open[c - 2] : []; // the wall is open where a tributary runs in. Seongbukcheon: no coping under a bridge, it would stand out of the road
    const add = (f, wall, holes = mouth) => { const g = i => two(...f(i)); if (wall && holes.length) { g.holes = holes; g.open = i => holes.some(([a, b]) => i >= Math.floor(a / st) && i < Math.ceil(b / st)); } strips.push(g); }, top0 = [...mouth, ...under];
    for (const [a, p, b, q] of [[15, 3, 4, 1], [4, 1, 0, 0]]) { const up = b ? -.04 : .08; add(i => [[sg * (hw(i) + a), edgeY(i, sg, p) + up, a, COL.apron], [sg * (hw(i) + b), edgeY(i, sg, q) + up, b, COL.apron]], 1); } // 벽 옆 보도 4 m는 땅 위, 차도 아래. 그 밖은 구멍만 메운다
    add(i => [[sg * (hw(i) + .5), top(i) + .25, .5, COL.cap], [sg * (hw(i) - .06), top(i) + .25, -.06, COL.cap]], 1, top0);           // 벽 위 갓돌
    add(i => [[sg * (hw(i) + .5), top(i) - .3, .8, COL.cap], [sg * (hw(i) + .5), top(i) + .25, .5, COL.cap]], 1, top0);               // 갓돌 바깥 면
    add(i => { const c = tint(COL.wall, Mn(1, (top(i) - base(i) - .15) / 10), sg > 0 ? 0 : 1); return [[sg * (hw(i) - .06), top(i) + .25, top(i) - base(i) - .15, c], [sg * hw(i), base(i) + .4, 0, c]]; }, 1, top0);
    if (under.length) { const rest = [...mouth]; let s = -1; for (const [a, b] of under) { if (a > s) rest.push([Mx(0, s), a]); s = b; } rest.push([s, 1e9]); add(i => { const y = top(i) - .35, c = tint(COL.wall, Mn(1, (y - base(i) + .4) / 10), sg > 0 ? 0 : 1); return [[sg * (hw(i) - .06), y, y - base(i) - .4, c], [sg * hw(i), base(i) + .4, 0, c]]; }, 1, rest); } // 석축 벽
    const gap = C.gaps.filter(m => m[2] === sg), dry = f => add(f, gap.length, gap); // the path and the bank stop where a tributary runs in
    const floor = D.at && sg > 0 ? tint(COL.walk, COL.walk[0], 0) : COL.walk; // no green: the west bank (sg 1, the stream runs south) with the red path
    dry(i => [[sg * hw(i), base(i) + .4, 0, floor], [sg * (hw(i) - wk(i)), base(i) + .4, wk(i), floor]]);                    // 산책로
    if (D.gw) dry(i => [[sg * (hw(i) - wk(i)), base(i) + KERB + .02, 0, COL.bank], [sg * (hw(i) - gw(i)), base(i) + KERB + .02, .02, COL.bank]]); // 길과 물가 사이 풀밭
    dry(i => [[sg * (hw(i) - gw(i)), base(i) + (i * st < SILL ? .4 : KERB + .02), 0, COL.bank], [sg * (hw(i) - gw(i) - w[i]), base(i) + BED, 1, COL.bank]]); // 물가 둔덕
  }
  const wl = i => S[i][2] - wide(i, 0) - green(i, 0), wr = i => S[i][3] - wide(i, 1) - green(i, 1);
  strips.push(i => [[wl(i), base(i) + BED, wl(i), COL.bed], [-wr(i), base(i) + BED, -wr(i), COL.bed]]); // 물 바닥
  // 수면: 색에 물 깊이와 양쪽 벽까지의 거리를 담는다(깊이 + 0.4 m, 폭 / 25)
  const at = (i, off, d) => [off, base(i) + .12, off, [d + .4, S[i][2] / 25, S[i][3] / 25, 0]];
  wet.push(i => [at(i, wl(i), .12 - KERB), at(i, wl(i) - bk[0][i], .32)], i => [at(i, wl(i) - bk[0][i], .32), at(i, bk[1][i] - wr(i), .32)], i => [at(i, bk[1][i] - wr(i), .32), at(i, -wr(i), .12 - KERB)]);
  if (!D.at && C.gaps.length) { // there the bed and the water go on to the line of the wall
    const [[a, b, sg]] = C.gaps, shut = i => i < Math.floor(a / st) || i >= Math.ceil(b / st), edge = i => sg > 0 ? [S[i][2], wl(i) - bk[0][i]] : [bk[1][i] - wr(i), -S[i][3]];
    const bed = i => edge(i).map(o => [o, base(i) + BED, o, COL.bed]), top = i => edge(i).map(o => at(i, o, .32)); bed.open = top.open = shut; strips.push(bed); wet[sg > 0 ? 0 : 2].open = i => !shut(i); wet.push(top);
  }
  const cut = (a, b) => keep.filter(i => i >= a && i <= b), sill = Mx(0, Mn(N - 1, SILL / st));
  for (let s0 = 0; s0 < N - 1; s0 += SEG) part(cut(s0, Mn(N - 1, s0 + SEG)), strips, mat, 'cgc-stone', 0);
  if (sill) part(cut(0, sill), wet, waterMat, 'cgc-water', 1);
  for (let s0 = sill | 0; s0 < N - 1; s0 = s0 === sill ? SEG : s0 + SEG) part(cut(s0, Mn(N - 1, s0 === sill ? SEG : s0 + SEG)), wet, flow, 'cgc-flow-water', 0);
  grp.userData.cgc = { ...C, at: at0, night, time, mat, flow };
  parent.add(grp);
  let disposed = false;
  return { group: grp, dispose() { if (disposed) return; disposed = true; grp.removeFromParent(); grp.traverse(o => o.geometry?.dispose()); mat.dispose(); flow.dispose(); } };
}
