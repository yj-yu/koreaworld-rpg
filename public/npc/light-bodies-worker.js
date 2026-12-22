// Lighter triangle lists for the street citizens (light-bodies.js), made off the main thread. They use the vertices of the full
// body, so clothes, bones and colours stay what they are and nothing is downloaded.
import { MeshoptSimplifier as S } from '../lib/meshopt_simplifier.js';

// parts: aCls (npc-geo.js) 7 glasses, 8 mask, 9 phone. uv.y above 5 marks eyes and mouth.
export function lighten({ position, normal, uv, cls, index, kinds, sizes }) {
  const n = position.length / 3, look = new Float32Array(n * 5), out = [];
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) look[i * 5 + k] = normal[i * 3 + k];
    look[i * 5 + 3] = cls ? cls[i] : 0; look[i * 5 + 4] = Math.round(uv[i * 2]) >> 8;
  }
  for (const [kind, first, count] of kinds) {
    // Only the vertices of this body: another body may have some in the very same places.
    let from = n, to = 0;
    for (let i = first; i < first + count; i++) { from = Math.min(from, index[i]); to = Math.max(to, index[i] + 1); }
    const body = [], mask = [], phone = [], at = position.slice(from * 3, to * 3), as = look.slice(from * 5, to * 5);
    for (let i = first; i < first + count; i += 3) {
      const v = index[i], c = cls ? cls[v] : 0, list = c === 8 ? mask : c === 9 ? phone : c === 7 || uv[v * 2 + 1] > 5 ? null : body;
      list?.push(v - from, index[i + 1] - from, index[i + 2] - from);
    }
    const cover = mask.length > 48 ? S.simplify(Uint32Array.from(mask), at, 3, 48, 1)[0] : mask;
    sizes.forEach((size, l) => {
      const w = l ? .05 : .15, less = body.length > size * 3 ? S.simplifyWithAttributes(Uint32Array.from(body), at, 3, as, 5, [w, w, w, 1, .02], null, size * 3, 1, ['Prune'])[0] : body;
      out.push({ kind, level: l + 1, index: Uint32Array.from([...less, ...cover, ...phone], v => v + from) });
    });
  }
  return out;
}

if (typeof document === 'undefined' && typeof self !== 'undefined' && self.postMessage) self.onmessage = async e => {
  await S.ready;
  const out = lighten(e.data);
  self.postMessage(out, out.map(o => o.index.buffer));
};
