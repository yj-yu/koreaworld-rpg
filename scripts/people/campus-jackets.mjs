// Paints the department jackets of public/people/campus.js: the picture of `jacket-varsity` in the colours of each school, with its
// English name in an arc on the back and capital letters on the chest. Shape and folds stay those of the one jacket.
//   node scripts/people/campus-jackets.mjs            all of them, into public/people-packs
//   node scripts/people/campus-jackets.mjs --check    are the files there that the list needs, and no others?
// The letters are drawn here from strokes, so no font and no emblem is copied. Run it again when a row or the jacket itself changes.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { SCHOOLS } from '../../public/people/campus.js';

const PACKS = path.resolve(import.meta.dirname, '../../public/people-packs'), SIDE = 1024, SMALL = 256, LIST = path.join(PACKS, 'list.json');
const names = SCHOOLS.flatMap(s => (s.women ? ['f'] : ['m', 'f']).map(sex => [s, sex, `jacket-varsity--${s.id}-${sex}-c`]));

// ---- block letters on a field 4 wide and 6 high, corners cut off
const O = 'M0 1L1 0H3L4 1V5L3 6H1L0 5Z', GLYPHS = {
  A: 'M0 6V1L1 0H3L4 1V6M0 3.4H4', B: 'M0 0H3L4 .9V2L3 2.9H0M3 2.9L4 3.9V5.1L3 6H0V0', C: 'M3.8 .8L3 0H1L0 1V5L1 6H3L3.8 5.2', D: 'M0 0H3L4 1V5L3 6H0Z', E: 'M4 0H0V6H4M0 2.9H3', F: 'M4 0H0V6M0 2.9H3', G: 'M3.8 .8L3 0H1L0 1V5L1 6H3L4 5V3.2H2.3',
  H: 'M0 0V6M4 0V6M0 3H4', I: 'M2 0V6M1 0H3M1 6H3', J: 'M4 0V5L3 6H1L0 5V4.2', K: 'M0 0V6M4 0L.6 3L4 6', L: 'M0 0V6H4', M: 'M0 6V0L2 2.6L4 0V6', N: 'M0 6V0L4 6V0', O, P: 'M0 6V0H3L4 1V2.4L3 3.4H0', Q: O + 'M2.4 4.2L4.2 6.2', R: 'M0 6V0H3L4 1V2.3L3 3.3H0M2 3.3L4 6',
  S: 'M4 1.5V1L3 0H1L0 1V2L1 2.9H3L4 3.9V5L3 6H1L0 5V4.5', T: 'M0 0H4M2 0V6', U: 'M0 0V5L1 6H3L4 5V0', V: 'M0 0L2 6L4 0', W: 'M0 0L.9 6L2 2.6L3.1 6L4 0', X: 'M0 0L4 6M4 0L0 6', Y: 'M0 0L2 3L4 0M2 3V6', Z: 'M0 0H4L0 6H4', '-': 'M.8 3H3.2', '.': 'M.2 5.8H.6', "'": 'M.4 0V1.4', ' ': '' };
const wide = c => (c === ' ' ? 1.6 : c === '.' || c === "'" ? .8 : 4), GAP = 2.1;
const long = t => [...t].reduce((a, c) => a + wide(c) + GAP, -GAP);
// one word: centred at x, y (middle of the letters), k pixels a unit, bent over a circle of radius R (0: straight)
function word(text, x, y, k, R, ink, edge, heavy, flip) {
  let at = -long(text) / 2 * k, d = ''; for (const c of text) { const w = wide(c), mid = at + w * k / 2, a = R ? mid / R : 0; d += `<path transform="translate(${(x + (R ? R * Math.sin(a) : mid)).toFixed(2)} ${(y + (R ? R * (1 - Math.cos(a)) : 0)).toFixed(2)}) rotate(${(a * 180 / Math.PI).toFixed(2)}) scale(${k}) translate(${-w / 2} -3)" d="${GLYPHS[c]}"/>`; at += (w + GAP) * k; }
  // the back panel lies in the picture as seen from inside the jacket, the front ones as seen from outside
  const g = (colour, width) => `<g fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="square" stroke-linejoin="miter" stroke-miterlimit="2"${flip ? ` transform="translate(${2 * x} 0) scale(-1 1)"` : ''}>${d}</g>`; return g(edge, heavy + .75) + g(ink, heavy);
}

const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, LIN = Float64Array.from({ length: 256 }, (_, i) => lin(i)), back = v => Math.round(255 * Math.min(1, Math.max(0, v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)));
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), linear = h => rgb(h).map(lin), light = c => c[0] * .21 + c[1] * .72 + c[2] * .07;
const mix = (a, b, k) => '#' + rgb(a).map((x, i) => Math.round(x + (rgb(b)[i] - x) * k).toString(16).padStart(2, '0')).join('');

// Where the pieces of the jacket lie in its picture, in pixels (tops_paint.py lays them out; both bodies alike but for the size).
// sleeves: two rectangles. back and chest: middle of the lettering. ribs: rows of the knitted bands, [x0, x1, y0, y1]
const LAY = {
  m: { sleeves: [[8, 378, 152, 556], [393, 763, 152, 556]], back: [241, 700], chest: [584, 742], ribs: [[10, 470, 30, 58], [10, 965, 86, 130], [780, 970, 500, 545]] },
  f: { sleeves: [[8, 369, 163, 560], [386, 746, 163, 560]], back: [246, 706], chest: [584, 744], ribs: [[10, 440, 30, 58], [10, 985, 90, 138], [752, 960, 500, 552]] },
};

async function paint(school, sex) {
  const { data } = await sharp(path.join(PACKS, `jacket-varsity-${sex}-c.webp`)).removeAlpha().raw().toBuffer({ resolveWithObject: true }), L = LAY[sex], out = Buffer.alloc(data.length);
  const cloth = linear('#424c66').map((_, i) => { const v = []; for (let k = i + 3 * SIDE * 700; k < 3 * SIDE * 1000; k += 303) v.push(LIN[data[k]]); return v.sort((a, b) => a - b)[v.length >> 1]; }), hide = [0, 1, 2].map(i => LIN[data[(300 * SIDE + 190) * 3 + i]]), C = linear(school.body), S = linear(school.sleeve), was = light(cloth), pale = light(hide);
  const sleeve = (x, y) => L.sleeves.some(([a, b, c, d]) => x >= a && x < b && y >= c && y < d);
  for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) {
    const i = (y * SIDE + x) * 3, p = [LIN[data[i]], LIN[data[i + 1]], LIN[data[i + 2]]], l = light(p), on = sleeve(x, y); if (!on && l > .22) { for (let k = 0; k < 3; k++) out[i + k] = data[i + k]; continue; }          // a press stud
    const k = on ? l / pale : l / was, to = on ? S : C; for (let c = 0; c < 3; c++) out[i + c] = back(to[c] * k);
  }
  const dark = light(C) < .09, edge = mix(school.body, dark ? '#000000' : '#101014', .45), two = school.sleeve === '#1c1c1f' ? '#a9abae' : school.sleeve, [bx, by] = L.back, [cx, cy] = L.chest, k = Math.min(7.4, 232 / long(school.back)), R = 360;
  const lines = L.ribs.map(([a, b, c, d]) => [.36, .64].map(q => `<rect x="${a}" y="${(c + (d - c) * q - 2.4).toFixed(1)}" width="${b - a}" height="4.8" fill="${two}" fill-opacity=".85"/>`).join('')).join('');
  const letters = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIDE}" height="${SIDE}">${lines}${word(school.back, bx, by, k, R, school.ink, edge, 1.05, true)}${word(school.under, bx, by + 3 * k + 42, Math.min(2.7, 200 / long(school.under)), 0, school.ink, edge, 1, true)}${word(school.chest, cx, cy, Math.min(7, 62 / long(school.chest)), 0, school.ink, edge, 1.05)}</svg>`;
  return sharp(out, { raw: { width: SIDE, height: SIDE, channels: 3 } }).composite([{ input: Buffer.from(letters) }]).png().toBuffer();
}

const have = () => fs.readdirSync(PACKS).filter(f => /^jacket-varsity--.*\.webp$/.test(f)).map(f => f.slice(0, -5));
if (process.argv.includes('--check')) {
  const need = names.map(n => n[2]).sort(), got = have().sort(), small = new Set(JSON.parse(fs.readFileSync(LIST)).small.webp), bad = [...need.filter(n => !got.includes(n) || !small.has(n) || !fs.existsSync(path.join(PACKS, 'small', n + '.webp'))), ...got.filter(n => !need.includes(n))];
  if (bad.length) { console.error('campus jackets out of date, run node scripts/people/campus-jackets.mjs: ' + bad.join(' ')); process.exit(1); } console.log('campus jackets', need.length); process.exit(0);
}
for (const f of have()) if (!names.some(n => n[2] === f)) { fs.rmSync(path.join(PACKS, f + '.webp')); fs.rmSync(path.join(PACKS, 'small', f + '.webp'), { force: true }); }
let bytes = 0; const todo = [...names];
await Promise.all(Array.from({ length: 4 }, async () => { for (let n; (n = todo.shift());) { const [s, sex, name] = n, p = await paint(s, sex), big = await sharp(p).webp({ quality: 80, smartSubsample: true, effort: 6 }).toBuffer(), low = await sharp(p).resize(SMALL, null, { kernel: 'mitchell' }).webp({ quality: 84, smartSubsample: true, effort: 6 }).toBuffer(); fs.writeFileSync(path.join(PACKS, name + '.webp'), big); fs.writeFileSync(path.join(PACKS, 'small', name + '.webp'), low); bytes += big.length + low.length; } }));
// the list of the set: what is new in small/, and a version of everything
const list = JSON.parse(fs.readFileSync(LIST)); list.small.webp = [...list.small.webp.filter(n => !n.startsWith('jacket-varsity--')), ...names.map(n => n[2])].sort();
const all = [...fs.readdirSync(PACKS), ...fs.readdirSync(path.join(PACKS, 'small')).map(f => `small/${f}`)].filter(f => /\.(kpl|webp)$/.test(f)).sort();
list.v = createHash('sha256').update(all.map(f => f + createHash('sha256').update(fs.readFileSync(path.join(PACKS, f))).digest('hex')).join('\n')).digest('hex').slice(0, 10); fs.writeFileSync(LIST, JSON.stringify(list));
console.log(`campus jackets: ${names.length} pictures of ${SCHOOLS.length} schools, ${(bytes / 1048576).toFixed(2)} MB, set ${list.v}`);
