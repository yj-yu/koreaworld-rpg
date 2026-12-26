// The cycle path from Gosanja Bridge down the Cheonggyecheon and the Jungnangcheon to Ttukseom, near the viewer: grey asphalt with
// yellow edge lines and short white dashes in the middle on the riverside (as in photographs of the Jungnangcheon), a narrower red strip where it runs on the pavement beside a street. Places come from
// public/data/riverside-cycle.json (scripts/build-riverside-cycle.mjs, OpenStreetMap, ODbL). Widths, exact colours and
// the length of the dashes are estimates. One mesh of the pieces within REACH, one draw.
export const REACH = 420, PIECE = 20, SPAN = 2.5, DASH = 1; // PIECE: samples in a piece. SPAN: metres from one dash to the next
const ASPHALT = [.15, .152, .158], RED = [.2, .062, .046], WHITE = [.62, .62, .6], YELLOW = [.62, .4, .06], { floor, hypot, min } = Math;

// strips of samples [x, z, width, left, middle, right], metres
export const unpack = d => d.strips.map(a => { const out = [], c = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < a.length; i += 6) { for (let k = 0; k < 6; k++) c[k] += a[i + k]; out.push([c[0] / 100, c[1] / 100, c[2] / 10, c[3] / 100, c[4] / 100, c[5] / 100]); } return out; });
export function pieces(strips) {
  const out = []; strips.forEach((S, q) => { for (let a = 0; a < S.length - 1; a += PIECE) { const b = min(S.length - 1, a + PIECE), m = S[(a + b) >> 1]; out.push({ q, a, b, x: m[0], z: m[1] }); } }); return out;
}
export function pave(strips, list, step = 4) {
  const pos = [], col = [], idx = [];
  for (const { q, a, b } of list) {
    const S = strips[q], side = i => { const p = S[Math.max(0, i - 1)], n = S[min(S.length - 1, i + 1)], l = hypot(n[0] - p[0], n[1] - p[1]) || 1; return [-(n[1] - p[1]) / l, (n[0] - p[0]) / l]; };
    // a point: sample i plus t, o metres to the side
    const pt = (i, t, o, up) => { const e = (j, k) => { const s = S[j], n = side(j), f = o / (s[2] / 2), y = s[4] + (f < 0 ? s[3] - s[4] : s[5] - s[4]) * Math.abs(f); return k === 1 ? y : s[k ? 1 : 0] + n[k ? 1 : 0] * o; }; return [0, 1, 2].map(k => e(i, k) + (t ? (e(i + 1, k) - e(i, k)) * t : 0) + (k === 1 ? up : 0)); };
    const face = (i, t0, t1, o0, o1, up, c) => { const n = pos.length / 3; for (const [t, o] of [[t0, o0], [t0, o1], [t1, o1], [t1, o0]]) { pos.push(...pt(i, t, o, up)); col.push(...c); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    for (let i = a; i < b; i++) {
      const h = min(S[i][2], S[i + 1][2]) / 2, wide = h > 1.3, c = wide ? ASPHALT : RED, e = wide ? .21 : .16;
      face(i, 0, 1, -h, 0, .03, c); face(i, 0, 1, 0, h, .03, c);
      for (const s of [-1, 1]) face(i, 0, 1, s > 0 ? h - e : .06 - h, s > 0 ? h - .06 : e - h, .036, wide ? YELLOW : WHITE);
      if (wide) for (let m = Math.ceil((i * step - DASH) / SPAN) * SPAN; m < (i + 1) * step; m += SPAN) { const t0 = Math.max(0, m / step - i), t1 = min(1, (m + DASH) / step - i); if (t1 - t0 > .01) face(i, t0, t1, -.07, .07, .05, WHITE); }
    }
  }
  return { pos, col, idx };
}

export function createRiversideCycle({ THREE: T }, scene) {
  let strips = null, list = [], step = 4, mesh = null, key = '', dead = false, timer = 0;
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }); mat.name = 'riverside-cycle';
  fetch(new URL('data/riverside-cycle.json', document.baseURI)).then(r => r.ok ? r.json() : null).then(d => { if (d && !dead) { strips = unpack(d); step = d.step; list = pieces(strips); } }, () => {});
  const clear = () => { if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh = null; } };
  const update = () => {
    const p = globalThis.__game?.camera?.position; if (!strips || !p || dead) return;
    const near = list.filter(c => hypot(c.x - p.x, c.z - p.z) < REACH), k = near.map(c => c.q + ':' + c.a).join();
    const wet = globalThis.__game.weather?.wet || 0; mat.roughness = .92 - .4 * wet;
    if (k === key) return; key = k; clear(); if (!near.length) return;
    const t = pave(strips, near, step), g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(t.pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(t.col, 3)); g.setIndex(t.idx); g.computeVertexNormals(); g.computeBoundingSphere();
    mesh = new T.Mesh(g, mat); mesh.name = 'riverside-cycle'; mesh.receiveShadow = true; mesh.raycast = () => {}; scene.add(mesh);
  };
  timer = setInterval(update, 500);
  return { update, dispose() { dead = true; clearInterval(timer); clear(); mat.dispose(); } };
}
