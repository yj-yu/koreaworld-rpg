// 시민 지오메트리 손질 (번들 밖, src/npc/index.js가 준비 때 한 번 불러옴. 실패하면 눈 없이 아키타입별 메시로 그린다)
//   eyes(g): 머리 정면에 귀여운 검은 점 눈 2개, merge(gs): 아키타입 지오메트리를 하나로 합치고 정점마다 아키타입 번호 aKd
const { abs } = Math, AT = ['position', 'normal', 'color', 'uv'];
export function create(THREE) {
  // 모든 시민 아키타입(머리 본 5) 정면에 귀여운 검은 점 눈 2개 추가 (추가 드로우 콜 0, GLB 해시 불변)
  const eyes = g => {
    if (!g?.attributes?.position || !g.attributes.normal || !g.attributes.color || !g.attributes.uv) return g;
    const pos = g.attributes.position.array, uv = g.attributes.uv.array, nv0 = g.attributes.position.count;
    let y0 = 9, y1 = -9;
    for (let i = 0; i < nv0; i++) if ((Math.round(uv[i * 2]) >> 8) === 5) { const y = pos[i * 3 + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (!(y1 > y0 + .08)) return g;
    const h = y1 - y0, eyeY = y0 + h * .44, dx = h * .135;
    let zF = -9, xS = 0, xN = 0;
    for (let i = 0; i < nv0; i++) {
      if ((Math.round(uv[i * 2]) >> 8) !== 5) continue;
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      if (abs(y - eyeY) < h * .14 && abs(x) < h * .22) { if (z > zF) zF = z; xS += x; xN++; }
    }
    if (zF < -1) return g;
    const cx = xN ? xS / xN : 0, ez = zF + .003, rx = h * .044, ry = h * .05, rz = h * .028;
    // 각 눈 = 6정점 8삼각형 작은 구슬(octahedron), 2개 = 12정점 16삼각형
    const eP = new Float32Array(36), eN = new Float32Array(36), eC = new Float32Array(36), eU = new Float32Array(24), eI = [];
    const D = [[0, 0, 1], [1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0], [0, 0, -1]];
    const F = [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [5, 2, 1], [5, 3, 2], [5, 4, 3], [5, 1, 4]];
    for (let e = 0; e < 2; e++) {
      const ex = cx + (e ? dx : -dx), b = e * 6;
      for (let k = 0; k < 6; k++) {
        const [ux, uy, uz] = D[k], v = b + k;
        eP[v * 3] = ex + ux * rx; eP[v * 3 + 1] = eyeY + uy * ry; eP[v * 3 + 2] = ez + uz * rz;
        eN[v * 3] = ux; eN[v * 3 + 1] = uy; eN[v * 3 + 2] = uz;
        eC[v * 3] = .012; eC[v * 3 + 1] = .012; eC[v * 3 + 2] = .016;
        eU[v * 2] = 5 * 256 + 5; eU[v * 2 + 1] = 1;
      }
      for (const [a, c2, d2] of F) eI.push(nv0 + b + a, nv0 + b + c2, nv0 + b + d2);
    }
    const catF = (a, b) => { const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
    const g2 = new THREE.BufferGeometry();
    g2.setAttribute('position', new THREE.BufferAttribute(catF(pos, eP), 3));
    g2.setAttribute('normal', new THREE.BufferAttribute(catF(g.attributes.normal.array, eN), 3));
    g2.setAttribute('color', new THREE.BufferAttribute(catF(g.attributes.color.array, eC), 3));
    g2.setAttribute('uv', new THREE.BufferAttribute(catF(uv, eU), 2));
    if (g.index) {
      const oI = g.index.array, nI = new Uint32Array(oI.length + eI.length);
      nI.set(oI); nI.set(eI, oI.length); g2.setIndex(new THREE.BufferAttribute(nI, 1));
    }
    g.dispose();
    return g2;
  };
  const merge = gs => {
    const G = new THREE.BufferGeometry(), cat = (arrs, C = Float32Array) => { const o = new C(arrs.reduce((n, x) => n + x.length, 0)); let q = 0; for (const x of arrs) o.set(x, q), q += x.length; return o; };
    const A = AT.map(() => []), kd = [], I = [];
    let nv = 0;
    gs.forEach((g, idx) => {
      if (!g) return;
      const n = g.attributes.position.count;
      AT.forEach((k, j) => A[j].push(g.attributes[k].array));
      kd.push(new Float32Array(n).fill(idx));
      if (g.index) I.push(Uint32Array.from(g.index.array, v => v + nv));
      nv += n;
    });
    AT.forEach((k, j) => G.setAttribute(k, new THREE.BufferAttribute(cat(A[j]), gs.find(g => g).attributes[k].itemSize)));
    G.setAttribute('aKd', new THREE.BufferAttribute(cat(kd), 1));
    if (I.length) G.setIndex(new THREE.BufferAttribute(cat(I, Uint32Array), 1));
    return G;
  };
  return { eyes, merge };
}
