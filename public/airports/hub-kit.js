// Meshes for the big terminals (hubs.js): boxes, slabs and walls with their shade painted in, sorted by tiles so that
// hub-build.js can draw only the part in view. Everything is in the terminal's own metre frame [d, height, k].
import { gap, within } from './hubs.js';
const { floor, abs, max, min, hypot, ceil, cos, sin, PI } = Math;
const rgb = c => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255].map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
const memo = new Map(), colour = c => { let v = memo.get(c); if (!v) memo.set(c, v = rgb(c)); return v; };

/** tile: metres on a side. Without it everything is one tile. */
export function kit(tile = 1e6) {
  const tiles = new Map();
  /** Where obstacles stand: turned boxes in a hash of 8 m cells, read by hub-walk.js. */
  const solids = new Map();
  function layer(name, d, k, y = 0) {
    const key = name + '/' + floor(d / tile + .5) + '/' + floor(k / tile + .5) + '/' + (y < 3.6 ? 0 : 1);
    let g = tiles.get(key);
    if (!g) tiles.set(key, g = { name, up: y >= 3.6, pos: [], col: [], uv: [], idx: [] });
    return g;
  }
  /** p, q, r, s run counterclockwise seen from the front. shade is one number, or one for each corner. */
  function quad(p, q, r, s, c, shade = 1, name = 'solid', uv = null) {
    if (tile < 1e6 && (name === 'solid' || name === 'light')) name = hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2]) < 1.3 ? 'fine' : 'solid';
    if (name === 'shine') { // the depth is kept in 8 bits: move each corner to a depth that they can say
      const exact = v => { const t = shade + p[1] - v[1], o = max(1, Math.round(t / 20 * 255)) / 255 * 20; return [v[0], v[1] + t - o, v[2]]; }, ground = shade + p[1]; [p, q, r, s] = [p, q, r, s].map(exact); shade = ground - p[1];
      const g = layer(name, p[0], p[2], p[1] + shade), i = g.pos.length / 3; g.pos.push(...p, ...q, ...r, ...s); for (let j = 0; j < 4; j++) g.col.push(([p, q, r, s][j][1] < p[1] ? shade + p[1] - [p, q, r, s][j][1] : shade) / 20, c[0], c[1]); g.uv.push(...uv); g.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); return; }
    if (name === 'wall' && !uv) { const L = hypot(q[0] - p[0], q[2] - p[2]) || 1, a = (q[0] - p[0]) / L, b = (q[2] - p[2]) / L; uv = [p, q, r, s].flatMap(v => [v[0] * a + v[2] * b, v[1]]); }
    const g = layer(name, p[0], p[2], tile < 1e6 ? p[1] : 0), i = g.pos.length / 3, k = colour(c), each = shade.length ? shade : null;
    g.pos.push(...p, ...q, ...r, ...s);
    for (let j = 0; j < 4; j++) { const f = each ? each[j] : shade; g.col.push(k[0] * f, k[1] * f, k[2] * f); }
    if (uv) g.uv.push(...uv); else g.uv.push(p[0], p[2], q[0], q[2], r[0], r[2], s[0], s[2]);
    g.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  const at = (f, s, t, y) => { const p = f.to(s, t); return [p[0], y, p[1]]; };
  /** A box centred at (s, t) of a frame: size ws by wt, from y up by h. Sides get darker towards the floor. */
  function box(f, s, t, ws, wt, y, h, c, { name = 'solid', solid = false, shade = 1, open = '' } = {}) {
    const a = s - ws / 2, b = s + ws / 2, e = t - wt / 2, g = t + wt / 2, lit = name === 'light';
    const lo = [at(f, a, e, y), at(f, b, e, y), at(f, b, g, y), at(f, a, g, y)], hi = lo.map(p => [p[0], y + h, p[2]]);
    if (!open.includes('t')) quad(hi[0], hi[1], hi[2], hi[3], c, shade, name);
    if (y > .3 && !open.includes('b')) quad(lo[3], lo[2], lo[1], lo[0], c, lit ? 1 : .62 * shade, name);
    const side = [.9, .78, .84, .74];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, v = lit ? 1 : side[i] * shade, w = lit ? 1 : v * .86;
      quad(lo[j], lo[i], hi[i], hi[j], c, [w, w, v, v], name);
    }
    if (solid) block(f, s, t, ws, wt, y);
  }
  function block(f, s, t, ws, wt, y) {
    const p = f.to(s, t), q = f.to(s + 1, t), o = { d: p[0], k: p[1], c: q[0] - p[0], n: q[1] - p[1], hs: ws / 2, ht: wt / 2, y }, r = hypot(ws, wt) / 2 + .4;
    for (let i = floor((o.d - r) / 8); i <= floor((o.d + r) / 8); i++) for (let j = floor((o.k - r) / 8); j <= floor((o.k + r) / 8); j++) {
      const key = i * 4096 + j; let list = solids.get(key); if (!list) solids.set(key, list = []); list.push(o);
    }
    return o;
  }
  /** Is a walker of radius r at height y clear of furniture? */
  function free(d, k, y, r = .3) {
    const list = solids.get(floor(d / 8) * 4096 + floor(k / 8));
    if (list) for (const o of list) {
      if (abs(o.y - y) > 1.6) continue;
      const x = d - o.d, z = k - o.k, s = x * o.c + z * o.n, t = x * o.n - z * o.c;
      if (abs(s) < o.hs + r && abs(t) < o.ht + r) return false;
    }
    return true;
  }
  /** One flat face with writing or a picture. (s, t) is the middle, facing -t of the frame when out is 1, +t when it is -1. */
  function sign(f, s, t, w, y, h, cell, out = 1, name = 'sign') {
    const a = at(f, s - w / 2 * out, t, y), b = at(f, s + w / 2 * out, t, y);
    quad(a, b, [b[0], y + h, b[2]], [a[0], y + h, a[2]], 0xffffff, 1, name, [cell[0], cell[1], cell[2], cell[1], cell[2], cell[3], cell[0], cell[3]]);
  }

  // ---- the shell of one area ----
  const cuts = (z, list) => list.map(h => {
    const c = [[h.s0, h.t0], [h.s1, h.t0], [h.s1, h.t1], [h.s0, h.t1]].map(p => z.f.from(...h.f.to(...p)));
    return [min(...c.map(p => p[0])), max(...c.map(p => p[0])), min(...c.map(p => p[1])), max(...c.map(p => p[1]))];
  });
  const lines = (a, b, step, extra) => {
    const n = max(1, ceil((b - a) / step)), out = new Set();
    for (let i = 0; i <= n; i++) out.add(a + (b - a) * i / n);
    for (const e of extra) if (e > a && e < b) out.add(e);
    return [...out].sort((p, q) => p - q);
  };
  /** Floor (up) or ceiling (down) of an area at height y, without the wells of the stairs. */
  function slab(z, y, up, c, name, holes) {
    if (z.r) {
      for (let i = 0; i < 24; i += 2) {
        const p = j => [z.d + z.r * cos(j * PI / 12), y, z.k + z.r * sin(j * PI / 12)], o = [z.d, y, z.k];
        up ? quad(o, p(i + 2), p(i + 1), p(i), c, 1, name) : quad(o, p(i), p(i + 1), p(i + 2), c, 1, name);
      }
      return;
    }
    const cut = cuts(z, holes), S = lines(z.s0, z.s1, z.f.R ? 9 : 60, cut.flatMap(h => [h[0], h[1]])), W = lines(z.t0, z.t1, 60, cut.flatMap(h => [h[2], h[3]]));
    for (let i = 1; i < S.length; i++) for (let j = 1; j < W.length; j++) {
      const s = (S[i] + S[i - 1]) / 2, t = (W[j] + W[j - 1]) / 2;
      if (cut.some(h => s > h[0] && s < h[1] && t > h[2] && t < h[3])) continue;
      const p = [at(z.f, S[i - 1], W[j - 1], y), at(z.f, S[i], W[j - 1], y), at(z.f, S[i], W[j], y), at(z.f, S[i - 1], W[j], y)];
      up ? quad(p[0], p[1], p[2], p[3], c, 1, name) : quad(p[3], p[2], p[1], p[0], c, 1, name);
    }
  }
  /** The edge of an area as short pieces: { a, b, side, f } with f a frame whose +t points out. */
  function edges(z, step = 4) {
    const out = [];
    if (z.r) {
      const n = max(12, ceil(2 * PI * z.r / step)), p = i => [z.d + z.r * cos(i * 2 * PI / n), z.k + z.r * sin(i * 2 * PI / n)];
      for (let i = 0; i < n; i++) out.push({ a: p(i + 1), b: p(i), side: 'round' });
      return out;
    }
    const run = (s0, t0, s1, t1, side) => {
      const n = max(1, ceil(hypot(s1 - s0, t1 - t0) / step));
      for (let i = 0; i < n; i++) out.push({ a: z.f.to(s0 + (s1 - s0) * i / n, t0 + (t1 - t0) * i / n), b: z.f.to(s0 + (s1 - s0) * (i + 1) / n, t0 + (t1 - t0) * (i + 1) / n), side });
    };
    run(z.s0, z.t1, z.s1, z.t1, 'far'); run(z.s1, z.t0, z.s0, z.t0, 'near'); run(z.s1, z.t1, z.s1, z.t0, 'end'); run(z.s0, z.t0, z.s0, z.t1, 'end');
    return out;
  }
  return { tiles, solids, quad, at, box, block, free, sign, slab, edges, layer, inside: (zones, z, d, k) => zones.find(o => o !== z && !o.escalator && abs(o.y - z.y) < .6 && gap(o, d, k) < 0), within };
}

/** Pictures and words, packed in rows into one canvas. cell(text) gives [u0, v0, u1, v1] and the width of the writing. */
/** One picture with all signs. Cells are given in pixels of a 2048 wide sheet, `tall` high, and drawn at `fine` of that. */
export function atlas(T, tall = 1536, fine = .7, size = 2048) {
  const canvas = document.createElement('canvas'); canvas.width = ceil(size * fine); canvas.height = ceil(tall * fine);
  const ctx = canvas.getContext('2d'), tex = new T.CanvasTexture(canvas), done = new Map(); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  ctx.scale?.(canvas.width / size, canvas.height / tall); let x = 0, y = 0, row = 0;
  function space(w, h) {
    if (x + w > size) { x = 0; y += row; row = 0; }
    if (y + h > tall) { x = 0; y = 0; }
    const p = [x, y]; x += w; row = max(row, h);
    return p;
  }
  const uv = (px, py, w, h) => [(px + 2) / size, 1 - (py + h - 2) / tall, (px + w - 2) / size, 1 - (py + 2) / tall];
  function cell(text, { h = 64, bg = '#16191d', fg = '#ffd23c', font = 'bold', pad = 18, w = 0, align = 'center' } = {}) {
    const key = [text, h, bg, fg, w, align].join('|'); let c = done.get(key);
    if (c) return c;
    ctx.font = `${font} ${h * .56 | 0}px "Pretendard Variable",system-ui,sans-serif`;
    const width = min(size, w || ceil(ctx.measureText(text).width) + pad * 2), [px, py] = space(width, h);
    ctx.fillStyle = bg; ctx.fillRect(px, py, width, h);
    ctx.fillStyle = fg; ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.font = `${font} ${h * .56 | 0}px "Pretendard Variable",system-ui,sans-serif`;
    ctx.fillText(text, align === 'left' ? px + pad : px + width / 2, py + h * .53, width - pad);
    c = uv(px, py, width, h); c.aspect = width / h; done.set(key, c);
    return c;
  }
  function picture(w, h, draw) { const [px, py] = space(w, h); ctx.save(); ctx.translate(px, py); ctx.beginPath(); ctx.rect?.(0, 0, w, h); ctx.clip?.(); draw(ctx, w, h); ctx.restore(); const c = uv(px, py, w, h); c.aspect = w / h; return c; }
  return { tex, cell, picture, get used() { return y + row; } };
}
