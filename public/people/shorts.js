// Whoever wears a skirt or a dress wears dark safety shorts under it, as most women in Korea do. From below, on stairs, in a
// fall or on a low seat nothing else is to be seen. They are the upper part of the leggings, so there is nothing more to load.
const LENGTH = .22, ABOVE_HEM = .035, SEAM = .012, RISE = .05; // metres: leg of the shorts, how far they stay above the hem of the skirt, how far skin goes on under them, their waist above the hip joint: low, so that no top or skirt lets it show
export const INK = 0x17171b;
export const isSkirt = p => p.skirt && p.layer <= 2;                 // coats and aprons hang over other clothes
export const needsShorts = pieces => pieces.some(isSkirt) && !pieces.some(p => p.name === 'leggings');
const lowest = a => { let m = 9; for (let i = 1; i < a.length; i += 3) if (a[i] < m) m = a[i]; return m; };
const joint = (body, name) => body.a.joint[[...body.bones, ...(body.tips || [])].indexOf(name) * 3 + 1];
const heightOf = (body, b) => body.a.position[b * 3 + 1];

// Where the legs of the shorts end, on the reference body.
export function hemOf(body, pieces) { return Math.max(joint(body, 'UpperLeg.L') - LENGTH, Math.min(...pieces.filter(isSkirt).map(p => lowest(p.a.position))) + ABOVE_HEM); }

const made = new WeakMap();                                   // leggings pack: by hem
export function shortsFrom(leggings, body, hem) {
  const known = made.get(leggings) || new Map(); made.set(leggings, known); const key = Math.round(hem * 1e3); if (known.has(key)) return known.get(key);
  const { a } = leggings, y = i => a.position[i * 3 + 1], waist = joint(body, 'UpperLeg.L') + RISE, position = a.position.slice(), cut = t => { const keep = []; for (let i = 0; t && i < t.length; i += 3) if (Math.max(y(t[i]), y(t[i + 1]), y(t[i + 2])) > hem && Math.min(y(t[i]), y(t[i + 1]), y(t[i + 2])) < waist) keep.push(t[i], t[i + 1], t[i + 2]); return t && Uint32Array.from(keep); };
  for (let i = 1; i < position.length; i += 3) if (position[i] < hem) position[i] = hem;                     // the last row ends in a straight hem
  const hides = a.hides.map((h, b) => (heightOf(body, b) > hem + SEAM && heightOf(body, b) < waist ? h : 0)), shade = a.shade.map((s, b) => (heightOf(body, b) > hem ? s : 1));
  const p = { ...leggings, name: 'safety-shorts', shorts: true, a: { ...a, position, hides, shade, lod0: cut(a.lod0), lod1: cut(a.lod1), lod2: cut(a.lod2) } }; known.set(key, p); return p;
}

// Skirts were cut for looks from above and leave the legs under them out. Below the shorts the skin goes on.
export const openBelow = (pieces, body, hem) => pieces.map(p => (isSkirt(p) ? { a: { hides: p.a.hides.map((h, b) => (heightOf(body, b) < hem + SEAM ? h & ~1 : h)) } } : p));
// What stands between a garment and the viewer: nothing hides legwear from someone looking up a skirt.
export const covers = (p, pieces) => pieces.filter(o => o.layer > p.layer && p.layer && !(p.layer < 1 && isSkirt(o)));

// Cloth is made of larger triangles than skin. Under a skirt the legs are a little thinner, so that no knee shows through a
// fold; towards the hem they come back to their full size.
const THIN = .006;
export function sunk(v, normal, t, pieces) {
  const n = v.length / 3, out = v.slice(); let k = new Float32Array(n); for (const p of pieces) if (isSkirt(p)) p.a.hides.forEach((h, b) => { if (h & 1) k[b] = 1; });
  for (let r = 0; r < 4; r++) { const sum = new Float32Array(n), near = new Uint8Array(n); for (let i = 0; i < t.length; i++) { const a = t[i], b = t[i % 3 === 2 ? i - 2 : i + 1]; sum[a] += k[b]; near[a]++; } k = k.map((x, b) => (near[b] ? Math.min(x, sum[b] / near[b]) : x)); }
  for (let b = 0; b < n; b++) if (k[b]) for (let c = 0; c < 3; c++) out[b * 3 + c] -= normal[b * 3 + c] * THIN * k[b];
  return out;
}
