// Turns one look into the numbers the shared batches draw, at any level of detail. Runs in a worker (parts-worker.js) and in node.
// It calls people.make() itself with stand-in THREE classes, so near and far people come from the same code and cannot drift apart.
import { createPeople, unpack } from './people.js';
import { sockOf } from './materials.js';
import { createHands } from './hands.js';
import { fit, sourceOf, PATTERNS, patternPoints, patternTone } from './props.js';
import { KINDS, SLOTS, FAR_BONES, BRIGHT, DYES } from './parts-layout.js';

// ---- just enough of THREE for people.make(): objects that keep what they are given
class Vec { constructor(x = 0, y = 0, z = 0, w) { this.x = x; this.y = y; this.z = z; if (w !== undefined) this.w = w; } toArray() { return this.w === undefined ? [this.x, this.y, this.z] : [this.x, this.y, this.z, this.w]; } fromArray(a) { this.x = a[0]; this.y = a[1]; this.z = a[2]; if (a.length > 3) this.w = a[3]; return this; } }
class Vec2 { constructor(x = 0, y = 0) { this.x = x; this.y = y; } toArray() { return [this.x, this.y]; } }
class Quat extends Vec { constructor(x = 0, y = 0, z = 0, w = 1) { super(x, y, z, w); } }
class Mat { compose(p, q) { this.p = p.toArray(); this.q = q.toArray(); return this; } invert() { return this; } }
class Node { constructor() { this.children = []; this.position = new Vec(); this.quaternion = new Quat(); } traverse(f) { f(this); for (const c of this.children) c.traverse(f); } add(o) { o.parent = this; this.children.push(o); return this; } removeFromParent() {} }
class Geometry { constructor() { this.attributes = {}; this.morphAttributes = {}; this.index = null; } setAttribute(n, a) { this.attributes[n] = a; return this; } getAttribute(n) { return this.attributes[n]; } setIndex(i) { this.index = i.array || Uint32Array.from(i); return this; } dispose() {} }
const STAND_IN = {
  Vector2: Vec2, Vector3: Vec, Vector4: class extends Vec { constructor(x = 0, y = 0, z = 0, w = 1) { super(x, y, z, w); } }, Quaternion: Quat, Matrix4: Mat, Group: Node, Bone: Node, BufferGeometry: Geometry,
  BufferAttribute: class { constructor(array, itemSize, normalized) { Object.assign(this, { array, itemSize, normalized, count: array.length / itemSize }); } getX(i) { return this.array[i * this.itemSize]; } },
  Skeleton: class { constructor(bones, inverses) { this.bones = bones; this.inverses = inverses; } dispose() {} },
  SkinnedMesh: class extends Node { constructor(geometry, material) { super(); this.isSkinnedMesh = true; this.geometry = geometry; this.material = material; } bind() {} },
  MeshStandardMaterial: class { constructor(o) { Object.assign(this, o); this.userData = {}; } dispose() {} },
  CanvasTexture: class { constructor(img) { this.name = img.name; } }, DataTexture: class { constructor(data) { this.data = data; } }, DataUtils: { toHalfFloat: x => x },
};

// triangles per person and level: how the total is divided
export const SHARE = [
  { skin: 1, eyes: 1, lash: 1, cloth: 1, hair: 1, teeth: 1 },
  { skin: 6200, eyes: 420, lash: 420, cloth: 9400, hair: 6500, teeth: 500 },
  { skin: 1000, eyes: 90, lash: 130, cloth: 2300, hair: 2600 },
  { skin: 330, cloth: 1000, hair: 300 },
];
// The fifth shape, for people under twenty pixels tall, uses the points of the far one with this many triangles a part.
export const TINY = { head: 44, hands: 40, cloth: 160, hair: 60, prop: 30 };
// the closed sheets of hair for the two far shapes: columns, rows, how far in, how full a hem must be, where it ends.
// ship.mjs puts them into the light packs, so change them here and ship again.
const HIGH = .07;            // metres along the skull above the widest ring, about 38 degrees up: over every hairline
const THICK = 6; // layers of strands over the forehead that close a fringe: a curtain with fewer lets the skin through close up too (loose strands count here)
const AWAY = .045; // metres: hair that much further out than the hair below it is a tail or a bun. Its strands are drawn, so the sheet stays on the head and spans no web to it
const DEEP = .75; // how light the sheet is: at .45 white heads looked mottled from afar, pale strands on a dark ground
const ACROSS = [.285, .36]; // where the columns of the sheet lie across the picture of the strands: the widest stretch without long gaps
export const SHELLS = [[20, 14, .96, .45, .4, .012], [16, 10, .97, .5, .22]]; // the last number: metres of thinning ends (the farthest sheet is drawn without the picture)
// hats, glasses, bags: on top for whoever wears any; further away half of it is taken from the clothes
export const PROP = [1, 4200, 700, 240];          // a suit of armour or a space helmet with its rig gets up to three times as much
const propRoom = (m, level, most = 3) => Math.round(PROP[level] * Math.min(most, Math.max(1, m.index.length / 3 / 5000)));
const COATS = /^cloth-(coat|puffer-long|lab-coat|durumagi)/, FREE = .26, SWAY = .45;          // metres below the hip joint, share of the swing that is left further down
const SHELL = 'Skirt.', HAND = /^(Wrist|Index|Middle|Ring|Pinky|Thumb)/;

const c01 = x => Math.min(1, Math.max(0, x)), mix = (a, b, k) => a + (b - a) * k, step = (a, b, x) => { x = c01((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const lin = x => (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4), LIN = Float64Array.from({ length: 256 }, (_, i) => lin(i / 255)), FLUSH = [1.03, .8, .77];

export function createParts({ base, simplifier, pack, pixels, bank }) {
  const makers = [pack, pack?.small || pack].map(pack => createPeople({ shade: false, THREE: STAND_IN, base, pack, image: async url => ({ name: url.slice(base.length).replace(/\.webp$/, '') }) })), people = makers[0]; // full packs up close, light ones for the shapes seen from further away
  const S = simplifier, rigs = [];

  const joints = (p, names) => { const list = names.map(n => { const b = p.bones[n]; return { name: n, parent: b.parent?.name || null, offset: b.position.toArray(), rest: b.quaternion.toArray() }; }); p.skeleton.inverses.forEach((m, i) => { list[i].bindP = m.p; list[i].bindQ = m.q; }); return list; };
  // Everything in look.props, fitted to this body by props.js. Hats press the hair flat in place. Dark lenses belong to the
  // solid part, clear ones are left out: seen from here they are only their frame. A beard is drawn with the lashes.
  function worn(p, props, names) {
    const list = (props || []).map(x => (typeof x === 'string' ? { name: x } : x)); if (!list.length) return {}; const f = fit(sourceOf({ ...p, list: joints(p, names) }), list);
    const all = [f.solid, f.dark && f.lens].filter(Boolean); if (!all.length) return { beard: f.beard }; const g = new Geometry(), index = []; let n = 0; for (const a of all) { for (const i of a.index) index.push(i + n); n += a.attributes.position[0].length / 3; } g.setIndex(index);
    for (const k in all[0].attributes) { const w = all[0].attributes[k][1], o = new all[0].attributes[k][0].constructor(n * w); let at = 0; for (const a of all) { o.set(a.attributes[k][0], at); at += a.attributes[k][0].length; } g.setAttribute(k, new STAND_IN.BufferAttribute(o, w)); } return { solid: g, frame: f.frame, beard: f.beard };
  }
  // The hairs of a beard as part of the lashes: the same sheet, always at one spot of the picture that is full of ink.
  const INK = [220 / 1024, 962 / 1024];
  function whiskers({ attributes: a, index, roots }, slots, skin) {
    const n = a.position[0].length / 3, g = new Geometry(), c = a.color[0], ink = [0, 1, 2].map(k => { let m = .001; for (let i = 0; i < n; i++) m = Math.max(m, c[i * 4 + k]); return m; });
    for (const k of ['position', 'normal', 'skinIndex', 'skinWeight', 'point']) g.setAttribute(k, new STAND_IN.BufferAttribute(a[k][0], a[k][1])); g.setAttribute('uv', new STAND_IN.BufferAttribute(Float32Array.from({ length: n * 2 }, (_, i) => INK[i & 1]), 2)); g.setAttribute('color', new STAND_IN.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => c[Math.floor(i / 3) * 4 + i % 3] / ink[i % 3]), 3)); g.setIndex(index);
    const m = merge('lash', [{ g, slot: slots.length }]); m.sheer = Float32Array.from({ length: n }, (_, i) => c[i * 4 + 3]); m.roots = roots; slots.push({ kind: 'lash', uInk: ink, uAmount: [50, 0], uCell: [0, 0, 1, 1], uNear: .004 });
    // from afar it is a tone of the skin
    const by = new Map(); for (let i = 0; i < roots; i++) { const v = index[i]; by.set(a.point[0][v], Math.min(1, c[v * 4 + 3] * 1.3)); } m.tone = skin.color.slice(); skin.point.forEach((b, i) => { if (by.has(b) && b < 65535) m.tone[i * 3] = Math.max(m.tone[i * 3], by.get(b)); }); return m;
  }
  // level 1 keeps some of its hairs, level 2 only the shadow of the roots, each a little darker for what is missing
  function beardLevel(m, level) {
    const all = (m.index.length - m.roots) / 12, keep = Math.min(all, [1200, 260, 0][level]), under = m.index.subarray(0, m.roots), index = [...(level > 1 ? simplify({ ...m, color: Float32Array.from(m.color, (_, i) => m.sheer[Math.floor(i / 3)]) }, under, 300, [.05, 0, .6]) : under)]; for (let k = 0; k < keep; k++) { const a = m.roots + Math.floor(k * all / keep) * 12; index.push(...m.index.subarray(a, a + 12)); }
    const sheer = m.sheer.slice(); for (let i = 0; i < m.roots; i++) sheer[m.index[i]] = Math.min(1, m.sheer[m.index[i]] * [1.1, 1.25, 1.4][level]); return compact({ ...m, sheer }, index);
  }

  // ---- what people.make() built, merged per kind; every point knows which settings row it uses
  // pose: the clothes as they were draped on somebody sitting that way ('' while standing and walking).
  async function harvest(look, pose = '', light = false) {
    const p = await makers[light ? 1 : 0].make(look), kinds = {}, slots = [{}], names = Object.keys(p.bones); let source = null; const coated = p.group.children.some(m => COATS.test(m.name)); if (pose) p.drape(pose);
    for (const m of p.group.children) {
      const kind = m.material?.name; if (!kind || kind === 'hair-soft') continue;
      if (!KINDS.includes(kind)) throw new Error(`people parts: no batch for "${kind}"`);
      const u = {}; for (const [k, { value: x }] of Object.entries(m.material.userData.u)) u[k] = x?.name ?? x?.toArray?.() ?? x;
      for (const k of ['map', 'normalMap']) if (m.material[k]) u[k] = m.material[k].name; u.roughness = m.material.roughness; u.kind = kind; if (kind === 'cloth' && look.dye) u.dye = DYES.findIndex(k => look.dye[k] === u.map.replace(/-[fm]-c$/, '')) + 1;
      if (kind === 'cloth') { // stripes, checks and sleeves of another colour (props.js): where a point lies in them travels with the point
        const garment = look.wear?.find(w => m.name === 'cloth-' + w.name), which = PATTERNS.indexOf(garment?.pattern) + 1; u.uPattern = which; u.uCuff = 0;
        if (which) { const q = patternPoints(source ||= sourceOf({ ...p, list: joints(p, names) }), m.geometry.attributes.position.array, m.geometry.attributes.uv.array, m.geometry.panels, m.geometry.index, garment?.number), n = q.on.length, all = new Float32Array(n * 5); for (let i = 0; i < n; i++) { for (let c = 0; c < 4; c++) all[i * 5 + c] = q.at[i * 4 + c]; all[i * 5 + 4] = q.on[i]; } m.geometry.setAttribute('pat', new STAND_IN.BufferAttribute(all, 5)); u.uCuff = q.cuff; }
      }
      if (!pose && kind === 'cloth' && (COATS.test(m.name) || coated && /^cloth-(skirt|dress|chima)/.test(m.name))) hang(m.geometry, p.skeleton, names);
      if (pose && m.geometry.poses && (pose !== 'lie' || m.geometry.poses.includes(pose))) sitDown(m.geometry, pose);
      (kinds[kind] ||= []).push({ g: m.geometry, slot: slots.length }); slots.push(u);
    }
    const extra = worn(p, look.props, names); if (extra.solid) kinds.prop = [{ g: extra.solid, slot: 0 }];
    if (slots.length + (extra.beard ? 1 : 0) > SLOTS) throw new Error('people parts: too many pieces');
    const f = p.face.uniforms; for (const k of ['uMood', 'uMood2', 'uLife', 'uFit']) slots[0][k] = f[k].value.toArray?.() ?? f[k].value;
    const bones = joints(p, names);
    const out = { light, slots, bones, leg: p.leg, bodyY: p.bodyY, seed: look.seed, age: look.shape?.old || 0, skirt: p.skirted || Object.keys(p.seats).length ? p.slack : -1, seats: p.seats, knees: p.knees, lies: p.lies, lap: p.lap, kinds: {} };
    for (const k in kinds) out.kinds[k] = merge(k, kinds[k]); const fine = p.group.children.find(m => m.material?.name === 'hair-soft'); if (fine && kinds.hair?.length === 1) { out.kinds.hair.soft = fine.geometry.index.array; Object.assign(out.kinds.hair, kinds.hair[0].g.ready); } // tips and single hairs
    if (look.props?.some(x => (x.name || x) === 'gloves')) { // the skin inside is never seen, and the triangles go to the gloves
      const m = out.kinds.skin, hand = Uint8Array.from({ length: m.position.length / 3 }, (_, i) => { let b = 0; for (let k = 1; k < 4; k++) if (m.weights[i * 4 + k] > m.weights[i * 4 + b]) b = k; return HAND.test(names[m.joints[i * 4 + b]]) ? 1 : 0; });
      m.index = m.index.filter((_, i) => { i -= i % 3; return !(hand[m.index[i]] && hand[m.index[i + 1]] && hand[m.index[i + 2]]); }); out.gloved = true;
    }
    if (extra.frame) out.frame = extra.frame;
    if (extra.beard) out.beard = whiskers(extra.beard, slots, out.kinds.skin);
    return out;
  }

  // A coat follows the thighs down to about the knee; what is below hangs from there and swings only part of the way, or its hem would
  // stand out like a board. So the four joints that carry it (Skirt.*) hand over to the hips from there on. Seated shapes were
  // draped with the full share. A skirt under a coat does the same, to stay inside. How much is left of the swing is judged by eye.
  function hang(g, skeleton, names) {
    const at = g.attributes.position.array, J = g.attributes.skinIndex.array, W = g.attributes.skinWeight, w = W.array = W.array.slice(), hips = names.indexOf('Hips'), top = skeleton.inverses[names.indexOf('Skirt.FL')].p[1], skirt = names.map(n => n.startsWith(SHELL));
    for (let i = 0; i < at.length / 3; i++) {
      const d = top - at[i * 3 + 1]; if (d <= FREE) continue; const keep = (FREE + (d - FREE) * SWAY) / d; let given = 0, to = -1;
      for (let j = i * 4; j < i * 4 + 4; j++) { if (skirt[J[j]] && w[j]) { const x = Math.round(w[j] * keep); given += w[j] - x; w[j] = x; } if (J[j] === hips && w[j] || to < 0 && !w[j]) to = j; }
      if (!given) continue; if (to < 0) { to = i * 4; for (let j = to + 1; j < i * 4 + 4; j++) if (w[j] < w[to]) to = j; } if (J[to] !== hips) { J[to] = hips; } w[to] += given;
    }
  }

  function sitDown(g, pose) { g.upright = g.attributes.position.array.slice(); const i = Math.max(0, g.poses.indexOf(pose)); for (const k of ['position', 'normal']) { const a = g.attributes[k].array, d = g.morphAttributes[k][i].array; for (let j = 0; j < a.length; j++) a[j] += d[j]; } }

  function merge(kind, list) {
    let n = 0, t = 0; for (const { g } of list) { n += g.attributes.position.count; t += g.index.length; }
    const o = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), uv: new Float32Array(n * 2), color: new Float32Array(n * 3).fill(1), joints: new Uint8Array(n * 4), weights: new Uint8Array(n * 4), slot: new Uint16Array(n), point: new Uint16Array(n).fill(65535), index: new Uint32Array(t) };
    if (kind === 'skin') o.lid = new Uint8Array(n * 4); if (kind === 'hair') o.strand = new Float32Array(n * 4); if (kind === 'cloth') o.pat = new Float32Array(n * 5); if (kind === 'prop') { o.finish = new Float32Array(n * 4); o.edge = new Float32Array(n); }
    let v = 0, i = 0;
    for (const { g, slot } of list) { // the packs open lid marks as shares of one, the copy keeps them as bytes
      const a = g.attributes, c = a.position.count, put = (to, from, w) => { if (from) to.set(from.array, v * w); };
      put(o.position, a.position, 3); put(o.normal, a.normal, 3); put(o.color, a.color, 3); put(o.joints, a.skinIndex, 4); put(o.weights, a.skinWeight, 4); put(o.point, a.point, 1); if (o.lid && a.lid) for (let j = 0, x = a.lid.array, k = x instanceof Float32Array ? 255 : 1; j < x.length; j++) o.lid[v * 4 + j] = Math.round(x[j] * k); if (o.strand) put(o.strand, a.strand, 4); if (o.pat) put(o.pat, a.pat, 5); if (o.finish) { put(o.finish, a.finish, 4); put(o.edge, a.edge, 1); }
      const norm = a.uv.normalized ? 1 / (2 ** (a.uv.array.BYTES_PER_ELEMENT * 8) - 1) : 1; for (let k = 0; k < c * 2; k++) o.uv[v * 2 + k] = a.uv.array[k] * norm;
      o.slot.fill(slot, v, v + c); for (let k = 0; k < g.index.length; k++) o.index[i++] = g.index[k] + v; v += c;
    }
    return o;
  }

  // ---- fewer triangles. Points keep their place, so expressions, joints and settings still fit.
  // Only full marks count, and hardly: with the soft edges weighed in, few triangles are left for the mouth and the chin tears.
  const whole = (mark) => (mark === 255 ? 1 / 255 : 0);
  function simplify(m, index, target, w, lock = null) {
    if (index.length <= target * 3) return index;
    const n = m.position.length / 3, W = 5 + (m.lid ? 2 : 1), at = new Float32Array(n * W);
    for (let i = 0; i < n; i++) { const o = i * W; at[o] = m.normal[i * 3]; at[o + 1] = m.normal[i * 3 + 1]; at[o + 2] = m.normal[i * 3 + 2]; at[o + 3] = m.uv[i * 2]; at[o + 4] = m.uv[i * 2 + 1]; at[o + 5] = m.color[i * 3]; if (m.lid) { at[o + 5] = whole(m.lid[i * 4 + 3]); at[o + 6] = whole(m.lid[i * 4 + 2]); } }
    return S.simplifyWithAttributes(index, m.position, 3, at, W, [w[0], w[0], w[0], w[1], w[1], w[2], ...(m.lid ? [w[2]] : [])], lock, Math.floor(target) * 3, 1, ['Sparse', ...(w[3] || [])])[0];
  }
  // Triangles along the edge of a lapel or pocket are listed twice (library.py). Twice they pin their corners in place, and the panels
  // between them would shrink instead until the coat has holes.
  function once(t) {
    const seen = new Set(), out = [];
    for (let i = 0; i < t.length; i += 3) { const [a, b, c] = [t[i], t[i + 1], t[i + 2]], k = a < b && a < c ? (a * 2 ** 17 + b) * 2 ** 17 + c : b < c ? (b * 2 ** 17 + c) * 2 ** 17 + a : (c * 2 ** 17 + a) * 2 ** 17 + b; if (!seen.has(k)) { seen.add(k); out.push(a, b, c); } }
    return Uint32Array.from(out);
  }
  // Clothes. Cut together they share the triangles where they matter most. But a skirt of tiers or of woven pleats has so many points
  // that it takes the triangles of sleeves, tights and shoes, or loose bits are dropped until nothing is left. Then each garment gets
  // a share of its own.
  const size = (p, a, b, c) => { const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], X = p[c] - p[a], Y = p[c + 1] - p[a + 1], Z = p[c + 2] - p[a + 2]; return Math.hypot(y * Z - z * Y, z * X - x * Z, x * Y - y * X); };
  function garments(m, total, w) {
    const T = once(m.index), whole = simplify(m, T, total, w); if (whole.length === T.length) return whole;
    const by = new Map(), left = new Map(); for (let t = 0; t < T.length; t += 3) { const q = m.slot[T[t]]; if (!by.has(q)) by.set(q, []); by.get(q).push(T[t], T[t + 1], T[t + 2]); }
    for (const i of whole) left.set(m.slot[i], (left.get(m.slot[i]) || 0) + 1);
    let sum = 0, fair = true; const weight = new Map(); for (const g of by.values()) { let a = 0; for (let i = 0; i < g.length; i += 3) a += size(m.position, g[i] * 3, g[i + 1] * 3, g[i + 2] * 3); const k = g.length ** .4 * Math.sqrt(a); weight.set(g, k); sum += k; } const share = g => Math.min(g.length / 3, Math.round(total * weight.get(g) / sum));
    for (const [q, g] of by) if ((left.get(q) || 0) < .3 * Math.min(g.length, share(g) * 3)) fair = false;
    if (fair) return whole;
    const out = [];
    for (const g of by.values()) {
      const all = Uint32Array.from(g), many = share(g); let t = simplify(m, all, many, [...w.slice(0, 3), ['Permissive']]);
      if (t.length < Math.min(all.length, many * 3) * .6) t = simplify(m, all, many, w.slice(0, 3)); // no dropping of bits
      if (t.length > many * 4.5) { const p = simplify(m, all, many, [...w.slice(0, 3), ['Permissive']]); if (p.length < t.length) t = p; } // points may leave the seams of the picture: a stretched stitch is seen by nobody, a hole by everybody
      if (t.length > many * 9) t = S.simplifySloppy(all, m.position, 3, null, many * 3, 1)[0]; // tears cloth open, so only for one that nothing else makes lighter
      for (const x of t) out.push(x);
    }
    return Uint32Array.from(out);
  }
  // The face gets most of the skin's triangles: that is where people look. First the rest shrinks while the face stands
  // still, then the face, always as one sheet, so no crack opens between the two.
  function skinIndex(m, total, face, w) {
    const n = m.position.length / 3, head = new Uint8Array(n), rest = new Uint8Array(n); let f = 0; for (let i = 0; i < n; i++) { head[i] = whole(m.lid[i * 4 + 3]) || m.point[i] < 65535 ? 1 : 0; rest[i] = 1 - head[i]; }
    for (let i = 0; i < m.index.length; i += 3) f += head[m.index[i]] | head[m.index[i + 1]] | head[m.index[i + 2]];
    return simplify(m, simplify(m, m.index, f + total * (1 - face), w, head), total, w, rest);
  }

  // Hair is strips of rungs, two points each, in random order: use the first ones, with fewer rungs, and make them wider.
  function strips(m) {
    const out = []; let first = m.index[0], last = first; const end = () => out.push([first, (last - first + 1) / 2]);
    for (let i = 0; i < m.index.length; i += 6) { const a = m.index[i]; if (a !== last - 1 && i) { end(); first = last = a; } last = a + 3; } end(); return out;
  }
// Cuts from taper() in scripts/people/hair.py: more than half of their strips are clipped hairs of three points, in other styles under a tenth.
  const tapered = m => { const list = strips(m); return list.filter(x => x[1] < 4).length > list.length * .3; };
  function hairLevel(m, target, rungs, wider) {
    const list = strips(m), long = list.reduce((k, x) => k + Math.min(rungs, x[1]), 0) / list.length, count = Math.min(list.length, Math.floor(target / (rungs - 1) / 2 * rungs / long)), // short hair has strips of few points: more of them for the same room
      share = count / (m.whole || list.length), grow = 1 + (1 / Math.sqrt(share) - 1) * wider;
    const pick = [], index = [];
    for (let s = 0; s < count; s++) {
      const [first, n] = list[Math.floor(s * (share > .6 ? 1 / share : 1))], r = Math.min(rungs, n), b = pick.length;
      for (let k = 0; k < r; k++) { const q = first + 2 * Math.round(k * (n - 1) / (r - 1)); pick.push(q, q + 1); }
      for (let k = 0; k < r - 1; k++) { const q = b + 2 * k; index.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
    }
    const o = take(m, pick); o.index = Uint32Array.from(index);
    for (let i = 0; i < o.position.length; i += 6) for (let c = 0; c < 3; c++) { const mid = (o.position[i + c] + o.position[i + 3 + c]) / 2, d = (o.position[i + 3 + c] - o.position[i + c]) / 2 * grow; o.position[i + c] = mid - d; o.position[i + 3 + c] = mid + d; }
    return o;
  }
  // The outside of a hairstyle as one closed sheet around the head. Every column runs from its own hem to the crown, so fringes, ears and partings stay.
  // A tapered cut gets even rings; other hair keeps to the points of its strands, which hang freely.
  function shell(m, around, rows, inset, hem, end, fray = 0) {
    const short = tapered(m), away = fray && !short ? AWAY : 9; // the farthest sheet has no strands with it and draws the tail itself
    const P = m.position, n = P.length / 3, R = .105, top0 = R * Math.PI / 2; let top = -9, cx = 0, cz = 0; for (let i = 0; i < n; i++) top = Math.max(top, P[i * 3 + 1]);
    let c = 0; for (let i = 0; i < n; i++) if (P[i * 3 + 1] > top - .16) { cx += P[i * 3]; cz += P[i * 3 + 2]; c++; } cx /= c; cz /= c;
    // Rows sit at the same heights all around, so hair beside the face never gets joined to hair above it.
    const cy = top - R, pick = [], pos = [], cells = Array.from({ length: around * rows }, () => []), all = [], space = (i, j) => Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]); let low = 0;
    const solid = new Uint8Array(n); for (const i of m.index) solid[i] = 1; // not the fine loose strands, whose blended drawing ends close by: as a sheet they became flaps at the temples
    for (let i = 0; i < n; i += 2) { const x = P[i * 3] - cx, y = P[i * 3 + 1] - cy, z = P[i * 3 + 2] - cz, flat = Math.hypot(x, z), h = y < 0 ? y : R * Math.atan2(y, flat); all.push([h, y < 0 ? flat : Math.hypot(flat, y), i, Math.floor((Math.atan2(x, z) / (2 * Math.PI) + 1) * around + .5) % around, space(i, i + 1) * (i + 2 < n ? Math.min(.03, space(i, i + 2)) : 0)]); if (solid[i]) low = Math.min(low, h); }
    const down = Math.max(1, Math.min(rows - 5, Math.ceil(-low / .045))), up = rows - 1 - down, at = Array.from({ length: rows }, (_, r) => r < down ? low * (1 - r / down) : top0 * (r - down) / up), id = new Int32Array(around * rows).fill(-1);
    const fine = cells.map(() => []); for (const q of all) { let r = 0; while (r < rows - 1 && q[0] > (at[r] + at[r + 1]) / 2) r++; (solid[q[2]] ? cells : fine)[r * around + q[3]].push(q); }
    const crown = cells.slice((rows - 1) * around).flat().sort((p, q) => p[1] - q[1]), peak = crown[Math.floor(crown.length * .82)] || all[0];
    // how much of a cell the strands there would cover if they lay side by side
    const cover = (r, a, c = cells[r * around + a]) => { let area = 0, far = 0; for (const q of c) { area += q[4]; far += q[1]; } return c.length ? area / (far / c.length * 2 * Math.PI / around * (r ? (at[Math.min(rows - 1, r + 1)] - at[r - 1]) / 2 : at[1] - at[0])) : 0; };
    pick.push(peak[2]); pos.push(cx, cy + peak[1] * inset, cz);
    for (let a = 0; a < around; a++) {
      id[(rows - 1) * around + a] = 0; const angle = a / around * 2 * Math.PI; let near = peak[2], far = peak[1], open = false; // the last strand of this column and how far out it lies
      for (let r = rows - 2; r >= 0; r--) {
        const b = cells[r * around + a]; b.sort((p, q) => p[1] - q[1]); const need = q => { if (open && at[q] < HIGH) while (cover(q, a, cells[q * around + a].concat(fine[q * around + a])) < THICK) if (--q < 0) return Infinity; return hem; }; // hair that parts over the forehead ends where nothing thick follows below
        if (cover(r, a) < need(r)) { // Hair leaves a whorl or a parting, so few strands lie there. High on the head the sheet goes on over such a spot; only a tapered cut may be bald.
          if (short || at[r] < HIGH) break;
          const by = b.length ? b[Math.floor(b.length * .82)] : [0, far, near], e = at[r] / R, q = Math.min(by[1] * 1.06, far) * inset; id[r * around + a] = pick.length; pick.push(by[2]); pos.push(cx + Math.sin(angle) * q * Math.cos(e), cy + Math.sin(e) * q, cz + Math.cos(angle) * q * Math.cos(e)); near = by[2]; open = Math.cos(angle) > .4; continue;
        }
        const under = b[Math.floor(b.length * .3)], over = b[Math.floor(b.length * .82)], hit = over[1] - under[1] > away ? under : over, last = r === 0 || cover(r - 1, a) < need(r - 1), h = last ? b.map(q => q[0]).sort((p, q) => p - q)[Math.floor(b.length * end)] : at[r], e = Math.max(0, h / R), q = Math.max(hit[1] * inset, under[1]); // never under the roots, or skin shows through
        id[r * around + a] = pick.length; pick.push(hit[2]); near = hit[2]; far = hit[1];
        if (short) pos.push(cx + Math.sin(angle) * q * Math.cos(e), h < 0 ? cy + h : cy + Math.sin(e) * q, cz + Math.cos(angle) * q * Math.cos(e)); else pos.push(P[hit[2] * 3], P[hit[2] * 3 + 1], P[hit[2] * 3 + 2]);
      }
    }
    const o = take(m, pick), index = []; o.position.set(pos);
    // The last point of a column of hanging hair is moved on by `fray`: it carries the ends in the picture of the strands, which are thinner than the hair above. Hair combed back or tied up only passes there, or has its roots there.
    const tips = []; if (fray && !short) for (let a = 0; a < around; a++) { let r = 0; while (r < rows - 2 && id[r * around + a] < 0) r++; const v = id[r * around + a], w = id[(r + 1) * around + a]; if (v <= 0 || w <= 0) continue; const b = cells[r * around + a]; if (b.filter(q => m.uv[q[2] * 2 + 1] > .8).length < b.length * .3) continue; const d = [0, 1, 2].map(c => pos[v * 3 + c] - pos[w * 3 + c]), l = Math.hypot(...d) || 1; for (let c = 0; c < 3; c++) o.position[v * 3 + c] += d[c] / l * fray; tips.push([v, w, a]); }
    const out = v => Math.hypot(pos[v * 3] - cx, Math.max(0, pos[v * 3 + 1] - cy), pos[v * 3 + 2] - cz);
    for (let r = 0; r < rows - 1; r++) for (let a = 0; a < around; a++) { const q = [r * around + a, r * around + (a + 1) % around, (r + 1) * around + a, (r + 1) * around + (a + 1) % around].map(x => id[x]); for (const t of [[q[0], q[1], q[2]], [q[1], q[3], q[2]]]) if (Math.min(...t) >= 0 && Math.max(...t.map(out)) - Math.min(...t.map(out)) < away && t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) index.push(...t); }
    if (index.length < 180 && hem > .03) return shell(m, around, rows, inset, hem * .7, end, fray); // thinning hair covers little, yet must not vanish further away
    id.forEach((v, k) => { if (v < 0) return; const r = Math.floor(k / around), a = k % around; o.uv[v * 2] = short || !fray ? (a % 2 ? .8 : .2) / 8 : ACROSS[a % 2]; o.uv[v * 2 + 1] = r % 2 ? .36 : .12; o.color[v * 3] = .7; o.color[v * 3 + 1] = DEEP; o.strand.set([0, -1, 0, 0], v * 4); });
    for (const [v, w, a] of tips) { o.uv[v * 2 + 1] = .9 + .03 * (a * 7 % 4); o.uv[w * 2 + 1] = .5; }
    o.index = Uint32Array.from(index); o.normal.set(smooth(o.position, o.index)); return o;
  }
  const sheet = (m, i) => (m.shells ? compact(m, m.shells[i]) : shell(m, ...SHELLS[i]));
  function smooth(v, t) {
    const n = new Float32Array(v.length); for (let i = 0; i < t.length; i += 3) { const [a, b, c] = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3], x1 = v[b] - v[a], y1 = v[b + 1] - v[a + 1], z1 = v[b + 2] - v[a + 2], x2 = v[c] - v[a], y2 = v[c + 1] - v[a + 1], z2 = v[c + 2] - v[a + 2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2; for (const o of [a, b, c]) { n[o] += x; n[o + 1] += y; n[o + 2] += z; } }
    for (let i = 0; i < n.length; i += 3) { const l = 1 / (Math.hypot(n[i], n[i + 1], n[i + 2]) || 1); n[i] *= l; n[i + 1] *= l; n[i + 2] *= l; } return n;
  }

  const WIDTH = { position: 3, normal: 3, uv: 2, color: 3, joints: 4, weights: 4, slot: 1, point: 1, lid: 4, strand: 4, finish: 4, edge: 1, sheer: 1, pat: 5 };
  function take(m, pick) { const o = {}; for (const k in WIDTH) if (m[k]) { const w = WIDTH[k], a = o[k] = new m[k].constructor(pick.length * w); for (let i = 0; i < pick.length; i++) for (let c = 0; c < w; c++) a[i * w + c] = m[k][pick[i] * w + c]; } return o; }
  function compact(m, index) { const map = new Int32Array(m.position.length / 3).fill(-1), pick = [], t = new Uint32Array(index.length); for (let i = 0; i < index.length; i++) { const v = index[i]; if (map[v] < 0) { map[v] = pick.length; pick.push(v); } t[i] = map[v]; } const o = take(m, pick); o.index = t; return o; }
  function join(a, b) { const o = {}, n = a.position.length / 3; for (const k in WIDTH) if (a[k]) { o[k] = new a[k].constructor(a[k].length + b[k].length); o[k].set(a[k]); o[k].set(b[k], a[k].length); } o.index = new Uint32Array(a.index.length + b.index.length); o.index.set(a.index); o.index.set(b.index.map(x => x + n), a.index.length); return o; }

  function reduce(h, level) {
    const s = SHARE[level], K = h.kinds, o = {}; if (!level) { for (const k in K) if (!K[k].soft) o[k] = compact(K[k], K[k].index); else { const { index, soft } = K[k], all = new Uint32Array(index.length + soft.length); all.set(index); all.set(soft, index.length); o[k] = compact(K[k], all); o[k].solid = index.length; } return shave(o, h, level); }
    o.skin = compact(K.skin, skinIndex(K.skin, s.skin * (h.gloved ? .7 : 1), .72, level === 1 ? [.4, 1.2, .35] : [.25, .6, .3]));
    for (const k of ['eyes', 'lash', 'teeth']) if (s[k]) o[k] = compact(K[k], simplify(K[k], K[k].index, s[k], [.1, .4, 0]));
    o.cloth = compact(K.cloth, garments(K.cloth, s.cloth - (K.prop && level > 1 ? PROP[level] / 2 : 0), level === 1 ? [.35, .5, .1] : [.25, .2, .1]));
    if (K.prop) o.prop = compact(K.prop, simplify(K.prop, K.prop.index, propRoom(K.prop, level, h.gloved ? 1.3 : 3), level === 1 ? [.3, 0, .2] : [.15, 0, .2, ['Prune']]));
    // A tapered cut has short hairs all over the head: fewer of them leave holes, so a closed sheet lies below.
    if (K.hair) o.hair = level === 1 ? (tapered(K.hair) ? join(hairLevel(K.hair, s.hair - 420, 6, .8), shell(K.hair, 20, 14, .95, .9, .7)) : hairLevel(K.hair, s.hair, 6, .95)) : join(hairLevel(K.hair, s.hair - 420, 5, .55), sheet(K.hair, 0));
    if (o.hair && level === 2) o.hair.point.fill(0);          // marks hair that is drawn without its soft edges
    return shave(o, h, level);
  }
  function shave(o, h, level) { if (h.beard) { o.lash.sheer = new Float32Array(o.lash.position.length / 3).fill(1); o.lash = join(o.lash, beardLevel(h.beard, level)); } return o; }

  // ---- far away: one small mesh with its colours in the points, on a shared skeleton
  // A person's far points are moved from their own bind pose into that of the nearest shared rig, so one baked walk fits everybody.
  function addRig(h, sex) {
    const r = { sex, bones: h.bones, leg: h.leg, bodyY: h.bodyY, head: h.bones.find(b => b.name === 'Head').bindP[1] }; rigs.push(r);
  }
  const inward = b => ({ p: b.bindP, q: [-b.bindQ[0], -b.bindQ[1], -b.bindQ[2], b.bindQ[3]] }); // from the body into the space of a joint
  async function far(h, sex) {
    const atHead = h.bones.findIndex(b => b.name === 'Head'), skull = h.bones[atHead].bindP, head = skull[1];
    let rig = 0; rigs.forEach((r, i) => { const d = x => Math.abs(h.leg / head - x.leg / x.head) + (x.sex === sex ? 0 : .02); if (d(r) < d(rigs[rig])) rig = i; }); const ref = rigs[rig], scale = head / ref.head;
    const K = { ...h.kinds, ...(h.light && { cloth: dense(h.kinds.cloth) }), ...(h.beard && { skin: { ...h.kinds.skin, color: h.beard.tone } }) }, s = SHARE[3], tights = h.slots.reduce((a, u) => Math.max(a, sockOf(u.uSock || 0)?.top || 0), 0), coats = new Set(h.slots.flatMap((u, i) => (/^(coat|puffer|jacket)/.test(u.map) ? [i] : []))), tone = {}, seen = compact(h.kinds.cloth, h.kinds.cloth.index); tuck(seen, h.light ? K.cloth : seen, true, 0);
    const face = farSkin(K.skin, K.lash, s.skin * (h.gloved ? .7 : 1), skull, h.bones.find(b => b.name === 'Neck')?.bindP);
    tone.skin = face.mesh;
    tone.cloth = compact(seen, garments(seen, s.cloth, [.15, .02, .1, ['Prune']]));
    if (K.prop) tone.prop = compact(K.prop, farProps(K.prop, h.frame, h.gloved, atHead));
    if (K.hair) tone.hair = sheet(K.hair, 1);
    tone.marks = marks(K.lash, h.slots, face);
    const names = h.bones.map(b => b.name), order = [...bank.bones, ...names.filter(n => n.startsWith(SHELL))], to = new Int8Array(names.length), move = [];
    names.forEach((n, i) => { let b = h.bones[i]; while (b && !order.includes(b.name)) b = h.bones[names.indexOf(b.parent)]; to[i] = b ? order.indexOf(b.name) : 0; });
    // fingers are laid in a relaxed hand and then belong to the wrist
    const hand = ref.hand ||= restingHand(ref.bones), pose = names.map(() => null); names.forEach((n, i) => { const r = ref.bones[i]; if (order.includes(n) || !r.parent) { pose[i] = { p: r.bindP, q: r.bindQ }; return; } const up = pose[names.indexOf(r.parent)], q = hand[n] || r.rest, d = rotate(up.q, r.offset); pose[i] = { p: [up.p[0] + d[0], up.p[1] + d[1], up.p[2] + d[2]], q: times(up.q, q) }; });
    const parts = []; let n = 0, t = 0; for (const k in tone) { n += tone[k].position.length / 3; t += tone[k].index.length; }
    const o = { position: new Float32Array(n * 3), normal: new Int8Array(n * 4), color: new Uint8Array(n * 4), joints: new Uint8Array(n * 4), index: new Uint16Array(t) }; let v = 0, ti = 0; o.from = tone.skin.position; const P = [0, 0, 0], N = [0, 0, 0], at = [0, 0, 0], d = [0, 0, 0], w = new Float32Array(FAR_BONES), home = h.bones.map(inward);
    for (const k in tone) {
      const m = tone[k], c = m.position.length / 3; if (k === 'marks') ink(m, o, tone.skin.position.length / 3, v); else if (k === 'hair' || k === 'prop') { await colours(k, m, h.slots, o.color, v); if (k === 'hair') { m.ink = fringe(m); ink(m, o, tone.skin.position.length / 3, v); } } else { const all = h.light && k === 'cloth' ? K.cloth : compact(K[k], K[k].index), n0 = all.position.length / 3, col = new Uint8Array(n0 * 4); await colours(k, all, h.slots, col, 0); average(all, col, m, o.color, v, k === 'skin' ? 1.35 : 1); tuck(m, K.cloth, k === 'cloth', .014, k === 'skin' ? tights : 0, k === 'cloth' ? coats : null, k === 'skin' ? face.throat : undefined); }
      // Averaging from the full skin also copies the original socket normals.
      // Light the new cheeks as one surface, without shadows from the eye holes.
      if (k === 'skin' && face.mouth) {
        const normal = smooth(m.position, m.index);
        for (let i = 0; i < normal.length; i += 3) if (m.position[i + 1] >= face.throat) {
          m.normal[i] = normal[i]; m.normal[i + 1] = normal[i + 1]; m.normal[i + 2] = normal[i + 2];
        }
      }
      for (let i = 0; i < c; i++) {
        P[0] = P[1] = P[2] = N[0] = N[1] = N[2] = 0; w.fill(0);
        for (let j = 0; j < 4; j++) { const x = m.weights[i * 4 + j] / 255; if (!x) continue; const b = m.joints[i * 4 + j], { p, q } = home[b], e = pose[b], s = e.spin ||= times(e.q, q); for (let k = 0; k < 3; k++) at[k] = m.position[i * 3 + k] - p[k]; rotate(q, at, at); for (let k = 0; k < 3; k++) at[k] /= scale; rotate(e.q, at, at); for (let k = 0; k < 3; k++) { P[k] += x * (at[k] + e.p[k]); d[k] = m.normal[i * 3 + k]; } rotate(s, d, d); for (let k = 0; k < 3; k++) N[k] += x * d[k]; w[to[b]] += x; }
        const l = 127 / (Math.hypot(N[0], N[1], N[2]) || 1), at3 = (v + i) * 3, at4 = (v + i) * 4; for (let k = 0; k < 3; k++) { o.position[at3 + k] = P[k]; o.normal[at4 + k] = Math.round(N[k] * l); }
        let a = 0, b = 0; for (let q = 1; q < FAR_BONES; q++) if (w[q] > w[a]) a = q; w[a] *= -1; for (let q = 1; q < FAR_BONES; q++) if (w[q] > w[b] || b === a) b = q; o.joints[at4] = a; o.joints[at4 + 1] = b; o.joints[at4 + 2] = Math.round(255 * -w[a] / (Math.max(0, w[b]) - w[a])); o.joints[at4 + 3] = h.slots[m.slot[i]].dye || 0;
      }
      parts.push([k, ti, ti + m.index.length, m.slot]); for (let i = 0; i < m.index.length; i++) o.index[ti++] = m.index[i] + v; v += c;
    }
    o.index = lighter(o, o.index.slice(0, ti), parts, names.map((n, i) => (/^(Head|Neck)$/.test(n) ? to[i] : -1))); o.solid = ti; delete o.from;
    return { rig, scale, mesh: o, spans: parts.map(p => p.slice(0, 3)) }; // which triangles are skin, cloth, prop, hair and marks (tools/pc/world/passer.mjs)
  }
  // A thin frame collapses to a few points when reduced with a pack,
  // gloves or a mask. Spend part of the same budget on continuous rims.
  function farProps(m, frame, gloved, head) {
    const budget = propRoom(m, 3, gloved ? 1.3 : 3), w = [.1, 0, .2, ['Prune']];
    if (!frame) return simplify(m, m.index, budget, w);
    const { first, last, wire } = frame, t = m.index, left = budget - wire.length / 3;
    const face = [], rest = [];
    for (let i = 0; i < t.length; i += 3) {
      if (i >= first && i < last) continue;
      const dst = m.joints[4 * t[i]] === head ? face : rest;
      dst.push(t[i], t[i + 1], t[i + 2]);
    }
    if (!face.length && !rest.length) return wire;
    const reserved = rest.length ? Math.ceil(left * .38) : 0;
    const cap = simplify(m, Uint32Array.from(face), left - reserved, w);
    const body = simplify(m, Uint32Array.from(rest), Math.max(reserved, left - cap.length / 3), w);
    return [...wire, ...cap, ...body];
  }

  // The head in a shared walk is only a handful of pixels high until somebody
  // passes the camera. Keep the profile of that person's own face at both sizes.
  // Trace the skin round the head, more finely between the temples. The samples
  // are source vertices, so they keep their skin tone and joint weights.
  function farSkin(m, lash, total, skull, neck) {
    const p = m.position, a = lash.position, weights = [.12, .1, .3];
    const fallback = () => ({ mesh: compact(m, skinIndex(m, total, .6, weights)) });
    if (!neck || !a.length) return fallback();
    // The distance from the centre to the outside brow scales with the skull.
    let w = 0, y = 0, z = 0;
    for (let i = 0; i < a.length; i += 3) {
      w = Math.max(w, Math.abs(a[i]));
      y += a[i + 1]; z += a[i + 2];
    }
    y *= 3 / a.length; z *= 3 / a.length;
    let crown = 0, chin = y, tip = -1;
    for (let i = 0; i < p.length; i += 3) {
      if (p[i + 1] > p[crown + 1]) crown = i;
      const h = p[i + 1] - y;
      if (h < -2.14 * w || h > 0 || Math.abs(p[i]) > .23 * w) continue;
      if (p[i + 2] > z - .41 * w) chin = Math.min(chin, p[i + 1]);
      if (tip < 0 || p[i + 2] > p[tip + 2]) tip = i;
    }
    const lower = y - chin, upper = p[crown + 1] - y;
    if (!(w > 0 && lower > 0 && upper > 0 && tip >= 0)) return fallback();

    // Collar, throat, jaw, mouth, nose, lids, brows and two rings above the brow.
    // With gloves the skin has a smaller share of the triangle budget.
    const rows = [neck[1] - .016, chin - .008, chin + .08 * lower, y - .68 * lower,
      p[tip + 1], y - .12 * lower, y + .16 * upper, y + .51 * upper, y + .83 * upper];
    const angles = (total < 260 ? [0, 9, 23, 44, 98, 180, 262, 316, 337, 351]
      : [0, 9, 23, 44, 76, 120, 180, 240, 284, 316, 337, 351]).map(d => d * Math.PI / 180);
    const cols = angles.length, sin = angles.map(Math.sin), cos = angles.map(Math.cos);
    const best = new Float32Array(rows.length * cols).fill(-Infinity), at = new Int32Array(best.length).fill(-1);
    const axis = rows.map((_, r) => skull[2] + (r < 2 ? (neck[2] - skull[2]) * (r ? .62 : 1) : r < 4 ? .38 * w : 0));
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i], height = p[i + 1];
      if (height < rows[0] - .02 || Math.abs(x) > 1.85 * w) continue;
      for (let r = 0; r < rows.length; r++) {
        const h = height - rows[r];
        if (Math.abs(h) > .46 * w) continue;
        const f = p[i + 2] - axis[r];
        if (r < 2 && (Math.abs(f) > .92 * w || Math.abs(x) > w)) continue;
        // Prefer the outer surface over a point inside a nostril or socket.
        // Penalise vertical drift more heavily to keep neighbouring rows apart.
        for (let j = 0; j < cols; j++) {
          const k = r * cols + j, radius = x * sin[j] + f * cos[j], side = x * cos[j] - f * sin[j];
          const score = radius - (10 * side * side + 18 * h * h) / w;
          if (radius > 0 && score > best[k]) { best[k] = score; at[k] = i / 3; }
        }
      }
    }
    at[4 * cols] = tip / 3;
    if (at.includes(-1)) return fallback();
    const index = [];
    function tri(a, b, c) { if (a !== b && a !== c && b !== c) index.push(a, b, c); }
    for (let r = 0; r < rows.length; r++) for (let j = 0; j < cols; j++) {
      const u = r * cols + j, v = r * cols + (j + 1) % cols;
      if (r === rows.length - 1) tri(at[u], at[v], crown / 3);
      else { tri(at[u], at[v], at[u + cols]); tri(at[v], at[v + cols], at[u + cols]); }
    }

    // Overlap the neck at the collar, keeping a few anchors on the adjoining
    // body. Keep the shins and hands when rebuilding the skin below it.
    const body = [], lock = new Uint8Array(p.length / 3), t = m.index;
    for (let i = 0; i < t.length; i += 3) {
      if (p[t[i] * 3 + 1] > rows[1] || p[t[i + 1] * 3 + 1] > rows[1] || p[t[i + 2] * 3 + 1] > rows[1]) continue;
      body.push(t[i], t[i + 1], t[i + 2]);
    }
    for (let i = 0; i < cols; i += 3) lock[at[i]] = 1;
    const rest = simplify(m, Uint32Array.from(body), .68 * total, weights, lock);
    for (const i of rest) index.push(i);
    return { mesh: compact(m, index), throat: rows[0], mouth: { w, y: y - .646 * lower, z: p[tip + 2] - .26 * w } };
  }

  // Ray from in front, in the bind pose. Put each end of a strip on the
  // reduced cheek before the shared walk turns it towards the street.
  function surface({ position: p, index }, x, y, fallback) {
    let front = -Infinity;
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3;
      const bx = p[b] - p[a], by = p[b + 1] - p[a + 1], cx = p[c] - p[a], cy = p[c + 1] - p[a + 1];
      const det = bx * cy - by * cx;
      if (det <= 0) continue;
      const u = (x - p[a]) * cy - (y - p[a + 1]) * cx, v = bx * (y - p[a + 1]) - by * (x - p[a]);
      if (u < 0 || v < 0 || u + v > det) continue;
      front = Math.max(front, p[a + 2] + (u * (p[b + 2] - p[a + 2]) + v * (p[c + 2] - p[a + 2])) / det);
    }
    return front > fallback - .035 ? front : fallback;
  }

  function marks(lash, slots, { mesh, mouth }) {
    const P = lash.position, pick = [], pos = [], colour = [], dark = [], index = [];
    const steps = [-1, -.5, 0, .5, 1];
    function join(first) {
      for (let q = first; q < pick.length - 2; q += 2) index.push(q, q + 1, q + 2, q + 2, q + 1, q + 3);
    }
    for (const slot of new Set(lash.slot)) for (const side of [-1, 1]) {
      const brow = slots[slot].uNear > 0, all = [];
      for (let i = 0; i < lash.slot.length; i++) if (lash.slot[i] === slot && P[i * 3] * side > 0) all.push(i);
      if (!all.length) continue;
      all.sort((a, b) => P[a * 3] - P[b * 3]);
      const tall = brow ? .0032 : .0047, first = pick.length;
      for (const t of steps) {
        const k = .5 + t * (brow ? .335 : .425), mid = all[Math.round(k * (all.length - 1))], x = P[mid * 3];
        const near = all.filter(i => Math.abs(P[i * 3] - x) < .006);
        let y = 0, z = -Infinity;
        for (const i of near) { y += P[i * 3 + 1] / near.length; z = Math.max(z, P[i * 3 + 2]); }
        const centre = surface(mesh, x, y, z), ink = brow ? .72 * slots[slot].uAmount[0] : t === 0 ? .95 : .74;
        for (const e of [1, -1]) {
          const h = y + e * tall * (1 - .68 * t * t) - (brow ? 0 : .002);
          pick.push(mid);
          pos.push(x, h, Math.max(surface(mesh, x, h, z), centre - .0015) + .0038);
          colour.push(brow ? slots[slot].uInk : [.03, .024, .016]);
          dark.push(ink * (1 - (k - .5) ** 2));
        }
      }
      join(first);
    }
    if (mouth && pick.length) {
      const { w, y, z } = mouth, first = pick.length;
      for (const t of steps) for (const e of [1, -1]) {
        const x = t * w * .4, h = y + (.044 * e * (1 - .73 * t * t) + .023 * t * t) * w;
        pick.push(pick[0]); // same head joint as the lids
        pos.push(x, h, surface(mesh, x, h, z) + .0026);
        colour.push([.18, .048, .039]); dark.push(.72 - .27 * t * t);
      }
      join(first);
    }
    const o = take(lash, pick); o.position.set(pos);
    for (let i = 0; i < pick.length; i++) o.normal.set([0, .1, 1], i * 3);
    o.index = Uint32Array.from(index); o.tint = colour; o.ink = dark; return o;
  }

  // The open edge of the hair above the face ends a little higher and lets the skin through: a closed sheet would be a block over the eyes.
  function fringe({ position: P, index: T }) {
    const n = P.length / 3, edge = new Uint8Array(n), seen = new Map(), key = i => `${Math.round(P[i * 3] * 5e3)} ${Math.round(P[i * 3 + 1] * 5e3)} ${Math.round(P[i * 3 + 2] * 5e3)}`; let top = -9, z = 0; for (let i = 0; i < n; i++) { top = Math.max(top, P[i * 3 + 1]); }
    let m = 0; for (let i = 0; i < n; i++) if (P[i * 3 + 1] > top - .16) { z += P[i * 3 + 2]; m++; } z /= m;
    for (let t = 0; t < T.length; t += 3) for (let c = 0; c < 3; c++) { const a = T[t + c], b = T[t + (c + 1) % 3], x = key(a), y = key(b), k = x < y ? x + y : y + x; if (seen.has(k)) seen.set(k, null); else seen.set(k, [a, b]); } for (const e of seen.values()) if (e) edge[e[0]] = edge[e[1]] = 1;
    return Array.from(edge, (e, i) => { if (!e || P[i * 3 + 1] < top - .2 || P[i * 3 + 1] > top - .05 || P[i * 3 + 2] < z + .03) return 1; P[i * 3 + 1] += .008; return .55; });
  }
  // mixes the colour of the skin behind into points that cover it only in part
  function ink(m, o, skins, v) {
    for (let i = 0; i < m.ink.length; i++) {
      if (m.ink[i] >= 1) continue; let best = 0, near = 9; for (let k = 0; k < skins; k++) { const d = Math.hypot(o.from[k * 3] - m.position[i * 3], o.from[k * 3 + 1] - m.position[i * 3 + 1], o.from[k * 3 + 2] - m.position[i * 3 + 2]); if (d < near) { near = d; best = k; } }
      for (let c = 0; c < 3; c++) { const q = (v + i) * 4 + c, own = m.tint ? m.tint[i][c] : (o.color[q] / 255) ** 2; o.color[q] = Math.round(255 * Math.sqrt(mix((o.color[best * 4 + c] / 255) ** 2, own, m.ink[i]))); } o.color[(v + i) * 4 + 3] = 255;
    }
  }
  // The same points again with a fifth of the triangles, written behind the others: a second shape for the price of its corners.
  // Every part has its own share, or the clothes would take the triangles of the head.
  function lighter(o, index, parts, top) {
    const n = o.position.length / 3, at = new Float32Array(n * 7), out = [...index]; for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) { at[i * 7 + c] = o.normal[i * 4 + c] / 127; at[i * 7 + 3 + c] = o.color[i * 4 + c] / 255; } at[i * 7 + 6] = o.joints[i * 4 + 3]; }
    const less = (part, many, flags) => S.simplifyWithAttributes(Uint32Array.from(part), o.position, 3, at, 7, [.05, .05, .05, .8, .8, .8, .5], null, many * 3, 1, flags)[0];
    // Loose bits may go, but not a whole garment or head. A coat of many loose bits is cut on a grid instead.
    const cut = (part, many) => { if (!part.length) return; let t = part; if (part.length > many * 3) { t = less(part, many, ['Prune', 'Permissive']); if (t.length < many * 1.8) { t = less(part, many, ['Permissive']); if (t.length > many * 4.5) t = S.simplifySloppy(Uint32Array.from(part), o.position, 3, null, many * 3, 1)[0]; } } for (const x of t) out.push(x); };
    for (const [k, from, to, slot] of parts) {
      const all = index.subarray(from, to); if (k === 'marks') continue; if (k === 'hair' || k === 'prop') { cut(all, TINY[k]); continue; }
      if (k === 'cloth') { const low = Math.min(...all), by = new Map(); for (let t = 0; t < all.length; t += 3) { const q = slot[all[t] - low]; if (!by.has(q)) by.set(q, []); by.get(q).push(all[t], all[t + 1], all[t + 2]); } let sum = 0; for (const g of by.values()) sum += Math.sqrt(g.length); for (const g of by.values()) cut(g, Math.round(TINY.cloth * Math.sqrt(g.length) / sum)); continue; }
      const head = [], rest = []; for (let t = 0; t < all.length; t += 3) (top.includes(o.joints[all[t] * 4]) ? head : rest).push(all[t], all[t + 1], all[t + 2]); cut(head, TINY.head); cut(rest, TINY.hands);
    }
    return Uint16Array.from(out);
  }

  // A far point stands for everything around it: colour and direction are the mean of the fine points nearest to it.
  // Light packs have few points, but what follows feels its way from point to point: fill the triangles with more of them.
  function dense(m, gap = .017) {
    const { position: P, index: T } = m, n = P.length / 3, side = (i, j) => { const x = P[i * 3] - P[j * 3], y = P[i * 3 + 1] - P[j * 3 + 1], z = P[i * 3 + 2] - P[j * 3 + 2]; return x * x + y * y + z * z; };
    const cuts = new Uint8Array(T.length / 3); let v = n; for (let t = 0; t < cuts.length; t++) { const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2], k = cuts[t] = Math.min(12, Math.ceil(Math.sqrt(Math.max(side(a, b), side(b, c), side(c, a))) / gap)); v += (k + 1) * (k + 2) / 2 - 3; } // all but the corners
    const o = { ...m }, lists = [['position', 3], ['normal', 3], ['uv', 2], ['color', 3], ['pat', 5]].map(([k, w]) => { const to = o[k] = new Float32Array(v * w); to.set(m[k]); return { from: m[k], to, w }; }), slot = o.slot = new Uint16Array(v); slot.set(m.slot); v = n;
    for (let t = 0; t < cuts.length; t++) { const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2], k = cuts[t]; for (let i = 0; i < k; i++) for (let j = 0; i + j <= k; j++) if ((i || j) && j < k) { const x = 1 - (i + j) / k, y = i / k, z = j / k; for (let l = 0; l < lists.length; l++) { const { from, to, w } = lists[l]; for (let q = 0; q < w; q++) to[v * w + q] = from[a * w + q] * x + from[b * w + q] * y + from[c * w + q] * z; } slot[v++] = m.slot[a]; } }
    return o;
  }
  // finger bones of a shared body with the hands at rest
  function restingHand(bones) { const out = {}; createHands(bones, Object.fromEntries(bones.map(b => [b.name, { quaternion: { set: (...q) => { out[b.name] = q; } } }]))).set('rest'); return out; }
  function average(from, col, m, out, v, gain) {
    const n = m.position.length / 3, P = m.position, sum = new Float32Array(n * 8), Q = from.position;
    // the points of each piece from low to high: the search walks up and down from the right height and stops early
    const lists = new Map(); for (let k = 0; k < n; k++) { let l = lists.get(m.slot[k]); if (!l) lists.set(m.slot[k], l = []); l.push(k); } for (const l of lists.values()) { l.sort((a, b) => P[a * 3 + 1] - P[b * 3 + 1]); l.y = Float64Array.from(l, k => P[k * 3 + 1]); }
    for (let i = 0; i < from.slot.length; i += 3) {
      const x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2], l = lists.get(from.slot[i]); if (!l) continue; const Y = l.y; let best = -1, near = 9, lo = 0, hi = l.length; while (lo < hi) { const c = lo + hi >> 1; if (Y[c] < y) lo = c + 1; else hi = c; }
      for (let up = lo, down = lo - 1; up < l.length || down >= 0;) {
        const u = up < l.length ? Y[up] - y : Infinity, v = down >= 0 ? y - Y[down] : Infinity, gap = Math.min(u, v); if (gap * gap > near) break; const k = u <= v ? l[up++] : l[down--];
        const a = P[k * 3] - x, b = P[k * 3 + 1] - y, c = P[k * 3 + 2] - z, d = a * a + b * b + c * c; if (d < near || (d === near && k < best)) { near = d; best = k; }
      }
      if (best < 0) continue; const o = best * 8; for (let c = 0; c < 3; c++) { sum[o + c] += (col[i * 4 + c] / 255) ** 2; sum[o + 4 + c] += from.normal[i * 3 + c]; } sum[o + 3] += col[i * 4 + 3]; sum[o + 7]++;
    }
    // Two points at one place (a texture seam) share what the first of them collected.
    for (let k = 0; k < n; k++) if (!sum[k * 8 + 7]) { let best = -1, near = 9; for (let j = 0; j < n; j++) { if (j === k || !sum[j * 8 + 7]) continue; const a = P[j * 3] - P[k * 3], b = P[j * 3 + 1] - P[k * 3 + 1], c = P[j * 3 + 2] - P[k * 3 + 2], d = a * a + b * b + c * c + (m.slot[j] === m.slot[k] ? 0 : 1); if (d < near) { near = d; best = j; } } if (best >= 0) for (let i = 0; i < 7; i++) sum[k * 8 + i] = sum[best * 8 + i] / sum[best * 8 + 7]; }
    for (let k = 0; k < n; k++) { const o = k * 8, c = sum[o + 7] || 1; for (let i = 0; i < 3; i++) { out[(v + k) * 4 + i] = Math.round(255 * Math.sqrt(Math.min(1, gain * sum[o + i] / c))); m.normal[k * 3 + i] = sum[o + 4 + i]; } out[(v + k) * 4 + 3] = Math.round(sum[o + 3] / c); }
  }
  const UNDER = .035, LONG = .03, AMONG = [[1 / 3, 1 / 3, 1 / 3], [.5, .5, 0], [0, .5, .5], [.5, 0, .5]]; // a triangle this tall can reach from one garment to the next
  // Coarse layers no longer lie exactly over each other: what is under another garment goes, and its edge steps back.
  // coats: outer garments. Cloth under one goes in by UNDER, for the few flat panels of a coarse coat cut deep. What lies level with one is under it too, or a light vest shows through at the bust.
  // sock: how far up the skin is dyed as tights. Those legs show between boot and skirt: pushed in as deep as the rest, a leg is a stick.
  // The far collar sits close on both sides of the neck. Keep the throat
  // joined to the jaw, with just enough inset to clear the fabric.
  function tuck(m, cloth, own, push = .014, sock = 0, coats = null, throat = Infinity) {
    const P = m.position, N = m.normal, Q = cloth.position, n = P.length / 3, hidden = new Uint8Array(n), step = .02, grid = new Map(), next = new Int32Array(cloth.slot.length), key = (x, y, z) => ((x + 512) * 1024 + y + 512) * 1024 + z + 512, cell = v => Math.floor(v / step);
    for (let i = 0; i < cloth.slot.length; i++) { const k = key(cell(Q[i * 3]), cell(Q[i * 3 + 1]), cell(Q[i * 3 + 2])); next[i] = grid.get(k) ?? -1; grid.set(k, i); }
    const under = (x, y, z, nx, ny, nz, slot) => { // is there cloth close above this place?
      const a = cell(x), b = cell(y), c = cell(z); let found = 0;
      for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) for (let w = -2; w <= 2; w++) { const ex = (a + u + .5) * step - x, ey = (b + v + .5) * step - y, ez = (c + w + .5) * step - z, along = ex * nx + ey * ny + ez * nz; if (along < -.018 || along > .058 || ex * ex + ey * ey + ez * ez - along * along > .0008) continue; for (let q = grid.get(key(a + u, b + v, c + w)) ?? -1; q >= 0; q = next[q]) { if (own && cloth.slot[q] === slot) continue; const dx = Q[q * 3] - x, dy = Q[q * 3 + 1] - y, dz = Q[q * 3 + 2] - z, out = dx * nx + dy * ny + dz * nz; if (out > (coats?.has(cloth.slot[q]) && cloth.slot[q] > slot ? -.006 : .0008) && out < .04 && dx * dx + dy * dy + dz * dz - out * out < .00012) { if (coats?.has(cloth.slot[q]) && cloth.slot[q] > slot) return 2; found = 1; } } }
      return found;
    };
    const T = m.index, keep = new Uint32Array(T.length), X = [0, 0, 0], D = [0, 0, 0]; let k = 0;
    for (let i = 0; i < n; i++) { const l = 1 / (Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1); hidden[i] = under(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3] * l, N[i * 3 + 1] * l, N[i * 3 + 2] * l, m.slot[i]); }
    // A long triangle can have its corners in the boot and under the skirt and still be the calf between them: then places inside it are asked too.
    for (let t = 0; t < T.length; t += 3) {
      const a = T[t], b = T[t + 1], c = T[t + 2]; if (hidden[a] && hidden[b] && hidden[c] && (throat === Infinity || Math.max(P[a * 3 + 1], P[b * 3 + 1], P[c * 3 + 1]) < throat)) {
        const ys = [P[a * 3 + 1], P[b * 3 + 1], P[c * 3 + 1]]; if (Math.max(...ys) - Math.min(...ys) < LONG) continue;
        if (AMONG.every(([f, g, e]) => { for (let q = 0; q < 3; q++) { X[q] = P[a * 3 + q] * f + P[b * 3 + q] * g + P[c * 3 + q] * e; D[q] = N[a * 3 + q] * f + N[b * 3 + q] * g + N[c * 3 + q] * e; } const l = 1 / (Math.hypot(...D) || 1); return under(...X, D[0] * l, D[1] * l, D[2] * l, m.slot[a]); })) continue;
      }
      keep[k++] = a; keep[k++] = b; keep[k++] = c;
    }
    m.index = keep.slice(0, k);
    if (push) for (let i = 0; i < n; i++) if (hidden[i]) { const d = (P[i * 3 + 1] >= throat ? .006 : P[i * 3 + 1] < sock ? push * .2 : hidden[i] > 1 ? UNDER : push) / (Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1); for (let q = 0; q < 3; q++) P[i * 3 + q] -= N[i * 3 + q] * d; }
  }

  // Colour of every point: what the near materials show there, averaged over a few centimetres.
  async function colours(kind, m, slots, out, v) {
    const n = m.position.length / 3; if (kind === 'prop') { for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) out[(v + i) * 4 + k] = Math.round(255 * Math.sqrt(c01(m.color[i * 3 + k]))); out[(v + i) * 4 + 3] = 255; } return; }
    const maps = new Map(), pieces = new Set(); for (let i = 0, l = -1; i < n; i++) if (m.slot[i] !== l) pieces.add(l = m.slot[i]); for (const s of pieces) { const u = slots[s]; maps.set(s, await pixels(u.map)); if (u.uOld && u.uAge > .01) maps.set(-s, await pixels(u.uOld)); }
    // no arrays in here: this runs for every point of everybody, and what it leaves behind would fill the worker's memory
    const spot = ({ width: W, height: H }, x, y) => (Math.min(H - 1, Math.max(0, Math.floor(y * H))) * W + Math.min(W - 1, Math.max(0, Math.floor(x * W)))) * 4, c = [0, 0, 0]; let of = -1, u, map, old, sock;
    for (let i = 0; i < n; i++) {
      if (m.slot[i] !== of) { of = m.slot[i]; u = slots[of]; map = maps.get(of); old = maps.get(-of); sock = kind === 'skin' ? sockOf(u.uSock || 0) : null; }
      const x = m.uv[i * 2], y = m.uv[i * 2 + 1], r = m.color[i * 3], g = m.color[i * 3 + 1], b = m.color[i * 3 + 2]; let ao = 1;
      if (kind === 'hair') { for (let k = 0; k < 3; k++) c[k] = u.uHair[k] * .55; ao = .6; }
      else if (kind === 'cloth') { const d = map.data, o = spot(map, x, y), T = u.uTint; c[0] = LIN[d[o]] * T[0] * r; c[1] = LIN[d[o + 1]] * T[1] * g; c[2] = LIN[d[o + 2]] * T[2] * b; if (u.uPattern) { const p = patternTone(PATTERNS[u.uPattern - 1], m.pat.subarray(i * 5, i * 5 + 4), m.pat[i * 5 + 4], u.uCuff, c, g); for (let k = 0; k < 3; k++) c[k] = p[k]; } }
      else {
        const d = map.data, o = spot(map, x, y), hair = step(.15, .75, r), lip = c01((1 - d[o + 3] / 255) * 2.2); for (let k = 0; k < 3; k++) c[k] = LIN[d[o + k]];
        if (old) { const hx = (x * 2048 - 1310) / 738, hy = (y * 2048 - 700) / 760; if (hx > 0 && hx < 1 && hy > 0 && hy < 1) { const q = spot(old, hx, hy); for (let k = 0; k < 3; k++) c[k] = mix(c[k], LIN[old.data[q + k]], u.uAge); } }
        for (let k = 0; k < 3; k++) c[k] = mix(c[k] * u.uTone[k] * mix(1, FLUSH[k], c01(g)) * mix(1, u.uLips[k], lip), u.uHair[k] * .6, hair * .97); ao = b;
        if (sock && m.position[i * 3 + 1] < sock.top) for (let k = 0; k < 3; k++) c[k] = sock.colour[k];          // socks (materials.js packSock)
      }
      for (let k = 0; k < 3; k++) out[(v + i) * 4 + k] = Math.round(255 * Math.sqrt(c01(c[k]))); out[(v + i) * 4 + 3] = Math.round(255 * c01(ao));
    }
  }

  // ---- compact arrays for the batches
  function store(m) {
    const n = m.position.length / 3, o = { position: m.position, normal: new Int8Array(n * 4), uv: new Uint16Array(n * 2), color: new Uint8Array(n * 4), joints: m.joints, weights: m.weights, tag: new Uint16Array(n * 2), index: m.index }; if (m.finish) { o.color = new Uint16Array(n * 4); }
    if (m.lid) o.lid = m.lid; if (m.strand) o.strand = new Int8Array(n * 4); if (m.pat) o.pat = new Int16Array(n * 4);
    for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) { o.normal[i * 4 + c] = Math.round(m.normal[i * 3 + c] * 127); o.color[i * 4 + c] = Math.round(c01(m.color[i * 3 + c] / BRIGHT) * 255); } if (m.strand) for (let c = 0; c < 4; c++) o.strand[i * 4 + c] = Math.round(m.strand[i * 4 + c] * 127); for (let c = 0; c < 2; c++) o.uv[i * 2 + c] = Math.round(c01(m.uv[i * 2 + c]) * 65535); o.tag[i * 2] = m.slot[i]; o.tag[i * 2 + 1] = m.point[i]; }
    if (m.sheer) for (let i = 0; i < n; i++) o.color[i * 4 + 3] = Math.round(c01(m.sheer[i]) * 255); else if (!m.finish) for (let i = 0; i < n; i++) o.color[i * 4 + 3] = 255;
    if (m.pat) for (let i = 0; i < n; i++) { for (let c = 0; c < 4; c++) o.pat[i * 4 + c] = Math.round(Math.max(-1, Math.min(1, m.pat[i * 5 + c] / 2)) * 32767); o.color[i * 4 + 3] = Math.round(c01(.5 + m.pat[i * 5 + 4] / 12) * 255); }
    // props: the colour finer (they have no picture), the grain in metres, and the cut edge of cloth
    if (m.finish) { o.uv = m.uv; o.finish = m.finish; for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) o.color[i * 4 + c] = Math.round(c01(m.color[i * 3 + c] / BRIGHT) * 65535); o.color[i * 4 + 3] = Math.round(c01(m.edge[i] * .5 + .5) * 65535); } }
    return o;
  }

  const recent = new Map(); // a person is often asked for twice in a row, one shape after the other
  async function build(look, level, pose = '') {
    const light = level > 1 && !!pack.small, key = light + pose + JSON.stringify(look); let h = recent.get(key); recent.delete(key); h ||= await harvest(look, pose, light); recent.set(key, h); if (recent.size > 3) recent.delete(recent.keys().next().value);
    if (level === 3) { const { slots, bones, leg, bodyY, seed, age, skirt, seats, knees, lies, lap } = h; return { slots, bones, leg, bodyY, seed, age, skirt, seats, knees, lies, lap, ...await far(h, look.sex === 'm' ? 'm' : 'f') }; }
    const r = reduce(h, level); for (const k in r) r[k] = store(r[k]); return { kinds: r };
  }
  // the bodies whose walks are baked: two adults, and children, whose legs are shorter for their height
  async function start() { for (const [sex, shape] of [['f', {}], ['m', {}], ['f', { child: .45 }], ['f', { child: .95 }], ['f', { child: 1.2, short: .8 }]]) addRig(await harvest({ sex, shape, wear: [] }, !!pack.small), sex); return rigs; }
  return { start, harvest, reduce, garments, far, build, rigs, people, strips, shell, unpack };
}

const rotate = (q, v, out = [0, 0, 0]) => { const x = q[0], y = q[1], z = q[2], w = q[3], e = v[0], f = v[1], g = v[2], a = 2 * (y * g - z * f), b = 2 * (z * e - x * g), c = 2 * (x * f - y * e); out[0] = e + w * a + y * c - z * b; out[1] = f + w * b + z * a - x * c; out[2] = g + w * c + x * b - y * a; return out; };
const times = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
