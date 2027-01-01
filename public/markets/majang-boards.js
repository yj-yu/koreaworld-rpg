// The signboards of Majang meat market as they hang there: shop names, colours, order of the words and small print of every board were read one by one from
//   Kakao Map road view of July 2026 (scripts/markets/majang-signs.txt), then set in free typefaces that come near. Telephone numbers are not the real ones:
//   the exchange 000 belongs to nobody. Where a board hangs to the metre, how old it looks and what hangs out over the lane are estimates (추정).
//   A board is one piece of the solid list; every letter is a small pane of the clear list that reads its shape from majang/letters.webp.
import { M } from './majang-kit.js';
const { sin, cos, PI, hypot, max, min, atan2, round } = Math;
export const UP = 2.77, ROW = .95;      // height of the first row of boards, and of one row
const wear = i => { const a = Math.sin(i * 127.1 + 3.7) * 43758.5453; return a - Math.floor(a); };

/** writes a line of letters: the middle at x, y of a face at z (metres in the frame of H.at). side: the turn of that face */
export function typing(H, sheet) {
  const G = sheet.glyphs, pad = sheet.pad;
  return function write(text, face, ink, x, y, z, tall, { wide = 9, flags = 0, turn = 0, fill = 0, deep = .08, far = 0 } = {}) {
    const C = [...text], F = face.length === C.length ? [...face] : C.map(() => face), em = tall / .9, own = C.map((c, i) => c === ' ' ? .3 : G[F[i] + c]?.[7] ?? .5); if (flags & 8) return down();
    const long = own.reduce((a, b) => a + b, 0) * em; let k = 1, s = 1, gap = 0; if (long > wide) { s = max(.62, wide / long); k = min(1, wide / (long * s)); } else if (fill > long && C.length > 1) gap = min(em * (text.includes(' ') ? .12 : .55), (fill - long) / (C.length - 1));
    const e = em * k, total = long * k * s + gap * (C.length - 1), base = y - tall * k * .5 + tall * k * .09; let at = x - total / 2;
    C.forEach((c, i) => { const g = G[F[i] + c]; if (g) one(g, at, base, e, s); at += own[i] * e * s + gap; }); return total;
    function one(g, left, foot, e, s) { const m = e / g[4], w = g[2] * m * s, h = g[3] * m, cx = left + g[5] * e * s + w / 2, cy = foot + g[6] * e; H.letter(x + (cx - x) * cos(turn), cy, z - (cx - x) * sin(turn), w, h, turn, ink, [g[0] + g[1] * 2048, g[2] + g[3] * 256], m, s, flags, flags & 2 ? min(deep, tall * .3) : 0, far || min(130, max(15, tall * 230))); }
    function down() { const n = C.length, step = min(tall * 1.06, wide / n), e = step / 1.06 / .9; C.forEach((c, i) => { const g = G[F[i] + c]; if (g) one(g, x - own[i] * e / 2, y + (n / 2 - i - .5) * step - step * .4, e, 1); }); return e; }
  };
}
/** lines: the lanes; fronts: majang-plan.js; reach: metres from the middle of the lane to the glass. Gives back the highest board over each front */
export function* boards(H, sheet, lines, fronts, reach, ground, write) {
  const along = {}; for (const l of lines) along[l.id.replace('majang-', '')] = l;
  const place = (l, t) => { const P = l.line; for (let k = 1, s = 0; ; k++) { const [a, b] = [P[k - 1], P[k]], L = hypot(b[0] - a[0], b[1] - a[1]); if (t <= s + L || k === P.length - 1) { const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return [a[0] + u[0] * (t - s), a[1] + u[1] * (t - s), u]; } s += L; } };
  const where = fronts.map(([x, z, yaw, D]) => { const cx = x + sin(yaw) * D, cz = z + cos(yaw) * D; let best = null; for (const [id, l] of Object.entries(along)) { let s = 0; for (let k = 1; k < l.line.length; k++) { const [a, b] = [l.line[k - 1], l.line[k]], L = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], t = max(0, min(L, (cx - a[0]) * u[0] + (cz - a[1]) * u[1])), d = hypot(a[0] + u[0] * t - cx, a[1] + u[1] * t - cz); if (!best || d < best.d) best = { d, id, t: s + t, side: (x - a[0]) * -u[1] + (z - a[1]) * u[0] > 0 ? 'R' : 'L' }; s += L; } } return best; });
  const tops = fronts.map(() => 0), names = fronts.map(() => null), hung = [];
  for (const [n, [lane, from, to, lo, hi, bg, strip, part, look, words]] of sheet.boards.entries()) {
    const id = lane.slice(0, -1), side = lane.at(-1), l = along[id], t = (from + to) / 2, w = to - from - .02, old = look === 'pale' ? .75 + .25 * wear(n) : words.some(q => q[3] & 4) ? .15 : .2 + .55 * wear(n); let D = 9, base = 0, near = null;
    where.forEach((q, i) => { if (q.id !== id || q.side !== side || q.t + 2 < from + .2 || q.t - 2 > to - .2) return; D = min(D, fronts[i][3]); tops[i] = max(tops[i], UP + hi * ROW); if (!near || Math.abs(q.t - t) < Math.abs(where[near[0]].t - t)) near = [i]; });
    if (D === 9) { const q = where.map((q, i) => [q.id === id && q.side === side ? Math.abs(q.t - t) : 1e9, i]).sort((a, b) => a[0] - b[0])[0]; D = fronts[q[1]][3]; near = [q[1]]; }
    // over the mouth of a street: a board that hangs high there stays, on a beam of its own; one whose shop the city map lacks is left out
    const out = min(...where.map(q => q.id === id && q.side === side ? Math.abs(q.t - t) - 2 : 99)); if (out > 2.4 && (lo < .8 || out > 5.5) || out > .4 && hi < .35) continue;
    const [mx, mz, u] = place(l, t), k = side === 'R' ? 1 : -1, nx = -u[1] * k, nz = u[0] * k, yaw = atan2(-nx, -nz), h = (hi - lo) * ROW, y0 = UP + lo * ROW, under = hi < .35, z = under ? .34 : lo > .8 ? .44 : .4;
    base = ground(mx + nx * (D - 1), mz + nz * (D - 1)) + .01; H.at(mx + nx * D, base, mz + nz * D, yaw); hung.push([H.frame, w, h]);
    const kind = look === 'brick' ? M.brick : look === 'rust' ? M.wood : M.flex, st = strip ? h * part : 0;
    H.box(bg, 0, y0, z, w, h, .11, { kind, round: 3, m: part && strip ? part : 0, add: look === 'silver' ? 1 : 0, tilt: strip, flags: round(old * 15), far: 240 });
    if (out > .4) { H.box(0x24406e, 0, y0 - .09, z - .1, w + .02, .09, .12, { kind: M.steel, far: 120 }); H.box(0x4a4d50, 0, y0, z - .1, w, h, .06, { far: 120 }); }
    const first = words.find(q => typeof q[1] === 'string' && !(q[3] & 1)), main = words.filter(q => typeof q[1] === 'string' && !(q[3] & 1) && /[가-힣]/.test(q[0])).sort((a, b) => (b[6] || .5) - (a[6] || .5))[0];
    for (const q of words) {
      if (q[0][0] === '@') { const [x0, b0, x1, b1] = q.length > 4 ? q.slice(1) : [.006, .015, .994, .985], pw = (x1 - x0) * w, ph = (b1 - b0) * h, pic = { '@wall': 'tree', '@cow': 'herd' }[q[0]] || q[0].slice(1), pale = look === 'pale' || pic === 'tree'; H.box(pale ? 0xf0dfd8 : 0xffffff, (x0 + x1 - 1) * w / 2, y0 + b0 * h, z + .005, pw, ph, .115, { kind: M.picture, pic, m: max(pw, ph * (pic === 'beef' ? 2.4 : 3.56)), mh: round(wear(n + 7) * 90) / 100 + .001, flags: pale ? 8 + round(wear(n) * 6) : 0, far: 200 }); continue; }
      const [text, face, ink, flags, X, Y, T] = q, low = flags & 1, over = Y === undefined && !low && words.some(o => o[5] > .78); let x = X ?? (low ? w > 1.7 && first?.[4] > .52 && first[5] === undefined ? first[4] : .5 : .5), y = Y ?? (low ? part / 2 : (st / h + 1) / 2 - (over ? .07 : 0)), tall = (T ?? (low ? part * .6 : (1 - st / h) * (over ? .5 : .6))) * h, room = min(x, 1 - x) * 2 * w * .93, fill = Y === undefined && !low ? min(room, w * .74) : 0;
      if (X !== undefined && Y !== undefined && !(flags & 8)) for (const o of words) if (o !== q && o[6] && Math.abs(o[5] - Y) < (o[6] + T) * .42 && o[4] !== X) room = min(room, 2 * Math.abs(o[4] - X) * w * .96 * text.length * T / (text.length * T + o[0].length * o[6]));
      if (flags & 8) { room = h * .94; tall = min(tall, w * .9); }
      write(text, face, ink, (x - .5) * w, y0 + y * h, z + .068, tall, { wide: room, flags: flags & 30, fill, deep: tall < .15 ? .03 : .08 });
    }
    if (main && hi > .8 && lo < .8 && !names[near[0]]) names[near[0]] = [main[0].replace(/^\(주\)|\s/g, ''), main[2], bg];
    if (n % 40 === 39) yield n;
  }
  return { tops, names, where, hung };
}
