// Signs of a street as they hang there, one by one (public/data/street-signs/<key>.json, written by scripts/street-signs/build.mjs from data/street-signs/<key>/).
//   src/streamer.js waits for the files of a tile before it hangs its signs. src/signs.js asks place() for the signs of the recorded walls and leaves those walls
//   alone otherwise, draw() puts them into the same mesh. On a recorded wall nothing invented hangs: floor-signs.js and myeongdong-street.js ask onReal().
import { SIGNED } from './street-signs-list.js';
import { streetsNear } from './street-areas.js';
const LATIN = ['sans', 'sansblack', 'thin', 'grotesk', 'cond', 'wide', 'didone', 'roman', 'slab', 'script', 'softsans', 'speed']; // faces 16 to 27, as FACES in build.mjs
const tiles = new Map(), have = new Set(), coming = new Map(), cells = new Map(), CELL = 32;
const url = p => new URL('../data/street-signs/' + p, import.meta.url), soon = ms => AbortSignal.timeout(ms);
const loaded = new Map(); // the parts of a large street share their letters
const font = (n, file, range) => loaded.get(file) || loaded.set(file, new FontFace('sg' + n, `url(${url('fonts/' + file)})`, { weight: '700', ...(range ? { unicodeRange: range } : {}) }).load().then(f => document.fonts.add(f))).get(file);
let latin;
/** Walls of a street file, by tile and by place. A wall: { x, z, nx, nz, len, seen, signs } */
export function add(key, { tiles: T }) {
  for (const [t, rows] of Object.entries(T)) {
    const list = rows.map(([x, z, face, len, seen, signs]) => { const a = face * Math.PI / 180; return { x, z, nx: Math.sin(a), nz: -Math.cos(a), len: Math.max(0, len), found: Math.max(0, -len), seen, signs }; });
    tiles.set(t, [...tiles.get(t) || [], ...list]);
    for (const w of list) { const r = (w.len || 60) / 2 + 2; for (let i = Math.floor((w.x - r) / CELL); i <= (w.x + r) / CELL; i++) for (let j = Math.floor((w.z - r) / CELL); j <= (w.z + r) / CELL; j++) { const k = i + ',' + j; if (cells.has(k)) cells.get(k).push(w); else cells.set(k, [w]); } }
  }
  have.add(key);
}
async function get(key) {
  const r = await fetch(url(key + '.json'), { signal: soon(9000) });
  if (!r.ok) throw Error(key);
  const j = await r.json();
  // Letters must be there before the first of them is drawn into the sheet. One that fails takes the bold gothic of the system.
  if (globalThis.FontFace) {
    latin ||= Promise.allSettled(LATIN.map((f, i) => font(16 + i, f + '.woff2')));
    const own = j.fonts.map(([n, file, chars]) => font(n, file, [...chars].map(c => 'U+' + c.codePointAt(0).toString(16)).join()));
    await Promise.race([Promise.all([latin, Promise.allSettled(own)]), new Promise(done => setTimeout(done, 7000))]);
  }
  add(key, j);
}
/** A promise while files for a tile of 500 m are on their way, else nothing */
export function want(tx, tz) {
  const wait = streetsNear(tx * 500 + 250, tz * 500 + 250, 290, SIGNED).filter(k => !have.has(k)).map(k => {
    if (!coming.has(k)) coming.set(k, get(k).catch(() => {}).finally(() => coming.delete(k))); // asked for again by the next tile
    return coming.get(k);
  });
  return wait.length ? Promise.all(wait) : undefined;
}
// How far a point lies to the right of the middle of a wall, seen from the street
const right = (w, x, z) => (x - w.x) * w.nz - (z - w.z) * w.nx;
/** Is this point of a wall recorded, so that nothing invented may hang there? */
export function onReal(x, z, nx, nz) {
  for (const w of cells.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || []) {
    if (nx * w.nx + nz * w.nz < .9 || Math.abs((x - w.x) * w.nx + (z - w.z) * w.nz) > 2.5) continue;
    const half = (w.len || w.found || 0) / 2, u = right(w, x, z) + half;
    if (half && u > (w.seen ? w.seen[0] : 0) - .5 && u < (w.seen ? w.seen[1] : half * 2) + .5) return true;
  }
  return false;
}
globalThis.__realWall = onReal;
/** Signs of the recorded walls of a tile as the items of planSignsGen in src/signs.js. Marks the walls (f.real) and takes the shops that have a sign out of the list.
 *  faces: [ax, az, y0, top of the shop, .., nx, nz, ux, uz, length, building, is a shop wall] as there. */
export function* placeGen(tile, faces, shops, hitB, H) {
  const out = [], walls = tiles.get(tile) || []; if (!walls.length) return out;
  const G = 8, mids = new Map(), stock = new Map(), gone = new Set(); // faces by their middle, shops by name
  for (const q of faces) { const k = Math.floor((q[0] + q[8] * q[10] / 2) / G) + ',' + Math.floor((q[1] + q[9] * q[10] / 2) / G); if (mids.has(k)) mids.get(k).push(q); else mids.set(k, [q]); }
  for (const s of shops) if (stock.has(s[4])) stock.get(s[4]).push(s); else stock.set(s[4], [s]);
  let n = 0;
  for (const w of walls) {
    if (!(++n & 7)) yield;
    let near, far = .9;
    for (let i = Math.floor((w.x - 1.2) / G); i <= (w.x + 1.2) / G; i++) for (let j = Math.floor((w.z - 1.2) / G); j <= (w.z + 1.2) / G; j++) for (const q of mids.get(i + ',' + j) || []) {
      if (q[6] * w.nx + q[7] * w.nz <= .97) continue;
      const d = Math.hypot(q[0] + q[8] * q[10] / 2 - w.x, q[1] + q[9] * q[10] / 2 - w.z) - q[12] * .3; if (d < far) { far = d; near = q; }
    }
    let f = near;
    if (w.len) { // a wall the game has no shops on, or a model stands for it: taken just where it is recorded, above the ground in front
      if (near) near.real = w;
      const y = H ? H(w.x + w.nx, w.z + w.nz) : 0, h = w.len / 2, own = hitB(w.x - w.nx * .4, w.z - w.nz * .4) || hitB(w.x - w.nx, w.z - w.nz) || { top: y + 4 };
      f = [w.x - w.nz * h, w.z + w.nx * h, y, y + 4.2, y + 4.12, own.top, w.nx, w.nz, w.nz, -w.nx, w.len, own, 0, null, null, null];
    }
    if (!f) continue;
    f.real = w; w.found = f[10];
    const start = out.length;
    const L = w.len || f[10], flip = f[8] * w.nz - f[9] * w.nx < 0, named = new Set(); // the wall may be listed from its other end
    // The shop storey of the game is rarely as high as the real one: the signs of a shop wall move up or down together until its name boards lie on the band over the windows
    let at = 0, sum = 0, lift = 0, low = 9;
    if (f === near && f[12]) for (const [, y, sw, sh, , side, name] of w.signs) if (name && !side && y > 1.9 && y + sh / 2 < 5.6) { at += (y + sh / 2) * sw; sum += sw; }
    for (const [, y, , , , side] of w.signs) if (!side && y >= 1.6) low = Math.min(low, y);
    if (sum) lift = Math.max(-1.3, Math.min(.8, f[4] - .5 - f[2] - at / sum));
    if (lift < 0) lift = Math.min(0, Math.max(lift, 1.6 - low)); // rows of boards keep their distance
    for (const [u, y0, sw, sh, off, side, name, cat, shop, age, floor, parts] of w.signs) {
      const y = y0 < 1.6 ? y0 : Math.max(off >= .4 ? 2.2 : 1.6, y0 + lift); // an awning stays over the heads
      const mid = (f[10] - L) / 2 + u, t = flip ? f[10] - mid : mid;
      let yB = f[2] + y;
      // The house may be lower here than the real one: what would hang in the air comes down to the top of the wall where it is free, adverts go
      const over = yB + sh - f[5] - (side ? 1.5 : .6);
      if (over > 0 && f[5] > f[2] + 2) {
        const low = yB - over, a = u - sw / 2, b = u + sw / 2;
        if (!name || side || low < f[2] + 2.2 || w.signs.some(q => q[5] === 0 && q[6] && q[0] !== u && q[0] - q[2] / 2 < b && q[0] + q[2] / 2 > a && q[1] + f[2] < low + sh && q[1] + q[3] + f[2] > low)) continue;
        yB = low;
      }
      let fl = floor, c = cat, tenant;
      if (shop && !side && !named.has(name)) {
        let best = 60; for (const s of stock.get(shop) || []) if (!gone.has(s)) { const d = Math.hypot(s[0] - w.x, s[1] - w.z); if (d < best) { best = d; tenant = s; } }
        if (tenant) { gone.add(tenant); if (cat === 5) c = tenant[3]; }
      }
      // A shop opens once a wall: its further boards and adverts are boards only
      if (!side && (!name || named.has(name))) fl = 6; else if (!side) named.add(name);
      const it = [f, t, side ? .15 : sw / 2, sh, yB, yB + sh, fl, c, name || '', 1, null, [t, sw / 2, sw / 2], 0, 0];
      it.real = { parts, w: sw, off, side, age, runs: parts.filter(p => p[0] === 'T').map(p => glyphs(p[1])) };
      if (f === near && f[12]) it.trimMount = .24; // the cladding over the shop windows and its ledge stand that far off the wall
      it.tenant = tenant; out.push(it);
    }
    spaceBoards(out, start);
  }
  if (gone.size) { let k = 0; for (const s of shops) if (!gone.has(s)) shops[k++] = s; shops.length = k; }
  return out;
}
// A small plate can sit across the face of a larger tray. At equal
// depth both faces and both sets of letters flicker as the eye moves.
// Work on one wall, after the shop band has settled. Keep the input,
// shop order, blades, awnings and already separate boards in place.
const front = it => it.real.off + it.real.parts[0][2];
function spaceBoards(out, start) {
  if (out.length - start < 2) return;
  const rows = out.slice(start).filter(({ real: r }) => !r.side && r.off < .4 && r.parts[0]?.[0] === 'B');
  rows.sort((a, b) => front(a) - front(b) || b[2] * b[3] - a[2] * a[3]);
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i], plane = front(a);
    for (let j = 0; j < i; j++) {
      const b = rows[j], r = b.real, base = r.off + (r.spacer || 0);
      if (plane > base + r.parts[0][2] + .002 || Math.abs(a[1] - b[1]) >= a[2] + b[2] - .001 ||
          a[4] >= b[5] - .001 || b[4] >= a[5] - .001) continue;
      // The plate covers even the ink behind it. Lift its own letters
      // with it and extend its returns to the wall at draw time.
      let top = r.parts[0][2];
      for (const p of r.parts) {
        if (p[0] === 'T') top = Math.max(top, p[6] + (p[10] || 0));
        if (p[0] === 'R') top = Math.max(top, p[5]);
        if (p[0] === 'D') top = Math.max(top, p[4]);
      }
      a.real.spacer = Math.max(a.real.spacer || 0, base + top + .006 - plane);
    }
  }
}
/** The same in one go */
export function place(...a) { const g = placeGen(...a); for (;;) { const r = g.next(); if (r.done) return r.value; } }
/** The shops whose wall is recorded but whose sign was not seen there stay without one */
export const hidden = (f, t) => f.real && (!f.real.seen || (t = (f[8] * f.real.nz - f[9] * f.real.nx < 0 ? f[10] - t : t), t > f.real.seen[0] && t < f.real.seen[1]));
const glyphs = s => { const out = []; for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i) < 32 ? s[i] + s[++i] : s[i]); return out; };
const _uv = [0, 0, 0, 0];
// Letters turned a quarter: way 1 reads downwards, -1 upwards
function turned(K, B, x, z, nx, nz, d, u, y, room, h, chars, atlas, col, em, gap, way) {
  const S = chars.map(c => atlas.glyph(c)), adv = S.reduce((s, g) => s + atlas.adv(g), 0) + gap * (S.length - 1);
  if (!(adv > 0)) return;
  h = Math.min(h, room / adv);
  const q = h / .78 / 2; let pen = adv * h / 2;
  chars.forEach((c, i) => {
    const a = atlas.adv(S[i]) * h, m = y + way * (pen - a / 2); pen -= a + gap * h;
    if (!S[i] || c === ' ') return;
    atlas.uv(S[i], _uv);
    const v = B.v; K.quad(B, x, z, nx, nz, d, u - q, u + q, m - q, m + q, _uv, col, em);
    if (B.dry) return;
    const [l, t, r, b] = _uv; (way > 0 ? [[r, b], [r, t], [l, t], [l, b]] : [[l, t], [l, b], [r, b], [r, t]]).forEach(([p, o], k) => { B.uv[(v + k) * 2] = p * 65535 + .5; B.uv[(v + k) * 2 + 1] = o * 65535 + .5; });
  });
}
/** One sign into the buffers of src/signs.js. K: its tools */
export function draw(B, it, atlas, K) {
  const [f, t, , h, yB, yT] = it, { parts, w, side, off } = it.real, { lin } = K, mount = (it.trimMount || 0) + (it.real.spacer || 0), o = off + mount, ym = (yB + yT) / 2;
  const nx = side ? f[8] : f[6], nz = side ? f[9] : f[7], out = side ? o + w / 2 : o, x = f[0] + f[8] * t + f[6] * out, z = f[1] + f[9] * t + f[7] * out, hw = w / 2;
  const cols = (form, a = hw, lo = yB, hi = yT) => form === 'soft' ? K.rounded(a, lo, hi, Math.min(a, h / 2) * .35) : K.outline({ round: 5, arch: 6, slant: 8, gable: 10 }[form] || 0, a, lo, hi, 0, 12);
  const slope = !side && off >= .4 && parts[0]?.[0] === 'B' && parts[0][2] <= .03, v0 = B.v; // cloth that far out is an awning: its upper edge lies on the wall
  for (const p of parts) {
    const [kind] = p;
    if (kind === 'B') {
      const [, form, d, bg, edge, lit] = p, col = lin(bg), rim = edge ? lin(edge) : lin(bg, .55), flat = form === 'arch' || form === 'gable';
      if (form) { K.slab(B, x, z, nx, nz, d, side ? d * 2 : d + .01, cols(form), col, rim, lit, flat); if (side) K.slab(B, x, z, -nx, -nz, d, 0, cols(form), col, col, lit); }
      else if (side) { K.box(B, x - nx * (d - .02), z - nz * (d - .02), nx, nz, hw, yB, yT, d * 2 - .02, col, rim, lit); K.quad(B, x, z, -nx, -nz, d, -hw, hw, yB, yT, K.white, col, lit); }
      else if (d <= .03) { // cloth and sheets are all front
        K.quad(B, x, z, nx, nz, d, -hw, hw, yB, yT, K.white, col, lit);
        if (slope) { K.quad(B, x, z, -nx, -nz, 0, -hw, hw, yB, yT, K.white, rim, 0); for (const e of [1, -1]) K.quad(B, x + nz * hw * e - nx * o / 2, z - nx * hw * e - nz * o / 2, nz * e, -nx * e, 0, -o / 2, o / 2, yB, yT, K.white, rim, 0); }
      }
      else K.box(B, x - nx * mount, z - nz * mount, nx, nz, hw, yB, yT, d + mount, col, rim, lit, lit > .46 && lit < .48); // its sides reach back to the wall
      continue;
    }
    for (const e of side ? [1, -1] : [1]) {
      const a = nx * e, b = nz * e;
      if (kind === 'R') { const [, u, v, rw, rh, d, c, lit] = p; K.quad(B, x, z, a, b, d, u - rw / 2, u + rw / 2, ym + v - rh / 2, ym + v + rh / 2, K.white, lin(c), lit); }
      else if (kind === 'D') { const [, u, v, r, d, c, lit] = p, q = lin(c); K.slab(B, x + b * u, z - a * u, a, b, d, 0, K.outline(0, r, ym + v - r, ym + v + r, 0, 10), q, q, lit); }
      else {
        const [, str, u, v, rw, rh, d, ink, lit, gap = 0, raise = 0, rim = 0, way = 0] = p, chars = atlas.run(glyphs(str)), c = lin(ink), y = ym + v;
        // Raised letters: a face and two darker copies behind it, which read as their sides. Small ones show less of them
        const layers = raise ? [[d + raise, c, lit], [d + raise * .55, rim ? lin(rim) : lin(ink, .4), 0], [d + raise * .15, rim ? lin(rim, .7) : lin(ink, .28), 0]] : [[d, c, lit]];
        const tall = way === 1 || way === -1 ? Math.min(rw, rh) : rh; if (tall < .32) layers.splice(tall < .16 ? 1 : 2);
        for (const [q, k, glow] of layers) {
          if (way === 2) { const own = chars.filter(s => s !== ' '), step = Math.min(rh / own.length, rw * 1.1); own.forEach((s, i) => K.line(B, x, z, a, b, q, u, rw, y + (own.length / 2 - i - .5) * step, Math.min(step * .92, rw), [s], atlas, k, glow)); }
          else if (way) turned(K, B, x, z, a, b, q, u, y, rw, rh, chars, atlas, k, glow, gap, way);
          else K.line(B, x, z, a, b, q, u, rw, y, rh, chars, atlas, k, glow, gap);
        }
      }
    }
  }
  if (slope && !B.dry) for (let v = v0, wx = x - nx * o, wz = z - nz * o, q = Math.hypot(o, h); v < B.v; v++) {
    const p = v * 3, n = v * 4, away = (B.pos[p] - wx) * nx + (B.pos[p + 2] - wz) * nz, back = Math.min(away - .03, o * (B.pos[p + 1] - yB) / h);
    if (back > 0) { B.pos[p] -= nx * back; B.pos[p + 2] -= nz * back; }
    if (B.norm[n] * nx + B.norm[n + 2] * nz > 90) { B.norm[n] = nx * 127 * h / q; B.norm[n + 1] = 127 * o / q; B.norm[n + 2] = nz * 127 * h / q; }
  }
  // Two arms and the plates that carry a side sign
  if (side && off > .05) {
    const steel = lin('#4c5054'), at = o / 2, px = f[0] + f[8] * t, pz = f[1] + f[9] * t;
    for (const y of h > .9 ? [yB + h * .12, yT - h * .16] : [ym - .03]) {
      for (const e of [1, -1]) K.quad(B, px + f[6] * at, pz + f[7] * at, nx * e, nz * e, .025, -at, at, y, y + .05, K.white, steel, 0);
      K.quad(B, px, pz, f[6], f[7], .012 + (it.trimMount || 0), -.09, .09, y - .05, y + .1, K.white, steel, 0);
    }
  }
}
