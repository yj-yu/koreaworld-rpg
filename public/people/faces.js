// Faces of invented people: who looks how, and how a face moves.
import { normals } from './shape.js';

const c01 = x => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k;

// ---- movement: one small texture for everybody with the way every head point goes for each expression
const KINDS = ['blink', 'smile', 'open', 'round', 'brows', 'frown', 'sad'], POINTS = 4096;
export const MOODS = ['smile', 'open', 'round', 'frown', 'sad', 'brows', 'blink', 'talk'];

// What the packs say about moving faces. On its own, so that nothing below keeps the packs in memory.
function readMoves(THREE, faces, body) {
  const index = new Uint16Array(body.a.position.length / 3).fill(65535), was = body.a.position, tris = body.a['skin.t'].map(i => body.a['skin.from'][i]), flat = normals(was, tris), half = toHalf;
  const data = new Uint16Array(256 * (POINTS * KINDS.length * 2 / 256) * 4); let count = 0;
  for (const k of KINDS) for (const i of faces.a[`expression.${k}.i`]) if (index[i] === 65535) index[i] = count++;
  if (count > POINTS) throw new Error('too many moving points in the face');
  KINDS.forEach((k, n) => {
    const at = faces.a[`expression.${k}.i`], d = faces.a[`expression.${k}`], v = was.slice(); at.forEach((b, j) => { for (let c = 0; c < 3; c++) v[b * 3 + c] += d[j * 3 + c]; });
    const nn = normals(v, tris); at.forEach((b, j) => { const o = (n * POINTS + index[b]) * 4, q = o + KINDS.length * POINTS * 4; for (let c = 0; c < 3; c++) { data[o + c] = half(d[j * 3 + c]); data[q + c] = half(c01((nn[b * 3 + c] - flat[b * 3 + c] + 2) / 4) * 4 - 2); } });
  });
  const uMoves = { value: new THREE.DataTexture(data, 256, data.length / 1024, THREE.RGBAFormat, THREE.HalfFloatType) }; uMoves.value.needsUpdate = true;
  const own = was.slice(), form = `form.fair-${body.sex || 'f'}`; faces.a[`${form}.i`].forEach((b, j) => { for (let c = 0; c < 3; c++) own[b * 3 + c] += faces.a[form][j * 3 + c]; }); const gap = opening(body, own);          // the blink was measured on this face
  return { index, uMoves, gap };
}
export function createMoves(THREE, faces, body) {
  const { index, uMoves, gap } = readMoves(THREE, faces, body);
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
    const k = lerp(.30, 1, c01((top + .0004) / .0042) ** .8) * lerp(.72, 1, c01((bottom + .0002) / .0016)) * lerp(.55, 1, c01(side + .2)); const duct = c01(1.15 - (q - a) / .0030), end = c01(1 - (z - q) / .0030), l = Math.max(k, .62 * duct); out.set([l, l * lerp(.96, .56, Math.max(duct, end * .5)), l * lerp(.93, .52, Math.max(duct, end * .5))], i * 3);          // the small pink corner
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
  L += 4.6; a -= .8; b -= 3.6;          // the game's daylight and film curve wash skin out: set beside the two 3D heads in the same light
  const y = (L + 16) / 116, f = t => (t ** 3 > .008856 ? t ** 3 : (t - 16 / 116) / 7.787), X = .95047 * f(y + a / 500), Y = f(y), Z = 1.08883 * f(y - b / 200);
  return [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z].map((c, i) => Math.round(Math.max(.02, c) / MEAN[i] * 1000) / 1000);
}
const irisOf = k => [lerp(.078, .190, k), lerp(.040, .098, k), lerp(.021, .050, k)];

// ---- the face code: a few letters and digits that always give the same face, short enough to be saved with a person.
//   1fac2-4354-46-53-4435-52
//   version, sex, base face, second base face, share of the second (0 to 4), then one digit from 0 to 8 for each trait (4: as in the base face)
// Rules that keep saved codes true: a letter never changes its head, new heads are added at the end of a list, and a trait never
// changes its meaning. Anything else needs a new version beside this one. A code says nothing about age, weight or hair.
const HEADS = { f: ['', 'w2', 'w4', 'w5', 'w6', 'w7', 'w8', 'ws'], m: ['', 'm8', 'm9', 'm7', 'm10', 'm11', 'ms'] };          // scripts/people/cast.py; the first is the head everybody of the sex starts from
const POOL = { f: 8, m: 7 };          // heads that version 1 deals out by itself; it stays when heads are added
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
const TRAITS = [          // what one full step (digit 0 or 8) does. All of it is small: the good looks come from the base faces.
  ['eyeSize', { eyeSize: .30, eyeOpen: .16 }], ['eyeTilt', { eyeTilt: .34, eyeSlant: .20 }], ['eyeApart', { eyeApart: .45 }], ['eyeWide', { eyeWide: .30, eyeInner: .20 }],
  ['noseWidth', { noseWidth: .50, nostrils: .30, noseVolume: .20 }], ['noseBridge', { noseBridge: .45, noseTip: -.20, noseLength: .28 }],
  ['mouthWidth', { mouthWidth: .50, mouthTilt: .15 }], ['lips', { lipUpper: .48, lipLower: .48 }],
  ['jaw', { jawWidth: .55, jawDrop: .20 }], ['chin', { chinHeight: .50, headLength: .20 }], ['cheeks', { cheekFull: .45, cheekBone: -.35 }], ['width', { headWidth: .30, faceFull: .20 }],
  ['skin', {}], ['makeup', {}]];
const GROUPS = [4, 2, 2, 4, 2], CODE = /^([12])([fm])([a-z])([a-z])([0-4])-?([0-8]{4})-?([0-8]{2})-?([0-8]{2})-?([0-8]{4})-?([0-8]{2})(?:-?([0-8]{8})-?([a-z])([0-8])([0-9]))?$/;
// Version 2 is version 1 with more behind it: 2fac2-4354-46-53-4435-52-44353446-d40
//   eight more traits, the way of making up (letter), the undertone of the skin (0 rosy, 4 as it was, 8 golden) and coloured lenses (0: none).
// The first part means the same in both, so somebody keeps their face when the rest is added. The rules above hold here too.
const MORE = [          // small bones and folds that people are told apart by
  ['brows', { browHeight: .42, browTilt: .30 }], ['noseLine', { noseCurve: .50, noseTip: .22 }], ['cupid', { cupid: .50, philtrum: -.30 }], ['cheekBones', { cheekBone: .50, temple: -.15 }],
  ['chinOut', { chinForward: .40, chinCleft: .12 }], ['eyeRoll', { eyeBag: .40 }], ['ears', { earSize: .35, earOut: .40 }], ['faceLong', { headLength: .30, forehead: .25, philtrum: .20 }]];
// Ways of making up, as they are seen on Korean streets. lips: what the colour does to bare lips (red, green, blue). share: how often, up to 35 and after (estimates).
const STYLES = [
  { share: [24, 30] },          // the mild coral or rose of version 1
  { share: [14, 24], made: .15, blush: .2, lips: [1, .95, .95], lashes: .85 },          // next to none
  { share: [12, 8], lips: [1.06, .72, .60], blush: 1.2 },          // coral
  { share: [13, 9], lips: [1.03, .60, .75], blush: 1.3 },          // rose
  { share: [12, 12], lips: [.90, .62, .62], blush: .8 },          // brown rose
  { share: [6, 8], lips: [.98, .42, .44], blush: .6, lashes: 1.1 },          // red
  { share: [4, 3], lips: [.80, .42, .50], blush: .6, made: 1.1, lashes: 1.15 },          // berry
  { share: [8, 3], lips: [1.05, .82, .72], blush: 2, lashes: 1.05 },          // peach, cheeks first
  { share: [7, 3], lips: [1.03, .86, .80], blush: .7, made: 1.12, lashes: 1.2 }];          // pale lips, clear eyes
const LENSES = [null, [.150, .088, .045], [.105, .092, .082], [.062, .030, .017]];          // hazel, grey brown, dark chocolate

export function readFaceCode(code) {
  const m = CODE.exec(String(code ?? '')); if (!m) return null;
  const at = c => LETTERS.indexOf(c), one = at(m[3]), two = at(m[4]), n = HEADS[m[2]].length; if (one >= n || two >= n || (m[1] === '2') !== !!m[11]) return null;
  return { sex: m[2], one, two, share: +m[5], traits: [...m.slice(6, 11).join('')].map(Number), ...(m[11] && { more: [...m[11]].map(Number), style: Math.min(at(m[12]), STYLES.length - 1), under: +m[13], lens: Math.min(+m[14], LENSES.length - 1) }) };
}
export function writeFaceCode({ sex = 'f', one = 0, two = one, share = 0, traits = [], more, style = 0, under = 4, lens = 0 }) {
  const digits = (of, x) => of.map((_, i) => Math.max(0, Math.min(8, Math.round(x[i] ?? 4)))).join(''), d = digits(TRAITS, traits); let i = 0;
  return [`${more ? 2 : 1}${sex}${LETTERS[one]}${LETTERS[two]}${Math.max(0, Math.min(4, Math.round(share)))}`, ...GROUPS.map(n => d.slice(i, i += n)), ...(more ? [digits(MORE, more), LETTERS[style] + under + lens] : [])].join('-');
}
// The code of somebody who has none saved yet. Same name and sex, same code.
export function faceCode(seed, sex = 'f') {
  const r = random(hash(seed)), s = sex === 'm' ? 'm' : 'f', n = POOL[s], one = Math.floor(r() * n), two = (one + 1 + Math.floor(r() * (n - 1))) % n, share = Math.floor(r() * 5);
  const middle = q => Math.round((q() + q() + q()) / 3 * 10 - 1), traits = TRAITS.map(() => middle(r)), q = random(hash('more:' + s + seed));          // most traits stay near the middle
  return writeFaceCode({ sex: s, one, two, share, traits, more: MORE.map(() => middle(q)), under: Math.max(0, Math.min(8, middle(q))), ...(s === 'f' && { style: STYLES.indexOf(pick(q, STYLES.map(x => [x, x.share[0]]))), lens: q() < .09 ? 1 + Math.floor(q() * 3) : 0 }) });
}

// Where a mole may sit, in the skin texture (2048 a side): under an eye, beside the nose, on a cheek, near the lips, on the chin.
const MOLES = [[1752, 1104], [1746, 996], [1790, 1082], [1812, 980], [1822, 1128], [1836, 1092], [1840, 1008], [1880, 1080], [1896, 1026], [1690, 1160], [1826, 1006]];

// Moles of a look. `cheek.mole` (0 to 1) is the plain choice of the avatar maker: how strong, 0 for none, left out for the person's own.
export const molesOf = ({ moles = [], cheek = {} }) => cheek.mole === undefined ? moles : cheek.mole > 0 ? (moles.length ? moles : [[MOLES[2][0] / 2048, MOLES[2][1] / 2048, 2.2 / 2048, 1]]).map(([x, y, r]) => [x, y, r, .9 * Math.min(1, cheek.mole)]) : [];

// seed: a face code, or anything that names the person. Returns the face part of a look, to be merged with hair, clothes and shoes.
export function faceFor(seed, { sex, age = 30, weight = 0 } = {}) {
  let code = readFaceCode(seed), name = String(seed); if (!code || (sex && code.sex !== sex)) { name = faceCode(seed, sex); code = readFaceCode(name); } else name = writeFaceCode(code);
  const m = code.sex === 'm', r = random(hash('face:' + writeFaceCode({ ...code, more: undefined }))), kid = curve(age, [[10, 1], [19, 0]]), old = curve(age, [[38, 0], [85, 1]]), t = Object.fromEntries(TRAITS.map(([k], i) => [k, (code.traits[i] - 4) / 4]));
  const face = {}, form = { [`fair-${code.sex}`]: 1 }, share = code.share * .12, list = HEADS[code.sex];
  TRAITS.forEach(([k, d]) => { for (const f in d) face[f] = (face[f] || 0) + d[f] * t[k]; });
  if (code.more) MORE.forEach(([, d], i) => { const k = (code.more[i] - 4) / 4 * (1 - kid * .5); if (k) for (const f in d) face[f] = (face[f] || 0) + d[f] * k; });
  for (const [i, w] of [[code.one, 1 - share], [code.two, share]]) if (list[i] && w > 0) form[list[i]] = (form[list[i]] || 0) + w * (1 - kid * .5);
  if (kid && m) { form['fair-m'] = 1 - kid * .85; form['fair-f'] = kid * .85; }          // boys have the soft features of children, not a small man's
  const aged = { eyeSize: -.12, eyeOpen: -.10, eyeTilt: -.14, eyeFold: -.12, eyeBag: .45, noseWidth: .10, noseLength: .24, noseTip: -.24, lipUpper: -.42, lipLower: -.34, mouthTilt: -.24, cupid: -.2, cheekFull: -.36, jawDrop: .12, laughLines: .32, temple: -.2, earSize: .4, underChin: .15 };
  const small = { eyeSize: -.45, eyeOpen: -.45, cheekFull: .25, chinHeight: -.05, noseLength: -.10, noseBridge: -.45, noseWidth: .10, eyeBag: -.45, browHeight: .15, jawWidth: -.05, faceFull: .20, chinForward: -.3, noseVolume: -.15, cheekBone: -.3, noseCurve: -.25, noseOut: -.25 };          // children have soft bones and small noses
  const soft = { cheekFull: .14, faceFull: .16, underChin: .12 };
  for (const [d, k] of [[aged, old], [small, kid], [soft, weight]]) if (k) for (const f in d) face[f] = (face[f] || 0) * (k === kid ? 1 - kid * .4 : 1) + d[f] * k;
  for (const o of [face, form]) for (const k in o) o[k] = Math.round(Math.max(-.95, Math.min(1, o[k])) * 100) / 100;
  const shape = {}, grown = curve(age, [[28, 0], [40, .12], [50, .30], [60, .52], [70, .74], [80, .92], [86, 1.02]]), young = curve(age, [[5, 1.22], [9, 1.06], [12, .80], [15, .42], [18, .12], [21, 0]]); if (grown > .01) shape.old = grown; if (young > .01) shape.child = young; if (age < 9) shape.short = (9 - age) * .22;
  if (weight) shape[weight > 0 ? 'heavy' : 'light'] = Math.min(1, Math.abs(weight));
  const way = !m && age > 18 && code.style ? STYLES[code.style] : {}, under = ((code.under ?? 4) - 4) / 4;
  const made = !m && age > 18 ? Math.min(1, (.65 + .33 * t.makeup) * (age > 65 ? .5 : 1) * (way.made || 1)) : 0, pale = old * .5, warm = r();          // make-up on many women: an even, slightly lighter skin and some lip colour (estimate)
  const tan = Math.max(0, (age - 40) / 40), light = t.skin, L = 63.2 - (m ? 2.2 : 0) + light * (m ? 5.5 : 4.5) - tan * 2 + (m ? 3.4 : .8) * old + kid * 1.2 + made * .8, skin = skinTone(L, 13 - light * 1.6 - old * (m ? 4 : 2.6) + (m ? .8 : 0) - under * 1.7 + (r() - .5) * 1.6, 17.6 - light * 1.8 + (m ? 1 : 0) - tan * .6 - old * (m ? 2.4 : 1) - made * .6 + under * 1.9 + (r() - .5) * 1.6);
  const crease = [.45, .30, .55, .36, .10, .30, .06, .42], creaseM = [.22, .28, .10, .24, .20, .30, .26], lid = lerp((m ? creaseM : crease)[code.one], (m ? creaseM : crease)[code.two], share);          // the fold above the lashes, as in the picture of each head
  const style = pick(r, age > 62 ? [['sparse', m ? 25 : 45], ['natural', 30], ['bushy', m ? 35 : 0], ['thin', m ? 0 : 25]] : age < 13 ? [['sparse', 40], ['natural', 35], ['soft', 25]] : m ? [['full', 40], ['bold', 22], ['natural', 18], ['straight', 20]] : [['straight', 50], ['soft', 24], ['natural', 20], ['low', 6]]);
  const moles = [], spot = () => { const [x, y] = MOLES[Math.floor(r() * MOLES.length)]; return [(x + r() * 10 - 5) / 2048, (y + r() * 10 - 5) / 2048, (1.5 + r() * 1.6) / 2048, .5 + r() * .4]; }; if (age > 9) { if (r() < .42) moles.push(spot()); if (r() < .16) moles.push(spot()); }
  const cheek = { blush: Math.round(Math.min(1, made * (.15 + r() * .35) * (way.blush ?? 1) + kid * .25) * 100) / 100, freckles: r() < .12 ? Math.round((.25 + r() * .4) * 100) / 100 : 0 }, beard = m ? curve(age, [[16, 0], [19, .25], [25, .5], [70, .55]]) * r() ** 1.3 : 0;          // most men here shave and show little of it (estimate)
  const bare = [1 + pale * .12, lerp(.96, lerp(.66, .84, warm), made) * (1 + pale * .35), lerp(1, lerp(.70, .74, warm), made) * (1 + pale * .35)], lips = way.lips ? bare.map((x, i) => lerp([1, .96, 1][i], way.lips[i], Math.min(1, .35 + made * .7)) * (i ? 1 + pale * .15 : 1)) : bare, lens = age > 16 && age < 45 && LENSES[code.lens];
  return { code: name, shape, face, form, skin, skinSmooth: age < 15, skinAge: curve(age, [[32, 0], [40, .16], [50, .42], [60, .70], [70, .90], [80, 1]]), crease: Math.round((old > .3 ? lid * .7 : lid) * 100) / 100, iris: (c => lens || c)(irisOf(r() ** 2 * .7)), irisSize: Math.round((kid * .5 + (m ? .2 : .3 + made * r() * .3)) * 100) / 100, seed: r(), mood: { smile: Math.round((.06 + r() * (m ? .10 : .16)) * 100) / 100 },
    lips: lips.map(x => Math.round(x * 1000) / 1000), cheek, moles, makeup: Math.round((m ? (age > 18 && age < 45 ? .25 : 0) : made) * 100) / 100, stubble: Math.round(beard * 100) / 100,
    brows: { style, density: Math.round((age < 13 ? .55 : lerp(.80, 1, r())) * 100) / 100, powder: Math.round((m ? .50 : .45 + .35 * made) * 100) / 100, up: Math.round((r() - .5) * 50) / 100 }, lashes: Math.round((m || age < 13 ? .75 : lerp(.85, 1.15, made) * (way.lashes || 1)) * (1 - .55 * old) * 100) / 100 };
}

// Ready faces for the avatar maker: every base face as it is, then mixes with a character of their own.
export const PRESETS = Object.fromEntries(['f', 'm'].map(sex => [sex, [...HEADS[sex].slice(0, POOL[sex]).map((_, i) => writeFaceCode({ sex, one: i })), ...(sex === 'f' ? ['1fbd3-5444-35-44-3345-55', '1fce2-3445-45-54-4536-46', '1feb4-5544-44-46-3434-35', '1fga3-4455-34-55-5344-24'] : ['1mbc3-4444-45-54-5444-34', '1mce2-5444-54-45-4353-54', '1meb4-4545-44-54-6445-24', '1mfd3-5344-35-44-3436-64', '1mag2-4454-55-46-4534-44'])].map(code => ({ ...faceFor(code, { sex, age: 25 }), sex }))]));
