// The lettering of Namdaemun's covered street: single raised letters on the wooden boards, printed letters on the signs below, plates and guides.
//   Every letter lies on the game's own letter sheet (src/sign-glyphs.js), so it stays sharp and costs no picture of its own. One mesh, one draw.
import { FACES } from './namdaemun-words.js';
const FIRST = 16, CJK = /[\u3040-\u30ff\u3400-\u9fff]/, HANGUL = /[\uac00-\ud7a3]/;
let loading = null;
/** the ten faces, loaded once */
export const loadFaces = () => (loading ||= Promise.all(FACES.map((f, i) => new FontFace('sg' + (FIRST + i), `url(${new URL('../markets/fonts/' + f + '.woff2', import.meta.url)})`, { weight: '700' }).load().then(x => document.fonts.add(x), () => 0))));

/** collects words; mesh() bakes them. at: middle of the line on the board, r: to the right, n: towards the reader (unit vectors in x and z) */
export function lettering(THREE) {
  const make = globalThis.__signBake, list = []; if (!make?.atlas) return null;
  return {
    /** size: height of a letter in metres, wide: room, depth: how far raised letters stand off (0 = printed), halo: colour of the light behind them */
    word(text, at, r, n, { size = .36, wide = 9, face = 'black', ink = '#26241f', side = '#d9d2c2', halo = null, depth = 0, em = .35, gap = 0, age = 0 } = {}) { list.push({ text, at, r, n, size, wide, face: Math.max(0, FACES.indexOf(face)), ink, side, halo, depth, em, gap, age }); },
    get count() { return list.length; },
    async mesh(pause) {
      await loadFaces(); const atlas = make.atlas(), key = (c, f) => String.fromCharCode(FIRST + (CJK.test(c) ? FACES.indexOf('kaisei') : f === FACES.indexOf('kaisei') && HANGUL.test(c) ? FACES.indexOf('black') : f)) + c;
      for (const q of list) for (const c of q.text) if (c !== ' ') while (!atlas.ahead([key(c, q.face)], performance.now() + 3)) await pause();
      const P = [], N = [], U = [], C = [], E = [], I = [], uv = [0, 0, 0, 0], col = new THREE.Color(), o = list[0]?.at || [0, 0, 0];
      const quad = (q, m, y, s, d, color, em, grow = 1) => { const k = P.length / 3, w = s / .78 / 2 * grow; col.set(color); for (const [a, b, i, j] of [[-1, -1, 0, 3], [1, -1, 2, 3], [1, 1, 2, 1], [-1, 1, 0, 1]]) { P.push(q.at[0] - o[0] + q.r[0] * (m + a * w) + q.n[0] * d, q.at[1] - o[1] + y + b * w, q.at[2] - o[2] + q.r[1] * (m + a * w) + q.n[1] * d); N.push(q.n[0] * 127, 0, q.n[1] * 127, q.age * 127); U.push(uv[i] * 65535, uv[j] * 65535); C.push(col.r, col.g, col.b); E.push(em); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
      for (const q of list) {
        const cells = [...q.text].map(c => c === ' ' ? null : atlas.glyph(key(c, q.face))), adv = cells.map(g => (g ? atlas.adv(g) : .42) + q.gap), all = adv.reduce((a, b) => a + b, 0) || 1, size = Math.min(q.size, q.wide / all);
        let pen = -all * size / 2; cells.forEach((g, i) => { const m = pen + adv[i] * size / 2; pen += adv[i] * size; if (!g) return; atlas.uv(g, uv);
          if (q.depth) { if (q.halo) quad(q, m, 0, size, .006, q.halo, 2.4, 1.13); for (const f of [.35, .7]) quad(q, m, 0, size, q.depth * f, q.side, .9); quad(q, m, 0, size, q.depth, q.ink, q.em * .3); } else quad(q, m, 0, size, .008, q.ink, q.em); });
        if (P.length % 9000 < 60) await pause();
      }
      if (!I.length) return null; atlas.flush(); const g = new THREE.BufferGeometry(), put = (n, a, k, small) => g.setAttribute(n, new THREE.BufferAttribute(a, k, small)); put('position', new Float32Array(P), 3); put('uv', new Uint16Array(U), 2, true); put('color', new Float32Array(C), 3); put('aSgEm', new Float32Array(E), 1);
      const nor = new Int8Array(N); if (globalThis.__signTurn) globalThis.__signTurn(g, nor); else put('normal', nor, 4, true); g.setIndex(new THREE.BufferAttribute(P.length / 3 < 65536 ? new Uint16Array(I) : new Uint32Array(I), 1)); g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, make.material()); mesh.name = 'site-namdaemun-letters'; mesh.position.set(...o); mesh.updateMatrix(); mesh.matrixAutoUpdate = false; return mesh;
    },
  };
}
