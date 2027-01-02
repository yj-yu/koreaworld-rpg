// 도로 표지판 모양 모음: 판, 뒷면, 보강 채널, 둥근 기둥, 글자를 메시 하나에 담는다(그리기 1번). 정지, 양보(stop-signs.js), 노선 번호(route-shields.js)가 함께 쓴다.
// 재질은 간판 재질(lettering.1.glsl)이고 정점마다 색과 밝기를 준다: .7 = 반사지(등이 아니라 빛을 되돌린다, app-ext/guide-signs.js와 같음).
//   예전에는 판이 빛을 전혀 받지 못해 밤에 글자만 떠 있고 판은 새까맸다. 기둥과 뒷면의 STREET는 길바닥이 받는 가로등 빛만큼(눈대중 추정).
const REFLEX = .7, STREET = .06, TAU = Math.PI * 2, N = 8;
export const POST = [.36, .37, .38], BACK = [.44, .45, .46], WHITE = [.95, .95, .94], RED = [.6, .025, .03], BLUE = [.02, .12, .42], BLACK = [.02, .02, .02];

// 정n각형 윤곽(가운데 0, 앞에서 보아 시계 방향). round: 모서리를 깎는 길이(0이면 뾰족)
export function polygon(n, r, a0, round = 0) {
  const V = Array.from({ length: n }, (_, i) => { const a = a0 - i / n * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; });
  if (!round) return V;
  return V.flatMap((v, i) => {
    const to = w => { const l = Math.hypot(w[0] - v[0], w[1] - v[1]); return [v[0] + (w[0] - v[0]) / l * round, v[1] + (w[1] - v[1]) / l * round]; }, a = to(V[(i + n - 1) % n]), b = to(V[(i + 1) % n]);
    return [0, .25, .5, .75, 1].map(t => [0, 1].map(k => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * v[k] + t * t * b[k])); // 모서리를 도는 이차 곡선
  });
}

export function signPlates({ atlas, line, legendMesh }) {
  const P = [], U = [], I = [], C = [], E = [], flat = atlas.solidUv([]), uv = [0, 0, 0, 0];
  const put = (x, y, z, c, e) => { P.push(x, y, z); U.push(flat[0], flat[1]); C.push(...c); E.push(e); };
  return {
    // 판 자리 at = { x, z, nx, nz(앞쪽 법선) }. 가운데 높이 y, 앞으로 f. out: 볼록한 윤곽 [오른쪽, 위], 가운데가 안에 있어야 한다. back이면 뒤에서 보인다
    plate(at, y, f, out, col, back = false) {
      const o = P.length / 3, k = out.length, { x, z, nx, nz } = at;
      for (const [a, b] of [[0, 0], ...out]) put(x + nz * a + nx * f, y + b, z - nx * a + nz * f, col, back ? STREET : REFLEX);
      for (let i = 0; i < k; i++) { const p = o + 1 + i, q = o + 1 + (i + 1) % k; if (back) I.push(o, p, q); else I.push(o, q, p); }
    },
    text(at, y, f, s, half, h, col, e = REFLEX) {
      line(atlas, uv, P, U, I, s, at.x + at.nx * f, at.z + at.nz * f, at.nx, at.nz, half, y, h);
      while (E.length < P.length / 3) { C.push(...col); E.push(e); }
    },
    // 둥근 강관: 땅속 .3 m부터 y1까지, 위는 뚜껑. foot: 밑동 받침
    post(x, z, y0, y1, r, foot) {
      for (const [q, a, b, c] of foot ? [[r, y0 - .3, y1, POST], [r * 2, y0 - .3, y0 + .03, BACK]] : [[r, y0 - .3, y1, POST]]) {
        const o = P.length / 3;
        for (const y of [a, b, b]) for (let i = 0; i < N; i++) { const t = i / N * TAU; put(x + Math.sin(t) * q, y, z + Math.cos(t) * q, c, STREET); }
        for (let i = 0; i < N; i++) { const p = o + i, w = o + (i + 1) % N; I.push(p, w, w + N, p, w + N, p + N); }
        for (let i = 1; i < N - 1; i++) I.push(o + 2 * N, o + 2 * N + i, o + 2 * N + i + 1);
      }
    },
    // 뒷면 보강 채널: 반너비 w, 높이 y부터 3.5 cm, 앞뒤 f0(판 쪽)에서 f1
    rail(at, y, w, f0, f1) {
      const { x, z, nx, nz } = at, p = (u, v, f) => [x + nz * u + nx * f, v, z - nx * u + nz * f], h = y + .035;
      for (const q of [[p(w, y, f1), p(-w, y, f1), p(-w, h, f1), p(w, h, f1)], [p(-w, h, f0), p(w, h, f0), p(w, h, f1), p(-w, h, f1)], [p(-w, y, f1), p(w, y, f1), p(w, y, f0), p(-w, y, f0)], [p(-w, y, f1), p(-w, y, f0), p(-w, h, f0), p(-w, h, f1)], [p(w, y, f0), p(w, y, f1), p(w, h, f1), p(w, h, f0)]]) {
        const o = P.length / 3; for (const v of q) put(...v, POST, STREET); I.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
    },
    // 다른 곳에서 만든 꼭짓점과 색, 면을 앞뒤 두 겹으로 담는다: 간판 재질은 앞면만 그린다
    solid(pos, col, idx) {
      for (const back of [false, true]) {
        const o = P.length / 3;
        for (let i = 0; i < pos.length; i += 3) put(pos[i], pos[i + 1], pos[i + 2], [col[i], col[i + 1], col[i + 2]], STREET);
        for (let i = 0; i < idx.length; i += 3) I.push(o + idx[i], o + idx[i + (back ? 2 : 1)], o + idx[i + (back ? 1 : 2)]);
      }
    },
    // for a drawing that fills the buffers itself: position, uv, index, colour, reflection (app-ext/guide-signs.js mastSign)
    raw(draw) { draw({ P, U, I, C, E }); },
    mesh(name) {
      if (!P.length) return null;
      const m = legendMesh(atlas, P, U, I, name);
      m.geometry.attributes.color.array.set(C); m.geometry.attributes.aSgEm.array.set(E);
      return m;
    },
  };
}

// 길가에 선 기둥 자리: 길 선 위 (x, z)에서 (rx, rz)쪽으로 lo부터 hi까지 25 cm씩 나가며 처음 만나는 보도 안쪽 .5 m, 보도가 없으면 차도가 끝난 곳, 그것도 없으면 fallback.
// 지도 폭은 등급 기본값이라 그려진 길과 다를 때가 많다. 바닥은 길 한가운데가 아니라 기둥이 선 자리에서 잰다. 반환 [x, z, y]
export function kerbFoot(G, heightAt, x, z, rx, rz, lo, hi, fallback) {
  const co = G?.streamer?.collider;
  let walk = 0, edge = 0, road = false;
  if (co?.kindAt) for (let o = lo; o < hi && !walk; o += .25) {
    const k = co.kindAt(x + rx * o, z + rz * o);
    if (k === 1) { road = true; edge = 0; } else if (k === 2) walk = o + .5; else if (road && !edge) edge = o + .5;
  }
  const off = walk || edge || fallback, fx = x + rx * off, fz = z + rz * off, sw = walk ? co.sidewalkAt?.(fx, fz) : -1e9, g0 = heightAt(fx, fz);
  return [fx, fz, sw > -1e8 ? sw : G?.surfaceAt?.(fx, fz, g0 + 1) ?? g0];
}
