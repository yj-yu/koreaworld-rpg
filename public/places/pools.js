// Lamp light on the ground of the places after dark: one mesh for each place, drawn only at night and near. Drapes over the ground, casts nothing.
//   Positions belong to lamps, lit fronts and strings of bulbs that stand there. Strength and reach are estimates by eye.
// [x, z, reach in metres, strength, yaw, reach across, lift]: a round patch, or an oval whose long side lies along yaw when these are given. Last: height over the ground, where laid paving stands above it
const WARM = [1.5, 1.2, .82], SOFT = [.17, .128, .082];
export const POOLS = {
  // the glass fronts along the COEX south side, the library door and the ring of lamps on the plaza steps
  'coex-plaza': { lift: .2, at: [7350, 6250], far: 190, list: [
    ...[[7155.5, 6240], [7177.6, 6231.2], [7199.6, 6222.3], [7243.8, 6204.6], [7288, 6186.8], [7310.1, 6177.9]].map(([x, z]) => [x + .75, z + 1.9, 10.5, .62, 1.95, 4.6]), [7225.4, 6212.7, 9, .5],
    [7286, 6242, 19, .85, .389, 14, .45], [7408, 6316, 13, .5], [7421, 6327, 11, .4]] },
  // lamps at the foot of the big statue and the strings of lanterns on the way in
  'bongeunsa-yard': { at: [6930, 5690], far: 170, list: [[6904, 5672, 15, .62], [6909, 5688, 11, .42], [7046, 5752, 13, .42, .5, 6]] },
  // strings of bulbs over the square
  'hongdae-play': { bright: true, at: [-4830, 1586], far: 130, list: [[-4841, 1580, 13, .5], [-4827, 1589, 13, .42], [-4811.5, 1595.4, 10, .42]] },
  // the two lamps of the yard below the mosque (LAMPS in itaewon-yard.js)
  'itaewon-hill': { bright: true, lift: .075, at: [1706, 3609], far: 110, list: [[1704.8, 3602.2, 12.5, .52], [1717, 3618.2, 12.5, .5]] },
  // the knee-high lamps, handed over by the place itself
  'forest-park': { at: [-4789, 634], far: 420, list: [] },
};
/** more: patches the place adds to its own list */
export function pools(K, id, more = []) {
  const P = POOLS[id]; if (!P) return null; const T = K.THREE, C = P.bright ? WARM : SOFT, pos = [], col = [], ix = [];
  for (const [x, z, r, s, yaw = 0, w = r, up = P.lift || .04] of [...P.list, ...more]) {
    const N = r < 4 ? 10 : K.low ? 18 : 26, M = r < 4 ? 3 : K.low ? 4 : 6, b = pos.length / 3, c = Math.cos(yaw), q = Math.sin(yaw);
    for (let j = 0; j <= M; j++) for (let i = 0; i < (j ? N : 1); i++) {
      const a = i / N * 2 * Math.PI, k = j / M, u = Math.sin(a) * r * k, v = Math.cos(a) * w * k, X = x + q * u + c * v, Z = z + c * u - q * v, f = s * (1 - k * k) ** 1.7; pos.push(X, K.ground(X, Z) + up, Z); col.push(...C.map(q => q * f));
      if (!j) continue; const o = b + 1 + (j - 1) * N, p = (i + 1) % N; if (j === 1) ix.push(b, o + i, o + p); else ix.push(o - N + i, o + i, o + p, o - N + i, o + p, o - N + p);
    }
  }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new T.Float32BufferAttribute(col, 3)); G.setIndex(ix); G.computeBoundingSphere();
  // bright: multiplies what lies there by up to 1 + colour, as light does. Ground that is nearly black already needs light laid over it, thin enough for the joints to show
  const mat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: P.bright ? 208 /* DstColorFactor */ : T.OneMinusDstColorFactor, blendDst: T.OneFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const m = new T.Mesh(G, mat); m.name = 'place-pools'; m.renderOrder = 2; m.castShadow = m.receiveShadow = false; m.visible = false; m.userData.place = id; K.add(m);
  let wait = 0; const at = { x: P.at[0], z: P.at[1] };
  return { m, tick(dt) { if ((wait -= dt) > 0) return; wait = .4; const k = K.dark(); m.visible = k > .05 && K.away(at) < P.far; if (m.visible) mat.color.setScalar(k); } };
}
