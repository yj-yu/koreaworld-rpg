// Walls, walkways, bed and water of the Cheonggyecheon channel as meshes (청계천 석축, 산책로, 바닥, 수면).
// Out of the game bundle: src/cheonggyecheon.js owns the levels and hands them over (cgcShape). Up close public/props-ext/cheonggye-stream.js dresses it.
const { max: Mx, min: Mn, abs: Ma } = Math;

// 색의 넷째 값은 표면 종류 / 12: 0 바깥 포장, 1 갓돌, 2 석축, 3 산책로, 4 둔덕, 5 바닥, 6 바위, 7 금속, 8 다듬은 돌. 석축의 빨강은 벽 높이 / 10, 초록은 좌안(북쪽)이면 1
const COL = { apron: [.3, .295, .28, 0], cap: [.45, .44, .42, 1], wall: [.4, .385, .36, 2], walk: [.36, .345, .32, 3], bank: [.16, .13, .08, 4], bed: [.1, .115, .11, 5] };
export default function build(THREE, C, parent, waterMat, night, time) {
  const { D, SILL, KERB, BED, bank: bk, edgeY, frame: nrm } = C, S = D.s, N = S.length, SEG = 600, st = D.step, dep = D.depth, wk = D.walk, grp = new THREE.Group(); grp.name = 'cheonggyecheon';
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const flow = new THREE.MeshStandardMaterial({ color: 0x24332c, roughness: .1 });
  // 곧은 곳은 최대 20 m까지 한 칸으로 잇는다: 사이 표본이 모두 이은 선에서 가까울 때만(중심선과 폭 5 cm, 땅 12 cm)
  const val = (i, k) => k < 5 ? S[i][k] : edgeY(i, k > 7 ? -1 : 1, [0, 1, 3][(k - 5) % 3]), near = (a, b) => { for (let i = a + 1; i < b; i++) for (let k = 0; k < 11; k++) if (Ma(val(i, k) - val(a, k) - (val(b, k) - val(a, k)) * (i - a) / (b - a)) > (k < 5 || k % 3 != 1 ? .05 : .12)) return false; return true; };
  const keep = [0]; for (let i = 0; i < N - 1;) { let b = Mn(N - 1, i + 4); const stop = [SILL / st, SEG, 2 * SEG].find(v => v > i && v < b); if (stop) b = stop; while (b > i + 1 && !near(i, b)) b--; keep.push(i = b); }
  const part = (I, strips, m, name, order) => {
    const n = I.length, pos = new Float32Array(n * strips.length * 6), uv = new Float32Array(n * strips.length * 4), col = new Uint8Array(n * strips.length * 8), idx = []; let o = 0;
    for (const f of strips) {
      for (let k = 0; k < n; k++) for (const [off, y, v, c] of f(I[k])) { const [nx, nz] = nrm(I[k]), P = S[I[k]]; pos.set([P[0] + nx * off, y, P[1] + nz * off], o * 3); uv.set([I[k] * st, v], o * 2); col.set([c[0] * 255, c[1] * 255, c[2] * 255, c[3] * 20], o * 4); o++; }
      for (let k = 0, a = o - n * 2; k < n - 1; k++, a += 2) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.setIndex(idx);
    g.computeVertexNormals(); { const f = g.attributes.normal, b = new Int8Array(f.count * 4); for (let k = 0; k < f.count; k++) for (let c = 0; c < 3; c++) b[k * 4 + c] = f.array[k * 3 + c] * 127; g.setAttribute('normal', new THREE.BufferAttribute(b, 4, true)); } g.computeBoundingSphere(); if (m === waterMat) { g.deleteAttribute('uv'); g.deleteAttribute('color'); } // 호수 셰이더는 uv를 물가 깊이로 읽는다
    const mesh = new THREE.Mesh(g, m); mesh.name = name; mesh.renderOrder = order; mesh.receiveShadow = true; mesh.userData.reach = 5000; grp.add(mesh);
  };
  const base = i => S[i][4] - dep, strips = [], wet = [], tint = (c, r, g) => [r, g, c[2], c[3]];
  for (const sg of [1, -1]) {
    const c = sg > 0 ? 2 : 3, w = bk[c - 2], hw = i => S[i][c], top = i => edgeY(i, sg), two = (a, b) => sg > 0 ? [a, b] : [b, a]; // 감김 방향 맞춤: 바깥에서 안쪽으로
    const add = f => strips.push(i => two(...f(i)));
    for (const [a, p, b, q] of [[15, 3, 4, 1], [4, 1, 0, 0]]) { const up = b ? -.04 : .08; add(i => [[sg * (hw(i) + a), edgeY(i, sg, p) + up, a, COL.apron], [sg * (hw(i) + b), edgeY(i, sg, q) + up, b, COL.apron]]); } // 벽 옆 보도 4 m는 땅 위, 차도 아래. 그 밖은 구멍만 메운다
    add(i => [[sg * (hw(i) + .5), top(i) + .25, .5, COL.cap], [sg * (hw(i) - .06), top(i) + .25, -.06, COL.cap]]);           // 벽 위 갓돌
    add(i => [[sg * (hw(i) + .5), top(i) - .3, .8, COL.cap], [sg * (hw(i) + .5), top(i) + .25, .5, COL.cap]]);               // 갓돌 바깥 면
    add(i => { const c = tint(COL.wall, Mn(1, (top(i) - base(i) - .15) / 10), sg > 0 ? 0 : 1); return [[sg * (hw(i) - .06), top(i) + .25, top(i) - base(i) - .15, c], [sg * hw(i), base(i) + .4, 0, c]]; }); // 석축 벽
    add(i => [[sg * hw(i), base(i) + .4, 0, COL.walk], [sg * (hw(i) - wk), base(i) + .4, wk, COL.walk]]);                    // 산책로
    add(i => [[sg * (hw(i) - wk), base(i) + (i * st < SILL ? .4 : KERB + .02), 0, COL.bank], [sg * (hw(i) - wk - w[i]), base(i) + BED, 1, COL.bank]]); // 물가 둔덕
  }
  strips.push(i => [[S[i][2] - wk, base(i) + BED, S[i][2] - wk, COL.bed], [-(S[i][3] - wk), base(i) + BED, wk - S[i][3], COL.bed]]); // 물 바닥
  // 수면: 색에 물 깊이와 양쪽 벽까지의 거리를 담는다(깊이 + 0.4 m, 폭 / 25)
  const at = (i, off, d) => [off, base(i) + .12, off, [d + .4, S[i][2] / 25, S[i][3] / 25, 0]];
  wet.push(i => [at(i, S[i][2] - wk, .12 - KERB), at(i, S[i][2] - wk - bk[0][i], .32)], i => [at(i, S[i][2] - wk - bk[0][i], .32), at(i, wk + bk[1][i] - S[i][3], .32)], i => [at(i, wk + bk[1][i] - S[i][3], .32), at(i, wk - S[i][3], .12 - KERB)]);
  const cut = (a, b) => keep.filter(i => i >= a && i <= b), sill = Mn(N - 1, SILL / st);
  for (let s0 = 0; s0 < N - 1; s0 += SEG) part(cut(s0, Mn(N - 1, s0 + SEG)), strips, mat, 'cgc-stone', 0);
  part(cut(0, sill), wet, waterMat, 'cgc-water', 1);
  for (let s0 = sill; s0 < N - 1; s0 = s0 === sill ? SEG : s0 + SEG) part(cut(s0, Mn(N - 1, s0 === sill ? SEG : s0 + SEG)), wet, flow, 'cgc-flow-water', 0);
  grp.userData.cgc = { ...C, night, time, mat, flow };
  parent.add(grp);
  let disposed = false;
  return { group: grp, dispose() { if (disposed) return; disposed = true; grp.removeFromParent(); grp.traverse(o => o.geometry?.dispose()); mat.dispose(); flow.dispose(); } };
}
