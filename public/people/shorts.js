// Whoever wears a skirt or a dress wears dark safety shorts under it, as most women in Korea do. From below, on stairs, in a
// fall or on a low seat nothing else is to be seen. They are the upper part of the leggings, so there is nothing more to load.
const LENGTH = .22, ABOVE_HEM = .035, SEAM = .012, RISE = .05, CLOSE = .011; // metres: leg of the shorts, how far they stay above the hem of the skirt, how far skin goes on under them, their waist above the hip joint: low, so that no top or skirt lets it show, how much closer to the body than leggings, so that no hip shows through a close skirt
export const INK = 0x17171b;
export const isSkirt = p => p.skirt && p.layer <= 2;                 // coats and aprons hang over other clothes
export const needsShorts = pieces => pieces.some(isSkirt) && !pieces.some(p => p.name === 'leggings');
const lowest = a => { let m = 9; for (let i = 1; i < a.length; i += 3) if (a[i] < m) m = a[i]; return m; };
const joint = (body, name) => body.a.joint[[...body.bones, ...(body.tips || [])].indexOf(name) * 3 + 1];
const heightOf = (body, b) => body.a.position[b * 3 + 1];

// Tights under a long skirt. All of them was drawn, about eleven thousand triangles, for the hand's breadth of ankle that shows
// below the hem. With a hem this low the tights are the dyed skin instead (materials.js packSock), from the foot up to SEEN above the
// hem: above the knee, which is as far as a walking, sitting or lying person shows. Higher up, deep inside the skirt, the leg is
// bare down from the safety shorts, as under a long skirt in summer: a simplification that only a view from the ground straight up
// the skirt could tell. LONG and SEEN are estimates (추정). Returns how high the dye goes on the reference body, or 0.
const LONG = .33, SEEN = .3;
export function dyedTights(pieces, sock) { const low = Math.min(9, ...pieces.filter(isSkirt).map(p => lowest(p.a.position))); return sock && low < LONG && pieces.some(p => p.name === 'leggings') ? low + SEEN : 0; }
// Where the legs of the shorts end, on the reference body.
export function hemOf(body, pieces) { return Math.max(joint(body, 'UpperLeg.L') - LENGTH, Math.min(...pieces.filter(isSkirt).map(p => lowest(p.a.position))) + ABOVE_HEM); }

const made = new WeakMap();                                   // leggings pack: by hem
export function shortsFrom(leggings, body, hem) {
  const known = made.get(leggings) || new Map(); made.set(leggings, known); const key = Math.round(hem * 1e3); if (known.has(key)) return known.get(key);
  const { a } = leggings, y = i => a.position[i * 3 + 1], waist = joint(body, 'UpperLeg.L') + RISE, position = a.position.slice(), cut = t => { const keep = []; for (let i = 0; t && i < t.length; i += 3) if (Math.max(y(t[i]), y(t[i + 1]), y(t[i + 2])) > hem && Math.min(y(t[i]), y(t[i + 1]), y(t[i + 2])) < waist) keep.push(t[i], t[i + 1], t[i + 2]); return t && Uint32Array.from(keep); };
  for (let i = 1; i < position.length; i += 3) if (position[i] < hem) position[i] = hem;                     // the last row ends in a straight hem
  const n = new Float32Array(position.length), t = a.lod0; for (let i = 0; i < t.length; i += 3) { const [p, q, r] = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3], P = a.position, u = [0, 1, 2].map(c => P[q + c] - P[p + c]), v = [0, 1, 2].map(c => P[r + c] - P[p + c]), x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const j of [p, q, r]) for (let c = 0; c < 3; c++) n[j + c] += x[c]; }
  for (let i = 0; i < position.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1, k = CLOSE * Math.min(1, Math.max(0, (position[i + 1] - hem - .03) / .05)); position[i] -= n[i] / l * k; position[i + 2] -= n[i + 2] / l * k; }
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

// A wide skirt under a long coat or a long padded coat. Both were cut over the bare body, so a long flared skirt is wider than
// the coat that hangs over it and came through its cloth in ragged patches. Under the coat the skirt is gathered: no point of it
// lies further from the middle of the body than the inside of the coat at that height and on that side, less a little room.
// Below the coat's hem it hangs on almost straight, as cloth does that a coat holds together, opens slowly and stays off the legs. The room it keeps and how fast it opens are estimates (추정).
// q: points of the skirt (changed in place), coats: [{ at: points, joints }] of what hangs over it, arm: per bone of the body,
// middle: [x, z] of the hips, skin: points of the body, skinJoints: their joints.
const STEP = .02; // metres between two points of the coat that are looked at
const ROWS = .03, AROUND = 64, ROOM = .01, OPEN = .18, CLEAR = .006; // metres a row is high, cells around the body, metres between skirt and coat, how much wider a metre further down, metres the skirt stays off the legs
export function underCoat(q, coats, arm, middle, skin = null, skinJoints = null) {
  if (!coats.length) return 0;
  const [cx, cz] = middle, side = (x, z) => Math.floor((Math.atan2(x - cx, z - cz) / (2 * Math.PI) + 1) * AROUND) % AROUND, row = y => Math.floor(y / ROWS), W = 80, far = new Float32Array(W * AROUND).fill(9), legs = new Float32Array(W * AROUND), low = new Float32Array(AROUND).fill(9); let top = 0, bottom = 9;
  for (let i = 1; i < q.length; i += 3) { top = Math.max(top, q[i]); bottom = Math.min(bottom, q[i]); }
  const inside = (x, y, z) => { const r = row(y); if (y > top + ROWS || r < 0 || r >= W) return; const k = side(x, z), c = r * AROUND + k; far[c] = Math.min(far[c], Math.hypot(x - cx, z - cz)); low[k] = Math.min(low[k], y); };
  for (const { at, joints, t = [] } of coats) {
    for (let i = 0; i < at.length; i += 3) if (!arm[joints[i / 3 * 4]]) inside(at[i], at[i + 1], at[i + 2]);
    // the light shapes have so few points that whole cells stayed empty and the skirt came out there: go along the cloth between them
    for (let i = 0; i < t.length; i += 3) {
      const [a, b, c] = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3]; if (arm[joints[a / 3 * 4]] || arm[joints[b / 3 * 4]] || arm[joints[c / 3 * 4]] || Math.min(at[a + 1], at[b + 1], at[c + 1]) > top + ROWS) continue;
      const n = Math.min(12, Math.ceil(Math.max(Math.hypot(at[a] - at[b], at[a + 1] - at[b + 1], at[a + 2] - at[b + 2]), Math.hypot(at[a] - at[c], at[a + 1] - at[c + 1], at[a + 2] - at[c + 2]), Math.hypot(at[b] - at[c], at[b + 1] - at[c + 1], at[b + 2] - at[c + 2])) / STEP)); if (n < 2) continue;
      for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const p = u / n, q = v / n, w = 1 - p - q; inside(at[a] * w + at[b] * p + at[c] * q, at[a + 1] * w + at[b + 1] * p + at[c + 1] * q, at[a + 2] * w + at[b + 2] * p + at[c + 2] * q); }
    }
  }
  if (skin) for (let i = 0; i < skin.length; i += 3) { const y = skin[i + 1], r = row(y); if (arm[skinJoints[i / 3 * 4]] || y > top || y < bottom - ROWS || r < 0 || r >= W) continue; const c = r * AROUND + side(skin[i], skin[i + 2]); legs[c] = Math.max(legs[c], Math.hypot(skin[i] - cx, skin[i + 2] - cz)); }
  // a cell and the ones around it: nothing is known between two points of the coat, and a padded coat is narrower at every seam
  const near = (a, r, k, reach, pick, none) => { let d = none; for (let u = -reach; u <= reach; u++) for (let v = -1; v <= 1; v++) { const y = r + u; if (y >= 0 && y < W) d = pick(d, a[y * AROUND + (k + v + AROUND) % AROUND]); } return d; };
  const inner = (r, k) => { for (let reach = 1; reach < 4; reach++) { const d = near(far, r, k, reach, Math.min, 9); if (d < 8) return d; } return 9; };
  // the limit runs smoothly from cell to cell, or the gathered cloth would show every cell as a step
  const lim = new Float32Array(W * AROUND), calf = new Float32Array(W * AROUND), hems = new Float32Array(AROUND);
  for (let r = 0; r < W; r++) for (let k = 0; k < AROUND; k++) { lim[r * AROUND + k] = inner(r, k); calf[r * AROUND + k] = near(legs, r, k, 1, Math.max, 0); }
  for (let k = 0; k < AROUND; k++) hems[k] = Math.min(low[k], low[(k + 1) % AROUND], low[(k + AROUND - 1) % AROUND]);
  const turn = a => (a / (2 * Math.PI) + 1) * AROUND - .5;
  const at = (field, y, a, none) => {
    const fr = Math.min(W - 1.001, Math.max(0, y / ROWS - .5)), fk = turn(a), r = Math.floor(fr), k = Math.floor(fk), u = fr - r, v = fk - k, c = r * AROUND, k0 = (k + AROUND) % AROUND, k1 = (k + 1 + AROUND) % AROUND; let sum = 0, w = 0, least = 9;
    const add = (d, g) => { if (d !== none) { sum += d * g; w += g; if (d < least) least = d; } }; add(field[c + k0], (1 - u) * (1 - v)); add(field[c + AROUND + k0], u * (1 - v)); add(field[c + k1], (1 - u) * v); add(field[c + AROUND + k1], u * v);
    return w > .5 ? sum / w : least;
  };
  const hemAt = a => { const fk = turn(a), k = Math.floor(fk), v = fk - k, p = hems[(k + AROUND) % AROUND], n = hems[(k + 1 + AROUND) % AROUND]; return p > 8 ? n : n > 8 ? p : p + (n - p) * v; }; let moved = 0;
  for (let i = 0; i < q.length; i += 3) {
    const x = q[i] - cx, z = q[i + 2] - cz, d = Math.hypot(x, z), a = Math.atan2(x, z), h = hemAt(a); if (h > 8 || d < .02) continue;
    const y = q[i + 1], edge = at(lim, Math.max(y, h + ROWS / 2), a, 9); if (edge > 8) continue;
    const most = y >= h ? edge - ROOM : Math.max(edge - ROOM + (h - y) * OPEN, at(calf, y, a, -1) + CLEAR);          // under the coat nobody sees a leg; below it no leg may come through the skirt
    if (d > most && most > .02) { q[i] = cx + x * most / d; q[i + 2] = cz + z * most / d; moved++; }
  }
  return moved;
}

// A skirt over a tucked-in shirt. From just above its waistband down, all around, the shirt is held to the body; the arms beside it are not.
const worn = new WeakMap(), SIDES = 24;
export function overShirt(skirt, body) {
  if (worn.has(skirt)) return worn.get(skirt);
  const at = skirt.a.position, b0 = body.a.position, arm = body.bones.map(n => /Arm|Hand|Wrist|Thumb|Index|Middle|Ring|Pinky|Finger|Shoulder/.test(n)), top = new Float32Array(SIDES).fill(-9); let mid = 0, n = 0, high = -9;
  for (let i = 1; i < at.length; i += 3) high = Math.max(high, at[i]);
  for (let i = 0; i < at.length; i += 3) if (at[i + 1] > high - .06) { mid += at[i + 2]; n++; }
  const side = (x, z) => Math.floor((Math.atan2(x, z - mid / n) / (2 * Math.PI) + 1) * SIDES) % SIDES;
  for (let i = 0; i < at.length; i += 3) { const k = side(at[i], at[i + 2]); top[k] = Math.max(top[k], at[i + 1]); }
  const under = b => { const y = arm[body.a.joints[b * 4]] ? -9 : top[side(b0[b * 3], b0[b * 3 + 2])]; return y < 0 || b0[b * 3 + 1] < high - .2 ? null : y - b0[b * 3 + 1]; };         // metres below the waistband
  const tuck = skirt.a.tuck.map((x, b) => { const d = under(b); if (d === null) return arm[body.a.joints[b * 4]] ? 0 : x; const t = Math.min(1, Math.max(0, (d + .06) / .045)); return t * t * (3 - 2 * t); });
  const hides = skirt.a.hides.map((h, b) => (under(b) > .012 ? (h | 4) & ~8 : h));             // 4: what is under it is not seen, 8: it is
  const p = { ...skirt, layer: 1.95, a: { ...skirt.a, tuck, hides } }; worn.set(skirt, p); return p;
}

// A shirt or tee under a knit or closed jacket is tucked into the trousers: from a little above the hem of what is worn over it down
// it is left out, or it comes through that hem on a broad body. An open blazer or coat shows its shirt and a jacket that ends at the belt its tee, so those do not count.
const CLOSED = /^(sweater|sweatshirt|hoodie$|knit-|vest-knit|vest$|cardigan|fleece|jacket-(varsity|field|shearling|fur)|puffer-light|track-top)/, INNER = /^(shirt|blouse|police-shirt|tee|tank|polo)/, INSIDE = .06, BELT = .03; // metres above the hem, metres below the top of the trousers
const ARM = /Arm|Hand|Wrist|Thumb|Index|Middle|Ring|Pinky|Finger/;
const hems = new WeakMap(); // garment: its lowest point on each side of the trunk
function hem(p, body) {
  if (hems.has(p)) return hems.get(p); const at = p.a.position, arm = body.bones.map(n => ARM.test(n)), low = new Float32Array(SIDES).fill(9);
  for (let i = 0; i < at.length; i += 3) if (!arm[p.a.joints[i / 3 * 4]]) { const k = sideOf(at[i], at[i + 2]); low[k] = Math.min(low[k], at[i + 1]); }
  hems.set(p, low); return low;
}
const sideOf = (x, z) => Math.floor((Math.atan2(x, z) / (2 * Math.PI) + 1) * SIDES) % SIDES;
export function tuckedIn(t, p, pieces, body) {
  if (!INNER.test(p.name)) return t; const over = pieces.filter(o => o.layer > p.layer && CLOSED.test(o.name)), legs = pieces.filter(o => o.layer <= 1 && !o.shorts && !/leggings/.test(o.name)); if (!over.length || !legs.length) return t;
  const waist = new Float32Array(SIDES).fill(-9); for (const { a: { position: q } } of legs) for (let i = 0; i < q.length; i += 3) { const k = sideOf(q[i], q[i + 2]); waist[k] = Math.max(waist[k], q[i + 1]); }
  const at = p.a.position, arm = body.bones.map(n => ARM.test(n)), rims = over.map(o => hem(o, body)), rim = Array.from(waist, (_, k) => Math.min(...rims.map(r => r[k]))), n = at.length / 3, gone = new Uint8Array(n);
  if (rim.some((y, k) => y < 9 && waist[k] - y < BELT * 2)) return t;                     // a jacket that ends at the belt: the tee below it may show, bare skin may not
  for (let i = 0; i < n; i++) if (!arm[p.a.joints[i * 4]]) { const k = sideOf(at[i * 3], at[i * 3 + 2]), y = rim[k]; gone[i] = y < 9 && at[i * 3 + 1] < Math.min(y + INSIDE, waist[k] - BELT); }
  const keep = []; for (let i = 0; i < t.length; i += 3) if (!(gone[t[i]] || gone[t[i + 1]] || gone[t[i + 2]])) keep.push(t[i], t[i + 1], t[i + 2]); return keep;
}
