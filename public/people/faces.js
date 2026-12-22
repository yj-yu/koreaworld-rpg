// Faces of invented people: who looks how, and how a face moves.
import { normals } from './shape.js';

const c01 = x => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k;

// ---- movement: one small texture for everybody with the way every head point goes for each expression
const KINDS = ['blink', 'smile', 'open', 'round', 'brows', 'frown', 'sad'], POINTS = 4096;
export const MOODS = ['smile', 'open', 'round', 'frown', 'sad', 'brows', 'blink', 'talk'];

export function createMoves(THREE, faces, body) {
  const index = new Uint16Array(body.a.position.length / 3).fill(65535), was = body.a.position, tris = body.a['skin.t'].map(i => body.a['skin.from'][i]), flat = normals(was, tris), half = toHalf;
  const data = new Uint16Array(256 * (POINTS * KINDS.length * 2 / 256) * 4); let count = 0;
  for (const k of KINDS) for (const i of faces.a[`expression.${k}.i`]) if (index[i] === 65535) index[i] = count++;
  if (count > POINTS) throw new Error('too many moving points in the face');
  KINDS.forEach((k, n) => {
    const at = faces.a[`expression.${k}.i`], d = faces.a[`expression.${k}`], v = was.slice(); at.forEach((b, j) => { for (let c = 0; c < 3; c++) v[b * 3 + c] += d[j * 3 + c]; });
    const nn = normals(v, tris); at.forEach((b, j) => { const o = (n * POINTS + index[b]) * 4, q = o + KINDS.length * POINTS * 4; for (let c = 0; c < 3; c++) { data[o + c] = half(d[j * 3 + c]); data[q + c] = half(c01((nn[b * 3 + c] - flat[b * 3 + c] + 2) / 4) * 4 - 2); } });
  });
  const uMoves = { value: new THREE.DataTexture(data, 256, data.length / 1024, THREE.RGBAFormat, THREE.HalfFloatType) }; uMoves.value.needsUpdate = true;
  const gap = opening(body, was);
  return {
    // marks which points of a part of the body can move
    tag(geometry, from) { geometry.setAttribute('point', new THREE.BufferAttribute(from.map ? Uint16Array.from(from, i => index[i]) : from, 1)); return geometry; },
    // plain arrays, because the game's trimmed THREE has no Vector4
    // the numbers of one face, shared by its skin, eyes, lashes and brows
    face(body, v, { seed = Math.random(), mood = {} } = {}) {
      const u = { uMoves, uMood: { value: [0, 0, 0, 0] }, uMood2: { value: [0, 0, 0, 0] }, uLife: { value: [0, 0, seed % 1, 1] }, uFit: { value: Math.min(1.45, Math.max(.6, opening(body, v) / gap)) } };
      const all = [u.uMood, u.uMood2].flatMap(m => [0, 1, 2, 3].map(i => [m.value, i]));
      const set = m => { for (const k in m) { const a = all[MOODS.indexOf(k)]; if (a) a[0][a[1]] = m[k]; } };
      set(mood); return { uniforms: u, set, look(x = 0, y = 0) { u.uLife.value[0] = Math.max(-.35, Math.min(.35, x)); u.uLife.value[1] = Math.max(-.2, Math.min(.2, y)); }, lively(k) { u.uLife.value[3] = k; } };
    },
  };
}

// 32 to 16 bit float. The values are centimetres at most, so there is no overflow to handle.
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
export function toHalf(x) {
  f32[0] = x; const u = u32[0], sign = u >>> 16 & 0x8000, e = (u >>> 23 & 255) - 112, m = u & 0x7fffff;
  return e < -10 ? sign : e < 1 ? sign | (m | 0x800000) >> 14 - e : sign | e << 10 | m >> 13;
}

// Edges of both eyes: the first rows of the lash sheets run along the lids.
function edges(body, v) {
  const first = body.a.position.length / 3 - body.brows - body.lashes - (body.teeth || 0), half = body.lashes / 2, cols = half / 6, row = at => Array.from({ length: cols }, (_, i) => [v[(at + i) * 3], v[(at + i) * 3 + 1], v[(at + i) * 3 + 2]]);
  return [0, 1].map(s => ({ up: row(first + s * half), low: row(first + s * half + 3 * cols) }));
}
function opening(body, v) { const { up, low } = edges(body, v)[0], m = up.length >> 1; return Math.max(.001, up[m][1] - low[m][1]); }

// How much light each point of the eyeball gets under the lids: dark below the upper lid, a little at the lower one and in the corners.
export function eyeShade(body, v, from) {
  const e = edges(body, v), out = new Float32Array(from.length * 3), near = (a, x) => { let i = 0; const s = Math.sign(a.at(-1)[0] - a[0][0]); while (i < a.length - 2 && (a[i + 1][0] - x) * s < 0) i++; const k = c01((x - a[i][0]) / (a[i + 1][0] - a[i][0] || 1)); return a[i][1] + (a[i + 1][1] - a[i][1]) * k; };
  from.forEach((b, i) => {
    const x = v[b * 3], y = v[b * 3 + 1], { up, low } = e[x > 0 ? 0 : 1], q = Math.abs(x), a = Math.abs(up[0][0]), z = Math.abs(up.at(-1)[0]), top = near(up, x) - y, bottom = y - near(low, x), side = Math.min((q - a) / .004, (z - q) / .005);
    const k = lerp(.30, 1, c01((top + .0002) / .0050) ** .8) * lerp(.72, 1, c01((bottom + .0002) / .0016)) * lerp(.55, 1, c01(side + .2)); out.set([k, k * .96, k * .93], i * 3);
  });
  return out;
}

// ---- brows: ten drawn styles, two a row in the sheet
export const BROWS = ['straight', 'soft', 'arched', 'thin', 'natural', 'full', 'bold', 'sparse', 'bushy', 'low'];
export const browCell = (style = 'soft', up = 0) => { const i = Math.max(0, BROWS.indexOf(style)); return [i % 2 / 2, ((i >> 1) * 180 + up * 40) / 1024, .5, 180 / 1024]; };

// ---- who looks how
// Everything below is invented. Spread and shares are estimates, except skin: lightness and hue follow face measurements of
// 543 women in Seoul (Jung et al. 2017, Biomedical Dermatology 1:2), as in public/avatar/look.js; men 2 darker and 1 redder (estimate).
const hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const random = h => () => { h = (h + 0x6d2b79f5) >>> 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const curve = (x, p) => { if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) return lerp(p[i - 1][1], p[i][1], (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); return p.at(-1)[1]; };
const pick = (r, list) => { let q = r() * list.reduce((a, x) => a + x[1], 0); for (const [k, w] of list) if ((q -= w) <= 0) return k; return list.at(-1)[0]; };

// CIELAB to a tint of the skin texture, whose mean colour is MEAN (scripts/people/face.py)
const MEAN = [.475, .300, .205];
export function skinTone(L, a, b) {
  a += .3; b -= 1.5;          // the game's daylight and film curve turn skin yellower than it was measured
  const y = (L + 16) / 116, f = t => (t ** 3 > .008856 ? t ** 3 : (t - 16 / 116) / 7.787), X = .95047 * f(y + a / 500), Y = f(y), Z = 1.08883 * f(y - b / 200);
  return [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z].map((c, i) => Math.round(Math.max(.02, c) / MEAN[i] * 1000) / 1000);
}
const irisOf = k => [lerp(.105, .220, k), lerp(.052, .115, k), lerp(.026, .055, k)];

// Hand tuned faces for the avatar maker. L, a, b: skin; the rest as in a look. Names are only keys.
const look = (sex, [L, a, b], crease, face, form, brow, extra = {}) => ({ sex, shape: {}, face, form: { [`fair-${sex}`]: 1, ...form }, skin: skinTone(L, a, b), skinAge: 0, crease, iris: irisOf(extra.iris ?? .15), irisSize: sex === 'f' ? .4 : .3, makeup: sex === 'f' ? .8 : .25, seed: .37, mood: { smile: .06 }, lips: extra.lips || (sex === 'f' ? [1.05, .74, .74] : [1, 1, 1]), brows: { style: brow, density: sex === 'f' ? .85 : .95, powder: sex === 'f' ? .55 : .4, up: extra.up || 0 }, lashes: sex === 'f' ? 1.05 : .75 });
export const PRESETS = {          // different kinds of good looks, each a whole: eyes, nose, mouth and jaw were set together
  f: [
    look('f', [67, 10.6, 17.2], .42, { eyeSize: .38, eyeOpen: .10, cheekFull: .20, jawWidth: -.30, mouthTilt: .30 }, { heart: .20 }, 'straight'),          // bright, large eyes
    look('f', [65.5, 10.8, 17.4], .30, { eyeWide: .85, eyeOpen: -.20, eyeTilt: .92, noseBridge: .50, noseWidth: -.30, noseTip: .20, cheekBone: .40, chinHeight: .15, mouthTilt: .45, lipUpper: .20 }, { vline: .55 }, 'low', { lips: [1.0, .60, .58] }),          // cat eyes, sharp chin
    look('f', [68, 10.4, 16.8], .62, { eyeSize: .75, eyeOpen: .30, eyeTilt: -.75, eyeApart: .25, noseWidth: -.10, noseTip: .55, noseLength: -.45, faceFull: .25, cheekFull: .70, chinHeight: -.45, mouthWidth: -.30, lipLower: .30 }, { round: .45 }, 'soft', { iris: .5, lips: [1.04, .62, .60] }),          // round and gentle
    look('f', [64.5, 11.2, 17.8], .28, { eyeWide: .45, eyeTilt: .20, noseLength: .55, noseBridge: .80, noseWidth: -.45, headLength: .60, chinHeight: .35, cheekFull: -.35, mouthWidth: .15, lipUpper: .15, lipLower: .30, browHeight: .20 }, { long: .40 }, 'natural', { lips: [.98, .56, .54] }),          // long and elegant
    look('f', [66.5, 10.6, 17], .02, { eyeWide: .90, eyeOpen: -.55, eyeFold: -.70, eyeTilt: .55, eyeSize: -.10, noseBridge: .15, noseWidth: -.10, cheekBone: .70, cheekFull: -.15, lipUpper: .45, lipLower: .45, browHeight: .25 }, { diamond: .35 }, 'straight', { lips: [1.0, .55, .56] }),          // single lids, cool
    look('f', [67.5, 11, 17.2], .55, { eyeSize: .55, eyeOpen: .15, eyeInner: -.45, noseTip: .70, noseLength: -.30, noseWidth: -.45, noseVolume: -.40, mouthWidth: -.60, lipUpper: .55, lipLower: .20, cupid: .30, chinHeight: -.20, chinForward: -.15 }, { heart: .35, vline: .25 }, 'natural', { iris: .3, lips: [1.05, .60, .62] }),          // small mouth, turned-up nose
    look('f', [63.5, 11.8, 18.2], .22, { eyeSize: .10, eyeTilt: .10, cheekBone: .70, cheekFull: .25, jawWidth: .55, mouthWidth: .85, lipUpper: .25, lipLower: .45, mouthTilt: .60, noseWidth: .15, chinForward: .30 }, { square: .25 }, 'full', { lips: [1.0, .58, .52] }),          // wide, warm mouth
    look('f', [66, 10.8, 17.8], .12, { eyeApart: .75, eyeSize: .30, eyeTilt: -.25, eyeFold: -.25, noseBridge: -.45, noseWidth: .10, noseLength: -.25, faceFull: .45, cheekFull: .55, mouthTilt: .55, chinHeight: -.30 }, { round: .60 }, 'soft', { iris: .3, lips: [1.04, .68, .64] }),          // wide-set eyes, full cheeks
    look('f', [65, 10.8, 17.5], .70, { eyeSize: .45, eyeWide: .55, eyeTilt: .35, browHeight: -.55, noseBridge: .85, noseWidth: -.40, noseLength: .20, cheekBone: .85, cheekFull: -.75, lipLower: .55, lipUpper: .50, mouthWidth: .30 }, { diamond: .60 }, 'bold', { iris: .45, lips: [.98, .52, .52] }),          // carved cheeks, deep eyes
    look('f', [67, 10.4, 17], .16, { eyeWide: .35, eyeOpen: -.25, eyeTilt: -.15, eyeBag: .40, noseWidth: -.20, noseVolume: -.20, lipUpper: -.50, lipLower: -.20, mouthWidth: .10, mouthTilt: .30, headWidth: -.35, forehead: .20 }, { oval: .60 }, 'soft', { lips: [1.02, .72, .68] }),          // quiet oval
    look('f', [61, 12.2, 18.6], .35, { eyeWide: .30, eyeOpen: .05, eyeApart: -.25, noseWidth: .30, noseBridge: .25, cheekBone: .45, lipUpper: .70, lipLower: .70, mouthWidth: .35, jawWidth: .25, chinForward: .35 }, { oval: .35 }, 'natural', { iris: .35, lips: [.98, .60, .56] }),          // sun-tanned, full lips
    look('f', [66.8, 10.7, 17.4], .48, { eyeSize: .20, eyeInner: .55, eyeTilt: .45, headWidth: .20, noseLength: .10, noseBridge: .40, noseTip: -.20, chinHeight: -.10, cheekFull: .10, mouthHeight: .30, cupid: .50, foreheadOut: .30 }, { heart: .65 }, 'arched', { lips: [1.0, .50, .52] })],          // broad brow, narrow chin
  m: [
    look('m', [62.5, 12, 17.8], .25, { eyeOpen: .05, noseBridge: .40, jawWidth: -.15, chinForward: .20, cheekFull: -.10 }, { long: .20 }, 'full'),          // even and calm
    look('m', [64.5, 11.6, 17.4], .04, { eyeWide: .85, eyeTilt: .85, eyeOpen: -.30, eyeFold: -.45, noseWidth: -.40, noseBridge: .60, noseLength: .20, cheekFull: -.35, lipLower: .35 }, { vline: .80 }, 'straight'),          // long eyes, sharp chin
    look('m', [60.5, 12.6, 18.2], .15, { jawWidth: .80, cheekBone: .45, noseWidth: .20, noseBridge: .50, mouthWidth: .45, chinForward: .60, eyeSize: -.10, browHeight: -.45 }, { square: .55 }, 'bold'),          // strong jaw
    look('m', [66, 11.4, 17], .55, { eyeSize: .75, eyeOpen: .25, eyeTilt: -.35, noseTip: .40, noseWidth: -.25, chinHeight: -.30, cheekFull: .35, lipLower: .45, lipUpper: .25, mouthWidth: -.15 }, { heart: .30, vline: .30 }, 'soft', { iris: .4 }),          // boyish, big eyes
    look('m', [62, 12.2, 18.4], .06, { faceFull: .35, cheekFull: .55, eyeOpen: -.20, eyeTilt: -.45, noseWidth: .30, noseLength: -.25, mouthTilt: .70, mouthWidth: .35, eyeBag: .45 }, { round: .55 }, 'natural'),          // smiling round face
    look('m', [60, 12.8, 18.4], .40, { cheekBone: .85, cheekFull: -.75, noseLength: .30, noseBridge: .92, noseWidth: -.20, eyeInner: .35, browHeight: -.65, eyeWide: .40, lipLower: .20 }, { diamond: .55 }, 'low', { iris: .3 }),          // deep eyes, carved cheeks
    look('m', [64, 11.8, 17.4], .30, { headLength: .60, noseLength: .45, noseWidth: -.45, noseBridge: .55, chinHeight: .40, headWidth: -.35, eyeWide: .30, lipUpper: -.10 }, { long: .55 }, 'natural'),          // long and slim
    look('m', [62, 12.2, 18], .02, { eyeWide: .55, eyeOpen: -.60, eyeFold: -.80, eyeTilt: .30, noseVolume: .10, lipUpper: .50, lipLower: .60, jawWidth: .25, cheekBone: .30 }, { oval: .40 }, 'full'),          // single lids, full lips
    look('m', [65.5, 11.4, 17.2], .18, { eyeSize: .30, eyeTilt: -.65, eyeApart: .30, noseBridge: -.20, noseTip: .45, cheekFull: .45, jawWidth: -.25, chinHeight: -.35, mouthTilt: .45, mouthWidth: -.20 }, { round: .35 }, 'straight', { iris: .35 }),          // mild, turned-down eyes
    look('m', [61.5, 12.4, 18], .62, { eyeSize: .45, eyeWide: .45, eyeTilt: .15, noseBridge: .80, noseWidth: -.25, noseTip: -.20, jawWidth: .45, chinForward: .45, browHeight: -.40, mouthWidth: .20 }, { square: .30 }, 'bold', { iris: .25 }),          // classic film looks
    look('m', [59, 12.8, 19], .10, { headWidth: .20, faceFull: .10, cheekBone: .60, eyeApart: .30, noseWidth: .45, noseBridge: .20, mouthWidth: .65, lipLower: .30, chinForward: .20 }, { square: .20, oval: .20 }, 'bushy'),          // broad and sunny
    look('m', [65, 11.4, 17.4], .34, { eyeOpen: -.10, eyeTilt: .45, eyeSize: .20, noseLength: .15, noseVolume: -.35, noseWidth: -.35, cheekFull: -.20, headWidth: -.45, lipUpper: -.15, lipLower: .15, mouthWidth: -.25 }, { oval: .30, vline: .50 }, 'low', { iris: .5 })],          // small, fine face
};

// Where a mole may sit, in the skin texture (2048 a side): under an eye, beside the nose, on a cheek, near the lips, on the chin.
const MOLES = [[1752, 1104], [1746, 996], [1790, 1082], [1812, 980], [1822, 1128], [1836, 1092], [1840, 1008], [1880, 1080], [1896, 1026], [1690, 1160], [1826, 1006]];

// Moles of a look. `cheek.mole` (0 to 1) is the plain choice of the avatar maker: how strong, 0 for none, left out for the person's own.
export const molesOf = ({ moles = [], cheek = {} }) => cheek.mole === undefined ? moles : cheek.mole > 0 ? (moles.length ? moles : [[MOLES[2][0] / 2048, MOLES[2][1] / 2048, 2.2 / 2048, 1]]).map(([x, y, r]) => [x, y, r, .9 * Math.min(1, cheek.mole)]) : [];

// seed: anything that names the person. Returns the face part of a look, to be merged with hair, clothes and shoes.
// Most of a face comes from two of the tuned faces below, so it hangs together; the rest is its own.
export function faceFor(seed, { sex = 'f', age = 30, weight = 0 } = {}) {
  const r = random(hash(seed)), m = sex === 'm', g = (sd = 1, mean = 0) => mean + sd * Math.max(-2.2, Math.min(2.2, Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r()))), kid = curve(age, [[10, 1], [19, 0]]), old = curve(age, [[38, 0], [85, 1]]);
  const calm = m ? .72 + old * .3 : .66 + old * .36;          // the faces mixed below differ enough; chance on top of them is what makes a face look odd
  const wide = g(), long = g(), soft = g() + weight, fine = g(), face = {}, add = (k, own, mean = 0, ...ties) => { face[k] = ties.reduce((s, [x, w]) => s + x * w * calm, g(own * calm, mean)); };
  // eyes: single lids in about four of ten adults here, low folds most of the rest (estimate)
  const lid = pick(r, m ? [['single', 46], ['low', 40], ['double', 14]] : [['single', 34], ['low', 42], ['double', 24]]), crease = lid === 'single' ? r() * .08 : lid === 'low' ? .16 + r() * .24 : .45 + r() * .3, heavy = lid === 'single' ? 1 : 0;
  add('eyeSize', .26, kid * -.75 - old * .25 - heavy * .10); add('eyeWide', .34); add('eyeOpen', .16, -.16 - heavy * .18 - old * .30 + kid * .10); add('eyeTilt', .40, .08 - old * .40); add('eyeFold', .26, heavy * -.35 + (lid === 'double') * .3 - old * .3);
  add('eyeApart', .30, 0, [wide, .10]); add('eyeInner', .36, heavy * -.15); add('eyeBag', .22, old * .55 - .20 - kid * .3, [soft, .06]); add('eyeHeight', .30, -kid * .4); add('eyeSlant', .35);
  add('noseWidth', .32, old * .12, [wide, .14], [fine, -.14]); add('noseLength', .32, old * .30 - kid * .55, [long, .18]); add('noseBridge', .40, -kid * .75, [fine, .16]); add('noseTip', .36, kid * .3 - old * .30); add('noseVolume', .30, old * .15, [soft, .12], [fine, -.15]);
  add('noseCurve', .40, kid * -.35 + (m ? .08 : -.08)); add('noseBase', .34); add('nostrils', .34); add('noseOut', .36, -kid * .4, [fine, .12]);
  add('mouthWidth', .34, old * .12 - kid * .2, [wide, .12]); add('lipUpper', .36, -old * .55 + (m ? -.05 : .05)); add('lipLower', .36, -old * .45); add('mouthTilt', .28, -old * .35 + .10); add('mouthHeight', .30); add('cupid', .42, -old * .3); add('mouthOut', .34, old * -.2); add('lipWide', .30); add('philtrum', .35);
  add('jawWidth', .34, m ? .05 : -.05, [wide, .22], [soft, .12]); add('chinHeight', .32, -kid * .35, [long, .16]); add('chinForward', .32, kid * -.2); add('cheekBone', .38, .02 + old * .15, [fine, .1], [soft, -.1]); add('cheekFull', .28, kid * .45 - old * .45, [soft, .2]); add('jawDrop', .30, old * .15); add('chinCleft', .28, m ? 0 : -.2); add('underChin', .15, old * .25 - .1, [soft, .14]);
  add('headWidth', .28, 0, [wide, .22], [long, -.08]); add('headLength', .28, 0, [long, .22]); add('faceFull', .20, kid * .2 - old * .1, [soft, .28]); add('headDepth', .30); add('browHeight', .34, -old * .1); add('browTilt', .34, m ? .05 : 0); add('browOut', .30, m ? .1 : -.05); add('temple', .34, -old * .25); add('foreheadOut', .34, kid * .3); add('forehead', .32); add('earSize', .38, old * .5); add('earOut', .40, kid * .15); add('laughLines', .2, old * .4 - .1);
  const list = PRESETS[m ? 'm' : 'f'], one = list[Math.floor(r() * list.length)], two = list[Math.floor(r() * list.length)], share = .70 + r() * .28, form = { [m ? 'fair-m' : 'fair-f']: 1 };
  for (const [p, w] of [[one, share], [two, 1 - share]]) { for (const k in p.face) face[k] = face[k] * (1 - w * .45) + p.face[k] * w; for (const k in p.form) if (!k.startsWith('fair')) form[k] = (form[k] || 0) + p.form[k] * w * .8; }
  const main = pick(r, [['round', 20], ['oval', 20], ['square', m ? 20 : 8], ['long', 16], ['heart', m ? 8 : 16], ['diamond', 12], ['', 24]]); if (main) form[main] = (form[main] || 0) + r() * .15; for (const k in form) form[k] = Math.round(Math.min(1, form[k] * (k.startsWith('fair') ? 1 : 1 - kid * .3)) * 100) / 100;
  if (kid && m) { form['fair-m'] = Math.round((1 - kid * .85) * 100) / 100; form['fair-f'] = Math.round(kid * .85 * 100) / 100; }          // boys have the soft features of children, not a small man's
  const small = { eyeSize: -.45, eyeOpen: -.55, cheekFull: .75, eyeBag: -.45, browHeight: .25, jawWidth: .45, faceFull: .45, chinForward: -.2, noseVolume: -.15, cheekBone: -.3, chinCleft: -.3 };          // children differ less from each other and have soft bones
  for (const k in face) face[k] = Math.round(Math.max(-.95, Math.min(.95, face[k] * (1 - kid * .45) + (small[k] || 0) * kid)) * 100) / 100;
  const shape = {}, grown = curve(age, [[28, 0], [40, .12], [50, .30], [60, .52], [70, .74], [80, .92], [86, 1.02]]), young = curve(age, [[5, 1.22], [9, 1.06], [12, .80], [15, .42], [18, .12], [21, 0]]); if (grown > .01) shape.old = grown; if (young > .01) shape.child = young; if (age < 9) shape.short = (9 - age) * .22;
  if (weight) shape[weight > 0 ? 'heavy' : 'light'] = Math.min(1, Math.abs(weight));
  const made = !m && age > 18 ? (.35 + .6 * r()) * (age > 65 ? .5 : 1) : 0, pale = old * .5, warm = r(), deep = r();          // make-up on many women: an even, slightly lighter skin and some lip colour (estimate)
  const tan = Math.max(0, (age - 40) / 40), L = Math.max(55, Math.min(72, 63.7 - (m ? 2 : 0) - tan * 2 + kid * 1.2 + made * 1.4 + g(2.9))), skin = skinTone(L, Math.max(7, Math.min(15.5, 11.3 + tan * .3 + (m ? 1 : 0) - made * .4 + g(1.4))), Math.max(13.5, Math.min(21, 17.6 - tan * .6 - made + g(1.3))));
  const style = pick(r, age > 62 ? [['sparse', m ? 25 : 45], ['natural', 30], ['bushy', m ? 35 : 0], ['thin', m ? 0 : 25]] : age < 13 ? [['sparse', 40], ['natural', 35], ['soft', 25]] : m ? [['natural', 22], ['full', 24], ['bold', 12], ['low', 18], ['straight', 18], ['bushy', 6]] : [['straight', 44], ['soft', 24], ['natural', 18], ['arched', 5], ['thin', age > 45 ? 14 : 2], ['low', 8]]);
  const moles = [], spot = () => { const [x, y] = MOLES[Math.floor(r() * MOLES.length)]; return [(x + g(5)) / 2048, (y + g(5)) / 2048, (1.5 + r() * 1.6) / 2048, .5 + r() * .4]; }; if (age > 9) { if (r() < .42) moles.push(spot()); if (r() < .16) moles.push(spot()); }
  const cheek = { blush: Math.round((made * (.25 + r() * .5) + kid * .25) * 100) / 100, freckles: r() < .14 ? Math.round((.25 + r() * .5) * 100) / 100 : 0 }, beard = m ? curve(age, [[16, 0], [19, .25], [25, .5], [70, .55]]) * r() ** 1.3 : 0;          // most men here shave and show little of it (estimate)
  const rouge = lerp(.45, 1, deep) * made;
  return { shape, face, form, skin, skinSmooth: age < 15, skinAge: curve(age, [[32, 0], [40, .16], [50, .42], [60, .70], [70, .90], [80, 1]]), crease: old > .3 && lid !== 'single' ? crease * .7 : crease, iris: irisOf(r() ** 2 * .8), irisSize: Math.round((kid * .5 + (m ? .3 : .5 + made * r() * .5)) * 100) / 100, seed: r(), mood: { smile: Math.round(r() * (m ? .10 : .14) * 100) / 100 },          // hardly anyone rests with a blank face
    lips: [lerp(1, 1.04, rouge) * (1 + pale * .15), lerp(.96, lerp(.46, .64, warm), rouge) * (1 + pale * .5), lerp(.96, lerp(.54, .48, warm), rouge) * (1 + pale * .5)], cheek, moles, makeup: Math.round((m ? (age > 18 && age < 45 ? .25 : 0) : made) * 100) / 100, stubble: Math.round(beard * 100) / 100,
    brows: { style, density: Math.round((age < 13 ? .55 : lerp(.72, 1, r())) * 100) / 100, powder: Math.round((m ? .35 : .40 + .35 * made) * 100) / 100, up: Math.round((r() - .5) * 60) / 100 }, lashes: m || age < 13 ? .75 : lerp(.85, 1.2, made) };
}

