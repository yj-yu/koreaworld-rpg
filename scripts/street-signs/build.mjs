// Signs as they hang in the real street: data/street-signs/<key>/*.json -> public/data/street-signs/<key>.json (or <key>-<source file>.json). How to write one: README.md
//   node scripts/street-signs/build.mjs            writes what the game reads
//   node scripts/street-signs/build.mjs --check    fails when a file is behind
//   node scripts/street-signs/build.mjs --letters KEY   letters no shared face holds, for fonts.py
//   node scripts/street-signs/build.mjs --list KEY      every sign in one line
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { buildingsOf } from '../snu-station/build.mjs';
import { STREETS } from './streets.mjs';
const at = p => new URL('../../' + p, import.meta.url), text = p => (fs.existsSync(at(p)) ? fs.readFileSync(at(p), 'utf8') : null);
const LIST = 'public/props-ext/street-signs-list.js', FONTS = 'public/data/street-signs/fonts/';
/** Number of a face in the keys of the letter sheet (src/sign-glyphs.js). 1 to 15 are the faces of the ordinary signs (look.faces in sign-brands.json) */
export const FACES = { heavy: 1, round: 2, brush: 3, serif: 4, square: 5, pen: 6, icons: 7, black: 8, gothic: 9, light: 10, myeongjo: 11, fat: 12, writing: 13, tech: 14, retro: 15,
  sans: 16, sansblack: 17, thin: 18, grotesk: 19, cond: 20, wide: 21, didone: 22, roman: 23, slab: 24, script: 25, softsans: 26, speed: 27, han: 28, ming: 29 };
// Hangul written in a Latin face takes the Korean face next to it, and the other way round for letters with accents
const KOREAN = { sans: 'gothic', sansblack: 'black', thin: 'light', grotesk: 'gothic', cond: 'square', wide: 'gothic', didone: 'myeongjo', roman: 'serif', slab: 'myeongjo', script: 'writing', softsans: 'round', speed: 'heavy' };
const KINDS = ['panel', 'lit', 'letters', 'film', 'cloth', 'wood', 'sheet'], SHAPES = ['soft', 'round', 'arch', 'disc', 'oval', 'slant', 'gable'];
const DEPTH = { panel: .07, lit: .18, letters: 0, film: 0, cloth: .02, wood: .06, sheet: .06 };
// Glow after dark. A panel is lit by the street alone, its letters a little by lamps
const GLOW = { panel: .08, lit: .9, letters: 0, film: 0, cloth: .05, wood: .472, sheet: .461 }, INK = { panel: .5, lit: 1, letters: 1, film: .3, cloth: .3, wood: .5, sheet: .8 };
const sets = JSON.parse(text('public/data/sign-brands.json')).look.faces.sets, latin = /[!-~À-ÖØ-öø-ü]/, hangul = /[가-힣ㄱ-ㅣ]/;
let jis;
const inJis = c => { // letters of the Japanese font. The rest is drawn from the Chinese one
  if (!jis) { const d = new TextDecoder('shift_jis'); jis = new Set(); for (let a = 0x81; a < 0xf0; a++) if (a < 0xa0 || a > 0xdf) for (let b = 0x40; b < 0xfd; b++) jis.add(d.decode(Uint8Array.of(a, b))); }
  return jis.has(c);
};
/** Face of one letter of a run, and whether the street brings it along */
export function faceOf(c, face) {
  if (FACES[face] > 15 && latin.test(c)) return [face, false];
  const own = KOREAN[face] || face;
  if (sets[FACES[own] - 1].includes(c)) return [own, false];
  if (hangul.test(c) || latin.test(c) && !/[À-ÿ]/.test(c)) return [own, true];
  if (latin.test(c)) return [/serif|myeongjo/.test(own) ? 'didone' : 'sans', false];
  return [/serif|myeongjo|brush|writing/.test(own) ? 'ming' : 'han', true];
}
const hex = c => { if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c || '')) throw new Error(`colour ${c}`); return '#' + c.toLowerCase(); };
const r3 = v => Math.round(v * 1000) / 1000, num = (v, lo, hi, what) => { if (!(typeof v === 'number' && v >= lo && v <= hi)) throw new Error(`${what} ${v}`); return v; };
const KEYS = new Set(['b', 's', 'k', 'bg', 'edge', 'd', 'o', 'f', 't', 'ink', 'face', 'p', 'shop', 'n', 'c', 'ad', 'est', 'age', 'note']), MORE = new Set(['gap', 'raise', 'side', 'lit', 'turn', 'down']);
const COLOUR = c => [1, 3, 5].reduce((s, i, k) => s + parseInt(c.length < 6 ? c[k + 1] + c[k + 1] : c.slice(i, i + 2), 16) * [.3, .59, .11][k], 0);
/** One sign as the game draws it: [u, y, w, h, out from the wall, side, name, trade, shop, age, parts]. Parts: public/props-ext/street-signs.js */
export function sign(s, letters) {
  for (const k of Object.keys(s)) if (!KEYS.has(k)) throw new Error(`unknown key ${k}`);
  const k = s.k || 'panel', side = !!s.s; if (!KINDS.includes(k) || s.f && !SHAPES.includes(s.f) || !!s.b === side) throw new Error(`kind ${k}, shape ${s.f}`);
  const [u0, y0, a, b, gap = .15] = s.b || s.s, [u, w, h, y] = side ? [u0, b, a - y0, y0] : [(u0 + a) / 2, a - u0, b - y0, y0];
  num(w, .08, 60, 'width'); num(h, .05, 40, 'height'); num(y, -2, 120, 'bottom');
  const depth = num(s.d ?? (side ? { lit: .2, letters: .04 }[k] ?? .1 : DEPTH[k]), 0, 1.5, 'thickness'), parts = [], bare = k === 'letters' || k === 'film', front = side ? depth / 2 : depth;
  if (!bare || s.bg) { const bg = hex(s.bg); parts.push(['B', s.f || 0, front, bg, s.edge ? hex(s.edge) : 0, bare ? .05 : GLOW[k]]); } // board: shape, depth, colour, edge, glow
  let d = front + .003;
  for (const [t, ...q] of s.p || []) {
    if (t === 'rect') parts.push(['R', r3((q[0] + q[2]) / 2 * w - w / 2), r3((q[1] + q[3]) / 2 * h - h / 2), r3((q[2] - q[0]) * w), r3((q[3] - q[1]) * h), r3(d), hex(q[4]), bare ? .3 : Math.max(.08, GLOW[k] === .472 || GLOW[k] === .461 ? .1 : GLOW[k])]);
    else if (t === 'disc') parts.push(['D', r3((q[0] - .5) * w), r3((q[1] - .5) * h), r3(q[2] * h), r3(d), hex(q[3]), k === 'lit' ? .9 : .1]);
    else if (t === 'frame') for (const [cx, cy, fw, fh] of [[0, h / 2 - q[0] / 2, w, q[0]], [0, -h / 2 + q[0] / 2, w, q[0]], [-w / 2 + q[0] / 2, 0, q[0], h], [w / 2 - q[0] / 2, 0, q[0], h]]) parts.push(['R', r3(cx), r3(cy), r3(fw), r3(fh), r3(d), hex(q[1]), k === 'lit' ? .9 : .1]);
    else if (t === 'icon') { if (!/^\w$/.test(q[0])) throw new Error(`picture ${q[0]}`); parts.push(['T', '\x07' + q[0], r3((q[1] - .5) * w), r3((q[2] - .5) * h), r3(q[3] * h * 1.4), r3(q[3] * h), r3(d + .004), hex(q[4]), INK[k]]); }
    else throw new Error(`part ${t}`);
    d += .0025;
  }
  d = Math.max(d + .004, bare && !s.bg ? .022 : 0);
  const runs = typeof s.t === 'string' ? [[s.t, s.ink, s.face]] : s.t || [];
  for (const [str, ink, face = 'gothic', x = .5, yy = .5, hh = s.b && bare ? .9 : .6, ww = .92, more = {}] of runs) {
    if (typeof str !== 'string' || !str.trim() || /[\u0000-\u001f\u2014\u2013]/.test(str) || /\d{3,4}-\d{4}/.test(str)) throw new Error(`lettering ${str}`);
    if (!FACES[face] || face === 'icons' || face === 'han' || face === 'ming') throw new Error(`face ${face}`);
    for (const q of Object.keys(more)) if (!MORE.has(q)) throw new Error(`unknown ${q}`);
    num(x, -.2, 1.2, 'x'); num(yy, -.2, 1.2, 'y'); num(hh, .01, 1.3, 'letter height'); num(ww, .01, 1.3, 'letter width');
    const key = [...str].map(c => { if (c === ' ') return c; const [f, own] = faceOf(c, face); if (own) { const m = letters.get(f) || letters.set(f, new Set()).get(f); m.add(c); } return String.fromCharCode(FACES[f]) + c; }).join('');
    // Latin alone: capitals are .72 of the type, Hangul fills about .88
    const flat = /[^\u0000-\u024f]/.test(str) ? 1 : 1.25, turned = more.turn ? 1 : 0, room = turned ? [ww * h, hh * w * flat] : more.down ? [hh * w * flat, ww * h] : [ww * w, hh * h * flat];
    const raise = more.raise ?? (k === 'letters' ? side ? .03 : .06 : 0), col = hex(ink), dark = more.side ? hex(more.side) : 0;
    parts.push(['T', key, r3((x - .5) * w), r3((yy - .5) * h), r3(room[0]), r3(room[1]), r3(d), col, more.lit ?? INK[k], more.gap || 0, raise, dark, more.turn || (more.down ? 2 : 0)]);
  }
  const name = s.ad ? 0 : s.n || s.shop || runs[0]?.[0] || 0, floor = side ? 5 : y > 11 ? 4 : y > 7.6 ? 3 : y > 4.6 ? 2 : 1;
  const plate = parts.find(p => p[0] === 'B'), big = runs[0];
  if (plate && big && Math.abs(COLOUR(plate[3]) - COLOUR(hex(big[1]))) < 12 && !(s.p?.length)) throw new Error(`letters and board of ${big[0]} in one colour`);
  return [r3(u), r3(y), r3(w), r3(h), r3((s.o || 0) + (side ? gap : 0)), side ? 1 : 0, name, s.c ?? 5, s.shop || 0, (s.age ?? 0) < .15 ? 0 : Math.round(num(s.age, 0, 1, 'age') * 127), floor, parts];
}
const inside = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
/** The 500 m tile whose building stands behind a wall, and how long the wall is on the map (0 when `at` is not the middle of one) */
function tileOf([x, z], face, len) {
  const a = face * Math.PI / 180, nx = Math.sin(a), nz = -Math.cos(a), fl = v => Math.floor(v / 500);
  for (const back of [.4, .14, 1]) {
    const px = x - nx * back, pz = z - nz * back;
    for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const t = [fl(px) + i, fl(pz) + j].join('_'), p = text(`public/chunks/s_${t}.json`) && buildingsOf(t).find(b => inside(px, pz, b.pts))?.pts; if (!p) continue;
      let long = 0;
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const dx = p[i] - p[j], dz = p[i + 1] - p[j + 1], L = Math.hypot(dx, dz); if (Math.hypot((p[i] + p[j]) / 2 - x, (p[i + 1] + p[j + 1]) / 2 - z) < .6 && Math.abs(dx * nx + dz * nz) < L * .1) long = Math.max(long, r3(L)); }
      return [t.replace('_', ','), long];
    }
  }
  return [len && fl(x) + ',' + fl(z), 0]; // a model stands there instead of a building of the map
}
export const wallsOf = key => { const d = at(`data/street-signs/${key}/`); return fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith('.json')).sort().flatMap(f => JSON.parse(fs.readFileSync(new URL(f, d), 'utf8')).walls.map(w => ({ ...w, file: f }))) : []; };
/** { fonts, rows: [[source file, tile, [x, z, face, own length or minus the length on the map, seen or 0, signs]]] } */
export function street(key) {
  const letters = new Map(), all = [], seen = new Map(), bad = [];
  for (const w of wallsOf(key)) {
    const who = `${key}/${w.file} ${w.at} ${w.face}`;
    try {
      num(w.at[0], -5e5, 5e5, 'x'); num(w.at[1], -5e5, 5e5, 'z'); num(w.face, 0, 360, 'face'); if (w.seen) num(w.seen[1] - w.seen[0], .5, 400, 'seen'); if (w.len) num(w.len, .5, 400, 'len');
      const id = w.at.map(v => Math.round(v)).join() + '|' + Math.round(w.face / 10); if (seen.has(id)) throw new Error(`listed twice, also in ${seen.get(id)}`); seen.set(id, w.file);
      const [t, long] = tileOf(w.at, w.face, w.len); if (!t) throw new Error('no building behind this wall');
      const rows = w.signs.map((s, i) => { try { return sign(s, letters); } catch (e) { throw new Error(`sign ${i + 1}: ${e.message}`); } });
      all.push([w.file, t, [w.at[0], w.at[1], w.face, w.len || -long, w.seen || 0, rows]]);
    } catch (e) { bad.push(`${who}: ${e.message}`); }
  }
  if (bad.length) throw new Error(bad.join('\n'));
  const fonts = [];
  for (const [face, set] of [...letters].sort()) {
    const sorts = [[], []]; for (const c of [...set].sort()) sorts[(face === 'han' || face === 'ming') && !inJis(c) ? 1 : 0].push(c);
    sorts.forEach((l, part) => { if (!l.length) return; const chars = l.join(''); fonts.push({ face, part, chars, file: `${key}-${face}${part || ''}-${createHash('sha256').update(chars).digest('hex').slice(0, 8)}.woff2` }); });
  }
  return { fonts, rows: all };
}
export const LIMIT = 400e3;
/** What the game loads of a street: one file, or one for each source file when it would be larger than LIMIT bytes. [name, box, body] each */
export function partsOf(key) {
  const { fonts, rows } = street(key), stem = f => key + '-' + f.replace(/\.json$/, '');
  const pack = (name, rows) => {
    const tiles = {}, X = rows.map(r => r[2][0]), Z = rows.map(r => r[2][1]); for (const [, t, w] of rows) (tiles[t] ||= []).push(w);
    return [name, [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)].map(Math.round), `{"fonts":${JSON.stringify(fonts.map(f => [FACES[f.face], f.file, f.chars]))},"tiles":{\n` + Object.entries(tiles).sort().map(([t, W]) => `"${t}":[\n${W.map(w => JSON.stringify(w)).join(',\n')}\n]`).join(',\n') + '\n}}\n'];
  };
  for (const f of fonts) if (!fs.existsSync(at(FONTS + f.file))) throw new Error(`${key}: run python3 scripts/street-signs/fonts.py FONT_DIR ${key} (letters ${f.chars} of ${f.face})`);
  const whole = pack(key, rows); if (Buffer.byteLength(whole[2]) <= LIMIT) return [whole];
  const parts = [...new Set(rows.map(r => r[0]))].map(f => pack(stem(f), rows.filter(r => r[0] === f)));
  for (const [name, , body] of parts) if (Buffer.byteLength(body) > LIMIT) throw new Error(`${name}: ${Buffer.byteLength(body)} bytes, over ${LIMIT}. Cut data/street-signs/${key}/ into more files, by place`);
  return parts;
}
export const SIGNED = STREETS.filter(k => wallsOf(k).length);
export function outputs() {
  const out = new Map(), boxes = {};
  for (const k of SIGNED) for (const [name, box, body] of partsOf(k)) { (boxes[k] ||= []).push([name, box]); out.set(`public/data/street-signs/${name}.json`, body); }
  out.set(LIST, '// Written by scripts/street-signs/build.mjs: streets with their real signs and their boxes [x0, x1, z0, z1]. Do not edit.\nexport const SIGNED = {\n' + STREETS.map(k => boxes[k] ? boxes[k].map(([name, b]) => `  ${/\W/.test(name) ? `'${name}'` : name}: ${JSON.stringify(b)},\n`).join('') : `  // ${k}\n`).join('  //\n') + `};\n`);
  return out;
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [mode, key] = process.argv.slice(2), check = mode === '--check';
  if (mode === '--letters') console.log(JSON.stringify(street(key).fonts));
  else if (mode === '--list') for (const w of wallsOf(key)) for (const s of w.signs) console.log(w.at.join(), w.face, JSON.stringify(s.b || s.s), s.k || 'panel', typeof s.t === 'string' ? s.t : (s.t || []).map(t => t[0]).join(' / '));
  else {
    const made = outputs(), dir = 'public/data/street-signs/', old = fs.readdirSync(at(dir)).filter(f => f.endsWith('.json') && !made.has(dir + f));
    for (const f of old) if (check) { console.error(`${dir + f} belongs to no street any more`); process.exitCode = 1; } else { fs.unlinkSync(at(dir + f)); console.log('removed', dir + f); }
    for (const [p, body] of made) {
      if (text(p) === body) continue;
      if (check) { console.error(`${p} is behind data/street-signs: run node scripts/street-signs/build.mjs`); process.exitCode = 1; } else { fs.writeFileSync(at(p), body); console.log('wrote', p); }
    }
  }
}
